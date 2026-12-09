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

export async function savePost(post) {
    const { rows } = await pool.query(
        `INSERT INTO posts (${POST_COLUMNS}) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${POST_COLUMNS}`,
        [post.id, post.title, post.content, post.created_at, post.approved_at, post.rejected_at, post.published_at],
    );
    return rows[0];
}
