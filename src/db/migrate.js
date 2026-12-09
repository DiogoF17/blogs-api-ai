import { pool } from './pool.js';
import { runMigrations } from './migrations.js';

try {
    const applied = await runMigrations(pool);
    applied.forEach((name) => console.log(`Applied ${name}`));
} finally {
    await pool.end();
}
