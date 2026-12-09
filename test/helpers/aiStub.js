import { mock } from 'node:test';
import { draftWriterAgent } from '../../src/agents/draftWriterAgent.js';

const DEFAULT_DRAFT = { title: 'Stubbed title', content: 'Stubbed content' };

export function stubDraftWriter(draft = DEFAULT_DRAFT) {
    return mock.method(draftWriterAgent, 'generate', async () => ({ object: draft }));
}

export function stubDraftWriterFailure(error = new Error('AI provider unavailable')) {
    return mock.method(draftWriterAgent, 'generate', async () => {
        throw error;
    });
}
