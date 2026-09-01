# Crawlable marketing & policy HTML (Vite SPA)

Plain HTTP fetches of KLIQ365 routes used to return only the empty React shell.
After `npm run build`, `scripts/prerender-marketing.mjs` writes static HTML under
`dist/<route>/index.html` (e.g. `dist/showcase/index.html`).

Vercel serves those files **before** the SPA rewrite to `/index.html`, so crawlers
and audit fetch tools see real titles, meta, and body copy without JavaScript.

Prerendered routes include `/showcase`, LegalPage slugs (`/terms`, `/privacy`,
`/copyright`, `/cookies`, …), plus `/appeals`, `/accessibility`,
`/law-enforcement`, `/your-privacy-rights`, and `/privacy-addendum`.

Re-run: `npm run prerender:marketing` (requires an existing `dist/` from Vite).
