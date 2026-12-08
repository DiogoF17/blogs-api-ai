import { sendJson, readJson } from '../http/json.js';
import { findAllPosts } from './postsRepository.js';
import { createDraft } from './draftService.js';

function isValidIdea(idea) {
    return typeof idea === 'string' && idea.trim().length > 0;
}

export async function listPosts(req, res) {
    sendJson(res, 200, { posts: await findAllPosts() });
}

export async function createPostDraft(req, res) {
    const { idea } = await readJson(req);
    if (!isValidIdea(idea)) return sendJson(res, 400, { message: '"idea" must be a non-empty string' });
    sendJson(res, 201, await createDraft(idea.trim()));
}
