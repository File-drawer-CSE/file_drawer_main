# The File Drawer website

The React + Vite front end of The File Drawer, styled with the brand kit in [`brand/`](brand/). It gets all of its data from the Python API in [`src/file_drawer/api.py`](../file_drawer/api.py).

## Run it

Start the API first (from the repository root), then the website:

```bash
uvicorn file_drawer.api:app --reload    # terminal 1, from the repository root
cd src/frontend
npm install                              # first time only
npm run dev                              # terminal 2, http://localhost:5173
```

The dev server forwards every `/api` request to the API at `http://127.0.0.1:8000` (see [`vite.config.js`](vite.config.js)), so the browser treats the site and the API as one.

`npm run build` writes the static site to `dist/`. In production the API serves that folder itself, so one server runs the whole site; see **Deploying** in the [main README](../../README.md#deploying).

## Where things are

| Folder | What's in it |
|---|---|
| `src/pages/` | One file per page: search results, study page, deposit form, My drawer, Admin, log-in and password pages |
| `src/components/` | Pieces shared between pages, such as the study card and the header |
| `src/lib/api.js` | Every call to the API |
| `src/lib/auth.jsx` | Who is logged in |
| `brand/` | Colors, fonts, logos and component guidelines |
