# Local development

## Requirements

- Node.js 24 or newer
- npm (included with Node.js)
- Git

## Install dependencies

From the repository root, run:

```powershell
npm.cmd --prefix client install
npm.cmd --prefix server install
```

## Configure the server

If `server/.env` does not exist, copy the example:

```powershell
Copy-Item server/.env.example server/.env
```

Set `DATABASE_URL` in `server/.env` to your local PostgreSQL connection. Replace the password placeholder and keep the real credentials private. URL-encode special characters in the password. `PORT` defaults to `3000` and `CLIENT_ORIGIN` defaults to `http://localhost:5173`. The Vite API proxy defaults to `http://localhost:3000`; if `PORT` is different, copy `client/.env.example` to `client/.env.local` and set `VITE_API_PROXY_TARGET` to the same server URL.

Before starting the server for the first time, and after pulling changes that add migrations, apply the committed database migrations from the repository root:

```powershell
npm.cmd --prefix server run migrate:deploy
```

For Google sign-in, create a **Web application** OAuth client. Add `http://localhost:3000/api/auth/google/callback` as an authorized redirect URI. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` in `server/.env`; the callback URL must exactly match the URI in Google Cloud Console. If the consent screen is in testing mode, add your Google account as a test user. Keep the downloaded client-secret JSON outside the repository. Do not commit `server/.env` or put secrets in `.env.example`.

For password recovery, configure a verified sender in Brevo, then set `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, and optionally `BREVO_SENDER_NAME` in `server/.env`. Reset links are built from `CLIENT_ORIGIN`, so set it to the client URL users open. Keep the API key server-side and out of source control. Password reset requests return the same confirmation for registered and unregistered email addresses; links expire after 30 minutes and can be used once. PostgreSQL stores hashed throttle keys and shares request limits across API instances. Apply the new Prisma migration before using password recovery.

## Run locally

Open two PowerShell terminals at the repository root.

In the first terminal, start the client:

```powershell
npm.cmd --prefix client run dev
```

In the second terminal, start the server:

```powershell
npm.cmd --prefix server run dev
```

The server dev command runs without a file watcher. Restart it manually after changing server source files; Prisma client generation will not trigger a competing server restart.

Vite prints the client URL, normally `http://localhost:5173`. The server listens on `http://localhost:3000`; its `/api/health` endpoint returns `503` when PostgreSQL cannot answer a readiness query.

## Deploy the demo

For routine production releases after initial setup, push the reviewed commit to `main`: Cloudflare Pages deploys the client directly from GitHub, and GitHub Actions deploys the Neon Function after verification passes, applying Prisma migrations first. See [the release and operations runbook](OPERATIONS.md). The manual Neon steps below are for initial provisioning or recovery.

For Cloudflare Pages, use `client/` as the project root, `npm ci` as the install command, `npm run build` as the build command, and `dist` as the output directory. Set Pages `API_ORIGIN` to the HTTPS origin of the deployed Neon Function, with no API path. `client/functions/api/[[path]].js` forwards `/api` requests and WebSocket upgrades to that origin.

The API and WebSocket endpoint run as a Neon Function declared in `server/neon.ts`. Link the `server/` directory to the intended Neon project and branch. Run `neon env pull --file .env.production` from `server/`, then add the required `CLIENT_ORIGIN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `BREVO_API_KEY`, and `BREVO_SENDER_EMAIL` values to that ignored file. Run `npm.cmd run neon:prepare` from `server/` and deploy with `neon deploy --env .env.production`. Neon supplies `DATABASE_URL` and `DATABASE_URL_UNPOOLED` at runtime. Set `CLIENT_ORIGIN` to the exact Pages origin and `GOOGLE_CALLBACK_URL` to `<CLIENT_ORIGIN>/api/auth/google/callback`; register that exact URL in Google Cloud Console. To apply schema migrations using the production `DATABASE_URL` from `.env.production`, set `DOTENV_CONFIG_PATH=.env.production` for `npm.cmd run migrate:deploy`, then clear that variable. Check `/api/health` through the Pages origin; it returns success only when Postgres is reachable.

Use `npm.cmd` in PowerShell if the `npm` command is blocked by the local script execution policy. See [the release and operations runbook](OPERATIONS.md) for production variables, migrations, smoke checks, and recovery steps.
