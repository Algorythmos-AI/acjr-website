# ACJR website

The website of the **African Center for Justice Rights (ACJR)**. In French it is the *Centre Africain pour les Droits de la Justice (CADJ)*, and in Arabic *المركز الافريقي للحقوق والعدالة*. ACJR is a Paris-based human-rights association under the French law of 1901.

The site is static, built with Astro, and published in French, English and Arabic (right-to-left). See `PLAN.md` for the design and the information architecture, and `CONTENT-REVIEW.md` for what still needs the client's input.

## Getting started

```sh
npm ci
npm run dev            # http://localhost:4321/fr/
npm run build          # production build in dist/ (drafts excluded)
npm run build:drafts   # build in dist-drafts/ that includes draft news
npm run build:fixtures # test-only build in dist-fixtures/ with generated news (pagination, hreflang)
```

Requires Node 22.22 or later in the 22.x line (see `.nvmrc`).

## Where things live

| Path | What |
|---|---|
| `src/content/{fr,en,ar}.ts` | All page copy. French is the source. The types in `src/content/types.ts` force every language to provide every section. |
| `src/i18n/ui.ts`, `src/i18n/routes.ts` | Interface strings, and the URL slugs for each language |
| `src/news/{fr,en,ar}/*.md` | News articles. One `translationKey` links the three language versions. |
| `src/views/`, `src/components/`, `src/layouts/` | Page templates and components |
| `src/styles/tokens.css` | Colour, type, spacing, elevation and motion tokens (contrast-checked) |
| `src/components/Illo.astro`, `src/components/Media.astro` | Line illustrations, and the slot that swaps an illustration for a licensed photo once one is added |
| `src/config/photos.ts`, `src/assets/photos/` | Licensed photos and their alt text in each language (none yet; see `CREDITS.md`) |
| `public/brand/` | Logo files served by the site. Regenerate with `scripts/brand/`. |
| `docs/brand/README.md` | Brand guide: colours, clear space, minimum sizes. Kept out of `public/`. |
| `docs/` | Source statutes and design references. **Never served.** |

### Search
Search is self-hosted [Pagefind](https://pagefind.app): `npm run build` runs `scripts/build-search-index.mjs` after `astro build`, which writes the index to `dist/pagefind/`. Only `<main data-pagefind-body>` of indexable pages is searched (not drafts, the 404 or the search page); navigation-like blocks carry `data-pagefind-ignore`. The index is built with straight apostrophes so that French elisions (« d’Istanbul ») are found by their base word. The CSP allows `'wasm-unsafe-eval'` for Pagefind's WebAssembly, and the leak guard unpacks and checks the index.

### Safety exit
The Contact page has a « Quitter le site » button (`src/components/QuickExit.astro`): a plain link to `site.quickExitUrl` that works without JavaScript, `location.replace()` with it (so Back does not return), and Esc pressed twice.

### Visual regression
`tests/visual.spec.ts` compares full-page screenshots of six templates in French and Arabic at 375, 768 and 1280 px with baselines in `tests/visual.spec.ts-snapshots/`. Fonts render differently on each system, so the baselines are Linux screenshots made in CI and the tests run only when `VISUAL=1` (CI sets it). After an intended visual change, the **Visual baselines** workflow on the pull request uploads fresh screenshots: download the `visual-baselines` artifact (`gh run download <run-id> -n visual-baselines -D tests/visual.spec.ts-snapshots`), check them, and commit them.

### Design review page
`npm run build:drafts` also builds `/styleguide/{fr,en,ar}/`, a page showing the illustrations, the media slot and the type in each language. It is never built for production.

### Publishing a news article
1. Add `src/news/fr/<slug>.md`, `src/news/en/<slug>.md` and `src/news/ar/<slug>.md`, all with the same `translationKey`.
2. Keep `draft: true` while the article is under review. Preview it with `npm run build:drafts`.
3. Set `draft: false` to publish. The home page shows the latest three articles automatically.

## Quality gate

`npm run check` must pass before every merge. CI runs it on each pull request. It runs:

1. `astro check`: types, including missing translations
2. content parity across the three languages, including news, and alt text and credits for every photo
3. WCAG contrast on every token pair
4. the production, drafts and fixtures builds
5. the leak guard: no PV, récépissé, `docs/` content, documents, the street address, draft markers or UN wordmark in `dist/`, including the unpacked search index
6. every inline script and style has its hash in the page's CSP, and no element uses an inline `style` attribute
7. budgets on every page: HTML ≤ 60 KB and own JavaScript ≤ 6 KB gzipped, illustrations ≤ 3 KB (two per page at most), and no scroll timeline folded into an `animation` shorthand
8. `html-validate` on all three builds
9. the internal link check
10. Playwright + axe-core at 375, 768 and 1280 px
11. Lighthouse in the mobile profile, which must score ≥ 95 in every category

To run the browser tests against a locally installed Chromium, set `PW_CHROMIUM=/path/to/chrome` for Playwright and `CHROME_PATH=/path/to/chrome` for Lighthouse.

## Configuration

Copy `.env.example` to `.env`:
- `SITE_URL`: the public URL, used for canonical links, hreflang and the sitemap.
- `PUBLIC_CONTACT_FORM=on`: turns the contact form on. It posts to `/api/contact` (`api/contact.mjs`), a Vercel function in the Paris region that sends each message through ACJR's Zoho Mail to contact@acjr.org, with the visitor in Reply-To. While it is unset, the form is disabled and shows a notice pointing to contact@acjr.org.
- `ZOHO_SMTP_USER` and `ZOHO_SMTP_PASS` (server only, mark them Sensitive): the Zoho mailbox that owns the contact@acjr.org alias, and an app-specific password for it (Zoho Mail → My account → Security → App passwords). Without them the endpoint answers 503 and sends nothing. `CONTACT_TO` optionally overrides the recipient.
- Turn the form on only after both server variables are set, then redeploy: `PUBLIC_CONTACT_FORM` is read at build time.

Security headers are in `vercel.json`, which also runs the leak guard as part of the Vercel build, so a leaky build cannot deploy. Astro adds a hash-based CSP to every page; hand-written inline scripts live in `src/config/inline-scripts.mjs` so their hashes are added automatically.

## Hard rules

- **No UN emblem or wordmark**, and no wording that suggests UN affiliation.
- **Never publish** the PV d'AGE, the récépissé, the statutes PDF or the street address (unless the client approves).
- **No unverified content:** sample news stays `draft: true`.
