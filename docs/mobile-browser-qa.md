# AH-07-mobile browser QA

Manual visible-browser evidence captured on 2026-08-29 against the local
Vite/Express development server and the populated local rewrite database.

## Results

The public shell was checked at CSS viewport widths 320px, 375px, and 390px
for `/`, `/blog`, `/portfolio`, `/blog/posts/118`,
`/portfolio/exhibit/reclaiming-my-narrative`, `/search`, and
`/not-a-real-page`.

The form-bearing `/contact` route was also checked at all three widths; its
controls stayed within the content column (235px, 290px, and 305px wide,
respectively) with no document overflow.

The development-only `?__fixture=empty` and `?__fixture=loading` query modes
were also checked in the visible browser at 375px. The empty fixture completed
successfully and rendered the published-page empty state; the loading fixture
kept the `Loading public content…` status visible long enough to inspect its
`role="status"` landmark. These modes are disabled outside Vite development
builds and do not call the API or database.

- No route had document overflow beyond the viewport.
- Header branding and navigation remained readable; navigation links measured
  at least 44px high.
- Primary buttons measured at least 44px high.
- Each route retained a semantic `main` landmark and labelled primary
  navigation.
- The visible browser reported no console errors or warnings.
- Keyboard focus was visible on the branding link with a 3px outline.
- The 320px screenshot no longer showed the horizontal scrollbar caused by
  the former `body { min-width: 320px }` rule.

## Repeatable check

`node scripts/verify-mobile.mjs` checks the responsive CSS and fixture contract
without adding a dependency. The visible browser run above remains required
because source assertions cannot prove actual layout, clipping, or rendered
browser output.
