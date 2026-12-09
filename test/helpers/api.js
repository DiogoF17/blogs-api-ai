import './testEnv.js';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { TEST_API_KEY } from './config.js';

const newRequest = () => request(createApp(TEST_API_KEY));
const withAuth = (test) => test.set('Authorization', `Bearer ${TEST_API_KEY}`);

export const unauthenticated = newRequest;

export const api = {
    get: (path) => withAuth(newRequest().get(path)),
    post: (path) => withAuth(newRequest().post(path)),
    patch: (path) => withAuth(newRequest().patch(path)),
    delete: (path) => withAuth(newRequest().delete(path)),
};
