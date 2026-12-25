# EthioDev

**Find teammates. Build something real.**

EthioDev helps developers in Ethiopia find people to build with. Discover project opportunities, meet other developers, and coordinate the work from the first idea to a finished project.

[Open the live demo](https://get-ethio.pages.dev) · [Report an issue](https://github.com/Tekeste-Birhanu/Ethio-Dev/issues) · [Production CI/CD](https://github.com/Tekeste-Birhanu/Ethio-Dev/actions/workflows/production.yml)

![Production CI/CD](https://github.com/Tekeste-Birhanu/Ethio-Dev/actions/workflows/production.yml/badge.svg?branch=main)

## What you can do

- **Find a project or teammate.** Browse and search public opportunities and developer profiles.
- **Bring a project to life.** Post an opportunity, save posts, and send or review collaboration requests.
- **Work together.** Chat privately or use a Collabspace for team chat, milestones, and a shared taskboard.
- **Share the result.** Mark an opportunity complete and add links to the project or demo.

## Built with

| Part | Technology |
| --- | --- |
| Web app | React, JavaScript, Tailwind CSS, Vite |
| API | Node.js, Express, REST, WebSocket |
| Data | PostgreSQL, Prisma |
| Sign-in | Email and password, Google OAuth, server-managed sessions |
| Hosting and data | Cloudflare Pages (web app), Neon Functions (API), Neon Postgres (database) |

## Run it locally

### Requirements

- Node.js 24 or newer
- npm
- PostgreSQL

### Setup

Clone the repo, then install the client and server dependencies from the project root:

```sh
git clone https://github.com/Tekeste-Birhanu/Ethio-Dev.git
cd Ethio-Dev
npm ci --prefix server
npm ci --prefix client
```

Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` to your PostgreSQL connection string. Google sign-in and email delivery need their provider settings; see the [development guide](docs/DEVELOPMENT.md). Keep real credentials in `.env` files or secret storage, never in commits.

Apply the database migrations:

```sh
npm --prefix server run migrate:deploy
```

Start the API and web app in separate terminals:

```sh
npm --prefix server run dev
```

```sh
npm --prefix client run dev
```

Open the client URL printed by Vite, usually `http://localhost:5173`. The API runs on `http://localhost:3000` by default. In PowerShell, use `npm.cmd` if the `npm` command is blocked by script execution policy.

## Checks

Run these from the project root:

```sh
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
npm --prefix client run test:e2e
```

The browser tests use Playwright and Chromium. Install Chromium once with `npm --prefix client exec playwright install chromium` if it is not already available.

## Deployment

Pushes to `main` start two independent deployment paths. Cloudflare Pages builds and deploys the client directly from GitHub. GitHub Actions runs the verification suite and, if it passes, applies Prisma migrations to Neon Postgres and deploys the API Function. The Pages app forwards `/api` and WebSocket traffic to that Function. The database is Neon Postgres; it is not a separate application deployment.

Production deployments need provider settings in Cloudflare, Neon, and the GitHub `production` environment. See the [operations guide](docs/OPERATIONS.md) for the deployment and recovery steps.

## Project notes

- [Architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Local development guide](docs/DEVELOPMENT.md)
- [Product requirements](docs/PRD.md)
