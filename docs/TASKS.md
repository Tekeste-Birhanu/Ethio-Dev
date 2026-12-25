# Implementation Tasks

## How to use this plan

- Group related tasks under milestone headings. Use milestones for meaningful project phases or outcomes; omit them when they do not help organize the work.
- Give each task a stable ID and concise title.
- Put actionable steps and completion checks in each task's checklist. Mark an item `[x]` only after it is complete and verified where applicable; a task is complete when all its checklist items are checked.
- Implement tasks in dependency order, not simply top to bottom when dependencies differ. Note dependencies only when they help explain ordering.
- Before coding, review relevant requirements and design documents under `docs/`, along with applicable repository instructions.
- If implementation changes a requirement, data model, architecture decision, or other documented behavior, update the relevant source document.

## M1 — Foundation and product definition

**Outcome:** Establish the project foundation and turn approved product and technical decisions into a clear implementation starting point.

### 1.1 — Review and align product requirements

- [x] Check the approved PRD against the agreed product scope.
- [x] Resolve known terminology or flow conflicts.

### 1.2 — Define the application flow

- [x] Document the main routes, navigation, and user journeys.

### 1.3 — Choose the technical architecture

- [x] Record the client/server split and API approach.
- [x] Record the authentication approach and database.
- [x] Record the deployment direction.

### 1.4 — Define the initial data schema

- [x] Document the main entities, relationships, constraints, and normalization approach.

### 1.5 — Plan milestones and implementation tasks

- [x] Organize the build into milestones with small, ordered tasks.

### 1.6 — Establish repository conventions

- [x] Use the documented `client/`, `server/`, and `docs/` layout.
- [x] Follow JavaScript and React naming conventions.
- [x] Use Prettier for formatting and ESLint for code checks.
- [x] Follow the repository's branch conventions.

### 1.7 — Create the client and server project skeletons

- [x] Set up the React/Tailwind client and JavaScript/Express server in the agreed repository structure.

### 1.8 — Add local development configuration

- [x] Add environment examples and the minimum instructions needed to install and run the app locally.

## M2 — Accounts and opportunities

**Outcome:** Users can manage developer profiles and publish collaboration opportunities.

### 2.1 — Set up the PostgreSQL and Prisma connection

- [x] Configure the server's database connection.
- [x] Configure the migration workflow.

### 2.2 — Implement email and password registration

- [x] Validate registration credentials.
- [x] Hash passwords securely.
- [x] Enforce unique email and username values.

### 2.2a — Verify email before account creation

- [x] Send a short-lived, one-time code through the configured Brevo sender and keep signup data pending until verification.
- [x] Add resend limits, expiry and attempt limits, and field-specific duplicate email/username messages.
- [x] Enforce the shared 60-second server resend cooldown, return remaining time, and count incorrect attempts atomically.
- [x] Resume the verification step after refresh using only the email and cooldown in session storage; auto-submit six-digit codes and accept pasted codes.
- [x] Collect all email/password signup fields on one page and continue verified members directly to optional profile onboarding.
- [x] Block password sign-in and session restoration for accounts without `emailVerifiedAt`, route valid credentials through verification, and keep verified Google sign-in working.
- [ ] Apply and verify the migration that revokes sessions issued to existing unverified accounts.
- [ ] Verify email delivery and successful, invalid, expired, and throttled signup flows.

### 2.3 — Implement sign-in and session handling

- [x] Add secure cookie-based authentication and sign-out.

### 2.4 — Add Google OAuth sign-in

- [x] Support Google authentication.
- [x] Route first-time users to required profile setup.

### 2.5 — Complete a new user's profile

- [x] Keep registration focused on required account fields.
- [x] Invite signed-in new members to add optional profile details or skip for now.

### 2.6 — Build profile viewing and editing

- [x] Show public profile information while keeping email private.
- [x] Let users edit their profile.
- [x] Let users change their password where supported.

### 2.6a — Add the dedicated Settings page

- [x] Provide Account and Password sections at `/settings`, with section state reflected in the URL.
- [x] Make the sidebar identity open a Settings / Sign out menu, keep Profile as a separate destination, and provide mobile Sign out access.
- [ ] Verify direct routing, section changes, profile/password forms, responsive layout, and sign-out availability.

### 2.7 — Add email password recovery

- [x] Add expiring single-use reset links delivered through Brevo, with account-enumeration protection and session revocation after reset.
- [x] Add the request and reset screens, API contracts, schema migration, configuration guidance, and coverage for token and throttling behavior.

### 2.8 — Let Google members add a password

- [x] Allow a signed-in Google-only member to set a password from the current authenticated session without another Google sign-in.
- [x] Add route-level coverage for password setup and mismatched confirmation.
- [x] Verify the complete password setup flow in the browser.

### 2.9 — Create the opportunity data model and API

- [x] Support the approved post fields, categories, and skills.
- [x] Support experience and optional collaboration city.
- [x] Support opportunity lifecycle status.

### 2.10 — Build the create-opportunity composer

- [x] Require only a description to publish an opportunity.
- [x] Keep skill tags and other metadata visible and optional.

### 2.11 — Build opportunity cards

- [x] Display the post text and key matching information in the social feed style.

### 2.12 — Add long-post expansion

- [x] Let users expand and collapse long post text inline.

### 2.13 — Add opportunity editing and deletion

- [x] Allow only the owner to edit or delete their opportunity.
- [x] Confirm before deleting an opportunity.

### 2.14 — Add opportunity comments

- [x] Let signed-in members add flat comments.
- [x] Let comment authors edit or delete their comments.
- [x] Let opportunity owners delete comments and turn comments on or off.

### 2.15 — Add save and share actions

- [x] Let signed-in users save and revisit their private saved opportunities.
- [x] Let anyone share a stable link that opens the original post.

## M3 — Discovery and collaboration

**Outcome:** Users can discover people and opportunities, communicate privately, and coordinate collaboration requests and invitations.

### 3.1 — Build the opportunity feed

- [x] Show public opportunities with pagination or incremental loading.
- [x] Provide sensible empty, loading, and error states.

### 3.2 — Build developer discovery and profiles

- [x] Show developer cards with useful profile details.
- [x] Link each card to the developer's public profile.
- [x] Show that developer's opportunity posts on their profile.
- [x] Add one optional primary role to onboarding, profile editing, and public profile display.
- [x] Support a custom role label under Other and filter developers by the controlled role category.
- [ ] Verify role validation, persistence, display, and filtering with automated checks and the local database migration.

### 3.3 — Add search across opportunities and developers

- [x] Search post text and owner/developer names or usernames from the active Discover tab.
- [x] Search skills and city from the active Discover tab.

### 3.4 — Add relevant filters

- [x] Filter the active Discover tab by skill.
- [x] Filter the active Discover tab by city and experience.
- [x] Filter developer results by one primary role, including Other as its own category.

### 3.5 — Add minimal opportunity lifecycle controls

- [x] Let owners pause an opportunity.
- [x] Let owners resume a paused opportunity.
- [x] Let owners complete an opportunity after confirmation.
- [x] Show completed posts in Discover.

### 3.6 — Create private chat and message records

- [x] Model a two-person conversation and its message history.

### 3.7 — Add request-chat action and incoming request handling

- [x] Let a user request a private chat.
- [x] Let the recipient accept or decline the request.
- [x] Send no notification to the requester when a chat request is declined.

### 3.8 — Open chat after acceptance

- [x] On acceptance, create or open the private conversation.
- [x] Notify the requester when the conversation is available.

### 3.9 — Build the private chat list and conversation view

- [x] Make Chat clearly accessible from the app navigation.
- [x] Show unread message counts for each conversation.
- [x] Support direct links to conversations, accessible only to their participants.
- [x] Let users return to the conversation list from Chat navigation.
- [x] Provide the documented per-chat mute control.
- [x] Keep mute state per participant; muted conversations still receive messages and accrue unread counts.

### 3.10 — Support sending and receiving messages

- [x] Provide the agreed real-time behavior and persisted message history.
- [x] Let each sender edit or delete their own messages.
- [x] Broadcast message changes to both participants.
- [x] Refresh the conversation preview and unread count after deletion.

### 3.11 — Add private-chat deletion

- [x] Let either participant delete the private chat after a clear warning.
- [x] Apply deletion to both participants as agreed for MVP.

### 3.12 — Create collaboration request records and API

- [x] Associate each request with its opportunity and requester.
- [x] Allow an optional request message.

### 3.13 — Add the Send collaboration request action

- [x] Require a completed profile to send a collaboration request.
- [x] Allow requests only for Open opportunities in both UI and API.
- [x] Prevent duplicate pending requests.

### 3.14 — Build outgoing request tracking

- [x] Show a user's sent requests and their current status in the profile's Requests area.

### 3.15 — Build incoming request review

- [x] Show pending requests to the opportunity owner with the requester's profile available.
- [x] Include requests on Paused opportunities.

### 3.16 — Add accept and decline actions

- [x] Let the opportunity owner accept or decline a request.
- [x] Notify the requester on acceptance, but not on decline.
- [x] Close pending requests when an opportunity is completed.

### 3.17 — Add accepted-request routing

- [x] Let the owner accept a request into private chat or a Collabspace they own or administer.
- [x] If no eligible space exists, let the owner create one first.
- [x] Keep the request pending until the owner selects a space and accepts.

### 3.18 — Add developer invitations

- [x] Let opportunity owners invite developers to private chat.
- [x] Let Collabspace owners and admins invite developers from a profile, active private conversation, or the space details drawer.
- [x] Let inviters search for a developer.
- [x] Grant access only after the invitee accepts.
- [x] Close opportunity-related pending requests and invitations when an opportunity is completed.

## M4 — Team coordination

**Outcome:** Members can create Collabspaces and coordinate shared work with group chat and a taskboard.

### 4.1 — Create the Collabspace data model

- [x] Make Collabspaces independent from opportunities.
- [x] Define creator-owner, admin, and member relationships.

### 4.2 — Create a standalone Collabspace

- [x] Add a Create Collabspace action to the Collabspaces page and create a named space with its creator as Owner.

### 4.3 — Build the Collabspace overview

- [x] Show space identity, group chat, taskboard, and space actions without requiring an opportunity link.
- [x] Provide Chat and Tasks tabs, with Chat open by default.
- [x] Provide a right-side details drawer with space actions and a Members view.

### 4.4 — Build Collabspace group chat

- [x] Provide shared member chat with unread counts and message history.

### 4.5 — Add member and admin management

- [x] Let Owners manage any non-owner role.
- [x] Let Admins change regular members between Member and Admin or remove them, but not manage Owners or other Admins.
- [x] Let members leave and Owners delete spaces after a clear warning.
- [x] Enforce membership and role permissions in the API.
- [x] Allow new members to join only after accepting a collaboration request or invitation (3.17/3.18).
- [x] Preserve team history when individual members leave or are removed.

### 4.6 - Add Collabspace details and renaming

- [x] Add a details drawer for space-level actions.
- [x] Let active Owners and Admins rename a Collabspace using a validated name.
- [x] Keep permanent deletion Owner-only and show a clear warning.
- [x] Enforce these permissions in the API and update the name for all members.

### 4.7 — Create task records and milestone grouping

- [x] Organize tasks under milestones and support one assignee per task.
- [x] Store task status, ordering, due date, and timestamps.
- [x] Unassign unfinished tasks atomically when a member leaves or is removed.

### 4.8 — Build the three-column board

- [x] Show To do, In progress, and Done columns with task cards grouped under milestones.
- [x] Load milestone and task data for active space members only.
- [x] Show assignees and optional due dates.
- [x] Adapt the board to mobile status tabs.

### 4.9 — Add task details and editing

- [x] Let members expand a task to view its details.
- [x] Let Owners and Admins edit task fields and assign active members.
- [x] Let assignees change only their own task status.
- [x] Broadcast persisted task changes to active members.

### 4.10 — Add task creation and milestone controls

- [x] Let Owners and Admins add tasks from a status column.
- [x] Let Owners and Admins create, rename, and delete milestones after a clear confirmation.
- [x] State how many tasks will also be permanently deleted in the milestone deletion warning.
- [x] Limit assignees to active space members.
- [x] Update created and changed items for connected members.

### 4.11 — Add drag-and-drop task movement

- [x] Let Owners, Admins, and task assignees drag authorized tasks between desktop status columns.
- [x] Keep the keyboard-accessible status selector available on all screen sizes.
- [x] Move a task in the client only after the server persists the change.
- [x] Broadcast persisted task movement to active members.

## M5 — Release readiness and deployment

**Outcome:** The MVP's core flows are consistent and accessible, and the production stack is deployed with repeatable release steps.

### 5.1 — Review authorization and privacy

- [x] Verify server-side access checks for profiles and opportunities.
- [x] Verify server-side access checks for requests and chats.
- [x] Verify server-side access checks for Collabspaces and tasks.
- [x] Close active WebSocket connections when their session expires or is revoked.
- [x] Confirm private data is not exposed through public profile and opportunity responses.

### 5.2 — Complete loading, empty, success, and error states

- [x] Review loading, empty, success, and error states in the main user journeys.
- [x] Make failures understandable to users.

### 5.3 — Review responsive and accessible behavior

- [x] Check navigation, forms, and dialogs across screen sizes and keyboard use.
- [x] Check chat and taskboard interactions across screen sizes and keyboard use.

### 5.4 — Run configured verification

- [x] Run server tests, client linting, and the production build.
- [x] Complete the configured Playwright browser suite.
- [x] Fix release-blocking issues found by the completed checks.

### 5.5 — Final product and UI review

- [x] Check the MVP against the approved requirements.
- [x] Remove unfinished or out-of-scope interface elements.

### 5.6 — Prepare production configuration

- [x] Document production variables, service origins, OAuth callback, and cookie expectations.
- [x] Set production secrets and allowed origins.
- [x] Set OAuth callbacks and cookie settings.
- [x] Set service URLs.

### 5.7 — Deploy the client and API

- [x] Connect Cloudflare Pages to GitHub `main` and deploy the client directly on pushes.
- [x] Configure the Cloudflare GitHub App with access to the Ethio-Dev repository.
- [x] Configure GitHub Actions to deploy the Express API and WebSocket endpoint as a Neon Function after verification passes.

### 5.8 — Provision and migrate the production database

- [x] Configure Neon PostgreSQL.
- [x] Run Prisma migrations in the GitHub Actions production deploy job before deploying the Neon Function.
- [x] Verify database connectivity.

### 5.9 — Verify the live release and document operations

- [x] Check authentication and core user journeys.
- [x] Check logs and recovery steps.
- [x] Document how to release updates.

## Release checklist

Use this checklist when assessing release readiness. Run checks that apply and report anything that could not be run.

- [x] Requirements agreed for this release are implemented and verified.
- [x] Relevant automated tests pass.
- [x] Linting, type checks, and production build pass where configured.
- [x] Authorization, validation, and error handling have been reviewed.
- [x] Relevant loading, empty, success, and error states are handled.
- [x] Documentation and environment examples are up to date.
- [x] Deployment, data migration, and rollback steps are understood where applicable.
