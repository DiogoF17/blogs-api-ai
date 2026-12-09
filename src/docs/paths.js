import { draftExample } from './schemas.js';

const REVIEWED_AT = '2026-12-09T16:30:00.000Z';

const ref = (name) => ({ $ref: `#/components/${name}` });

const idParameter = {
    name: 'id',
    in: 'path',
    required: true,
    description: 'Post id (21-character nanoid)',
    schema: { type: 'string' },
    example: 'V1StGXR8_Z5jdHi6B-myT',
};

const postResponse = (description, example) => ({
    description,
    content: { 'application/json': { schema: ref('schemas/Post'), ...(example && { example }) } },
});

const reviewOperation = (summary, description, example) => ({
    tags: ['Review'],
    summary,
    description,
    parameters: [idParameter],
    responses: {
        200: postResponse('The updated post', example),
        401: ref('responses/Unauthorized'),
        404: ref('responses/PostNotFound'),
        409: ref('responses/AlreadyReviewed'),
    },
});

const invalidDraftExamples = {
    emptyIdea: { summary: 'Missing or empty idea', value: { message: '"idea" must be a non-empty string' } },
    invalidJson: { summary: 'Invalid JSON body', value: { message: 'Invalid JSON body' } },
};

export const paths = {
    '/posts': {
        get: {
            tags: ['Posts'],
            summary: 'List posts',
            description: 'Returns every post, newest first.',
            responses: {
                200: {
                    description: 'All posts',
                    content: { 'application/json': { schema: ref('schemas/PostList') } },
                },
                401: ref('responses/Unauthorized'),
            },
        },
    },
    '/posts/{id}': {
        get: {
            tags: ['Posts'],
            summary: 'Get a post by id',
            parameters: [idParameter],
            responses: {
                200: postResponse('The post'),
                401: ref('responses/Unauthorized'),
                404: ref('responses/PostNotFound'),
            },
        },
    },
    '/posts/draft': {
        post: {
            tags: ['Posts'],
            summary: 'Generate a post draft from an idea',
            description:
                'An AI agent (Gemini Flash) writes a title and Markdown content from the idea. ' +
                'The draft is saved with approved_at, rejected_at and published_at set to null.',
            requestBody: {
                required: true,
                content: { 'application/json': { schema: ref('schemas/DraftRequest') } },
            },
            responses: {
                201: postResponse('The draft that was created'),
                400: {
                    description: 'The idea is missing, empty or not a string, or the body is not valid JSON',
                    content: {
                        'application/json': { schema: ref('schemas/Message'), examples: invalidDraftExamples },
                    },
                },
                401: ref('responses/Unauthorized'),
                500: ref('responses/InternalError'),
            },
        },
    },
    '/posts/{id}/approve': {
        patch: reviewOperation(
            'Approve a post',
            'Sets approved_at and published_at to the current time. A post can only be reviewed once.',
            { ...draftExample, approved_at: REVIEWED_AT, published_at: REVIEWED_AT },
        ),
    },
    '/posts/{id}/reject': {
        patch: reviewOperation(
            'Reject a post',
            'Sets rejected_at to the current time and leaves published_at empty. A post can only be reviewed once.',
            { ...draftExample, rejected_at: REVIEWED_AT },
        ),
    },
};
