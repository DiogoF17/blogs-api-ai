import { pool } from '../db/pool.js';

const POST_COLUMNS = 'id, title, content, created_at, approved_at, rejected_at, published_at';

export async function findAllPosts() {
    const { rows } = await pool.query(`SELECT ${POST_COLUMNS} FROM posts ORDER BY created_at DESC`);
    return rows;
}

export async function findPostById(id) {
    const { rows } = await pool.query(`SELECT ${POST_COLUMNS} FROM posts WHERE id = $1`, [id]);
    return rows[0] ?? null;
}

const PENDING_REVIEW = 'approved_at IS NULL AND rejected_at IS NULL AND published_at IS NULL';

async function markPendingPost(id, changes) {
    const { rows } = await pool.query(
        `UPDATE posts SET ${changes} WHERE id = $1 AND ${PENDING_REVIEW} RETURNING ${POST_COLUMNS}`,
        [id],
    );
    return rows[0] ?? null;
}

export function markPostApproved(id) {
    return markPendingPost(id, 'approved_at = now(), published_at = now(), rejected_at = null');
}

export function markPostRejected(id) {
    return markPendingPost(id, 'rejected_at = now(), approved_at = null, published_at = null');
}

export async function savePost(post) {
    const { rows } = await pool.query(
        `INSERT INTO posts (${POST_COLUMNS}) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${POST_COLUMNS}`,
        [post.id, post.title, post.content, post.created_at, post.approved_at, post.rejected_at, post.published_at],
    );
    return rows[0];
}
