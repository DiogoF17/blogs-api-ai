import { createServer } from 'node:http';
import { sendJson } from './http/json.js';
import { isAuthorized, requireApiKey, sendUnauthorized } from './http/auth.js';
import { createRoute, findRoute } from './http/router.js';
import { listPosts, getPost, createPostDraft, approvePost, rejectPost } from './posts/postsController.js';

const routes = [
    createRoute('GET', '/posts', listPosts),
    createRoute('GET', '/posts/:id', getPost),
    createRoute('POST', '/posts/draft', createPostDraft),
    createRoute('PATCH', '/posts/:id/approve', approvePost),
    createRoute('PATCH', '/posts/:id/reject', rejectPost),
];

const apiKey = requireApiKey();

function handleError(res, error) {
    console.error(error);
    const isBadJson = error instanceof SyntaxError;
    sendJson(res, isBadJson ? 400 : 500, { message: isBadJson ? 'Invalid JSON body' : 'Internal server error' });
}

async function handleRequest(req, res) {
    if (!isAuthorized(req, apiKey)) return sendUnauthorized(res);
    const route = findRoute(routes, req);
    if (!route) return sendJson(res, 404, { message: 'Not found' });
    await route.handler(req, res, route.params);
}

const server = createServer((req, res) => {
    handleRequest(req, res).catch((error) => handleError(res, error));
});

server.listen(process.env.API_PORT, process.env.API_HOST, () => {
    console.log(`Server listening on ${process.env.API_PROTOCOL}://${process.env.API_HOST}:${process.env.API_PORT}`);
});
