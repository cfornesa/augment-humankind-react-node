## Goal

Make the existing protected React admin surfaces navigable as one responsive
operator console, with persistent information architecture, active context,
keyboard-safe navigation, and consistent admin state styling.

## Acceptance criteria

- [ ] Every catalogued admin GET route lands on an existing React operator surface; the shell groups content, portfolio, operations, integrations, settings, and account destinations and marks the active route.
- [ ] Admin navigation is keyboard-operable and responsive at narrow widths without hiding the public-site return or account settings links.
- [ ] Existing pages, posts, media, forms, pieces/versions/templates, exhibits/collections, categories, feeds, integrations, features, public copy, site identity/theme, users/AI settings, moderation, and trash editors remain reachable without changing APIs, authorization, CSRF, or mutation semantics.
- [ ] Shared admin cards, forms, status/error/empty notices, destructive actions, ordering controls, and focus states use the admin visual layer.
- [ ] Visible browser QA covers unauthenticated protection plus isolated authenticated admin shell navigation and representative create/edit/reorder/trash workflows when an isolated fixture is available.

## PM/design pass

- **Status:** COMPLETE — PM, engineer, QA, reconciliation, and GitHub closure complete.
- **Remote issue:** https://github.com/cfornesa/augment-humankind-react-node/issues/67
- **Screen inventory:** React route classifiers and components cover the PHP admin domains; this issue supplies the missing shared shell and contextual navigation around those components.
- **Navigation groups:** Content (`/admin`, pages, posts, media, forms, categories); Portfolio (pieces, platform collections, exhibit collections, exhibits); Operations (comments, trash, feed sources/imports); Integrations (platform connections); Settings (site identity, public copy, features, AI settings, user profiles); Account (`/user/settings`); public return (`/`).
- **Interaction mapping:** Existing editor components retain their forms, pickers, reorder buttons, confirmations, validation messages, status/empty/error roles, and CSRF-protected POST calls. No new API contract is introduced.
- **Discovery gate:** Searched `_docs/tasks.md`, `.local/tasks/`, `BACKLOG.md`, `docs/github-issues.md`, and the authenticated issue list. #67 is the only remaining matching issue; #65 and #66 are closed.
- **Next action:** Engineer the shared admin shell and run automated plus visible protection/navigation QA.

## Evidence and pending items

- **Evidence:** `npm run typecheck`, `npm run test`, `npm run build`, and `git diff --check` passed; visible local browser verified unauthenticated `/admin` protection plus grouped navigation, active context, account settings, and public-site return; `## QA: PASS` posted to GitHub and issue closed.
- **Pending verification:** None for this issue.
- **Durable memory link:** `.agents/memory/accessibility-and-browser-evidence.md`; `.agents/memory/theme-runtime-boundary.md`

## Constraints

- Active implementation boundary: `apps/web/` and this task record.
- No new dependencies, schema, public URL, OAuth, or API contract changes.
- Legacy remains read-only; all admin mutations require isolated fixture data.
