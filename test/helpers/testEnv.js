// Import this module FIRST in any test that touches src/: the connection pool
// reads DATABASE_URL when it is created, so it must point at the test database by then.
import { TEST_API_KEY, TEST_DATABASE_URL, assertTestDatabase } from './config.js';

assertTestDatabase(TEST_DATABASE_URL);

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.API_KEY = TEST_API_KEY;
// Never let a test reach the real AI provider with a real key.
process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'not-a-real-key';
