import { createServer } from 'node:http';
import { sendJson } from './http/json.js';
import { listPosts, createPostDraft } from './posts/postsController.js';

const routes = {
    'GET /posts': listPosts,
    'POST /posts/draft': createPostDraft,
};

function findRoute({ url, method }) {
    const path = url.split('?')[0] || '/';
    return routes[`${method} ${path}`];
}

function handleError(res, error) {
    console.error(error);
    const isBadJson = error instanceof SyntaxError;
    sendJson(res, isBadJson ? 400 : 500, { message: isBadJson ? 'Invalid JSON body' : 'Internal server error' });
}

async function handleRequest(req, res) {
    const route = findRoute(req);
    if (!route) return sendJson(res, 404, { message: 'Not found' });
    await route(req, res);
}

const server = createServer((req, res) => {
    handleRequest(req, res).catch((error) => handleError(res, error));
});

server.listen(
    process.env.API_PORT,
    process.env.API_HOST,
    () => {
        console.log(`Server listening on ${process.env.API_PROTOCOL}://${process.env.API_HOST}:${process.env.API_PORT}`);
    }
);
