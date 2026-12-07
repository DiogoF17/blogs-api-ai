import { createServer } from 'node:http';

const posts = [];

function sendJson(res, statusCode, body) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
}

const server = createServer((req, res) => {
    const {
        url,
        method
    } = req;

    const parts = url.split('?').filter(Boolean); 
    const path = parts[0] || '/';

    if (path === '/posts' && method === 'GET') {
        sendJson(res, 200, { posts });
        return;
    }

    sendJson(res, 404, { message: 'Not found' });
});

server.listen(
    process.env.API_PORT,
    process.env.API_HOST,
    () => {
        console.log(`Server listening on ${process.env.API_PROTOCOL}://${process.env.API_HOST}:${process.env.API_PORT}`);
    }
);
