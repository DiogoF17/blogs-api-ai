import './testEnv.js';
import { Client } from 'pg';
import { pool } from '../../src/db/pool.js';
import { runMigrations } from '../../src/db/migrations.js';
import { TEST_DATABASE_URL, databaseNameOf } from './config.js';

function adminUrl() {
    const url = new URL(TEST_DATABASE_URL);
    url.pathname = '/postgres';
    return url.toString();
}

async function connectAsAdmin() {
    const client = new Client({ connectionString: adminUrl() });
    try {
        await client.connect();
    } catch (cause) {
        const message = 'Could not connect to PostgreSQL for the tests. Is it running? Start it with "npm run db:up".';
        throw new Error(message, { cause });
    }
    return client;
}

async function databaseExists(client, name) {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    return rowCount > 0;
}

async function createDatabaseIfMissing() {
    const client = await connectAsAdmin();
    try {
        const name = databaseNameOf(TEST_DATABASE_URL);
        if (!(await databaseExists(client, name))) await client.query(`CREATE DATABASE "${name}"`);
    } finally {
        await client.end();
    }
}

export async function prepareDatabase() {
    await createDatabaseIfMissing();
    await runMigrations(pool);
}

export function resetPosts() {
    return pool.query('TRUNCATE TABLE posts');
}

export function closeDatabase() {
    return pool.end();
}
