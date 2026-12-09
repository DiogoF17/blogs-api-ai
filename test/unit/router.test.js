import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRoute, findRoute } from '../../src/http/router.js';

const handler = () => {};
const otherHandler = () => {};
const request = (method, url) => ({ method, url });

describe('router', () => {
    it('matches a static path', () => {
        const routes = [createRoute('GET', '/posts', handler)];

        const match = findRoute(routes, request('GET', '/posts'));

        assert.equal(match.handler, handler);
        assert.deepEqual(match.params, {});
    });

    it('extracts a path parameter', () => {
        const routes = [createRoute('GET', '/posts/:id', handler)];

        const match = findRoute(routes, request('GET', '/posts/abc123'));

        assert.deepEqual(match.params, { id: 'abc123' });
    });

    it('extracts several path parameters', () => {
        const routes = [createRoute('GET', '/users/:userId/posts/:postId', handler)];

        const match = findRoute(routes, request('GET', '/users/7/posts/9'));

        assert.deepEqual(match.params, { userId: '7', postId: '9' });
    });

    it('matches a parameter followed by a static segment', () => {
        const routes = [createRoute('PATCH', '/posts/:id/approve', handler)];

        const match = findRoute(routes, request('PATCH', '/posts/abc/approve'));

        assert.deepEqual(match.params, { id: 'abc' });
    });

    it('ignores the query string', () => {
        const routes = [createRoute('GET', '/posts/:id', handler)];

        const match = findRoute(routes, request('GET', '/posts/abc?draft=true&x=1'));

        assert.deepEqual(match.params, { id: 'abc' });
    });

    it('does not match a different HTTP method', () => {
        const routes = [createRoute('GET', '/posts', handler)];

        assert.equal(findRoute(routes, request('POST', '/posts')), undefined);
    });

    it('does not match a different path', () => {
        const routes = [createRoute('GET', '/posts', handler)];

        assert.equal(findRoute(routes, request('GET', '/comments')), undefined);
    });

    it('does not let a parameter span several path segments', () => {
        const routes = [createRoute('GET', '/posts/:id', handler)];

        assert.equal(findRoute(routes, request('GET', '/posts/abc/extra')), undefined);
    });

    it('does not match an empty parameter', () => {
        const routes = [createRoute('GET', '/posts/:id', handler)];

        assert.equal(findRoute(routes, request('GET', '/posts/')), undefined);
    });

    it('does not match a longer path that only starts like the route', () => {
        const routes = [createRoute('GET', '/posts', handler)];

        assert.equal(findRoute(routes, request('GET', '/posts-archive')), undefined);
    });

    it('returns the first route that matches', () => {
        const routes = [createRoute('GET', '/posts/:id', otherHandler), createRoute('GET', '/posts/:slug', handler)];

        assert.equal(findRoute(routes, request('GET', '/posts/abc')).handler, otherHandler);
    });

    it('returns undefined when there are no routes', () => {
        assert.equal(findRoute([], request('GET', '/posts')), undefined);
    });
});
