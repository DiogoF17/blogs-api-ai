import { createHash, timingSafeEqual } from 'node:crypto';
import { sendJson } from './json.js';

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

export function requireApiKey() {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error('API_KEY environment variable is required');
    return apiKey;
}

function extractBearerToken({ headers }) {
    return BEARER_PATTERN.exec(headers.authorization ?? '')?.[1] ?? null;
}

function digest(value) {
    return createHash('sha256').update(value).digest();
}

function isSameSecret(received, expected) {
    return timingSafeEqual(digest(received), digest(expected));
}

export function isAuthorized(req, apiKey) {
    const token = extractBearerToken(req);
    return token !== null && isSameSecret(token, apiKey);
}

export function sendUnauthorized(res) {
    sendJson(res, 401, { message: 'Unauthorized' }, { 'WWW-Authenticate': 'Bearer' });
}
