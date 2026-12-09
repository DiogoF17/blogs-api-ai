import { nanoid } from 'nanoid';

export function makePost(overrides = {}) {
    return {
        id: nanoid(),
        title: 'A title',
        content: 'Some content',
        created_at: new Date().toISOString(),
        approved_at: null,
        rejected_at: null,
        published_at: null,
        ...overrides,
    };
}
