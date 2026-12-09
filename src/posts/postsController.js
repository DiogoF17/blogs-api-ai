import { sendJson, readJson } from '../http/json.js';
import { findAllPosts, findPostById, markPostApproved, markPostRejected } from './postsRepository.js';
import { createDraft } from './draftService.js';

function isValidIdea(idea) {
    return typeof idea === 'string' && idea.trim().length > 0;
}

export async function listPosts(req, res) {
    sendJson(res, 200, { posts: await findAllPosts() });
}

export async function getPost(req, res, { id }) {
    const post = await findPostById(id);
    if (!post) return sendJson(res, 404, { message: 'Post not found' });
    sendJson(res, 200, post);
}

async function respondToFailedReview(res, id) {
    if (!(await findPostById(id))) return sendJson(res, 404, { message: 'Post not found' });
    sendJson(res, 409, { message: 'Post has already been approved, rejectd or published' });
}

async function reviewPost(res, id, review) {
    const post = await review(id);
    if (!post) return respondToFailedReview(res, id);
    sendJson(res, 200, post);
}

export function approvePost(req, res, { id }) {
    return reviewPost(res, id, markPostApproved);
}

export function rejectPost(req, res, { id }) {
    return reviewPost(res, id, markPostRejected);
}

export async function createPostDraft(req, res) {
    const { idea } = await readJson(req);
    if (!isValidIdea(idea)) return sendJson(res, 400, { message: '"idea" must be a non-empty string' });
    sendJson(res, 201, await createDraft(idea.trim()));
}
