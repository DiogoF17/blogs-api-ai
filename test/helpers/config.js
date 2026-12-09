export const TEST_API_KEY = 'test-api-key';

const DEFAULT_TEST_DATABASE_URL = 'postgres://blogs:blogs@localhost:5432/blogs_api_test';

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL;

export function databaseNameOf(url) {
    return decodeURIComponent(new URL(url).pathname.slice(1));
}

export function assertTestDatabase(url) {
    const name = databaseNameOf(url);
    if (/^[a-z0-9_]*_test$/.test(name)) return;
    throw new Error(`Refusing to run tests against "${name}": the database name must end with "_test"`);
}
