# blogs-api-ai

A small HTTP API that turns an idea into a blog post draft using AI, and lets you review it (approve or reject).

- **Runtime:** Node.js 26, plain ES modules, native `node:http` server (no web framework)
- **AI:** a [Mastra](https://mastra.ai) agent running Google Gemini Flash writes the drafts
- **Database:** PostgreSQL, accessed with [node-postgres](https://node-postgres.com) (`pg`)
- **Auth:** every request needs an API key sent as a Bearer token

## Table of contents

1. [How it works](#how-it-works)
2. [API reference](#api-reference)
3. [Environment variables](#environment-variables)
4. [Running locally](#running-locally)
5. [Running with Docker](#running-with-docker)
6. [Project structure](#project-structure)
7. [Testing](#testing)
8. [Development tools](#development-tools)

## How it works

1. You send an idea to `POST /posts/draft`.
2. The Mastra agent (Gemini Flash) writes a `title` and `content` (Markdown), in the same language as the idea.
3. The draft is saved in PostgreSQL and returned. It starts with `approved_at`, `rejected_at` and `published_at` all `null`.
4. A reviewer approves or rejects it. A post can be reviewed **only once**.

## API reference

All endpoints require the header `Authorization: Bearer <API_KEY>`. Requests with a missing or wrong key get `401`, including requests to routes that don't exist. Bodies and responses are JSON. The only exceptions are the [documentation routes](#interactive-documentation-swagger), which are open so a browser can load them.

| Method  | Path                 | Description                                 |
| ------- | -------------------- | ------------------------------------------- |
| `GET`   | `/posts`             | List all posts, newest first                |
| `GET`   | `/posts/:id`         | Get one post                                |
| `POST`  | `/posts/draft`       | Generate and save a draft from an idea      |
| `PATCH` | `/posts/:id/approve` | Approve a post and set `published_at`       |
| `PATCH` | `/posts/:id/reject`  | Reject a post (does not set `published_at`) |

### The post object

```json
{
  "id": "V1StGXR8_Z5jdHi6B-myT",
  "title": "Why TypeScript helps teams",
  "content": "# Why TypeScript helps teams\n...",
  "created_at": "2026-12-09T15:00:22.641Z",
  "approved_at": null,
  "rejected_at": null,
  "published_at": null
}
```

`id` is a 21-character [nanoid](https://github.com/ai/nanoid). Dates are ISO 8601 strings in UTC.

### `POST /posts/draft`

Request body:

```json
{ "idea": "Why TypeScript helps teams" }
```

| Status | Meaning                                                                    |
| ------ | -------------------------------------------------------------------------- |
| `201`  | Draft created, returns the post                                            |
| `400`  | `idea` is missing, empty or not a string, or the body is invalid JSON      |
| `401`  | Missing or invalid API key                                                 |
| `500`  | Unexpected error, for example the AI provider is unavailable or overloaded |

### `PATCH /posts/:id/approve` and `/posts/:id/reject`

No body is needed.

| Status | Meaning                                              |
| ------ | ---------------------------------------------------- |
| `200`  | Post updated, returns the post                       |
| `401`  | Missing or invalid API key                           |
| `404`  | No post with that id                                 |
| `409`  | The post was already approved, rejected or published |

Approving sets `approved_at` and `published_at` to the same time. Rejecting sets only `rejected_at`.

### Example

```bash
curl -X POST http://localhost:8080/posts/draft \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"idea": "Why TypeScript helps teams"}'
```

### Interactive documentation (Swagger)

The API documents itself with [OpenAPI 3](https://spec.openapis.org/oas/v3.0.3) and [Swagger UI](https://swagger.io/tools/swagger-ui/). With the API running, open:

| URL             | What it is                                                               |
| --------------- | ------------------------------------------------------------------------ |
| `/docs`         | Swagger UI: read every endpoint and try them from the browser            |
| `/openapi.json` | The raw OpenAPI document, for Postman, code generators and similar tools |

For example `http://localhost:8080/docs`. To call the protected endpoints from the page, click **Authorize**, paste your `API_KEY`, then use **Try it out** on any endpoint. The key stays in the page and is not saved.

These two routes (and the Swagger UI files under `/docs/assets/`) are the **only ones that don't need the API key**. They contain no data, only the description of the API. The Swagger UI files ship with the app (no internet connection or CDN needed).

The document lives in `src/docs/`. Tests check that it is valid OpenAPI and that it lists exactly the routes the API implements, so it fails if you add a route and forget to document it.

## Environment variables

| Variable                       | Required   | Default (local / Docker)                                  | Description                                                                             |
| ------------------------------ | ---------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `API_KEY`                      | Yes        | none                                                      | Secret clients must send as a Bearer token. The server **refuses to start** without it. |
| `DATABASE_URL`                 | Yes        | `postgres://blogs:blogs@localhost:5432/blogs_api` locally | PostgreSQL connection string.                                                           |
| `GOOGLE_GENERATIVE_AI_API_KEY` | For drafts | none                                                      | Google AI (Gemini) key. Only `POST /posts/draft` needs it.                              |
| `GEMINI_MODEL`                 | No         | `google/gemini-3.8-flash`                                 | Model used by the agent.                                                                |
| `API_HOST`                     | No         | `localhost` locally, `0.0.0.0` in Docker                  | Address the server listens on.                                                          |
| `API_PORT`                     | No         | `8080`                                                    | Port the server listens on.                                                             |
| `API_PROTOCOL`                 | No         | `http`                                                    | Only used in the startup log message.                                                   |

Generate a strong API key with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit real keys. `.env.*` files are git-ignored (only `.env.example` is tracked).

## Running locally

Requirements: Node.js 26 (`nvm use` reads `.nvmrc`) and Docker (only for the local database).

```bash
npm install
npm run env:setup      # copies .env.example to .env.local
```

> `env:setup` **overwrites** an existing `.env.local`. Only run it the first time.

Edit `.env.local` and set `API_KEY` and `GOOGLE_GENERATIVE_AI_API_KEY`. Then start the database, create the tables and start the API:

```bash
npm run db:up          # starts PostgreSQL 17 in Docker (docker-compose.yml)
npm run db:migrate     # creates the tables
npm run dev            # starts the API with auto-reload on http://localhost:8080
```

`npm run local:setup` runs `env:setup`, `db:up` and `db:migrate` in one go (you still need to fill in the keys afterwards).

The compose database is for local development only: user, password and database are all `blogs` / `blogs` / `blogs_api`.

### Scripts

| Script                            | What it does                                              |
| --------------------------------- | --------------------------------------------------------- |
| `npm run dev`                     | Run the API with `.env.local` and auto-reload             |
| `npm run db:up`                   | Start the local PostgreSQL container                      |
| `npm run db:migrate`              | Apply pending SQL migrations                              |
| `npm run lint` / `lint:fix`       | Check / fix code with oxlint                              |
| `npm run format` / `format:check` | Format / check formatting with oxfmt                      |
| `npm test`                        | Run all tests (needs PostgreSQL, see [Testing](#testing)) |
| `npm run test:unit`               | Run only the unit tests (no database needed)              |
| `npm run test:integration`        | Run the integration tests (PostgreSQL)                    |
| `npm run test:e2e`                | Run the end-to-end tests (PostgreSQL)                     |

## Running with Docker

The [Dockerfile](Dockerfile) builds a small production image (Node 26 on Alpine). It contains only production dependencies and the `src` folder, runs as the unprivileged `node` user, and **contains no secrets**: everything is passed at runtime.

### 1. Build the image

```bash
docker build -t blogs-api-ai .
```

### 2. Create an environment file

Create a file named `.env.docker` (it is git-ignored by `.env.*`):

```dotenv
API_KEY=<a long random secret>
DATABASE_URL=postgres://blogs:blogs@postgres:5432/blogs_api
GOOGLE_GENERATIVE_AI_API_KEY=<your Google AI key>
GEMINI_MODEL=google/gemini-3.8-flash
```

> **Do not reuse `.env.local`.** It sets `API_HOST=localhost`, which makes the server unreachable from outside the container, and its `DATABASE_URL` points to `localhost`, which inside a container means the container itself. The image already defaults to `API_HOST=0.0.0.0` and `API_PORT=8080`, so leave those out.

### 3. Connect the container to the database

Inside a container, `localhost` is the container itself, not your machine. The database host in `DATABASE_URL` depends on where PostgreSQL runs.

| Where PostgreSQL runs                                 | Host to use in `DATABASE_URL`         | Extra `docker run` flag                                           |
| ----------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------- |
| The compose database from this repo (`npm run db:up`) | `postgres` (the compose service name) | `--network blogs-api-ai_default`                                  |
| Directly on your machine (outside Docker)             | `host.docker.internal`                | On Linux also add `--add-host=host.docker.internal:host-gateway`  |
| A managed or remote database (production)             | The provider's hostname               | None. Add `?sslmode=require` to the URL if the provider needs TLS |

**Using the compose database.** Containers on the same Docker network reach each other by service name. Compose creates a network called `<folder name>_default`, which is `blogs-api-ai_default` when the project folder is named `blogs-api-ai`. Check the exact name with:

```bash
docker network ls
```

Start the database first (`npm run db:up`), then use that network name in the commands below.

### 4. Create the tables (once per database)

The image does not migrate the database by itself. Run the migrations as a one-off container:

```bash
docker run --rm --network blogs-api-ai_default --env-file .env.docker blogs-api-ai node src/db/migrate.js
```

Migrations are tracked, so running this again only applies new ones.

### 5. Run the API

```bash
docker run -d --name blogs-api --init --restart unless-stopped --network blogs-api-ai_default -p 8080:8080 --env-file .env.docker blogs-api-ai
```

| Flag                       | Why                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `-d`                       | Run in the background                                                                    |
| `--init`                   | Lets `docker stop` shut the app down immediately (Node ignores the stop signal as PID 1) |
| `--restart unless-stopped` | Restart the container after crashes or a reboot                                          |
| `--network ...`            | Join the database's network (skip when the database is not in Docker)                    |
| `-p 8080:8080`             | Publish container port 8080 on host port 8080                                            |
| `--env-file .env.docker`   | Pass the environment variables                                                           |

Check that it works:

```bash
docker logs blogs-api
curl -i http://localhost:8080/posts -H "Authorization: Bearer <your API_KEY>"
```

A `200` with `{"posts":[]}` means the API and the database are working. A `401` without the header is also expected.

Useful commands: `docker logs -f blogs-api` (follow logs), `docker stop blogs-api`, `docker rm blogs-api`.

### Networking notes

- **Port mapping:** `-p HOST:CONTAINER`. Use `-p 127.0.0.1:8080:8080` to accept connections only from the same machine, for example when a reverse proxy runs next to the container.
- **Use HTTPS in production.** The API key travels in the `Authorization` header, so put the API behind a reverse proxy or load balancer that terminates TLS. Never expose it over plain HTTP to the internet.
- **Keep the database private.** In production, do not publish port 5432 to the internet. Let only the API reach it (same private network, VPC or firewall rules).
- **Don't use the compose database in production.** Its password is a throwaway local value.

### Troubleshooting

| Symptom                                                         | Likely cause and fix                                                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Container exits with `API_KEY environment variable is required` | `API_KEY` is missing or empty in `.env.docker`.                                                                     |
| `ECONNREFUSED ... :5432` in the logs                            | `DATABASE_URL` uses `localhost`, the database is not running, or the container is not on the database's network.    |
| `getaddrinfo ENOTFOUND postgres`                                | The container is not on the compose network (`--network`), or the network name is wrong.                            |
| `curl` to `localhost:8080` fails or resets                      | `API_HOST` was overridden (for example by `.env.local`). It must be `0.0.0.0` in a container.                       |
| `401 Unauthorized`                                              | Missing or wrong `Authorization: Bearer <API_KEY>` header.                                                          |
| `500` on `POST /posts/draft`                                    | Check `docker logs`. Usually a missing or invalid `GOOGLE_GENERATIVE_AI_API_KEY`, or the AI provider is overloaded. |

## Project structure

```
src/
  index.js                    Starts the server (reads API_KEY, listens on API_HOST:API_PORT)
  app.js                      createApp(apiKey): route table and request pipeline, without listening
  http/
    auth.js                   Bearer token check (constant-time comparison)
    json.js                   JSON response and request body helpers
    router.js                 Path matching with :params
  docs/
    openapi.js                The OpenAPI document, assembled from the three files below
    schemas.js                Data shapes (post, draft request, error message)
    responses.js              Reusable error responses (401, 404, 409, 500)
    paths.js                  The endpoints
    docsController.js         Serves /docs (Swagger UI), /docs/assets/* and /openapi.json
  posts/
    postsController.js        HTTP handlers for the posts endpoints
    postsRepository.js        SQL queries (the only place that touches the posts table)
    draftService.js           Builds a draft from the AI output and saves it
  agents/
    draftWriterAgent.js       The Mastra agent (Gemini Flash)
  db/
    pool.js                   PostgreSQL connection pool (DATABASE_URL)
    migrations.js             runMigrations(pool): applies pending migrations
    migrate.js                Command line entry point for the migrations
    migrations/               Numbered .sql files
test/
  unit/                       Pure logic, no database or network
  integration/                Repository, service and migrations against PostgreSQL
  e2e/                        Full HTTP requests with supertest
  helpers/                    Test database setup, AI stub, fixtures
Dockerfile                    Production image
docker-compose.yml            Local PostgreSQL only
```

### Database

One table, `posts`, created by `src/db/migrations/001_create_posts.sql`:

| Column         | Type          | Notes                     |
| -------------- | ------------- | ------------------------- |
| `id`           | `VARCHAR(21)` | Primary key (nanoid)      |
| `title`        | `TEXT`        | Required                  |
| `content`      | `TEXT`        | Required, Markdown        |
| `created_at`   | `TIMESTAMPTZ` | Required, defaults to now |
| `approved_at`  | `TIMESTAMPTZ` | `NULL` until approved     |
| `rejected_at`  | `TIMESTAMPTZ` | `NULL` until rejected     |
| `published_at` | `TIMESTAMPTZ` | `NULL` until approved     |

To add a schema change, create the next numbered file in `src/db/migrations/` (for example `002_add_something.sql`) and run `npm run db:migrate`. Applied migrations are recorded in the `schema_migrations` table and never run twice.

## Testing

Tests use Node's built-in test runner (`node --test`) and [supertest](https://github.com/forwardemail/supertest) for the HTTP requests. There are three kinds:

| Kind        | Folder             | What it checks                                                                           | Needs PostgreSQL             |
| ----------- | ------------------ | ---------------------------------------------------------------------------------------- | ---------------------------- |
| Unit        | `test/unit`        | Small pieces in isolation: router, auth, JSON helpers, draft building, OpenAPI spec      | No                           |
| Integration | `test/integration` | Real SQL: the posts repository, the migrations, saving a draft                           | Yes                          |
| End-to-end  | `test/e2e`         | The whole API over HTTP: authentication, docs, every endpoint, status codes, error cases | Yes (auth and docs tests no) |

```bash
npm run test:unit          # fast, no database
npm run db:up              # start PostgreSQL first for the next ones
npm test                   # everything
npm run test:integration
npm run test:e2e
```

How the tests stay safe and repeatable:

- **A separate database.** Tests never use your development data. They use `blogs_api_test` on the same PostgreSQL server (`postgres://blogs:blogs@localhost:5432/blogs_api_test` by default; set `TEST_DATABASE_URL` to change it). It is **created and migrated automatically** the first time you run the tests.
- **A safety guard.** Tests empty the `posts` table between cases, so they refuse to run if the database name does not end with `_test`.
- **The AI is never called.** The Gemini agent is replaced by a stub, so tests are free, fast, work offline and need no `GOOGLE_GENERATIVE_AI_API_KEY`.
- **One file at a time.** Database tests run with `--test-concurrency=1` because the files share one database.

Run a single file with `node --test test/unit/router.test.js`.

## Development tools

| Tool                                                      | Purpose                                                              |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| [oxlint](https://oxc.rs) / oxfmt                          | Linter and formatter (`.oxlintrc.json`, `.oxfmtrc.json`)             |
| `.nvmrc` + `engines`                                      | Pins Node 26                                                         |
| [lefthook](https://github.com/evilmartians/lefthook)      | Git hooks, installed automatically by `npm install`                  |
| [lint-staged](https://github.com/lint-staged/lint-staged) | On commit, lints and formats only the staged files                   |
| [commitlint](https://commitlint.js.org)                   | Enforces [Conventional Commits](https://www.conventionalcommits.org) |

Commit messages must follow Conventional Commits, for example `feat: add posts endpoint` or `fix: return 404 for unknown posts`. Files use LF line endings (`.gitattributes`).
