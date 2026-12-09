import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sendJson } from '../http/json.js';
import { openApiSpec } from './openapi.js';

const ASSETS_DIR = dirname(fileURLToPath(import.meta.resolve('swagger-ui-dist/swagger-ui.css')));

// Only these files can be served, so a request can never read anything else from disk.
const ASSETS = new Map([
    ['swagger-ui.css', 'text/css; charset=utf-8'],
    ['swagger-ui-bundle.js', 'text/javascript; charset=utf-8'],
]);

const DOCS_PAGE = `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Blogs API AI - API docs</title>
    <link rel="stylesheet" href="/docs/assets/swagger-ui.css">
</head>
<body>
    <div id="swagger-ui"></div>
    <script src="/docs/assets/swagger-ui-bundle.js"></script>
    <script>SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui' });</script>
</body>
</html>
`;

export function serveOpenApi(req, res) {
    sendJson(res, 200, openApiSpec);
}

export function serveDocsPage(req, res) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(DOCS_PAGE);
}

export async function serveAsset(req, res, { file }) {
    const contentType = ASSETS.get(file);
    if (!contentType) return sendJson(res, 404, { message: 'Not found' });
    const body = await readFile(join(ASSETS_DIR, file));
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=86400' });
    res.end(body);
}
