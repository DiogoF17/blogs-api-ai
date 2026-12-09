import { createApp } from './app.js';
import { requireApiKey } from './http/auth.js';

const app = createApp(requireApiKey());

app.listen(process.env.API_PORT, process.env.API_HOST, () => {
    console.log(`Server listening on ${process.env.API_PROTOCOL}://${process.env.API_HOST}:${process.env.API_PORT}`);
});
