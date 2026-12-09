import { nanoid } from 'nanoid';
import { z } from 'zod';
import { draftWriterAgent } from '../agents/draftWriterAgent.js';
import { savePost } from './postsRepository.js';

const generatedDraftSchema = z.object({
    title: z.string(),
    content: z.string(),
});

async function generateDraft(idea) {
    const response = await draftWriterAgent.generate(idea, {
        structuredOutput: { schema: generatedDraftSchema },
    });
    return response.object;
}

export function buildDraft({ title, content }) {
    return {
        id: nanoid(),
        title,
        content,
        created_at: new Date().toISOString(),
        approved_at: null,
        rejected_at: null,
        published_at: null,
    };
}

export async function createDraft(idea) {
    const generated = await generateDraft(idea);
    return savePost(buildDraft(generated));
}
