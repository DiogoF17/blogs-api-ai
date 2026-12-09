import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import SwaggerParser from '@apidevtools/swagger-parser';
import { routes } from '../../src/app.js';
import { openApiSpec } from '../../src/docs/openapi.js';
import { buildDraft } from '../../src/posts/draftService.js';

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function documentedOperations() {
    return Object.entries(openApiSpec.paths).flatMap(([path, item]) =>
        HTTP_METHODS.filter((method) => item[method]).map((method) => `${method.toUpperCase()} ${path}`),
    );
}

function implementedOperations() {
    return routes.map((route) => `${route.method} ${route.pattern.replace(/:(\w+)/g, '{$1}')}`);
}

describe('OpenAPI spec', () => {
    it('is a valid OpenAPI document', async () => {
        // validate() resolves references in place, so give it a copy
        await SwaggerParser.validate(structuredClone(openApiSpec));
    });

    it('documents exactly the routes the API implements', () => {
        assert.deepEqual(documentedOperations().toSorted(), implementedOperations().toSorted());
    });

    it('describes the same post fields that a draft has', () => {
        const documented = Object.keys(openApiSpec.components.schemas.Post.properties);

        const actual = Object.keys(buildDraft({ title: 't', content: 'c' }));

        assert.deepEqual(documented.toSorted(), actual.toSorted());
    });

    it('requires every documented field of a post', () => {
        const { required, properties } = openApiSpec.components.schemas.Post;

        assert.deepEqual(required.toSorted(), Object.keys(properties).toSorted());
    });

    it('protects every operation with the bearer API key', () => {
        assert.deepEqual(openApiSpec.security, [{ bearerAuth: [] }]);
        assert.equal(openApiSpec.components.securitySchemes.bearerAuth.scheme, 'bearer');
    });

    it('documents the 401 response on every operation', () => {
        for (const item of Object.values(openApiSpec.paths)) {
            for (const method of HTTP_METHODS.filter((name) => item[name])) {
                assert.ok(item[method].responses[401], `a ${method} operation has no 401 response`);
            }
        }
    });

    it('shows a fresh draft in the Post example, with no review dates', () => {
        const { example, properties } = openApiSpec.components.schemas.Post;

        assert.deepEqual(Object.keys(example).toSorted(), Object.keys(properties).toSorted());
        assert.equal(example.approved_at, null);
        assert.equal(example.rejected_at, null);
        assert.equal(example.published_at, null);
    });

    it('shows the dates each review action sets in its example', () => {
        const approved = openApiSpec.paths['/posts/{id}/approve'].patch.responses[200].content['application/json'];
        const rejected = openApiSpec.paths['/posts/{id}/reject'].patch.responses[200].content['application/json'];

        assert.ok(approved.example.approved_at && approved.example.published_at);
        assert.equal(approved.example.rejected_at, null);
        assert.ok(rejected.example.rejected_at);
        assert.equal(rejected.example.published_at, null);
    });
});
