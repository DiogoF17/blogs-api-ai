export function createFakeResponse() {
    return {
        statusCode: null,
        headers: null,
        body: null,
        writeHead(statusCode, headers) {
            this.statusCode = statusCode;
            this.headers = headers;
        },
        end(body) {
            this.body = body;
        },
    };
}
