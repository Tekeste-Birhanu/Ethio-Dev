# Release and operations runbook

## Release gate

The deployment target is Cloudflare Pages for the frontend and Neon Functions plus Neon Postgres for the API and database. A live release is not verified until the provider projects, production secrets, database migrations, OAuth callback, email sender, and smoke checks below are complete.

## Production configuration

Use the canonical HTTPS Pages origin for `CLIENT_ORIGIN` and the Google OAuth callback. Keep secrets in provider secret storage or an ignored local deployment environment file. Never commit credentials or include them in command arguments or logs.

| Service | Variable | Value |
|---|---|---|
| Cloudflare Pages | `API_ORIGIN` | HTTPS origin of the Neon Function, with no path, query, or fragment |
| Neon Function | `NODE_ENV` | `production` so session cookies include `Secure` |
| Neon Function | `CLIENT_ORIGIN` | Exact deployed Pages origin, including scheme and custom domain if used |
| Neon Function | `GOOGLE_CALLBACK_URL` | `<CLIENT_ORIGIN>/api/auth/google/callback`; register the exact URL with Google |
| Neon Function | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Production Google OAuth web client credentials |
| Neon Function | `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Production Brevo key and verified sender for signup verification and password recovery |
| Neon Function | `BREVO_SENDER_NAME` | Optional email display name; defaults to `EthioDev` |
| Neon Postgres | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Injected by Neon; the app uses pooled for Prisma and unpooled for `LISTEN`/`NOTIFY` |

`VITE_API_PROXY_TARGET` is only for local Vite development and is not a production Pages setting. Browser API and WebSocket traffic uses the Pages `/api` proxy, so the browser-facing origin remains the Pages origin.

## Automated deployment

There are two independent deployment paths from a push to `main`:

1. **Cloudflare Pages** receives the GitHub push and directly builds and deploys the client. It is not gated by GitHub Actions verification. The Cloudflare GitHub App must have access to `Tekeste-Birhanu/Ethio-Dev`.
2. **GitHub Actions** runs `.github/workflows/production.yml`. Its `verify` job runs server tests, client lint/build, and Playwright on pushes and pull requests. On a push to `main` only, the `deploy` job waits for `verify` to pass, then applies Prisma migrations to Neon Postgres and deploys the Neon Function.

Neon Postgres is the database used by the Function. It is not a separate app deployment. Configure a GitHub Environment named `production` and add these environment variables and secrets before the first production push:

| GitHub Environment variable | Value |
|---|---|
| `NEON_ORG_ID`, `NEON_PROJECT_ID` | IDs for the Neon organization and `ethio-dev` project |
| `CLIENT_ORIGIN` | Canonical Cloudflare Pages origin |
| `GOOGLE_CALLBACK_URL` | `<CLIENT_ORIGIN>/api/auth/google/callback` |
| `BREVO_SENDER_EMAIL` | Verified production sender |
| `BREVO_SENDER_NAME` | Optional email display name |

| GitHub Environment secret | Value |
|---|---|
| `NEON_API_KEY` | Neon API key with access to the production project |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Production Google OAuth credentials |
| `BREVO_API_KEY` | Production Brevo API key |

Connect the Pages project to this GitHub repository and grant the Cloudflare GitHub App access to `Ethio-Dev`. Set production branch `main`, root directory `client/`, build command `npm run build`, output directory `dist`, and production `API_ORIGIN` to the Neon Function HTTPS origin. Review migrations and confirm a recovery point before merging schema changes. The workflow migrates the database before deploying the API. Keep schema changes backward compatible with the frontend because Cloudflare can deploy before GitHub Actions finishes verification and Neon deployment.

## First deployment

1. Install the current Neon CLI with `npm install -g neon@latest`, sign in with `neon login`, and run `neon link` from `server/` to select the existing `ethio-dev` project and `production` branch.
2. From `server/`, run `neon env pull --file .env.production` to put Neon database connection strings in the ignored environment file. Add the required Function values listed above. Confirm `GOOGLE_CALLBACK_URL` is exactly `<CLIENT_ORIGIN>/api/auth/google/callback` and that the Brevo sender is verified.
3. From the repository root, generate the Prisma client before Neon bundles the function:

   ```powershell
   npm.cmd --prefix server run neon:prepare
   ```

4. Before deploying code that depends on the schema, apply the committed Prisma migrations from `server/` with the production Neon `DATABASE_URL` loaded from `.env.production`:

   ```powershell
   $env:DOTENV_CONFIG_PATH = ".env.production"
   try { npm.cmd run migrate:deploy } finally { Remove-Item Env:DOTENV_CONFIG_PATH }
   ```

5. From `server/`, deploy the Function declared in `neon.ts` and get its URL:

   ```powershell
   neon deploy --env .env.production
   neon functions get ethioapi
   ```

   Copy the Function invocation origin (scheme and host only) into Cloudflare Pages `API_ORIGIN`.
6. Connect Cloudflare Pages to the GitHub repository. Set project root to `client/`, build command to `npm run build`, output directory to `dist`, and production branch to `main`. Set `API_ORIGIN` in Pages to the Neon Function origin.
7. Push the reviewed release to `main`. Cloudflare Pages deploys the frontend directly; after verification passes, GitHub Actions migrates Neon Postgres and deploys the Neon Function. Wait for both provider deployments to finish and for `/api/health` through the Pages origin to return `200` with `{"status":"ok"}`.
8. Confirm Neon created the 15-minute pending-registration cleanup trigger declared in `neon.ts`, then complete the smoke checks below using designated test accounts.

## Update release procedure

1. Review the changes and verify that any schema change includes a committed Prisma migration. Review migration SQL and confirm a current Neon recovery point exists before changing production data.
2. Push the reviewed commit to `main`. Cloudflare Pages builds and deploys from its GitHub integration. GitHub Actions verifies the application; if that succeeds, its production job applies migrations and deploys the Neon Function.
3. Check the Cloudflare Pages deployment SHA and the GitHub Actions run for the same pushed revision. A failed verification blocks the Neon production job, but does not block Cloudflare's independent Pages deployment.
4. Verify the API health endpoint and complete the functional smoke checks.
5. If the release fails, redeploy the prior API and Pages versions when the schema remains compatible. Do not assume a code rollback reverses a database migration. Restore production data only through the approved Neon recovery process and account for writes made after the recovery point.
6. Record the released commit, migration names, health-check result, smoke-check result, and any recovery action in the release record used by the project.

### If Cloudflare deploys an older commit

Check that the Pages project uses `main` as its production branch and that the Cloudflare GitHub App has access to `Tekeste-Birhanu/Ethio-Dev`. Compare the commit SHA shown in Pages with the latest GitHub `main` SHA. Granting repository access after a push does not replay that earlier push event. Once access is fixed, push a new commit to `main` to trigger a fresh Pages deployment; if there are no code changes, an empty commit can trigger the event.

## Live smoke checks

- Open Discover while signed out and confirm public opportunities and developer browsing load.
- Register a designated test account, receive and verify the email code, sign out, and sign in again. Confirm optional profile setup can be completed or skipped.
- Sign in with Google and confirm the callback returns to the Pages origin. Confirm the session cookie is `Secure`, `HttpOnly`, and `SameSite=Lax` in browser developer tools.
- Create an opportunity, send a collaboration request from a second test account, review and accept it, then open the resulting chat or Collabspace.
- Send and receive a private message, reload the conversation, and confirm persisted history and unread state.
- In a Collabspace, use group chat and the taskboard, update a task, and confirm the change survives reload.
- Request a password reset for the designated test account and confirm the email flow succeeds without exposing account existence to an unauthenticated requester.
- Inspect Neon Function and Cloudflare logs for startup, proxy, database, OAuth, and email errors. Do not copy cookies, credentials, tokens, reset links, or private user content into the release record.

## Recovery notes

- `/api/health` returns `503` when the API cannot complete its PostgreSQL readiness query. Check Neon Function logs and Neon availability before retrying a migration or deployment.
- A Pages `502` response indicates the API proxy could not reach the configured Function origin. A Pages `503` response indicates `API_ORIGIN` is absent or invalid. Confirm it is an HTTPS origin only, with no path or query.
- OAuth failures usually require checking the exact Pages origin, callback URL, Google registration, and Neon Function credentials. Keep the session cookie same-origin through the Pages proxy.
- Email verification and reset failures require checking the Brevo API key, verified sender, and provider response logs. Keep secrets and message contents out of incident notes.
- Do not delete or rewrite an applied Prisma migration. Fix forward with a new migration, or use a reviewed database recovery plan when data restoration is required.

## Local verification commands

Run these from the repository root in PowerShell:

```powershell
npm.cmd --prefix server test
npm.cmd --prefix client run lint
npm.cmd --prefix client run build
npm.cmd --prefix client run test:e2e
```
