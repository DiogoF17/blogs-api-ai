export function sendJson(res, statusCode, body, headers = {}) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json', ...headers });
    res.end(JSON.stringify(body));
}

async function readBody(req) {
    let body = '';
    for await (const chunk of req) body += chunk;
    return body;
}

export async function readJson(req) {
    const body = await readBody(req);
    return body ? JSON.parse(body) : {};
}
