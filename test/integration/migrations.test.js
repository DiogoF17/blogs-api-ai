import '../helpers/testEnv.js';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../../src/db/pool.js';
import { runMigrations } from '../../src/db/migrations.js';
import { closeDatabase, prepareDatabase } from '../helpers/database.js';

const EXPECTED_NULLABLE = {
    id: 'NO',
    title: 'NO',
    content: 'NO',
    created_at: 'NO',
    approved_at: 'YES',
    rejected_at: 'YES',
    published_at: 'YES',
};

async function readPostsColumns() {
    const { rows } = await pool.query(
        `SELECT column_name, is_nullable FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'posts'`,
    );
    return Object.fromEntries(rows.map((row) => [row.column_name, row.is_nullable]));
}

describe('migrations (PostgreSQL)', () => {
    before(prepareDatabase);
    after(closeDatabase);

    it('records the applied migrations exactly once', async () => {
        const { rows } = await pool.query('SELECT name FROM schema_migrations ORDER BY name');

        assert.deepEqual(
            rows.map((row) => row.name),
            ['001_create_posts.sql'],
        );
    });

    it('applies nothing when run again', async () => {
        assert.deepEqual(await runMigrations(pool), []);
    });

    it('creates the posts table with the expected columns', async () => {
        assert.deepEqual(await readPostsColumns(), EXPECTED_NULLABLE);
    });

    it('uses id as the primary key', async () => {
        const { rows } = await pool.query(
            `SELECT a.attname AS name
             FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
             WHERE i.indrelid = 'posts'::regclass AND i.indisprimary`,
        );

        assert.deepEqual(rows, [{ name: 'id' }]);
    });
});
