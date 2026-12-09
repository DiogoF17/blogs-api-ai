import '../helpers/testEnv.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { unauthenticated } from '../helpers/api.js';
import { TEST_API_KEY } from '../helpers/config.js';

// Authentication runs before routing, so none of these requests reaches the database.
const ROUTES = [
    ['get', '/posts'],
    ['get', '/posts/some-id'],
    ['post', '/posts/draft'],
    ['patch', '/posts/some-id/approve'],
    ['patch', '/posts/some-id/reject'],
    ['get', '/does-not-exist'],
];

describe('API authentication (e2e)', () => {
    for (const [method, path] of ROUTES) {
        it(`rejects ${method.toUpperCase()} ${path} without credentials`, async () => {
            const res = await unauthenticated()[method](path);

            assert.equal(res.status, 401);
            assert.equal(res.headers['www-authenticate'], 'Bearer');
            assert.deepEqual(res.body, { message: 'Unauthorized' });
        });
    }

    it('rejects a wrong API key', async () => {
        const res = await unauthenticated().get('/posts').set('Authorization', 'Bearer wrong-key');

        assert.equal(res.status, 401);
    });

    it('rejects another authentication scheme', async () => {
        const res = await unauthenticated().get('/posts').set('Authorization', `Basic ${TEST_API_KEY}`);

        assert.equal(res.status, 401);
    });

    it('rejects the key sent without a scheme', async () => {
        const res = await unauthenticated().get('/posts').set('Authorization', TEST_API_KEY);

        assert.equal(res.status, 401);
    });

    it('lets a valid key through to the router (unknown route gives 404, not 401)', async () => {
        const res = await unauthenticated().get('/does-not-exist').set('Authorization', `Bearer ${TEST_API_KEY}`);

        assert.equal(res.status, 404);
        assert.deepEqual(res.body, { message: 'Not found' });
    });

    it('accepts the scheme in lower case', async () => {
        const res = await unauthenticated().get('/does-not-exist').set('Authorization', `bearer ${TEST_API_KEY}`);

        assert.equal(res.status, 404);
    });
});
