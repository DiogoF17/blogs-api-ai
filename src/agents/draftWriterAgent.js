import { Agent } from '@mastra/core/agent';

const DEFAULT_MODEL = 'google/gemini-3.8-flash';

export const draftWriterAgent = new Agent({
    id: 'draft-writer',
    name: 'Draft Writer',
    instructions: [
        'You are a blog writer.',
        'Given an idea, write a complete blog post draft with a catchy title and well-structured content in Markdown.',
        'Write in the same language as the idea.',
    ].join(' '),
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
});
