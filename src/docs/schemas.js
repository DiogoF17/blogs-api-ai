const nullableDate = (description) => ({ type: 'string', format: 'date-time', nullable: true, description });

export const draftExample = {
    id: 'V1StGXR8_Z5jdHi6B-myT',
    title: 'Why TypeScript helps teams',
    content: '# Why TypeScript helps teams',
    created_at: '2026-12-09T15:00:22.641Z',
    approved_at: null,
    rejected_at: null,
    published_at: null,
};

export const schemas = {
    Post: {
        type: 'object',
        example: draftExample,
        required: ['id', 'title', 'content', 'created_at', 'approved_at', 'rejected_at', 'published_at'],
        properties: {
            id: { type: 'string', minLength: 21, maxLength: 21, example: 'V1StGXR8_Z5jdHi6B-myT' },
            title: { type: 'string', example: 'Why TypeScript helps teams' },
            content: { type: 'string', description: 'Post body in Markdown', example: '# Why TypeScript helps teams' },
            created_at: { type: 'string', format: 'date-time', example: '2026-12-09T15:00:22.641Z' },
            approved_at: nullableDate('When the post was approved, or null'),
            rejected_at: nullableDate('When the post was rejected, or null'),
            published_at: nullableDate('When the post was published (set when it is approved), or null'),
        },
    },
    PostList: {
        type: 'object',
        required: ['posts'],
        properties: { posts: { type: 'array', items: { $ref: '#/components/schemas/Post' } } },
    },
    DraftRequest: {
        type: 'object',
        required: ['idea'],
        properties: {
            idea: {
                type: 'string',
                minLength: 1,
                description: 'The idea the AI turns into a post draft. Surrounding spaces are trimmed.',
                example: 'Why TypeScript helps teams',
            },
        },
    },
    Message: {
        type: 'object',
        required: ['message'],
        properties: { message: { type: 'string' } },
    },
};
