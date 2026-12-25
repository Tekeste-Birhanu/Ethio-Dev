# Architecture

## 1. Overview

- **Application:** EthioDev, a collaboration platform for discovering project opportunities and working with other developers.
- **Status:** Draft
- **Architecture style:** JavaScript client and modular Express application in one repository; one deployable backend function.
- **Deployment target:** Cloudflare Pages for the React client, Neon Functions for the Express API and WebSocket endpoint, and Neon Postgres. This setup is for learning and portfolio demonstration; provider plan limits and availability are not production guarantees.
- **Key constraints:** The backend is custom-built with Express. Product UI uses Collabspace terminology. The API and WebSocket connection use the same Express application. File attachments are outside the current MVP scope, so no object-storage service is included.

## 2. Technology stack

| Area | Choice | Notes |
|---|---|---|
| Frontend | React, JavaScript, Tailwind CSS v4 | Located in `client/`; component styling uses Tailwind utilities in JSX, with shared controls and modal pieces in `src/components/ui.jsx`. `src/index.css` imports Tailwind and defines shared theme tokens and base styles. Deployed as a static site. |
| Backend | Node.js, Express, JavaScript | Located in `server/`; modular monolith with REST, real-time chat, and taskboard events on the same application. |
| API | REST over HTTP | JSON requests and responses for ordinary application operations. |
| Real-time | Neon Function WebSocket upgrade using `@neon/functions`; `ws` remains for local Node hosting | Used for live chat and taskboard updates. Changes are persisted in PostgreSQL before they are broadcast; Postgres `LISTEN`/`NOTIFY` distributes events across function instances. |
| Database / ORM | PostgreSQL, Prisma | PostgreSQL is the source of truth for application data. Prisma schema and migrations describe database changes. |
| Authentication | Password credentials, Google OAuth, email verification, password recovery, and server-managed sessions | Express supports email/username and password sign-in as well as Google OAuth. Password accounts must verify email before receiving a session; session restoration also rejects unverified accounts. Existing unverified sessions are revoked by migration. Both verified sign-in methods issue the same application session: an opaque session identifier in an HttpOnly cookie, with session records in PostgreSQL. A signed-in Google-only member can add a password using the current authenticated session. Store only secure password hashes, never plaintext passwords. |
| Hosting / deployment | Cloudflare Pages, Neon Functions, Neon Postgres | Pages serves the static client and proxies `/api/*` and WebSocket upgrades to the Neon Function so browser traffic and session cookies stay on the Pages origin. Pages deploys directly from GitHub `main`; GitHub Actions verifies and then applies migrations and deploys the Neon Function. |
| File storage | None for MVP | Chat supports text and links. Attachments and R2 are excluded. |
| Testing | Node.js built-in test runner, ESLint, Vite production build, and Playwright | Server tests use Node's `node:test`; client checks use ESLint and a production build, with browser smoke coverage in Playwright. There is no separate client unit-test or type-check script. |

## 3. System boundaries

```text
Browser
  |-- React static application (Cloudflare Pages)
  |      `-- /api requests and WebSocket upgrades
  |             `-- same-origin Pages Function proxy
  `-- Password sign-in or Google OAuth
                  |
                  v
       Neon Function (Express Fetch adapter)
                 |-- REST API
                 |-- WebSocket chat
                 |-- OAuth callback and sessions
                 `-- Prisma data access
                         |
                         v
                  PostgreSQL (Neon)
```

The React client is untrusted and does not connect directly to PostgreSQL. Express validates input, establishes identity, applies authorization and business rules, and persists changes through Prisma. Password authentication or Google OAuth establishes the external identity; EthioDev owns the member profile, session, roles, and product permissions.

## 4. Modules and responsibilities

These are logical backend modules inside one Express application, not separate services.

| Module | Responsibility | Boundary |
|---|---|---|
| Authentication and profiles | Password registration/sign-in/change, Google OAuth callback, session lifecycle, public profile data, profile completion | Store password hashes securely. Never expose authentication email in public profile responses. Email changes are out of MVP scope. |
| Discovery | Opportunity and developer browsing, search, and filters | Return only fields intended for public discovery. |
| Opportunities | Opportunity posts, comments, saves, sharing metadata, and lifecycle | Opportunity owner controls opportunity content and lifecycle. |
| Requests and invitations | Collaboration requests, chat requests, invitations, withdrawal, acceptance, and decline | Enforce duplicate and eligibility rules in trusted server logic and database constraints where applicable. |
| Collabspaces and membership | Space membership, admin roles, deletion, and member access | Every protected read and write checks current membership; owner/admin powers follow `PRD.md`. |
| Tasks and milestones | Milestones, tasks, assignments, due dates, and status changes | Enforce admin management rights and assignee status rights on the server. |
| Chat and notifications | Private/group messages, editing/deletion, unread counts, mute settings, and in-app notifications | Persist messages before reporting successful delivery; authorize access to each conversation. The product Chat destination lists private conversations only; group chat is accessed within its Collabspace. |

Modules may call shared domain/service logic and Prisma data access. Keep HTTP route handlers and WebSocket event handlers thin: parse input, authenticate, invoke the relevant operation, and map results/errors to transport responses. Avoid cross-module database writes that bypass the owning module's rules.

## 5. Repository structure

```text
client/                 React application
server/                 Express application
  prisma/               Prisma schema and versioned migrations
  src/
    modules/            Feature modules listed in Section 4
    middleware/         Authentication, validation, and error handling
    shared/             Configuration and small shared server utilities
docs/                   Product and technical documentation
```

This is an initial boundary proposal for the new application. Add folders when implementation needs them; keep the client and server independently runnable while sharing one repository.

### Repository conventions

- Keep application code in `client/` and `server/`, and project documentation in `docs/`.
- Use Prettier for formatting and ESLint for JavaScript code checks. Follow established JavaScript and React naming conventions.
- Work directly on `main` for M1, M9, and M10. For M2–M8, create one branch per milestone and merge its single milestone commit into `main`.

## 6. Key technical decisions

- **ADR-01 - Custom modular monolith:** Use one Express application for the API and chat connection. This supports the goal of learning backend implementation while avoiding microservice operations for the MVP.
- **ADR-02 - REST for application operations:** Use REST for profiles, discovery, opportunities, requests, Collabspaces, tasks, chat history, and notifications. Use WebSockets for live chat delivery and persisted taskboard updates to current Collabspace members.
- **ADR-03 - PostgreSQL with Prisma:** Use relational storage for connected product entities and permission-sensitive workflows. Keep schema changes in Prisma migrations; use database constraints and transactions for integrity-sensitive operations.
- **ADR-04 - Server-managed sessions for both sign-in methods:** Authenticate with email/username and password or Google OAuth, then create an EthioDev session stored in PostgreSQL. Password accounts must verify email first, and session restoration checks verification state. The migration revokes sessions issued to unverified accounts before this guard. Store only a hash of the opaque session ID in the database and put the ID in an HttpOnly, SameSite=Lax cookie; set Secure in production. Sessions expire seven days after creation, regardless of activity, and sign-out revokes the server-side record. Do not store session credentials in browser local storage. Accounts with a password credential can change it; accounts without one do not have an EthioDev password to change. Google OAuth uses the server-side authorization-code flow with state validation and PKCE; request only OpenID, email, and profile scopes.
- **ADR-05 - No attachment storage in MVP:** Do not add R2 or another file-storage service. Chat messages support text and links as specified in the product requirements.
- **ADR-06 - Portfolio deployment:** Use Cloudflare Pages, Neon Functions, and Neon Postgres for the initial public demo. Design for function eviction, reconnects, and provider usage limits; do not treat this setup as a production reliability commitment.
- **ADR-07 - Standalone Collabspaces:** Collabspaces are independent of opportunities. A signed-in member creates one from the Collabspaces page; the creator becomes Owner. Opportunity ownership grants no implicit space membership or control. Collaboration-request acceptance chooses a space the opportunity owner owns or administers; if they have none, they create one first and then accept the request into it.
- **ADR-08 - WebSocket delivery:** Use Neon Functions' WebSocket upgrade for deployed authenticated chat delivery and `ws` on the local Express HTTP server. Postgres `LISTEN`/`NOTIFY` distributes committed events and session revocations across function instances. REST remains the source of truth for conversation history and unread state; the server persists each message before broadcasting it. The browser reconnects and reconciles uncertain sends using a per-sender client message ID.
- **Verification:** GitHub Actions runs Node.js server tests, client ESLint, Vite build, and Playwright browser tests. Production deployment of Neon is gated on the verification job passing; Cloudflare Pages deploys independently from its GitHub integration.

## 7. Data and integration flow

Collabspaces are created independently from the Collabspaces page and have no required opportunity association. A collaboration-request decision adds the applicant to an existing space the opportunity owner owns or administers. If no such space exists, the owner creates one before accepting; creating the space leaves the request pending. Deleting an opportunity cancels its pending opportunity-related requests and invitations but does not change any Collabspace.

### REST operation

1. The browser sends an HTTPS request with the session cookie when signed in.
2. Express resolves the session and validates the request body, parameters, and query values.
3. The feature module checks permissions and product rules using trusted server-side data.
4. The module performs the required Prisma operations. Use a transaction when a single user action must update multiple related records atomically, such as accepting a request and creating a conversation or membership.
5. Express returns a JSON result or a consistent error response. The client updates its view from the response and may refresh affected data.

### Sign-in and session

For password sign-in, the browser submits credentials to the API over HTTPS; the API verifies the stored password hash. When no password hash exists, it verifies against a fixed dummy scrypt hash before returning the same generic credential error, reducing account-enumeration timing differences. Repeated failures trigger progressively longer cooldowns stored in PostgreSQL under SHA-256 identifier-plus-IP and IP keys; successful sign-in clears the applicable counters. Email/password signup stores a pending record and requires a six-digit email code before creating a User. Codes are HMAC-protected, expire after 10 minutes, allow five attempts, and use shared PostgreSQL-backed request limits. Username reservations are serialized with transaction advisory locks. Rejected code delivery restores the prior pending code and cooldown state when possible. A local server timer or Neon scheduled Function Trigger cleans expired pending records every 15 minutes. Password recovery responds identically for existing and unknown email addresses, rate-limits reset requests with shared PostgreSQL counters, stores only a hash of a random single-use token, and expires it after 30 minutes. Brevo delivers verification codes, reset links, and post-reset notices. A successful reset changes the password and revokes all sessions in one database transaction. For Google sign-in, the API handles the OAuth callback and finds or creates the EthioDev member after verifying Google's identity token and its verified-email claim. Password accounts receive no session until verified; restored sessions also require a verified email. The migration revokes sessions issued to existing unverified accounts. Protected REST operations and WebSocket connections resolve the same authenticated member and check current permissions. State-changing browser requests validate the Origin against `CLIENT_ORIGIN`; the same-origin Pages proxy keeps browser traffic and session cookies on the Pages origin. Passwords are never stored in plaintext; Brevo and OAuth credentials belong in deployment environment configuration, never in the client bundle or source control.

### Chat message

The client loads conversation history over REST. It then opens an authenticated WebSocket connection to Express. On each send, Express validates the message and checks current conversation access, persists the message, and then emits it to authorized connected participants. Session expiry, sign-out, and password reset close sockets for expired or revoked sessions so they cannot continue receiving private broadcasts. Unread counts and notification records derive from persisted messages and per-member read state; a live socket event alone is not the source of truth. Clients reconnect and reload missed history after a connection interruption.

### Taskboard update

Task creation and status changes use REST so Express can validate permissions and persist the change through Prisma. After persistence, Express broadcasts the updated task and milestone count to authorized current Collabspace members over WebSockets. Clients reconnect and reload taskboard state through REST after an interruption.

### Permission-sensitive team operation

Express identifies the member from the session, loads the relevant opportunity/Collabspace context, checks current role or membership, validates the requested change, and persists it. Removed or former members must fail authorization on subsequent requests and socket events even if they still have a stale client screen open.

## 8. Security

- **Authentication and authorization:** Authentication is shared by REST and WebSocket transports. Enforce all owner, admin, member, assignee, and public-access rules in Express. Hiding a client control is not authorization. Recheck membership for each protected operation; do not rely only on a connection-time role for long-lived sockets.
- **Validation and data integrity:** Treat all client input as untrusted. Validate at the HTTP and WebSocket boundaries. Use PostgreSQL uniqueness, foreign-key, and check constraints where they express durable invariants; use transactions for coupled updates. Keep field and entity definitions in `SCHEMA.md`.
- **Configuration and secrets:** Read environment-specific configuration from environment variables. Keep a safe `.env.example` in sync with the application. Use separate OAuth credentials and database credentials for local, preview, and production environments where practical.
- **Cookies and cross-origin requests:** The browser communicates with the API through the same-origin Cloudflare Pages Function proxy. Set the API's `CLIENT_ORIGIN` to the exact Pages custom-domain origin and configure Google OAuth's callback URL to the Pages origin under `/api/auth/google/callback`. The proxy forwards the browser Origin and Set-Cookie headers. The API keeps secure, HttpOnly, SameSite=Lax cookies and validates state-changing request origins.

## 9. Cross-cutting requirements

- **Errors and logging:** Return predictable errors without stack traces or secrets. Log operational context such as request ID and operation, but do not log passwords, password hashes, OAuth tokens, cookies, session IDs, message content, or private email unnecessarily. Expired pending signup records are removed by the local server timer or Neon scheduled Function Trigger every 15 minutes.
- **Migrations and recovery:** Commit versioned Prisma migrations. Apply migrations as a deliberate deployment step and keep a recovery/backup path for any database containing data that matters.
- **Real-time reliability:** Treat WebSocket delivery as interruptible. Persist messages and task changes before emitting, make clients reconnect, and reload missed chat or taskboard state through REST. Do not keep essential message, task, or membership state only in server memory.
- **No speculative infrastructure:** The MVP has no separate job queue, cache, microservices, or attachment service. Add these only when a requirement or measured need justifies them.

## 10. Deployment decision

- **Decision:** Use Cloudflare Pages for the client and same-origin proxy, Neon Functions for the API and chat WebSocket, and Neon Postgres for application data. Browser requests, OAuth callback handling, and session cookies use the Pages origin.
- **Configuration:** Set Pages `API_ORIGIN` to the HTTPS invocation origin of the Neon Function. Set the Function's `CLIENT_ORIGIN` to the exact Pages site origin and `GOOGLE_CALLBACK_URL` to `<Pages origin>/api/auth/google/callback`; register that callback with Google. Neon injects `DATABASE_URL` and `DATABASE_URL_UNPOOLED`; keep Google and Brevo credentials in Neon Function secrets.
- **Release flow:** A push to GitHub `main` triggers Cloudflare Pages directly and starts `.github/workflows/production.yml`. GitHub Actions verifies the application, then on a successful `main` push applies Prisma migrations to Neon Postgres and deploys the Neon Function. The Pages deployment is independent and may finish before or even when Actions verification fails.
- **GitHub access:** The Cloudflare GitHub App must be installed with access to `Tekeste-Birhanu/Ethio-Dev`. A push made before granting access is not automatically replayed; a later push is needed to trigger deployment.
- **Release gate:** Provider configuration and live verification are still required. Keep changes backward compatible across independently deployed Pages and Neon releases.
