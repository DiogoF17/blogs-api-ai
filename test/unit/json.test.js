import { Readable } from 'node:stream';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readJson, sendJson } from '../../src/http/json.js';
import { createFakeResponse } from '../helpers/fakeResponse.js';

describe('sendJson', () => {
    it('writes the status code, a JSON content type and the serialized body', () => {
        const res = createFakeResponse();

        sendJson(res, 201, { ok: true });

        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.headers, { 'Content-Type': 'application/json' });
        assert.equal(res.body, '{"ok":true}');
    });

    it('adds extra headers next to the content type', () => {
        const res = createFakeResponse();

        sendJson(res, 401, { message: 'no' }, { 'X-Test': '1' });

        assert.deepEqual(res.headers, { 'Content-Type': 'application/json', 'X-Test': '1' });
    });
});

describe('readJson', () => {
    it('parses a body that arrives in several chunks', async () => {
        const req = Readable.from(['{"idea":', '"hello"}']);

        assert.deepEqual(await readJson(req), { idea: 'hello' });
    });

    it('parses a body that arrives as buffers', async () => {
        const req = Readable.from([Buffer.from('{"a":'), Buffer.from('1}')]);

        assert.deepEqual(await readJson(req), { a: 1 });
    });

    it('returns an empty object for an empty body', async () => {
        assert.deepEqual(await readJson(Readable.from([])), {});
    });

    it('rejects with a SyntaxError for invalid JSON', async () => {
        await assert.rejects(readJson(Readable.from(['{bad'])), SyntaxError);
    });
});
