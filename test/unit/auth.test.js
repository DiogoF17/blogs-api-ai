import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isAuthorized, requireApiKey, sendUnauthorized } from '../../src/http/auth.js';
import { createFakeResponse } from '../helpers/fakeResponse.js';

const API_KEY = 'secret-key';
const requestWith = (authorization) => ({ headers: authorization === undefined ? {} : { authorization } });

describe('isAuthorized', () => {
    it('accepts the correct bearer token', () => {
        assert.equal(isAuthorized(requestWith(`Bearer ${API_KEY}`), API_KEY), true);
    });

    it('accepts the scheme in any letter case', () => {
        assert.equal(isAuthorized(requestWith(`bearer ${API_KEY}`), API_KEY), true);
        assert.equal(isAuthorized(requestWith(`BEARER ${API_KEY}`), API_KEY), true);
    });

    it('rejects a request without an Authorization header', () => {
        assert.equal(isAuthorized(requestWith(undefined), API_KEY), false);
    });

    it('rejects a wrong token', () => {
        assert.equal(isAuthorized(requestWith('Bearer wrong-key'), API_KEY), false);
    });

    it('rejects a token that only starts like the key', () => {
        assert.equal(isAuthorized(requestWith(`Bearer ${API_KEY}-extra`), API_KEY), false);
    });

    it('rejects a token that is a prefix of the key', () => {
        assert.equal(isAuthorized(requestWith('Bearer secret'), API_KEY), false);
    });

    it('rejects another authentication scheme', () => {
        assert.equal(isAuthorized(requestWith(`Basic ${API_KEY}`), API_KEY), false);
    });

    it('rejects the key sent without a scheme', () => {
        assert.equal(isAuthorized(requestWith(API_KEY), API_KEY), false);
    });

    it('rejects an empty bearer token', () => {
        assert.equal(isAuthorized(requestWith('Bearer '), API_KEY), false);
        assert.equal(isAuthorized(requestWith('Bearer'), API_KEY), false);
    });

    it('rejects a token containing spaces', () => {
        assert.equal(isAuthorized(requestWith(`Bearer ${API_KEY} extra`), API_KEY), false);
    });
});

describe('requireApiKey', () => {
    const originalKey = process.env.API_KEY;

    afterEach(() => {
        if (originalKey === undefined) delete process.env.API_KEY;
        else process.env.API_KEY = originalKey;
    });

    it('returns the key from the environment', () => {
        process.env.API_KEY = 'from-env';

        assert.equal(requireApiKey(), 'from-env');
    });

    it('throws when the key is not set', () => {
        delete process.env.API_KEY;

        assert.throws(() => requireApiKey(), /API_KEY environment variable is required/);
    });

    it('throws when the key is empty', () => {
        process.env.API_KEY = '';

        assert.throws(() => requireApiKey(), /API_KEY environment variable is required/);
    });
});

describe('sendUnauthorized', () => {
    it('answers 401 with a Bearer challenge and a JSON message', () => {
        const res = createFakeResponse();

        sendUnauthorized(res);

        assert.equal(res.statusCode, 401);
        assert.equal(res.headers['WWW-Authenticate'], 'Bearer');
        assert.equal(res.headers['Content-Type'], 'application/json');
        assert.deepEqual(JSON.parse(res.body), { message: 'Unauthorized' });
    });
});
