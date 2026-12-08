# The File Drawer website

A Vite + React prototype of the File Drawer site, styled entirely with the brand kit in [`brand/`](brand/).

## Run it

Node.js is installed through the project's conda environment (`nodejs>=20` is in `environment.yaml`).

```bash
conda env update -f environment.yaml   # first time only, adds Node to the cse583 env
conda activate cse583
cd frontend
npm install                             # first time only
npm run dev                             # http://localhost:5173
```

`npm run build` writes a static site to `frontend/dist/`.

## Deploy on Vercel

The site is a static build, so Vercel hosts it on the free Hobby plan.

1. On vercel.com, go to **Add New → Project** and import `File-drawer-CSE/file_drawer_main`. The Vercel GitHub app may need an org owner to approve access to `File-drawer-CSE`.
2. Set **Root Directory** to `frontend`. Vercel detects everything else (Vite, `npm run build`, output `dist`).
3. Deploy. The production URL builds from `main`, and every other branch gets its own preview URL. Each push redeploys automatically.

If the GitHub app can't be approved, deploy from this folder instead: run `npx vercel login`, then `npx vercel --prod`.

`vercel.json` does two things:

- It sends every path to `index.html`, so links like `/record/2` work when opened directly or refreshed.
- It adds `X-Robots-Tag: noindex, nofollow`, together with a matching meta tag in `index.html`.

**The site is deliberately hidden from search engines** while it shows fictional sample studies. Anyone with the link can still use it. To make it indexable once real records are connected:

- Remove the `headers` block from `vercel.json`.
- Remove the robots meta tag from `index.html`.
- Add a `public/sitemap.xml`.

Do not block crawlers with `robots.txt` to hide pages: a crawler that can't fetch a page never sees its noindex instruction.

## Pages

| Route | Page |
|---|---|
| `/` | Home: search-first hero, recent deposits, browse by subfield, why deposit, deposit call to action |
| `/search?q=…` | Results: SearchBar, FilterSidebar (outcome, subfield, design, openness, year), RecordCards, sort, pages. Filters live in the URL. |
| `/record/:id` | Record: CitationBox (APA, BibTeX, RIS, Chicago), results table, methods, files, metadata export, related studies |
| `/login`, `/signup` | Email accounts and a "Continue with ORCID" button |
| `/profile` | My drawer: deposits with review status and DOI, drafts, account settings (sign-in required) |
| `/deposit` | Five-step deposit form with draft saving and validation (sign-in required) |
| `/about` | Why null results matter, how it works, guidelines, FAQ, contact, terms |

## What is real and what is simulated

This is a **frontend prototype**. Nothing is sent to a server.

- **Sample records** in `src/data/records.json` are fictional, using the test DOI prefix `10.5072`. The site labels them as samples.
- **Accounts** live in the browser's `localStorage`, with passwords stored as SHA-256 hashes. **ORCID** sign-in logs into a demo account.
- **Deposits** are saved in `localStorage`. File uploads keep only the name and size. "Simulate approval" in My drawer stands in for a moderator minting a DOI.

## Connecting the backend

`src/lib/api.js` is the only data layer. Its functions mirror the FastAPI endpoints in `src/file_drawer/api.py`:

| Frontend | Backend |
|---|---|
| `searchRecords({ q, filters, … })` | `GET /records?q=&domain=&methodology=&outcome=` |
| `getRecord(id)` | `GET /records/{id}` |
| `saveDeposit(owner, data, status)` | `POST /records` |

**Search filtering is owned by a teammate and is not designed here.** The filter sidebar on `/search` and the facet logic in `searchRecords` (`FACETS` in `api.js`) are placeholders, there only so the page can be demoed. Replace them freely when the backend search is connected.

To connect them, replace each function body with a `fetch()` to the API. The CORS settings already allow `localhost:5173`. The backend needs these additions first:

- The fields the RecordCard expects: `hypothesis`, `design`, `n`, effect estimate and CI, power, `doi`, `flags`, `files`, `license`.
- Users and authentication.
- File storage.
- Facet counts.

## Structure

```
src/
  components/   SiteHeader, SiteFooter, SearchBar, RecordCard, StatsStrip, OutcomeTag,
                FilterSidebar, CitationBox, SampleDataNotice, Icon
  pages/        Home, Results, Record, Login, Signup, Profile, Deposit, About, NotFound
  lib/          api.js (mock data layer), auth.jsx, citations.js, format.js
  styles/       site.css: page layout only, every value a brand token
```

Brand rules the code follows: components use the `fd-` classes from `brand/css/components.css`. The only images are the logo files in `brand/logos/`. Icons are Lucide at 18px with a 2px stroke. Teal is used only for contributing, and there is one deposit button per view. Null results are never shown in red.
