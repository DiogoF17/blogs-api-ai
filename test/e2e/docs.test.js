import '../helpers/testEnv.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { unauthenticated } from '../helpers/api.js';

// The docs routes never touch the database, so these tests run without PostgreSQL.
describe('API documentation (e2e)', () => {
    describe('GET /docs', () => {
        it('serves the Swagger UI page without an API key', async () => {
            const res = await unauthenticated().get('/docs');

            assert.equal(res.status, 200);
            assert.match(res.headers['content-type'], /text\/html/);
            assert.match(res.text, /swagger-ui-bundle\.js/);
            assert.match(res.text, /\/openapi\.json/);
        });
    });

    describe('GET /openapi.json', () => {
        it('serves the OpenAPI document without an API key', async () => {
            const res = await unauthenticated().get('/openapi.json');

            assert.equal(res.status, 200);
            assert.match(res.headers['content-type'], /application\/json/);
            assert.match(res.body.openapi, /^3\./);
            assert.ok(res.body.paths['/posts']);
        });

        it('documents every API path', async () => {
            const res = await unauthenticated().get('/openapi.json');

            assert.deepEqual(Object.keys(res.body.paths).toSorted(), [
                '/posts',
                '/posts/draft',
                '/posts/{id}',
                '/posts/{id}/approve',
                '/posts/{id}/reject',
            ]);
        });
    });

    describe('GET /docs/assets/:file', () => {
        it('serves the Swagger UI stylesheet', async () => {
            const res = await unauthenticated().get('/docs/assets/swagger-ui.css');

            assert.equal(res.status, 200);
            assert.match(res.headers['content-type'], /text\/css/);
            assert.ok(res.text.length > 1000);
        });

        it('serves the Swagger UI script', async () => {
            const res = await unauthenticated().get('/docs/assets/swagger-ui-bundle.js');

            assert.equal(res.status, 200);
            assert.match(res.headers['content-type'], /javascript/);
            assert.ok(res.text.length > 1000);
        });

        for (const file of ['package.json', 'index.js', 'constructor', '..%2F..%2Fpackage.json', '..%5Cpackage.json']) {
            it(`does not serve ${file}`, async () => {
                const res = await unauthenticated().get(`/docs/assets/${file}`);

                assert.equal(res.status, 404);
            });
        }
    });

    describe('what stays protected', () => {
        it('still requires the API key for the API routes', async () => {
            const res = await unauthenticated().get('/posts');

            assert.equal(res.status, 401);
        });

        it('only opens the docs for GET', async () => {
            assert.equal((await unauthenticated().post('/docs')).status, 401);
            assert.equal((await unauthenticated().patch('/openapi.json')).status, 401);
        });
    });
});
