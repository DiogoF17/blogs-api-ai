import '../helpers/testEnv.js';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { savePost } from '../../src/posts/postsRepository.js';
import { api } from '../helpers/api.js';
import { stubDraftWriter, stubDraftWriterFailure } from '../helpers/aiStub.js';
import { closeDatabase, prepareDatabase, resetPosts } from '../helpers/database.js';
import { makePost } from '../helpers/factories.js';

const POST_FIELDS = ['approved_at', 'content', 'created_at', 'id', 'published_at', 'rejected_at', 'title'];

async function createDraft(idea = 'An idea') {
    const res = await api.post('/posts/draft').send({ idea });
    return res.body;
}

describe('posts API (e2e, PostgreSQL, AI stubbed)', () => {
    let generate;

    before(prepareDatabase);
    beforeEach(async () => {
        await resetPosts();
        generate = stubDraftWriter({ title: 'Stubbed title', content: 'Stubbed content' });
    });
    afterEach(() => mock.restoreAll());
    after(closeDatabase);

    describe('POST /posts/draft', () => {
        it('creates a draft from the AI output', async () => {
            const res = await api.post('/posts/draft').send({ idea: 'Why TypeScript helps teams' });

            assert.equal(res.status, 201);
            assert.match(res.headers['content-type'], /application\/json/);
            assert.deepEqual(Object.keys(res.body).toSorted(), POST_FIELDS);
            assert.equal(res.body.title, 'Stubbed title');
            assert.equal(res.body.content, 'Stubbed content');
            assert.match(res.body.id, /^[\w-]{21}$/);
            assert.ok(!Number.isNaN(Date.parse(res.body.created_at)));
            assert.equal(res.body.approved_at, null);
            assert.equal(res.body.rejected_at, null);
            assert.equal(res.body.published_at, null);
        });

        it('sends the trimmed idea to the AI agent', async () => {
            await api.post('/posts/draft').send({ idea: '  Why TypeScript  ' });

            assert.equal(generate.mock.callCount(), 1);
            assert.equal(generate.mock.calls[0].arguments[0], 'Why TypeScript');
        });

        it('saves the draft so it can be fetched later', async () => {
            const draft = await createDraft();

            const res = await api.get(`/posts/${draft.id}`);

            assert.equal(res.status, 200);
            assert.deepEqual(res.body, draft);
        });

        for (const body of [{}, { idea: '' }, { idea: '   ' }, { idea: 42 }, { idea: null }, { idea: ['a'] }]) {
            it(`rejects the body ${JSON.stringify(body)} with 400`, async () => {
                const res = await api.post('/posts/draft').send(body);

                assert.equal(res.status, 400);
                assert.deepEqual(res.body, { message: '"idea" must be a non-empty string' });
                assert.equal(generate.mock.callCount(), 0);
            });
        }

        it('rejects a request without a body with 400', async () => {
            const res = await api.post('/posts/draft');

            assert.equal(res.status, 400);
        });

        it('rejects invalid JSON with 400', async () => {
            const res = await api.post('/posts/draft').set('Content-Type', 'application/json').send('{bad json');

            assert.equal(res.status, 400);
            assert.deepEqual(res.body, { message: 'Invalid JSON body' });
        });

        it('answers 500 and saves nothing when the AI provider fails', async () => {
            mock.restoreAll();
            stubDraftWriterFailure();
            mock.method(console, 'error', () => {});

            const res = await api.post('/posts/draft').send({ idea: 'An idea' });

            assert.equal(res.status, 500);
            assert.deepEqual(res.body, { message: 'Internal server error' });
            assert.deepEqual((await api.get('/posts')).body, { posts: [] });
        });
    });

    describe('GET /posts', () => {
        it('returns an empty list when there are no posts', async () => {
            const res = await api.get('/posts');

            assert.equal(res.status, 200);
            assert.deepEqual(res.body, { posts: [] });
        });

        it('returns the newest posts first', async () => {
            const older = makePost({ created_at: '2026-01-01T00:00:00.000Z' });
            const newer = makePost({ created_at: '2026-02-01T00:00:00.000Z' });
            await savePost(older);
            await savePost(newer);

            const res = await api.get('/posts');

            assert.equal(res.status, 200);
            assert.deepEqual(
                res.body.posts.map((post) => post.id),
                [newer.id, older.id],
            );
        });
    });

    describe('GET /posts/:id', () => {
        it('returns the post', async () => {
            const draft = await createDraft();

            const res = await api.get(`/posts/${draft.id}`);

            assert.equal(res.status, 200);
            assert.equal(res.body.id, draft.id);
        });

        it('answers 404 for an unknown id', async () => {
            const res = await api.get('/posts/does-not-exist');

            assert.equal(res.status, 404);
            assert.deepEqual(res.body, { message: 'Post not found' });
        });

        it('ignores the query string', async () => {
            const draft = await createDraft();

            const res = await api.get(`/posts/${draft.id}?foo=bar`);

            assert.equal(res.status, 200);
        });
    });

    describe('PATCH /posts/:id/approve', () => {
        it('approves the post and publishes it', async () => {
            const draft = await createDraft();

            const res = await api.patch(`/posts/${draft.id}/approve`);

            assert.equal(res.status, 200);
            assert.equal(res.body.id, draft.id);
            assert.ok(res.body.approved_at);
            assert.equal(res.body.published_at, res.body.approved_at);
            assert.equal(res.body.rejected_at, null);
        });

        it('persists the approval', async () => {
            const draft = await createDraft();
            await api.patch(`/posts/${draft.id}/approve`);

            const res = await api.get(`/posts/${draft.id}`);

            assert.ok(res.body.approved_at);
            assert.ok(res.body.published_at);
        });

        it('answers 404 for an unknown id', async () => {
            const res = await api.patch('/posts/does-not-exist/approve');

            assert.equal(res.status, 404);
            assert.deepEqual(res.body, { message: 'Post not found' });
        });

        it('answers 409 when the post was already approved', async () => {
            const draft = await createDraft();
            await api.patch(`/posts/${draft.id}/approve`);

            const res = await api.patch(`/posts/${draft.id}/approve`);

            assert.equal(res.status, 409);
        });

        it('answers 409 when the post was already rejected', async () => {
            const draft = await createDraft();
            await api.patch(`/posts/${draft.id}/reject`);

            const res = await api.patch(`/posts/${draft.id}/approve`);

            assert.equal(res.status, 409);
            assert.equal((await api.get(`/posts/${draft.id}`)).body.approved_at, null);
        });
    });

    describe('PATCH /posts/:id/reject', () => {
        it('rejects the post without publishing it', async () => {
            const draft = await createDraft();

            const res = await api.patch(`/posts/${draft.id}/reject`);

            assert.equal(res.status, 200);
            assert.ok(res.body.rejected_at);
            assert.equal(res.body.approved_at, null);
            assert.equal(res.body.published_at, null);
        });

        it('persists the rejection', async () => {
            const draft = await createDraft();
            await api.patch(`/posts/${draft.id}/reject`);

            const res = await api.get(`/posts/${draft.id}`);

            assert.ok(res.body.rejected_at);
        });

        it('answers 404 for an unknown id', async () => {
            const res = await api.patch('/posts/does-not-exist/reject');

            assert.equal(res.status, 404);
        });

        it('answers 409 when the post was already rejected', async () => {
            const draft = await createDraft();
            await api.patch(`/posts/${draft.id}/reject`);

            const res = await api.patch(`/posts/${draft.id}/reject`);

            assert.equal(res.status, 409);
        });

        it('answers 409 when the post was already approved', async () => {
            const draft = await createDraft();
            await api.patch(`/posts/${draft.id}/approve`);

            const res = await api.patch(`/posts/${draft.id}/reject`);

            assert.equal(res.status, 409);
            assert.equal((await api.get(`/posts/${draft.id}`)).body.rejected_at, null);
        });
    });

    describe('unsupported requests', () => {
        it('answers 404 for a method that has no route', async () => {
            const draft = await createDraft();

            const res = await api.delete(`/posts/${draft.id}`);

            assert.equal(res.status, 404);
            assert.deepEqual(res.body, { message: 'Not found' });
        });

        it('answers 404 for a GET on an action route', async () => {
            const draft = await createDraft();

            const res = await api.get(`/posts/${draft.id}/approve`);

            assert.equal(res.status, 404);
        });
    });
});
