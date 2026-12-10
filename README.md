<!--
  TEAM TODOs before Dec 18. Search this file for "TODO" and delete this comment when finished.
  1. Check that src/frontend/brand/logos/ contains BOTH file-drawer-lockup-transparent.png and file-drawer-lockup-reversed.png.
  2. Replace YOUR-ORG/file-drawer in the Installation clone command with the real GitHub path. If your workflow file isn't named ci.yml, change the badge link at the top to match.
  3. Replace file_drawer with your real package name if it is different. It must match the folder in src/.
  4. Fill in the data sources, the usage example, team contributions, and the AI disclosure.
-->

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/frontend/brand/logos/file-drawer-lockup-reversed.png">
    <img src="src/frontend/brand/logos/file-drawer-lockup-transparent.png" alt="The File Drawer: Null Results Repository" width="320">
  </picture>
</p>

<p align="center">
  <strong>Every study deserves a record.</strong><br>
  A searchable repository for null, inconclusive, and failed-replication results.
</p>

<p align="center">
  <a href="../../actions"><img src="../../actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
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

| Component | What it does |
|---|---|
| **Search & Filter Engine** | Finds studies by keyword or hypothesis and filters by field, design, sample size, and outcome |
| **Entry Record Manager** | Creates and validates study records with structured metadata |
| **Upload Service** | Deposits a study, its data files, and its materials |
| **File Storage & Download Service** | Stores deposited files and serves them for download |
| **Account & Authentication Manager** | Handles sign-in and ownership of deposits |
| **Saved Collections Manager** | Lets users save and organize studies into collections |
| **Web Interface** | A point-and-click front end for non-programmers |

<!-- TODO: remove any component you didn't build and link each row to its design issue, e.g. "(#12)". -->

Full component specifications are in the [repo Issues](../../issues). User stories and use cases are in [`design/`](design/).

## Installation

Requires Python 3.10 or newer.

```bash
# 1. Clone the repository
git clone https://github.com/YOUR-ORG/file-drawer.git
cd file-drawer

# 2. (Recommended) create a fresh environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install the package
pip install .

# For development (tests and linting):
pip install -e ".[dev]"
```

<!-- TODO: if you don't have a [project.optional-dependencies] dev group in pyproject.toml, either add one (pytest, pytest-cov, ruff) or change the line above to: pip install -e . pytest pytest-cov ruff -->

## Quick start

<!-- TODO: replace the functions below with your package's real ones. Run the example on a fresh install before submitting. -->

```python
from file_drawer import search, records

# Load the example dataset that ships with the package
repo = records.load_example()

# Has anyone tested this already?
results = search.find(repo, query="moral licensing charitable donations")

for study in results:
    print(study.title, "|", f"N = {study.n}", "|", study.effect_size)
```

Example output:

```
Recalling past charitable acts does not reduce subsequent donations | N = 412 | d = 0.03 [-0.16, 0.22]
```

A longer walkthrough is in [`examples/`](examples/).

### Data

The File Drawer draws on these data sources:

| Source | What we use it for | How to get it |
|---|---|---|
| TODO: Source 1 | TODO | TODO: link, or "included in `data/`" |
| TODO: Source 2 | TODO | TODO |

**Limitations:** TODO. For example: the coverage is limited to the fields we seeded, metadata is self-reported by depositors, and the example records are synthetic.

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
├── examples/                 # usage walkthroughs
├── src/
│   ├── file_drawer/          # Python backend
│   │   ├── __init__.py
│   │   └── ...               # one module per component
│   └── frontend/             # React + Vite web app
│       └── brand/logos/      # logo files
├── test/
│   └── test_*.py
└── .github/
    └── workflows/
        └── ci.yml            # tests, coverage, and ruff on every push
```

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

| Member | Contributions |
|---|---|
| **MJ Schneider** | TODO, e.g. project concept, user stories, brand and logo, ... |
| **Abhi Sidhu** | TODO |
| **TODO** | TODO |
| **TODO** | TODO |

## Use of generative AI

<!-- TODO: each team member should add how they used AI. Be specific about what was generated and what was reviewed or changed by a person. -->

We used generative AI tools during development as described below. A team member reviewed, tested, and edited all AI-assisted output before it was committed.

- **Claude (Anthropic)** helped with:
  - Literature search on prior null-results venues (e.g., PsychFileDrawer.org, JASNH) and checking the Franco et al. (2014) statistic against the original paper
  - Brainstorming candidate software components from our use cases
  - Building the brand system (colors, type, UI components) from our original logo
  - Debugging configuration (e.g., a `pyproject.toml` parsing error caused by smart quotes)
  - Drafting this README and our project-tracking checklist
- TODO: other tools such as GitHub Copilot or ChatGPT, and what they were used for
- TODO: say whether any code in `src/` or `test/` was AI-generated and how it was verified

## Acknowledgments

Built for CSE 583 (Software Development for Data Scientists) at the University of Washington, Autumn 2026.

Franco, A., Malhotra, N., & Simonovits, G. (2014). Publication bias in the social sciences: Unlocking the file drawer. *Science, 345*(6203), 1502–1505.

## License

Released under the MIT License. See [LICENSE](LICENSE).
<!-- TODO: if your LICENSE file is a different license, change this line and the badge at the top. -->
