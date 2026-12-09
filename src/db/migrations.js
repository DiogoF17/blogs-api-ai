import { readdir, readFile } from 'node:fs/promises';

const MIGRATIONS_DIR = new URL('./migrations/', import.meta.url);

async function ensureMigrationsTable(client) {
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
}

async function findAppliedMigrations(client) {
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    return new Set(rows.map((row) => row.name));
}

async function findMigrationFiles() {
    const files = await readdir(MIGRATIONS_DIR);
    return files.filter((file) => file.endsWith('.sql')).toSorted();
}

async function applyMigration(client, name) {
    const sql = await readFile(new URL(name, MIGRATIONS_DIR), 'utf8');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
}

async function applyInTransaction(client, name) {
    await client.query('BEGIN');
    try {
        await applyMigration(client, name);
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    }
}

async function migrate(client) {
    await ensureMigrationsTable(client);
    const applied = await findAppliedMigrations(client);
    const pending = (await findMigrationFiles()).filter((name) => !applied.has(name));
    for (const name of pending) await applyInTransaction(client, name);
    return pending;
}

export async function runMigrations(pool) {
    const client = await pool.connect();
    try {
        return await migrate(client);
    } finally {
        client.release();
    }
}
