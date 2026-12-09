import { paths } from './paths.js';
import { responses } from './responses.js';
import { schemas } from './schemas.js';

export const openApiSpec = {
    openapi: '3.0.3',
    info: {
        title: 'Blogs API AI',
        version: '1.0.0',
        description:
            'Turns an idea into a blog post draft with AI and lets you approve or reject it.\n\n' +
            'Every endpoint needs the API key as a Bearer token. Click **Authorize** and paste the key.',
    },
    security: [{ bearerAuth: [] }],
    tags: [
        { name: 'Posts', description: 'Create and read posts' },
        { name: 'Review', description: 'Approve or reject a post (once)' },
    ],
    paths,
    components: {
        securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', description: 'The API_KEY value' } },
        schemas,
        responses,
    },
};
