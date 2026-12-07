import { createServer } from 'node:http';

const PORT = 8080;

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function handleRequest(req, res) {
  sendJson(res, 200, { message: 'Blogs API is running' });
}

const server = createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
