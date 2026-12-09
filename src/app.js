import { createServer } from 'node:http';
import { sendJson } from './http/json.js';
import { isAuthorized, sendUnauthorized } from './http/auth.js';
import { createRoute, findRoute } from './http/router.js';
import { serveAsset, serveDocsPage, serveOpenApi } from './docs/docsController.js';
import { listPosts, getPost, createPostDraft, approvePost, rejectPost } from './posts/postsController.js';

// The API routes: every one of them requires the API key.
export const routes = [
    createRoute('GET', '/posts', listPosts),
    createRoute('GET', '/posts/:id', getPost),
    createRoute('POST', '/posts/draft', createPostDraft),
    createRoute('PATCH', '/posts/:id/approve', approvePost),
    createRoute('PATCH', '/posts/:id/reject', rejectPost),
];

// The documentation: reachable without the API key so a browser can open it.
export const publicRoutes = [
    createRoute('GET', '/docs', serveDocsPage),
    createRoute('GET', '/docs/assets/:file', serveAsset),
    createRoute('GET', '/openapi.json', serveOpenApi),
];

function handleError(res, error) {
    console.error(error);
    const isBadJson = error instanceof SyntaxError;
    sendJson(res, isBadJson ? 400 : 500, { message: isBadJson ? 'Invalid JSON body' : 'Internal server error' });
}

function runRoute(route, req, res) {
    return route.handler(req, res, route.params);
}

async function handleRequest(req, res, apiKey) {
    const publicRoute = findRoute(publicRoutes, req);
    if (publicRoute) return runRoute(publicRoute, req, res);
    if (!isAuthorized(req, apiKey)) return sendUnauthorized(res);
    const route = findRoute(routes, req);
    if (!route) return sendJson(res, 404, { message: 'Not found' });
    await runRoute(route, req, res);
}

export function createApp(apiKey) {
    return createServer((req, res) => {
        handleRequest(req, res, apiKey).catch((error) => handleError(res, error));
    });
}
