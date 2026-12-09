const messageResponse = (description, message) => ({
    description,
    content: {
        'application/json': {
            schema: { $ref: '#/components/schemas/Message' },
            example: { message },
        },
    },
});

export const responses = {
    Unauthorized: {
        ...messageResponse('Missing or invalid API key', 'Unauthorized'),
        headers: { 'WWW-Authenticate': { schema: { type: 'string', example: 'Bearer' } } },
    },
    PostNotFound: messageResponse('No post with that id', 'Post not found'),
    AlreadyReviewed: messageResponse(
        'The post was already approved, rejected or published',
        'Post has already been approved, rejected or published',
    ),
    InternalError: messageResponse(
        'Unexpected error, for example the AI provider is unavailable',
        'Internal server error',
    ),
};
