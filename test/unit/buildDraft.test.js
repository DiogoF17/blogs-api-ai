import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildDraft } from '../../src/posts/draftService.js';

const generated = { title: 'A title', content: 'Some content' };

describe('buildDraft', () => {
    it('keeps the generated title and content', () => {
        const draft = buildDraft(generated);

        assert.equal(draft.title, 'A title');
        assert.equal(draft.content, 'Some content');
    });

    it('creates a 21 character URL-safe id', () => {
        assert.match(buildDraft(generated).id, /^[\w-]{21}$/);
    });

    it('creates a different id every time', () => {
        assert.notEqual(buildDraft(generated).id, buildDraft(generated).id);
    });

    it('sets created_at to the current time as an ISO string', () => {
        const before = Date.now();

        const draft = buildDraft(generated);

        const createdAt = Date.parse(draft.created_at);
        assert.equal(new Date(createdAt).toISOString(), draft.created_at);
        assert.ok(createdAt >= before && createdAt <= Date.now());
    });

    it('starts without approval, rejection or publication dates', () => {
        const draft = buildDraft(generated);

        assert.equal(draft.approved_at, null);
        assert.equal(draft.rejected_at, null);
        assert.equal(draft.published_at, null);
    });

    it('only contains the post fields', () => {
        const draft = buildDraft({ ...generated, extra: 'ignored' });

        assert.deepEqual(Object.keys(draft).toSorted(), [
            'approved_at',
            'content',
            'created_at',
            'id',
            'published_at',
            'rejected_at',
            'title',
        ]);
    });
});
