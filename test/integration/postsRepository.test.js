import '../helpers/testEnv.js';
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    findAllPosts,
    findPostById,
    markPostApproved,
    markPostRejected,
    savePost,
} from '../../src/posts/postsRepository.js';
import { closeDatabase, prepareDatabase, resetPosts } from '../helpers/database.js';
import { makePost } from '../helpers/factories.js';

describe('postsRepository (PostgreSQL)', () => {
    before(prepareDatabase);
    beforeEach(resetPosts);
    after(closeDatabase);

    describe('savePost', () => {
        it('stores a post and returns the saved row', async () => {
            const post = makePost({ title: 'Stored', content: 'Body' });

            const saved = await savePost(post);

            assert.equal(saved.id, post.id);
            assert.equal(saved.title, 'Stored');
            assert.equal(saved.content, 'Body');
            assert.equal(saved.approved_at, null);
            assert.equal(saved.rejected_at, null);
            assert.equal(saved.published_at, null);
        });

        it('returns dates as Date objects', async () => {
            const post = makePost({ created_at: '2026-01-02T03:04:05.000Z' });

            const saved = await savePost(post);

            assert.ok(saved.created_at instanceof Date);
            assert.equal(saved.created_at.toISOString(), '2026-01-02T03:04:05.000Z');
        });

        it('rejects a duplicated id', async () => {
            const post = makePost();
            await savePost(post);

            await assert.rejects(savePost(post), { code: '23505' });
        });

        it('rejects a post without a title', async () => {
            await assert.rejects(savePost(makePost({ title: null })), { code: '23502' });
        });

        it('rejects a post without content', async () => {
            await assert.rejects(savePost(makePost({ content: null })), { code: '23502' });
        });

        it('rejects an id longer than 21 characters', async () => {
            await assert.rejects(savePost(makePost({ id: 'x'.repeat(22) })), { code: '22001' });
        });
    });

    describe('findPostById', () => {
        it('returns the post', async () => {
            const post = makePost();
            await savePost(post);

            const found = await findPostById(post.id);

            assert.equal(found.id, post.id);
            assert.equal(found.title, post.title);
        });

        it('returns null when the post does not exist', async () => {
            assert.equal(await findPostById('does-not-exist'), null);
        });
    });

    describe('findAllPosts', () => {
        it('returns an empty list when there are no posts', async () => {
            assert.deepEqual(await findAllPosts(), []);
        });

        it('returns the newest posts first', async () => {
            const oldest = makePost({ created_at: '2026-01-01T00:00:00.000Z' });
            const newest = makePost({ created_at: '2026-03-01T00:00:00.000Z' });
            const middle = makePost({ created_at: '2026-02-01T00:00:00.000Z' });
            for (const post of [oldest, newest, middle]) await savePost(post);

            const ids = (await findAllPosts()).map((post) => post.id);

            assert.deepEqual(ids, [newest.id, middle.id, oldest.id]);
        });
    });

    describe('markPostApproved', () => {
        it('sets approved_at and published_at to the same time and leaves rejected_at empty', async () => {
            const post = await savePost(makePost());

            const approved = await markPostApproved(post.id);

            assert.ok(approved.approved_at instanceof Date);
            assert.equal(approved.approved_at.getTime(), approved.published_at.getTime());
            assert.equal(approved.rejected_at, null);
        });

        it('persists the change', async () => {
            const post = await savePost(makePost());
            await markPostApproved(post.id);

            const stored = await findPostById(post.id);

            assert.ok(stored.approved_at instanceof Date);
            assert.ok(stored.published_at instanceof Date);
        });

        it('returns null for an unknown post', async () => {
            assert.equal(await markPostApproved('does-not-exist'), null);
        });

        it('cannot approve a post twice and keeps the first approval date', async () => {
            const post = await savePost(makePost());
            const first = await markPostApproved(post.id);

            assert.equal(await markPostApproved(post.id), null);

            const stored = await findPostById(post.id);
            assert.equal(stored.approved_at.getTime(), first.approved_at.getTime());
        });

        it('cannot approve a rejected post', async () => {
            const post = await savePost(makePost());
            await markPostRejected(post.id);

            assert.equal(await markPostApproved(post.id), null);
        });

        it('cannot approve a post that is already published', async () => {
            const post = await savePost(makePost({ published_at: '2026-01-01T00:00:00.000Z' }));

            assert.equal(await markPostApproved(post.id), null);
        });

        it('does not touch other posts', async () => {
            const target = await savePost(makePost());
            const other = await savePost(makePost());

            await markPostApproved(target.id);

            const untouched = await findPostById(other.id);
            assert.equal(untouched.approved_at, null);
            assert.equal(untouched.published_at, null);
        });
    });

    describe('markPostRejected', () => {
        it('sets rejected_at and leaves approved_at and published_at empty', async () => {
            const post = await savePost(makePost());

            const rejected = await markPostRejected(post.id);

            assert.ok(rejected.rejected_at instanceof Date);
            assert.equal(rejected.approved_at, null);
            assert.equal(rejected.published_at, null);
        });

        it('returns null for an unknown post', async () => {
            assert.equal(await markPostRejected('does-not-exist'), null);
        });

        it('cannot reject a post twice', async () => {
            const post = await savePost(makePost());
            await markPostRejected(post.id);

            assert.equal(await markPostRejected(post.id), null);
        });

        it('cannot reject an approved post', async () => {
            const post = await savePost(makePost());
            await markPostApproved(post.id);

            assert.equal(await markPostRejected(post.id), null);
        });
    });
});
