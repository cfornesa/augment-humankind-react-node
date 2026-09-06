## Goal

Give the public React shell a data-driven visual system and visitor-controlled
light/dark/system theme behavior that preserves the PHP reference's accessible
public presentation without moving persisted theme code into the parent page.

## Acceptance criteria

- [ ] Public CSS uses a documented token layer for approved light/dark site colors across the shell, content cards, controls, forms, comments, errors, embeds, and footer.
- [ ] Visitors can choose System, Light, or Dark through an accessible control; the choice is local-only, survives reloads, follows OS changes in System mode, and falls back to the site's configured default when no choice exists.
- [ ] Light and dark logo variants follow the effective visitor mode, including an explicit visitor override rather than only the OS media query.
- [ ] The public shell, blog, portfolio, detail pages, forms, comments, embeds, errors, and responsive navigation use the same visual language with visible focus, readable contrast, semantic status/alert messaging, and reduced-motion behavior.
- [ ] Persisted custom theme HTML/CSS/JS remains in the existing opaque-origin sandboxed iframe; parent theme application only accepts the existing allowlisted, sanitized token values.
- [ ] Representative populated, empty, error, desktop, 320px, 375px, and 390px visual states are browser-checked against the PHP-derived reference inventory, with no console errors.

## Out of scope

- Public URL or database schema changes.
- Visitor preference persistence to a profile or server contract.
- Route/gallery parity work in #65 or admin information architecture in #67.
- Loosening the custom runtime sandbox or CSP.

## PM/design pass

- **Status:** COMPLETE — PM, engineer, QA, reconciliation, and GitHub closure complete.
- **Remote issue:** https://github.com/cfornesa/augment-humankind-react-node/issues/66
- **Reference inventory:** `legacy/` remains read-only. PHP public styles/templates and the deployed rewrite are the reference sources; the visual baseline covers shell/header, home, blog list/detail, portfolio populated/empty, detail/error, forms/comments, embeds, and narrow navigation states.
- **Token mapping:** `background`, `foreground`, `primary`, `primary_foreground`, `secondary`, `secondary_foreground`, `accent`, `accent_foreground`, `muted`, `muted_foreground`, `destructive`, and `destructive_foreground` map to CSS `--color-*` variables. Surface, panel, input, focus, and overlay roles must derive from those tokens rather than fixed light-only colors.
- **Component mapping:** `SiteHeader`/brand and theme control; hero/section headings; content cards/grids; forms and comments; runtime/iframe surfaces; status/error/empty states; footer and responsive navigation.
- **Discovery gate:** Searched `_docs/tasks.md`, `.local/tasks/`, `BACKLOG.md`, `docs/github-issues.md`, and remote issue list; #66 is the single matching issue and #67 remains the next open issue.
- **Next action:** Engineer the token and visitor-preference boundary, then run the full quality suite and visible browser checks.

## Evidence and pending items

- **Evidence:** `npm run typecheck`, `npm run test`, `npm run build`, and `git diff --check` passed; visible local browser verified error and empty portfolio states, semantic theme controls, Dark selection, and reload persistence; `## QA: PASS` posted to GitHub and issue closed.
- **Pending verification:** None for this issue.
- **Durable memory link:** `.agents/memory/theme-runtime-boundary.md`; `.agents/memory/accessibility-and-browser-evidence.md`

## Constraints

- Active implementation boundary: `apps/web/` only unless tests require a narrowly scoped API change.
- No new dependencies.
- Preserve public URLs, opaque-origin runtime isolation, and the existing allowlisted token sanitizer.
