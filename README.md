# EthioDev

EthioDev helps beginner and junior Ethiopian developers discover project opportunities, connect with collaborators, coordinate work in Collabspaces, and share completed projects.

## Features

- Discover and search collaboration opportunities and developer profiles.
- Publish opportunities, send collaboration requests, and invite developers.
- Chat privately or with a team in a Collabspace.
- Coordinate work using shared milestones and a taskboard.
- Save opportunities and share stable links to public posts.

## Documentation

- [Product requirements](docs/PRD.md)
- [Application flows](docs/APP_FLOW.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design and UX](docs/DESIGN.md)
- [Data schema](docs/SCHEMA.md)
- [API specification](docs/API.md)
- [Implementation tasks and project status](docs/TASKS.md)
- [Local development guide](docs/DEVELOPMENT.md)
- [AI agent instructions](AGENTS.md)

## Tech stack

- **Frontend:** React, JavaScript, Tailwind CSS v4, Vite
- **Backend:** Node.js, Express, REST API, WebSocket
- **Database / ORM:** PostgreSQL, Prisma
- **Authentication:** Email/password, Google OAuth, server-managed sessions
- **External services:** Google OAuth; planned hosting on Cloudflare Pages, Render, and Neon

## Requirements

- Node.js 24 or newer
- npm (included with Node.js)
- PostgreSQL
- Git

## Environment configuration

Copy `server/.env.example` to `server/.env`, then set the database connection. Google OAuth credentials are needed only when using Google sign-in. Keep real credentials in local or deployment secrets; never commit `server/.env`.

| Variable | Purpose | Required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `PORT` | Express server port; defaults to `3000` | No |
| `CLIENT_ORIGIN` | Allowed client origin; defaults to `http://localhost:5173` | No |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | For Google sign-in |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | For Google sign-in |
| `GOOGLE_CALLBACK_URL` | Registered OAuth callback; defaults to the local callback URL | No |
| `BREVO_API_KEY` | Server-side Brevo API key for verification and recovery email | For email signup and password recovery |
| `BREVO_SENDER_EMAIL` | Verified Brevo sender email address | For email signup and password recovery |
| `BREVO_SENDER_NAME` | Display name on verification and password recovery emails | No |

## Setup

1. Install client and server dependencies using the commands below.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` for your PostgreSQL instance.
3. Start PostgreSQL and apply the committed Prisma migrations.
4. Start the client and server in separate terminals.
5. For Google sign-in setup and additional local development details, follow the [development guide](docs/DEVELOPMENT.md).
6. Configure a Brevo sender and the `BREVO_*` values above for email verification and password recovery; reset links use `CLIENT_ORIGIN`.

## Common commands

Run these from the repository root in PowerShell. Use `npm` instead of `npm.cmd` in shells where the command is not blocked by script execution policy.

| Task | Command |
|---|---|
| Install client dependencies | `npm.cmd --prefix client install` |
| Install server dependencies | `npm.cmd --prefix server install` |
| Run client locally | `npm.cmd --prefix client run dev` |
| Run API locally | `npm.cmd --prefix server run dev` |
| Run server tests | `npm.cmd --prefix server test` |
| Lint client | `npm.cmd --prefix client run lint` |
| Build client for production | `npm.cmd --prefix client run build` |
| Run client browser smoke tests | `npm.cmd --prefix client run test:e2e` |
| Apply database migrations | `npm.cmd --prefix server run migrate:deploy` |

The client and API run in separate terminals. The server development command does not watch files; restart it manually after changing server code.

## Testing

Server tests use Node.js's built-in test runner. Client browser smoke tests use Playwright and Chromium. Install the browser once with `npm.cmd --prefix client exec playwright install chromium` before the first run. The client does not have a separate unit-test or type-check script.

## Deployment

The planned demo targets are Cloudflare Pages for the client, Render for the API, and Neon for PostgreSQL. The Pages Function in `client/functions/api/[[path]].js` forwards API and WebSocket requests to Render while keeping browser traffic on one origin. Configure `API_ORIGIN` in the Pages project to the HTTPS Render service origin. Configure Render `CLIENT_ORIGIN` to the exact Pages origin and `GOOGLE_CALLBACK_URL` to `<Pages origin>/api/auth/google/callback`; put `DATABASE_URL`, Google credentials, and Brevo credentials in Render environment secrets. For Render, install with `npm ci --include=dev` because Prisma CLI generates the runtime client and applies migrations. Apply database migrations with `npm run migrate:deploy` from the server service before releasing code that depends on them. The API health endpoint checks database connectivity. See [deployment architecture](docs/ARCHITECTURE.md#10-deployment-decision) for the origin and cookie arrangement. Provider configuration and live release verification are still required.

## Development workflow

Follow [AGENTS.md](AGENTS.md) for repository and coding-agent rules. Use [docs/TASKS.md](docs/TASKS.md) to select and track work, consult relevant specifications before implementation, and verify changes before marking tasks complete.

## Troubleshooting

- If PowerShell blocks the `npm` command, use `npm.cmd` as shown above.
- If the server does not reflect source changes, restart it manually; the development command has no file watcher.
- For database connection, migration, or Google OAuth callback setup, see the [development guide](docs/DEVELOPMENT.md).
