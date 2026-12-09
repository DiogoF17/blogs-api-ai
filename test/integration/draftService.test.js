import '../helpers/testEnv.js';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createDraft } from '../../src/posts/draftService.js';
import { findAllPosts, findPostById } from '../../src/posts/postsRepository.js';
import { stubDraftWriter, stubDraftWriterFailure } from '../helpers/aiStub.js';
import { closeDatabase, prepareDatabase, resetPosts } from '../helpers/database.js';

describe('createDraft (PostgreSQL, AI stubbed)', () => {
    let generate;

    before(prepareDatabase);
    beforeEach(async () => {
        await resetPosts();
        generate = stubDraftWriter({ title: 'Generated title', content: 'Generated content' });
    });
    afterEach(() => mock.restoreAll());
    after(closeDatabase);

    it('returns a draft with the generated text and no review dates', async () => {
        const draft = await createDraft('my idea');

        assert.equal(draft.title, 'Generated title');
        assert.equal(draft.content, 'Generated content');
        assert.match(draft.id, /^[\w-]{21}$/);
        assert.equal(draft.approved_at, null);
        assert.equal(draft.rejected_at, null);
        assert.equal(draft.published_at, null);
    });

    it('saves the draft in the database', async () => {
        const draft = await createDraft('my idea');

        const stored = await findPostById(draft.id);

        assert.equal(stored.title, 'Generated title');
        assert.equal(stored.content, 'Generated content');
        assert.equal(stored.created_at.toISOString(), draft.created_at.toISOString());
    });

    it('asks the agent for a structured title and content based on the idea', async () => {
        await createDraft('my idea');

        const [call] = generate.mock.calls;
        const { schema } = call.arguments[1].structuredOutput;
        assert.equal(call.arguments[0], 'my idea');
        assert.equal(schema.safeParse({ title: 't', content: 'c' }).success, true);
        assert.equal(schema.safeParse({ title: 't' }).success, false);
    });

    it('does not save anything when the agent fails', async () => {
        mock.restoreAll();
        stubDraftWriterFailure(new Error('boom'));

        await assert.rejects(createDraft('my idea'), /boom/);

        assert.deepEqual(await findAllPosts(), []);
    });
});
