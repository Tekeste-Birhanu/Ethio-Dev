# Design and UX Specification

## 1. Design direction

- **Product feel:** Social, modern, welcoming, and focused on building together.
- **Primary audience:** Beginner and junior Ethiopian developers discovering project opportunities and collaborators.
- **Design priorities:** Make opportunity posts feel personal and easy to browse; keep collaboration actions clear; maintain readable contrast in a dark-first interface.
- **Reference / inspiration:** Use the supplied Nuzz screenshot as inspiration for its dark surfaces, persistent navigation, and green accent. Do not copy its product features or branding.

## 2. Design principles

- **Design a social feed, not an admin dashboard:** Give author identity and post text visual priority. Avoid metrics, analytics panels, status dashboards, and dense data grids.
- **Keep posts easy to scan:** Show optional opportunity details as compact inline chips, and omit fields that have no value.
- **Keep people in context:** Expand long post text inline. Use a comments dialog for discussion and return members to their feed position when they close it.
- **Make collaboration the clear next action:** Keep “Send collaboration request” easy to find on opportunity posts without letting it overwhelm the post itself.
- **Use supporting copy only when useful:** Do not add decorative subtitles or taglines. Add helper text only when it clarifies a control, choice, or next step.
- **Use product language consistently:** Use Discover, Opportunities, Developers, Collabspace, and Chat labels as defined in product documentation.

## 3. Visual foundations

- **Typography:** Use the shared sans-serif stack declared on `body`, with Noto Sans Ethiopic available as a script fallback. Use a consistent scale: 12px metadata, 14px compact copy and controls, 16px desktop body, 18px subsection headings, 20px compact headings, 24px card titles, and 30px page headings. On mobile, keep body text near 15px and reduce larger heading steps (20px compact, 24px card, 26px page, 30px auth hero) so screens stay compact. Use 400 for body, 500 for labels, and 600 for headings and primary actions. Use normal line height for controls and body copy, relaxed line height for long descriptions, and tight line height for headings. Prefer shared scale utilities over one-off sizes.
- **Color:** Use the shared dark green palette across the app: app background `#0A0E0C`, chat background `#0C110E`, sidebar `#0D1210`, conversation panel `#101512`, chat header `#0D120F`, composer `#141A16`, cards and incoming messages `#151C18`, and selected conversation `#18231C`. Use `#55D188` as the primary brand green, `#58CE87` as the secondary green, `#68D996` for active navigation, `#288653` for primary buttons with `#31A262` hover, `#1C5937` for sent messages, `#45BD76` for selection indicators, and `#48C97B` for focus outlines. Keep text and semantic status colors readable and distinct from the brand palette; never use color alone to communicate state.
- **Spacing:** Use consistent spacing and generous separation between feed posts. Avoid tightly packed controls and metadata rows.
- **Shape and elevation:** Use softly rounded post surfaces and subtle borders. Keep depth restrained; avoid dashboard-like panels and excessive shadows.
- **Icons and imagery:** Use Lucide icons for interface controls, navigation, metadata, and actions. Keep icons at a consistent 20px size for standard controls and a 1.8px stroke, adjusting only when the control size requires it. Keep third-party brand marks as their official brand assets. Use member avatars where available, with a neutral fallback when absent.
- **Brand wordmark:** Keep “Ethio” in the primary text color and color “Dev” with the brand green accent.
- **Responsive behavior:** Use a single main feed column with no right rail. On tablet, collapse the sidebar to icons with accessible names; on mobile, replace it with compact bottom navigation. Keep controls reachable and let dialogs use the available screen comfortably.

## 4. Components and patterns

| Component / pattern        | Purpose                                                              | Relevant behavior / variants                                                                                                                                                                                                   |
| -------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Primary sidebar            | Navigate the product                                                 | One shared navigation for signed-in and signed-out visitors. Contains Discover, Messages, Collabspaces, Profile, and Notifications, in that order. Signed-out visitors can open Discover; gated destinations open a contextual join prompt. Use an icon for every destination; show icons only on tablet and mobile with accessible labels. No Search or Post opportunity destination. |
| Sidebar account shortcut   | Open the signed-in member's profile                                  | The bottom-left avatar/name is one button that opens Profile. Settings and Sign out live under the member's profile/settings flow.                                                                                             |
| Profile settings           | Let members change their account password                            | Keep Settings under the member's own Profile destination. Show Change password only when the account has a password credential; do not offer email change in the MVP. Profile editing is a separate action on the own profile. |
| Discover tabs              | Switch the Discover content type                                     | Opportunities and Developers in one consistent segmented control on desktop and mobile; selected tab is visually clear.                                                                                                                                                                  |
| Opportunity post card      | Browse collaboration opportunities in a social feed                  | Author identity, time, text, optional inline metadata, and post actions. Long text expands in place.                                                                                                                           |
| Developer profile card     | Browse public developer profiles                                     | Identity, primary role, city, experience, short description, skills, and a View profile action; show only available profile information.                                                                                     |
| Opportunity metadata chips | Show optional opportunity attributes without a data-table appearance | Compact labels for category, skills sought, experience sought, collaboration city, and status; display only values supplied on the post.                                                                                       |
| Comments dialog            | Read and add flat comments without leaving the feed context          | Centered dialog on desktop and a full-screen sheet on mobile. Show a clear close control and preserve the prior feed position.                                                                                                 |
| Collaboration request form | Send a request with an optional message                              | Opens from the post's collaboration action. Shows the opportunity context, an optional message field, and Send request / Cancel actions.                                                                                       |
| Private chat invitation    | Invite the other participant to a Collabspace                        | Place **Invite to Collabspace** in the conversation settings menu for every active chat. The dialog lets the sender search spaces they own or administer; the recipient must accept before joining.                            |

### Shared popup frame

- Use the shared `app-modal-backdrop`, `app-modal-panel`, `ModalHeader`, `ModalFooter`, and body spacing for centered dialogs. Dialogs may choose compact (420px), regular (560px), or wide (760px) width based on their content.
- Keep the title and close action in a compact header with 12px vertical and 16px horizontal padding. Do not reserve empty title space or add decorative subtitles. Put helper copy with the form or content it explains.
- Keep long content scrolling inside the panel. Use a consistent surface (`#151C18`), border (`#303a3e`), 18px radius, and restrained shadow. Use the shared footer for actions and allow a deliberate stacked layout when actions need more room.
- Full-screen sheets on small screens are reserved for substantial workflows such as comments. Short forms stay as compact dialogs with viewport-safe padding. Anchored pickers/popovers and side drawers retain their placement and behavior while using the shared palette and border treatments.

## 5. Screen-specific guidance

### App shell and navigation

- **Desktop:** Use one persistent left sidebar for signed-in and signed-out visitors, with primary destinations in this order: Discover, Messages, Collabspaces, Profile, Notifications. Keep Messages easy to spot and Notifications last. Highlight the current destination with the green accent; show clear icons with text labels. For signed-out visitors, keep Discover available and selecting a gated destination opens the contextual join dialog. Put signed-in members' Post opportunity action in the sidebar below the navigation. Keep the signed-out account banner fixed to the bottom of the viewport, with a short invitation aligned to the sidebar's left inset and Sign in / Join actions aligned to the main page column's right edge. Reserve page space so the banner does not cover content.
- **Tablet:** From 761px through 1024px, make the sidebar 72px wide and show centered icons without visible text labels. Keep accessible names and tooltips, and retain the signed-in profile shortcut as an initials avatar. Keep the signed-out account banner fixed to the bottom of the viewport, with the invitation and Sign in / Join actions together in the main page column.
- **Mobile navigation labels:** Keep the four bottom-navigation labels readable at the available width; do not use negative letter spacing to force them to fit. Notifications remains available from the signed-in Discover top bar and is not a bottom-navigation destination.
- **Main content:** Center the entire app shell, including its sidebar, with responsive outer gutters that shrink to at least 8px per side on narrow screens, and a maximum width of 1680px. Use the page background across the sidebar and main canvas without a vertical divider. Within the shell, use 32px desktop gutters and 16px mobile gutters, and align page content to a 1200px maximum width. Chat and an open Collabspace space view may use the full frame height for their conversation layouts. Do not add a right rail, dashboard metrics, or promotional panels.
- **Account menu:** Make the signed-in member's avatar and identity at the bottom of the sidebar one keyboard-accessible menu trigger, with Settings and Sign out actions and no separate overflow icon. On tablet, keep the avatar trigger in the narrow rail with an accessible account-menu name. Keep Sign out in the Settings menu too, separated from Account and Password, on desktop and mobile.
- **Mobile:** At 760px and below, replace the sidebar with a compact, icon-only bottom navigation for Discover, Messages, Collabspaces, and Profile, in that order. Provide accessible names for every icon. Notifications is available from the signed-in Discover top bar, not the bottom navigation. On signed-out Discover, place the wordmark at the start of the sticky top bar and Sign in / Join actions beside it. On signed-in Discover, keep the wordmark centered in the sticky top bar, with Create opportunity on the left and Notifications on the right. Hide the Discover page heading on mobile so the feed begins directly below the top bar. Do not show the desktop account banner on mobile. Keep the bottom navigation unchanged and reserve enough scroll space for it. Tapping a gated destination opens the contextual join prompt. Search remains available from Discover and is not a global navigation item.
- **Join prompt:** Signed-out visitors selecting gated navigation open a contextual join dialog on desktop and a bottom sheet on mobile. Mobile Save and Comment actions use the same prompt; desktop Save and Comment keep their existing sign-in behavior. Center the content and use an action-specific icon, heading, and description. Make Create account primary and provide an easy-to-tap Already have an account? Sign in path. Close on Escape or overlay click, lock background scrolling, trap keyboard focus, and return focus to the triggering control when dismissed. Respect reduced-motion preferences. Keep the account banner separate from feed content and in normal document flow.
- **Related guidance:** Use the same shell across signed-in destinations; the selected destination and keyboard focus must remain visible and clear.

### Discover — Opportunities

- **Purpose:** Browse public collaboration opportunities and begin engaging with their owners.
- **Layout and hierarchy:** Use the persistent left sidebar and one centered feed column. Begin with a search control, Opportunities and Developers tabs, and a compact Filters control; the active sidebar destination already identifies Discover. On desktop, align the search-and-filter row and tabs to the post text inset, with about 16px between search and tabs and 24px between tabs and feed. Keep the segmented control around 320px wide with equal tab halves and 4px padding around its sliding selected pill. Let the row use the full available width on mobile. Opportunities is selected for this view. Do not show a right rail.
- **Primary action:** Keep Post opportunity in the desktop sidebar. On mobile, place Create opportunity on the left side of Discover's sticky top bar. Opportunity posts provide collaboration actions.
- **Feed posts:** Use a social-post hierarchy: author avatar, name, public profile role when set, username and timestamp, then title-free post text, optional metadata, and a simple action row. Keep the name primary and the role visually quieter beside it; allow the identity line to wrap on narrow screens. For the Other role, show the member's custom public role label. Keep the post text as the main content. Use a continuous feed at all screen sizes, with transparent post surfaces, compact vertical spacing, and one subtle separator between posts. Keep desktop post text slightly smaller and regular-weight, with a readable maximum width; align the post separator and action row to that width. Use compact neutral category tags, green-tinted skills-sought tags, and quieter experience and location details. Keep Send collaboration request as a compact outlined green action. Use icon-only Save, Comment, and Share controls with accessible labels and generous hit targets. Use a neutral fallback avatar and place the long-post “... more” control at the end of the collapsed preview; place “Show less” at the end of the expanded text. The full post remains in the feed; there is no separate opportunity details page or View details link.
- **Opportunity fields:** Use only the agreed categories: Web, Mobile, Desktop, Data/AI, Games, Developer Tools/Open Source, Hardware/IoT, and Other. Skills are flexible text. Experience uses Beginner, Junior, Intermediate, or Senior. An optional city may provide local collaboration context. Use the product status labels Open, Paused, and Completed when relevant. Omit missing optional fields.
- **Search and filters:** Search is opened from Discover and supports opportunities and developers. It starts on the Discover tab the member was viewing and closing it returns to that tab and feed context. Do not add Search to the sidebar. Opportunity filters may include city, skills, and experience.
- **Comments:** Comment opens a dialog with a clear Comments heading, the post's flat comment list, and a composer at the bottom. Show each comment's author, time, and text. A comment author can delete their own comment; the opportunity owner can delete any comment. On mobile, present the dialog as a rounded bottom sheet that slides up, with a visible handle and a centered Comments heading. Respect reduced-motion preferences. If comments are disabled for a post, show that state and omit the composer. Closing the dialog returns to the same feed position.
- **Collaboration request:** Open a compact dialog from Send collaboration request. Show enough opportunity context to confirm what the member is requesting to join, an optional message field, and clear Send request and Cancel actions. Do not add unrelated profile fields or extra steps. Keep the owner's profile review and accept/decline actions in the owner's incoming request flow.
- **Sharing:** A shared post link opens the creator’s public profile and brings the specific opportunity post into view, expanded and highlighted. Identify the post by its stable post ID; a username may be included for readability.
- **Responsive changes:** Keep the feed single-column on narrow screens. Adapt the sidebar to mobile navigation and ensure post actions do not overflow horizontally.
- **Related flow:** J-01, J-02, and J-05 in `APP_FLOW.md`.

### Discover — Developers

- **Purpose:** Browse public developer profiles and find people to contact or invite to collaborate.
- **Layout and hierarchy:** Reuse the Discover shell and sidebar from the Opportunities view. Keep one centered column with the search control, Opportunities and Developers tabs, and a compact Filters control. Developers is selected. Do not show a right rail or a decorative subtitle.
- **Developer directory:** Use flat, fully clickable profile rows in a single-column list, separated by subtle dividers instead of raised cards. Hide profiles that have no city, experience, description, or skills; never show the signed-in member in their own directory. Show avatar, name, username, city, experience level inline with the username, a two-line preview of the flexible profile description, and a few skill chips. Opening a row takes the visitor to the public profile, where they can send a chat request. Omit fields that are not provided. Do not show email. A separate profile headline is not part of the current profile schema.
- **Primary action:** Use View profile to open the public profile. Keep chat requests on the profile page so the requester can review the developer first.
- **Search and filters:** Search developers by name, username, role, custom role label, skills, or city. Filters may include role, city, skills, and experience. Role is a single category; profiles using Other show their custom label.
- **Visual details:** Keep identity and description prominent, with metadata secondary. Use normal capitalization for experience labels: Beginner, Junior, Intermediate, and Senior.
- **Responsive changes:** Preserve the single-column card list on narrow screens and keep the View profile action easy to reach.
- **Related flow:** J-03 in `APP_FLOW.md`.

### Search

- **Purpose:** Search opportunities and developers from Discover.
- **Entry and return:** Open as a full-page view within the app shell from Discover; do not add a Search sidebar destination. Provide a clear close/back control. Return to the Discover tab and feed position from which Search was opened.
- **Layout:** Keep the search field prominent with result tabs for Opportunities and Developers. Start on the same result type as the member's current Discover tab. Keep relevant filters available without crowding the results.
- **Results:** Reuse the existing opportunity and developer card patterns. Opportunity posts stay in the results and expand inline; opening a developer profile returns the member to their search results and query.
- **Empty state:** Show a concise no-results message and let the member adjust the query or filters.
- **Content:** Avoid a decorative subtitle or separate dashboard-style search panels.
- **Related flows:** J-01 and J-03 in `APP_FLOW.md`.

### Sign in and registration

- **Purpose:** Let developers sign in or create an EthioDev account with minimal friction.
- **Layout:** Use a split screen in the established dark visual style. The left panel has the EthioDev wordmark, one short, specific headline, one concise community description, and a preview of one real open opportunity when available. Do not use placeholder opportunity data. Keep the right panel focused on the auth form, with a close action returning to Discover. On narrow screens, hide the promotional panel and use the full width for a comfortably padded form. Do not add a wave illustration, extra subtitles/taglines, or Privacy and Terms links.
- **Sign in:** Accept email or username in one identifier field, plus password. Offer Google sign-in as an alternate method and an accessible password visibility control. Include a Forgot password link for email-link password recovery.
- **Mobile transition:** Opening Sign in or Join from Discover brings the full-screen auth view up a short distance over the preserved feed, with a soft fade. Closing returns to the same feed position with a quicker downward fade. Keep the entrance around 240ms and exit around 180ms; remove spatial motion when reduced motion is preferred. Switching between Sign in and Join stays within the auth view.
- **Password recovery:** Ask for the account email, then show the same confirmation regardless of whether the email belongs to a password account. The reset page accepts a new password and confirmation; explain expired or invalid links and provide a path back to sign-in.
- **Registration:** Collect Full name, Username, Email, and Password on one page. Keep input and primary button heights compact at about 44px, with the established field and section spacing. Place Google sign-up first, then separate it from the email/password form with a simple “or” divider. Validate each field in place, then send an email verification code before creating the account. Username is required and unique. Keep email private and identify it as account/authentication information, not public profile content.
- **Email verification:** Show a concise six-digit-code instruction with a spam-folder hint. Do not show an extra code label or the account-switch prompt at this stage; keep Change details available. Automatically submit on the sixth digit, including pasted codes. While checking a code, keep the button visibly busy with a spinner and “Verifying email…” label; hold successful transitions for at least 900ms so the progress state can be perceived, while showing errors immediately. Show a server-authoritative resend countdown, and distinguish incorrect, expired, attempt-limit, and resend-cooldown errors. Restore the verification step after refresh using only the pending email and resend deadline in session storage; never store the password or verification code there.
- **Google account setup:** After first-time Google sign-in, show the name provided by Google and ask the member to choose a unique username. Provide a clear Continue action; do not ask for email or password again.
- **Optional profile onboarding:** Show profile setup as a modal over Discover, with a welcome using the member's first name and a short explanation of how profile details help collaborators find them. Do not add a separate setup header or step counter. Signup and email verification happen before onboarding. Let the member choose one primary role, with a custom label when they choose Other, then use selectable experience and skill chips followed by city. Keep bio available in profile editing. State once that these onboarding details are optional. Keep Save and Do this later together in a fixed modal footer; closing the modal also skips this step. On narrow screens, use a full-height sheet with a scrollable form and fixed actions.
- **Feedback:** Show Tailwind-styled inline field errors and concise authentication errors; do not use browser-native validation popups. Preserve entered non-sensitive fields when correcting a recoverable error; never repopulate a password field after failure.
- **Related flow:** Sign in / profile setup in `APP_FLOW.md`.

### Public developer profile

- **Purpose:** Let visitors understand a developer and decide whether to start a private chat request.
- **Navigation:** Show a compact Back control above the profile. Return to the prior same-site page when available; otherwise return to Discover.
- **Layout and hierarchy:** Take inspiration from the reference's spacious, identity-first profile header. Use one focused content column with the avatar beside the developer's name and username, then city and experience as quieter metadata. On mobile, use 16px side insets and 24px top inset, and align the identity, profile facts, tabs, and feed to the same content edge. Place the chat action near the identity; continue into the description, skills, and My Opportunities list below. Keep the page dark, social, and uncluttered.
- **Profile content:** Show avatar, name, username, primary role, city, experience, skills, and flexible description when provided. Never show email.
- **Visual treatment:** Use a flat avatar surface with a quiet hairline, neutral skill chips, and a single green underline fitted to the selected profile tab. Keep profile facts grouped with even spacing and avoid decorative shadows.
- **Chat action:** Place the chat action near the profile identity. For a new connection it sends a chat request without a note; when a request is pending it opens Chat for review, and when accepted it opens the private chat.
- **Profile actions:** Keep Send chat request and Invite to collabspace together in a non-wrapping horizontal action row on mobile. Let both buttons share the row width and use compact mobile label sizing. Put request status or explanatory text beneath the row so it does not separate the actions.
- **Collabspace invitation:** As a separate profile action, a signed-in Collabspace owner or admin can invite the profile owner to a Collabspace they manage. The dialog lists eligible Collabspaces and accepts an optional message. The invitation is tied to the selected Collabspace, not an opportunity post; the invitee must accept before joining.
- **Content below the profile:** Show the developer's My Opportunities list. Each opportunity uses the same post presentation and interactions as in Discover.
- **Privacy and ownership:** Visitors see public profile information and My Opportunities only. Requests, Saved, and Settings appear only to the profile owner. Settings has Account and Password sections plus a separate Sign out action; the sidebar account menu also provides Settings and Sign out.
- **Mobile profile actions:** On the owner's profile, replace the inline Settings button with a top-right settings button. It opens the Settings menu with a back action, Account, Password, and Sign out. Keep the inline Settings button on desktop.
- **Content:** Do not add follower/following counts, activity or stats tabs, achievement metrics, charts, or decorative subtitles. Avoid follow controls, a public activity feed, and unrelated profile actions.
- **Related flow:** J-03 in `APP_FLOW.md`.

### Own developer profile

- **Purpose:** Let a member manage their public profile and review outgoing requests, opportunities, and saved posts.
- **Layout:** Reuse the public developer profile's identity-first header and profile information. Show three tabs below the profile card: Requests, My Opportunities, and Saved.
- **Settings action:** Keep Settings as a quiet icon-and-label action on a subtle raised surface beside the member's identity. Avoid a permanent border; show hover and keyboard focus states.
- **Requests:** Show one chronological list of the member's outgoing requests and invitations. Each row identifies the recipient, related opportunity or Collabspace, and current status. Pending items can be withdrawn; resolved items remain visible as history without extra actions.
- **My Opportunities:** Show the owner's opportunity posts using the same cards as Discover, with a three-dot owner actions menu for Edit and the relevant lifecycle action: Pause while Open, Resume while Paused, or Mark as completed while Open or Paused. Completed is terminal. Keep Delete out of this menu; deletion remains a separate confirmed owner action.
- **Saved:** Show only the member's saved opportunities in most-recently-saved order, using the same post cards as Discover with an action to unsave each item. This tab is private and never appears to visitors.
- **Owner actions:** Provide a Settings action visible only to the owner. Settings → Account edits name, username, primary role, city, experience, skills, and description. Email changes are not available in the MVP.
- **Privacy:** Do not expose Requests, Saved, or owner controls to visitors. Visitors see the public profile and My Opportunities as described above.
- **Content:** Keep the page focused on the member and their work; avoid adding a separate public activity feed or decorative subtitles.
- **Related flows:** J-01, J-02, J-03, J-04, and J-06 in `APP_FLOW.md`.

### Settings

- **Purpose:** Let a member manage public profile details and sign-in access in one private page.
- **Entry:** Select the signed-in identity at the bottom of the sidebar to open the Settings / Sign out menu. On the member's own profile, both the desktop Settings action and mobile hamburger open the Settings menu. Profile remains a separate primary navigation destination.
- **Sections:** Account edits name, username, primary role, city, experience, skills, and description. Password lets members with an EthioDev password change it; signed-in Google-only members can set one in their current session. Place Sign out as a separated final action in the shared Settings menu; it is also available from the account menu.
- **Layout:** Use one Settings menu for desktop and mobile. Group Account and Password under Your account, then separate Sign out under Session. Use spacious, unboxed rows with a line icon, label, muted supporting text where useful, and a trailing chevron for sections. Separate groups with a strong horizontal divider. Use Settings as the menu heading and Account or Password as the heading on its focused settings screen. Show only the selected section's form; do not show a second settings sidebar. Keep the form in a raised panel. The back action returns from a detail screen to the Settings menu and from the menu to Profile without leaving a stale Settings entry in browser history.
- **Scope:** Email changes are outside MVP scope. Do not add placeholder settings sections.
- **Related flow:** J-06 in `APP_FLOW.md`.

### Create opportunity

- **Purpose:** Let a member publish a collaboration opportunity in a simple, post-first composer.
- **Post:** Use one simple, title-free post composer with a prominent description text area. Do not turn it into a long labeled form.
- **Skills:** Show Skills directly below the text area as removable chips. Add a skill by pressing Enter or comma, and offer searchable suggestions from a broad technology catalog while allowing custom values. Explain the keyboard action beside the input.
- **Who are you looking for?:** Show experience as one-choice chips for Any, Beginner, Junior, Intermediate, and Senior. Keep the optional collaboration city as free text until the supported location list and remote behavior are decided.
- **Project type:** Show categories as multi-select chips without embedded checkboxes. Preserve the existing multi-select behavior and do not cap the number of categories.
- **Layout:** Group fields under Who are you looking for?, What kind of project?, and Where? with thin dividers rather than a nested details card. Keep the form body scrollable with its header and footer visible. On screens 640px wide or narrower, present it as a full-screen sheet.
- **Errors and actions:** Show submission errors in a styled alert above the footer actions. Keep Cancel on the left and Publish opportunity on the right; disable publishing until the required description has text and show a loading label while saving.
- **Publish:** Use a clear Publish opportunity action. Publishing creates only the opportunity; do not add attachments or a separate preview step.
- **After publishing:** Return the owner to Discover with the new post visible. Opportunity posts do not create or link Collabspaces.
- **Request to collab:** On an Open opportunity card, show Request to collab to signed-in members with a completed profile, excluding the owner. Open a compact dialog for an optional message, with Send request and Cancel actions. After submission, show Request pending and keep the action unavailable for pending, accepted, or declined requests; a withdrawn request can be sent again.
- **Sent requests:** In the member's private Requests profile tab, list collaboration requests newest first with recipient, opportunity context, optional message, and current status. Show clear loading, error, and empty states; keep the tab private to the signed-in member.
- **Adding members:** In request review, the owner can accept into private chat, select a Collabspace they own/administer, or decline. If no eligible Collabspace exists, create one first; the request stays pending until it is selected and accepted.
- **Validation and recovery:** Explain missing required text near the text area and retain entered content when the owner needs to correct the form.
- **Content:** Keep the composer focused. Avoid decorative subtitles and unrelated settings.
- **Related flow:** J-02 in `APP_FLOW.md`.

### Create Collabspace dialog

- **Purpose:** Let a signed-in member create an independent team space.
- **Entry:** Provide a clear **Create Collabspace** action on the Collabspaces page, with a compact **Create** label on mobile and an icon-only control only on very narrow screens. Keep this separate from opportunity creation and editing.
- **Form:** Ask for the Collabspace name and provide clear Create and Cancel actions. Keep the form focused and omit unrelated settings.
- **Outcome:** Create makes the signed-in member the Collabspace Owner and opens the new space. Cancel closes the dialog without creating a space. A space created from the collaboration-request picker is saved independently; the request stays pending until the owner selects the new space and accepts.
- **Related flow:** J-02 and J-04 in `APP_FLOW.md`.

### Collabspace

- **Purpose:** Give a team one independent place for group chat and shared task planning.
- **Entry and identity:** Open from the Collabspaces list or an accepted invitation. Keep the back arrow inline with the name and show a compact space mark in the group conversation. Do not require or imply an opportunity link.
- **Layout:** Reuse the app shell. Show a back arrow, Collabspace name, panel toggle, and Chat/Tasks tabs. Chat opens by default. Use one docked right-side details drawer, matching the Messages drawer shell and taking space from the page. Its main view shows the space avatar and name, inline rename for Owners/Admins, Mute and Invite actions, a Members row, and a plain red Delete action for the Owner or Leave action for other members. The Members view has a back arrow, close control, search, and compact member rows with role-gated actions; do not show an Invite button there. The drawer selection persists after reload. Keep the page focused without a dashboard rail or separate Overview tab. At 1025px and above the space view is flush to the sidebar and exactly viewport height, with overflow hidden: header and tabs stay fixed, the active pane fills the rest, and the page itself does not scroll. The Collabspaces list keeps the shared 1200px padded page frame.
- **Group chat:** Match the private Chat pane inset (16px, 24px from 761px). Center the chat lane and composer at a maximum width of 1100px on wide screens and let them fill smaller screens. Keep history scrollable inside the list and pin the composer to the same inset. Messages use up to 70% of the lane width; received rows align left with the avatar bottom-aligned, and own rows align right. Show the sender name and local time inside the message bubble, with date pills centered. Every persisted bubble has a visible three-dot action button; Copy is available to all members, while Edit and Delete are shown only when allowed. The menu stays within the viewport and opens above the bubble when there is not enough room below. Incoming and outgoing bubbles have a small tail on the avatar-facing bottom corner. Do not add role/skill tags or attachment controls.
- **Taskboard:** Use Trello as inspiration for a clear board of status columns and movable task cards. Show milestones in a side list on wide screens and keep the list horizontal on smaller screens. Opening a milestone shows three desktop columns: To do, In progress, and Done; each column heading shows its task count. Task cards show a concise title, one assignee, and an optional due date; an expand control reveals task details. Owners and admins can add a task from a column; it inherits the selected milestone and status. Let authorized users drag tasks between columns to update status: owners/admins can manage tasks, and an assignee can update the status of their own task. On mobile, use status tabs and show one column at a time; provide a keyboard-accessible status control as an alternative to dragging. Persist changes before showing them as saved and broadcast them live to current members. Do not allow multiple assignees per task.
- **Add/edit task dialog:** Use one focused dialog for creating and editing tasks. Include a required task title, optional details, one assignee selected from current members, and an optional due date. When creating from a board column, inherit the selected milestone and status; do not ask the user to select them again. When editing, owners and admins can move the task to another milestone. Owners and admins can create and edit task details, including assigning a member or themselves. Save and Cancel actions remain clear. On mobile, present the form as a full-height sheet. Assignees can update their own task status from the board without opening this form.
- **Milestone controls:** Owners and admins can add milestones. A milestone's three-dot menu offers Rename and Delete. Deleting requires confirmation. If it contains tasks, the confirmation states how many tasks will also be permanently deleted and offers Cancel or Delete milestone and tasks. If the task count changed after the confirmation opened, refresh the board and require the user to review and confirm again.
- **Members:** The Members view in the details drawer shows the member count and lists names with Owner/Admin/Member badges. Each row has a fixed trailing action slot. The Owner can change any non-owner role or remove members. Admins can change regular members between Member and Admin or remove them; after promotion, only the Owner can manage them. Members can leave for themselves. Search filters by name or username. Keep the list usable on mobile. Confirm removal and explain that access ends immediately, open tasks become unassigned, and remaining members keep chat and task history. Do not label individual chat messages with a member project role.
- **Space actions:** Owners and Admins can rename the space inline in the details drawer; names are trimmed and limited to 1 to 100 characters. Only the Owner can delete the space. The Owner sees Delete collabspace and everyone else sees Leave collabspace.
- **Space deletion:** Require a clear confirmation that deletion is permanent, every member loses access, and group chat and task history are removed. Require the Owner to type the exact Collabspace name before enabling confirmation. There is no archive action.
- **Removal confirmation:** Confirm removal and explain that the member immediately loses access and their open tasks become unassigned; the remaining team keeps chat and task history. Do not offer the owner an action to leave their own Collabspace.
- **Privacy:** The Collabspace is available only to current members. Do not mark it as a public space or expose private membership on public opportunity posts.
- **Related flow:** J-04 in `APP_FLOW.md`.

### Collabspaces list

- **Purpose:** Let a member find and open Collabspaces they belong to.
- **Layout:** Reuse the app shell and align its content width and page padding with the other signed-in pages. Omit a redundant visible page heading; navigation already identifies the destination. Show a compact name search, grid/list view controls, and a clear Create Collabspace action that remains available in either view. Default to list view. Keep the page focused; avoid a dashboard rail or extra metrics.
- **Search:** Show a compact name search with the placeholder “Search spaces”, including when the member has only one space. Filter locally as they type and show a concise no-match message.
- **Creation:** Show a clear Create Collabspace action. A member can create a standalone space without first publishing an opportunity.
- **Space items:** In both list and grid views, omit the Collabspace's own icon/avatar. Keep member avatars beside the member count. Grid cards use a taller, rounded bordered tile with the space name on the first line and member context at the bottom. List view uses compact, full-width rows with a single-line space name, member context, avatars, and a trailing chevron, separated by subtle horizontal rules. Use two grid columns on mobile and up to three on wider screens. Keep one Create Collabspace action in the page header rather than repeating it as a tile. Open a space item to enter it.
- Show a small unread group-message count on a space item when its count is nonzero; group messages do not create private-chat notifications.
- **Access:** List only spaces the member currently belongs to.
- **Related flow:** J-04 in `APP_FLOW.md`.

### Collabspace overview (4.3)

- Reuse the app shell. Provide a member-only list and a direct overview URL for each space; opening an item shows space identity and current members with Owner/Admin labels where applicable.
- Keep the Chat and Tasks tabs visible in the Collabspace header. The page has one right-side details drawer; its main view contains space identity and actions, and its Members view contains searchable member rows and role actions.
- The group chat shows persisted messages in chronological order, loads older history on request, and delivers new messages live to current members. Show an unread count in the Collabspaces list and clear it as the member reads through messages. Group messages do not create notifications.
- Let the page use the available width and reflow its content on narrow screens.

### Notifications

- **Incoming collaboration requests:** Show pending requests on the member's Open or Paused opportunities. Include the opportunity context, optional message, and the requester's public profile with useful profile details. Do not show requests on deleted or completed opportunities. Accept and Decline are available in the request review context; the requester is notified only after acceptance.

- **Purpose:** Give members one place to see incoming requests, invitations, and relevant activity alerts.
- **Layout:** Reuse the app shell and show one straightforward chronological list. Clearly mark unread items. Do not add separate tabs, filters, or dashboard counts.
- **Incoming requests and invitations:** Show who sent it and the relevant opportunity or Collabspace context. Opening the item takes the recipient to a review view with the sender's profile and context; accept or decline there rather than directly in the list.
- **Message alerts:** A new private message creates an alert that opens the relevant private chat. Collabspace group messages remain inside their Collabspace rather than appearing in the Chat destination. Comments do not create notifications.
- **Empty state:** Center the concise empty message in the available content area while keeping the heading and refresh action at the top.
- **Content:** Keep rows concise and scannable, with clear sender identity and destination. Avoid decorative subtitles and unrelated actions.
- **Related flows:** J-01, J-02, J-03, and J-04 in `APP_FLOW.md`.

### Request review

- **Purpose:** Let a recipient review the sender and relevant context before accepting or declining an incoming request or invitation.
- **Entry:** For M5 profile chat requests, open the pending item in Chat. Later request types open from Notifications. Do not put accept/decline controls directly on a notification row.
- **Context:** Show the sender's profile with a way to view the full profile, plus the relevant context: opportunity and optional message for a collaboration request, profile for a chat request, or standalone Collabspace for a Collabspace invitation. Reuse the same layout while varying context and actions by request type.
- **Collaboration request actions:** Offer Accept into private chat, Add to Collabspace, and Decline. Adding opens a picker containing only spaces the opportunity owner owns or administers. If no eligible space exists, explain that a Collabspace must be created first and offer a create action. Creating the space does not resolve the request; after creation, select it and accept. Canceling either step leaves the request pending.
- **Chat request actions:** Offer Accept and Decline. Acceptance opens the private conversation.
- **Invitation actions:** Offer Accept and Decline. Acceptance opens the private chat or adds the recipient to the invited Collabspace, depending on the invitation.
- **Feedback:** Confirm successful actions clearly. Declining sends no notification to the sender; the sender sees the declined status in Requests.
- **Content:** Keep the request and its context central, with only the actions relevant to that request type. Avoid unrelated links and dashboard elements.
- **Related flows:** J-01, J-02, J-03, and J-04 in `APP_FLOW.md`.

### Chat

- **Purpose:** Let members continue accepted one-to-one private conversations.
- **Layout:** Use a full-height two-pane conversation layout within the EthioDev app shell. On desktop, let the chat fill the space beside main navigation, with the conversation list slightly wider than the navigation sidebar and the selected private chat filling the remaining space. Separate the panes with a divider. At narrower widths, show one pane at a time. Give each selected conversation a direct `/messages?conversation=:id` link. The legacy `/chat?conversation=:id` URL redirects to this route. Clicking Messages navigation returns to `/messages`. Keep the chat area full height and do not leave unused space above mobile navigation.
- **Conversation list:** Include active private chats only. Put a conversation search field at the top; filter the list by participant name and username. Show each conversation as a rounded, individually bordered row. Mark the selected row with a soft selected background and a slim green left accent, without a bright full-row outline. Show the other member's name, a one-line latest message preview, latest message time aligned beside the name, and unread count at the row's edge. Format the latest message time as a local time for today, a weekday for the past seven days, and abbreviated month/day for older messages. Order by recent activity. Let the list fill the available chat area. Collabspace group chats are accessed inside their Collabspace and do not appear here.
- **Message history:** Group messages by day with a centered date pill and place the local time inside the bubble at lower right. Every persisted message has a visible three-dot action button. Copy is available for any message; Edit and Delete are available only for the current member's own messages. Keep the action menu within the conversation pane and flip it above the trigger when there is not enough room below.
- **No conversation selected:** Center a message icon above “Your private chats” and the concise prompt “Choose a conversation to view your messages.” Use a brief fade-in, and disable it when reduced motion is preferred.
- **Conversation details:** The conversation-info control opens a 380px right-side details panel. At 1025px and above the panel is a docked column; below 900px it overlays the chat pane. Docked open/closed is remembered in `localStorage` (`chat:detailsPanelOpen`) for all conversations and defaults to closed; overlay widths always start closed and do not overwrite the saved docked value. The close control or Escape dismisses it. Show the participant identity and profile link, an Invite to Collabspace action, mute control, and Delete chat. Keep Delete chat as a regular labeled action with the existing confirmation; do not create a separate danger section. Conversation rows select the conversation and have no separate action menu.
- **Conversation deletion:** Deleting requires a warning that the conversation is removed for both participants and ends the chat; do not offer a delete-for-me option.
- **Requests:** During M5, incoming chat requests appear as selectable rows in Chat. Selecting a request shows its sender and Accept / Decline actions in the conversation pane; accepting replaces the request view with the new conversation. The shared Notifications screen is planned outside M5 as T-58.
- **Related flows:** J-01, J-02, and J-03 in `APP_FLOW.md`.

## 6. Interaction and UI states

- **Navigation and controls:** Provide visible hover, keyboard-focus, pressed, and disabled states. Clearly distinguish the selected Discover tab.
- **Data loading and failures:** Show a clear loading status while data is being fetched. Distinguish an empty result from a failed request. Explain failures in concise language and provide a retry action when the request can be repeated safely. Keep successful results visible after recovery.
- **Mobile Discover search:** Hide the persistent search field and Filters button on narrow screens. Put an icon-only search button beside the Opportunities and Developers tabs with an accessible name and a target at least 44px high. Opening search reveals the query field, Filters control, and Cancel action while keeping the current tab, query, filters, and feed position. Filters remain within the open search state.
- **Discover tabs:** Present Opportunities and Developers in one shared segmented control on desktop and mobile. Use a dark track matching the search field, equal-width tabs, and a quiet green-tinted selected pill without an outline. Keep inactive text muted and brighten it on hover. Use a short sliding transition that is disabled for reduced-motion preferences. Expose the selector as an accessible tab list, with one tab in the page tab order and arrow-key navigation.
- **Feed loading and empty states:** Preserve the Discover context while posts load. If no opportunities match, show a concise empty state with a way to adjust search or filters; do not fill it with metrics or recommendations.
- **Post text:** Long text expands inline and can be collapsed again. Keep the user’s position in the feed.
- **Comments dialog:** Opening and closing comments must preserve feed position. The dialog should distinguish loading, no comments, comments disabled, and comment submission states.
- **Request form:** Clearly show when submission is in progress and give success or recoverable error feedback without losing the optional message.
- **Comment deletion:** Provide clear feedback when a comment is deleted. Deleting a comment removes only that comment.

## 7. Accessibility

- Use semantic structure and meaningful labels for navigation, post actions, tabs, and dialogs.
- Ensure keyboard access and visible focus; dialogs must support keyboard navigation and a clear close action.
- Maintain readable contrast on dark surfaces and do not convey status or selection by color alone.
- Give icon-only controls accessible names and provide alternative text for meaningful avatars or images.
- Respect reduced-motion preferences for expansion and dialog transitions.
- Ensure mobile controls have practical touch targets and do not require horizontal scrolling to use post actions.

## 8. Content guidelines

- **Tone and terminology:** Friendly, clear, and developer-focused. Use Collabspace for the team space and Opportunity for a collaboration post.
- **Labels and messages:** Prefer plain social language. Avoid decorative subtitles, technical status jargon, promotional badges, invented metrics, and role labels that are not part of the member's public profile. Use helper text only when it clarifies a control or action.
- **Dates, numbers, and localization:** The interface is English. User-authored profile and post text may be in English or Amharic. Format post timestamps compactly and consistently.
- **Errors:** Explain what happened in concise language and offer a clear next step when one exists.
