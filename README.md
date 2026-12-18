<!--
  TEAM TODOs before Dec 18. Search this file for "TODO" and delete this comment when finished.
  1. Fill in the AI disclosure, and check your row in the team table.
-->

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/frontend/brand/logos/file-drawer-lockup-reversed.png">
    <img src="src/frontend/brand/logos/file-drawer-lockup-transparent.png" alt="The File Drawer: Null Results Repository" width="320">
  </picture>
</p>

<p align="center">
  <strong>Every study deserves a record.</strong><br>
  A searchable repository for null, inconclusive, and failed-replication results.<br>
  <a href="https://file-drawer-main.onrender.com"><strong>Visit the live site →</strong></a>
</p>

<p align="center">
  <a href="https://github.com/File-drawer-CSE/file_drawer_main/actions/workflows/testsuite.yaml"><img src="https://github.com/File-drawer-CSE/file_drawer_main/actions/workflows/testsuite.yaml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-145580" alt="Python 3.10+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0d9082" alt="License"></a>
</p>

---

## Why The File Drawer?

Most studies that find nothing never get written up. In a well-known audit of social science experiments, **about 65% of studies with null results were never even written up**, compared with roughly 4% of studies with strong results (Franco, Malhotra, & Simonovits, 2014, *Science*). Those results end up in a file drawer. The next researcher with the same question has no way to know it has already been tested, so they spend time, money, and participants running it again.

The File Drawer makes depositing a null result take minutes instead of a full paper. It stores each study with structured metadata (hypothesis, constructs, measures, population, design, N, effect size and confidence interval, power), so researchers can search by research question **before** they run a study.

> **A null is a finding.** A well-powered study that rules out an effect is useful evidence. The File Drawer treats it that way.

## Who is this for?

- **Researchers planning a study** who want to check whether their hypothesis has already been tested and come up empty.
- **Researchers with unpublished null results** who want a citable home for work that won't become a paper.
- **Meta-analysts and systematic reviewers** looking for the unpublished studies that publication bias hides.
- **Students and research assistants** learning what has and hasn't worked in their area. No programming experience is needed to browse the repository.
- **Developers** who want to extend the package or build on its search tools.

## Features

| Component | What it does | Code | Design issues |
|---|---|---|---|
| **Database** | Stores studies, files and accounts in SQLite, and upgrades older databases in place | [`database.py`](src/file_drawer/database.py) | [#15](https://github.com/File-drawer-CSE/file_drawer_main/issues/15), [#16](https://github.com/File-drawer-CSE/file_drawer_main/issues/16), [#17](https://github.com/File-drawer-CSE/file_drawer_main/issues/17) |
| **Search & Filter Engine** | Finds studies by keyword, title, author or hypothesis, and filters by outcome, subfield, design, openness and year | [`search.py`](src/file_drawer/search.py) | [#18](https://github.com/File-drawer-CSE/file_drawer_main/issues/18), [#19](https://github.com/File-drawer-CSE/file_drawer_main/issues/19), [#20](https://github.com/File-drawer-CSE/file_drawer_main/issues/20) |
| **Entry Record Manager** | Saves and validates study records and moves them through review (draft, in review, published, returned) | [`records.py`](src/file_drawer/records.py) | [#6](https://github.com/File-drawer-CSE/file_drawer_main/issues/6) |
| **Upload, File Storage & Download** | Stores each study's data, code and documents (up to 50 MB each) and serves them for download | [`storage.py`](src/file_drawer/storage.py) | [#6](https://github.com/File-drawer-CSE/file_drawer_main/issues/6) |
| **Account & Authentication Manager** | Sign-up, log-in, hashed passwords, password resets, and admin rights | [`accounts.py`](src/file_drawer/accounts.py), [`admin.py`](src/file_drawer/admin.py) | [#11](https://github.com/File-drawer-CSE/file_drawer_main/issues/11) |
| **Web API** | Connects the website to everything above, and enforces who may see and change what | [`api.py`](src/file_drawer/api.py) | [#9](https://github.com/File-drawer-CSE/file_drawer_main/issues/9) |
| **Web Interface** | A point-and-click site for searching, depositing and reviewing studies | [`src/frontend/`](src/frontend/) | [#9](https://github.com/File-drawer-CSE/file_drawer_main/issues/9), [#10](https://github.com/File-drawer-CSE/file_drawer_main/issues/10), [#11](https://github.com/File-drawer-CSE/file_drawer_main/issues/11), [#12](https://github.com/File-drawer-CSE/file_drawer_main/issues/12), [#13](https://github.com/File-drawer-CSE/file_drawer_main/issues/13), [#14](https://github.com/File-drawer-CSE/file_drawer_main/issues/14) |

Full component specifications are in the [repo Issues](../../issues). User stories and use cases are in [`design/`](design/).

## Installation

Requires Python 3.10 or newer. Running the website locally also needs **Node.js 20+**, which includes `npm`. The Python package, the tests and the Quick start below don't need Node.

```bash
# 1. Clone the repository
git clone https://github.com/File-drawer-CSE/file_drawer_main.git
cd file_drawer_main

# 2. Create an environment, with ONE of these options:
# Option A (easiest): conda installs Python, Node.js and npm together
conda env create -f environment.yaml
conda activate cse583

# Option B: a Python venv. This does not include Node.js; install that separately (see below)
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install the package
pip install .

# For development (tests and linting):
pip install -e ".[dev]"
```

**Getting Node.js without conda.** Install the Node.js 20 LTS from [nodejs.org](https://nodejs.org). On Ubuntu, use [nvm](https://github.com/nvm-sh/nvm) (`nvm install 20`) rather than `apt install nodejs npm`, whose version is often too old. Check it worked with `node --version` (20 or higher) and `npm --version`.

## Quick start

The search engine can be used directly from Python:

```python
from file_drawer.search import add_record, connect, search_records

db = connect(":memory:")  # or a file path, e.g. "file_drawer.db", to keep the data
add_record(
    db,
    title="Recalling past charitable acts does not reduce subsequent donations",
    abstract="We did not detect a difference in donations between conditions.",
    authors="Halvorsen, T.",
    domain="Social psychology",
    methodology="Experiment",
    outcome="null",
)

# testing that a record is made
for study in search_records(db, q="charitable donations"):
    print(study["title"], "|", study["domain"], "|", study["outcome"])
```

Example output:

```
Recalling past charitable acts does not reduce subsequent donations | Social psychology | null
```

To run the full website instead, see [Running the website](#running-the-website).

A longer walkthrough, from deposit through review to search, is in [`examples/walkthrough.py`](examples/walkthrough.py). Run it with `python examples/walkthrough.py`.

### Data

The live site is seeded with two real, unpublished studies by MJ Schneider and Cheryl Kaiser (University of Washington). Each was deposited through the website and approved through the admin review, just as any new study would be.

| Source | What we use it for | How to get it |
|---|---|---|
| **Study 1:** *Past self-continuity is not associated with intellectual humility, engagement across differences or polarization* (online survey, N = 107) | A null result: anonymized survey responses (`file_drawer_NSF.csv`) with its regression results in the record | [Record 1](https://file-drawer-main.onrender.com/record/1) on the live site |
| **Study 2:** *Self concept change in the transition to college: The moderating role of first-generation identity* (UW subject pool, N = 287) | An underpowered result (65% power for the moderation test): write-up (PDF), anonymized pilot data (`pilot_data.csv`) and R analysis code (`pilot_code.Rmd`) | [Record 2](https://file-drawer-main.onrender.com/record/2) on the live site |

The data files are stored on the site's server, not in this repository, and can be downloaded from each record page. The examples and tests use small made-up studies, so they run without these files.

**Limitations:** the repository currently holds two studies, both by the same authors and in one subfield (social psychology). Neither was preregistered. Metadata is entered by depositors and checked by an admin, not independently verified.

## Repository structure

```
file-drawer/
├── README.md
├── LICENSE
├── pyproject.toml
├── design/
│   ├── user_stories.md
│   ├── use_cases.md
│   ├── <technology review presentation>
│   └── <final presentation PDF>
├── examples/
│   └── walkthrough.py        # deposit, review and search, start to finish
├── src/
│   ├── file_drawer/          # Python backend
│   │   ├── api.py            # JSON API the website calls (FastAPI)
│   │   ├── search.py         # full-text search and filters
│   │   ├── records.py        # saving, reviewing and deleting studies
│   │   ├── accounts.py       # accounts, password hashing, sessions
│   │   ├── storage.py        # uploaded files and the data folder
│   │   ├── database.py       # SQLite schema and upgrades
│   │   └── admin.py          # file-drawer-admin command
│   ├── frontend/             # React + Vite web app
│   │   └── brand/logos/      # logo files
│   └── prototype/            # proof of concept scripts (not part of the main application)
│       └── account_auth_manager.py # PBKDF2 password hashing prototype
├── test/
│   └── test_*.py
├── Dockerfile                # builds the deployable site (website + API)
├── render.yaml               # Render hosting settings
└── .github/
    └── workflows/
        └── testsuite.yaml    # tests, coverage, and ruff on every push
```

When the website runs, it keeps its database and uploaded files in `data/` (set `FILE_DRAWER_DATA` to use another folder). That folder is not committed.

## Running the website

The website has two parts that run side by side: the Python API (`src/file_drawer/api.py`) and the React front end (`src/frontend/`). You need Python 3.10+ and Node.js 20+. If `npm` isn't found, see [Installation](#installation).

```bash
# Terminal 1: the API, at http://127.0.0.1:8000 (interactive docs at /docs)
pip install -e ".[dev]"
uvicorn file_drawer.api:app --reload

# Terminal 2: the website, at http://localhost:5173
cd src/frontend
npm install
npm run dev
```

The website forwards every `/api` request to the API, so open http://localhost:5173 in your browser.

**How a study gets published**

1. A researcher creates an account, opens **Deposit a study**, fills in the five steps, attaches files (up to 50 MB each), and submits it.
2. The study waits in the admin review queue. Only the depositor and admins can see it.
3. An admin opens **Admin** in the header and approves it, or sends it back with a note saying what to fix.
4. Once approved, it appears straight away in search, the filters, the home page counts and related studies.

**Making an admin.** Sign up on the website first, then run:

```bash
file-drawer-admin make-admin you@uw.edu     # also: remove-admin, list-admins
```

Admins can approve or return submissions, and edit or delete any study.

**Forgotten passwords.** The site doesn't send email, so a researcher who forgets their password asks an admin. The admin creates a one-time reset link (valid for an hour) under **Password reset link** on the Admin page, or with `file-drawer-admin reset-link their@uw.edu --site https://<your-site>`, and sends it to them. Signed-in researchers can change their password under **Account settings**.

## Deploying

The public site, **https://file-drawer-main.onrender.com**, runs on [Render](https://render.com) as one web service that serves both the website and the API, built from the [`Dockerfile`](Dockerfile). Its database and uploaded files are kept on a 1 GB persistent disk, so they survive restarts and redeploys. A disk needs a paid Render plan; check Render's current pricing. All settings are in [`render.yaml`](render.yaml).

First-time setup (one team member, about 10 minutes):

1. Sign in to Render with GitHub, choose **New → Blueprint**, and pick this repository. Render reads `render.yaml`; approve the plan and the disk.
2. When the deploy finishes, open the `https://file-drawer….onrender.com` address Render shows.
3. Sign up on the live site. Then, in the service's **Shell** tab on Render, run `file-drawer-admin make-admin you@uw.edu`.

After that, every push to `main` redeploys the site automatically, and the data stays on the disk.

**Keeping the data.** Render replaces the container on every deploy, so only the disk mounted at `/var/data` survives. The site refuses to start without that disk: the deploy fails with "is not a persistent disk" in Render's log, and the previous version keeps running. If you see that message, add the disk on the service's **Disks** page (mount path `/var/data`) and deploy again.

## Development

Run the tests with coverage:

```bash
pytest --cov=file_drawer --cov-report=term-missing
```

Check the style with [ruff](https://docs.astral.sh/ruff/):

```bash
ruff check .
ruff format --check .
```

Continuous integration runs the tests, coverage, and the linter on every push and pull request through GitHub Actions (`.github/workflows/`). Docstrings follow [NumPy style](https://numpydoc.readthedocs.io/en/latest/format.html).

## Team

<!-- Each member: check your row and add anything missing. -->

| Member | Contributions |
|---|---|
| **MJ Schneider** ([@mjschneider42](https://github.com/mjschneider42)) | Project concept and coordination; user stories, use cases and component specifications (issues); technology review presentation; brand, logo and React web interface; connecting the website to the backend (accounts, uploads, admin review, deployment); LICENSE and README; HW3 website tests |
| **Abhi Sidhu** ([@AbhirajS09](https://github.com/AbhirajS09)) | Use cases; technology review presentation; final presentation (background, data, use cases, demo, design, project structure, lessons learned); environment setup; HW3 tests for the search module |
| **Aseel Rawashdeh** ([@AseelR](https://github.com/AseelR)) | Search and filter engine (`search.py`) and the first API; package structure (`src/file_drawer/`, `test/`); `.gitignore` and the CI workflow; technology review presentation; HW3 search tests |
| **Lay Heng Teng** ([@lht-uw](https://github.com/lht-uw)) | Technology review presentation; package naming; account and authentication design (password hashing tests, which the site's `accounts.py` follows); use cases; reviewing HW3 tests |

## Use of generative AI

<!-- TODO: each team member should add how they used AI. Be specific about what was generated and what was reviewed or changed by a person. -->

We used generative AI tools during development as described below. A team member reviewed, tested, and edited all AI-assisted output before it was committed.

- **Claude (Anthropic)** helped with:
  - Literature search on prior null-results venues (e.g., PsychFileDrawer.org, JASNH) and checking the Franco et al. (2014) statistic against the original paper
  - Brainstorming candidate software components from our use cases
  - Building the brand system (colors, type, UI components) from our original logo
  - Debugging configuration (e.g., a `pyproject.toml` parsing error caused by smart quotes)
  - Drafting this README and our project-tracking checklist
  - Lay Heng used Claude to find Python packages that are commonly used for search and filter (e.g., Tantivy-py, Whoosh, txtai, and Django Filter), then Lay Heng went directly to the GitHub of these Python packages to independently verify the functions of the packages. 
- **Claude Code (Anthropic)** helped write the code that connects the website to the Python backend: the API routes, accounts and sessions, file uploads, the admin review workflow, the database schema upgrade, the matching front-end changes, and their tests. MJ Schneider directed the design (server-side accounts, admin review before publishing, real file storage) and reviewed the changes. It was verified with the automated test suite (`pytest`, including permission and upload tests), `ruff`, and by running the API and website together and walking through deposit, review, search, download and deletion.
- TODO: other tools such as GitHub Copilot or ChatGPT, and what they were used for
- TODO: say whether any code in `src/` or `test/` was AI-generated and how it was verified
- Lay Heng used Google Gemini to find resources on how account creation works (e.g., medium article "What really happens when you create an account on a website?") and resources on how to implement password hashing  (e.g.,
FreeCodeCamp.com "How to Perform Secure Hashing Using Python's hashlib Module"). Lay Heng then went directly to the medium article to read if it aligned with the project goals. Lay Heng went to the FreeCodeCamp website to learn more about how to implement password hashing via hashlib, and wrote up a prototype  inspired by the article's code with additional features (account_auth_manager.py was inspired mostly from FreeCodeCamp.com's article) laid out recommended by Open Worldwide Application Security Project (from FreeCodeCamp's recommendation).
- Aseel Rawashdeh used ChatGPT to help identify potential technologies for implementing the search and filtering functionality, including SQLite FTS5, Tantivy-py, and Elasticsearch. I also independently researched these options through Google searches, developer forums (Reddit, Stack Overflow, and Medium), official documentation, and explanatory videos. AI helped refine the options and identify challenges of implementation that guided our decision. I also used ChatGPT to assist with planning and implementing the initial SQLite FTS5 database prototype. It provided some starter code and scaffolding for the database structure, keyword search, metadata filtering, and FastAPI integration. I used this as a starting point for development, consulted documentation to better understand the implementation, and tested the functionality locally. 

- **ChatGPT (OpenAI)** helped with:
  - Brainstorming and refining user stories, use cases, and candidate software components
  - Identifying and comparing candidate technologies for the search and filter engine
  - Providing guidance on GitHub workflows, environment setup, and troubleshooting
  - Drafting, organizing, and reviewing the final project presentation
  - Providing guidance on verifying software functionality and reproducibility through a fresh installation and an end-to-end demonstration
  - Abhi Sidhu reviewed and revised AI-generated content before incorporating it into the project and independently performed the fresh-installation verification and end-to-end software demonstration.

## Acknowledgments

Built for CSE 583 (Software Development for Data Scientists) at the University of Washington, Autumn 2026.

Franco, A., Malhotra, N., & Simonovits, G. (2014). Publication bias in the social sciences: Unlocking the file drawer. *Science, 345*(6203), 1502–1505.

## License

Released under the MIT License. See [LICENSE](LICENSE).
<!-- TODO: if your LICENSE file is a different license, change this line and the badge at the top. -->
