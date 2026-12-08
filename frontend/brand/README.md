# The File Drawer: brand assets

Open **`brand-assets.html`** in a browser to see the whole brand page: logos, colors, type and components.

## What's in this folder

| Path | What it is |
|---|---|
| `brand-assets.html` | The visual brand assets page. |
| `logos/` | Logo PNGs: lockup, mark and wordmark, in light (transparent) and reversed versions, plus a favicon source. |
| `fonts/` | Lato (400, 400 italic, 700, 900) and IBM Plex Mono (400, 500) as `.woff2`. Both are free under the SIL Open Font License. |
| `css/tokens.css` | Every color (light and dark themes), font, spacing step and radius as CSS variables, plus type-style classes. |
| `css/components.css` | Styles for the interface components (`fd-` classes). |
| `tokens.json` | The same tokens as data, with a usage note for each. |
| `components/*.md` | Guidelines for each component. |

## Using it in the site

```html
<link rel="stylesheet" href="brand/css/tokens.css">
<link rel="stylesheet" href="brand/css/components.css">
```

Then use `var(--navy)`, `class="heading-2"`, `class="fd-btn fd-btn-deposit"` and so on. Add `data-theme="dark"` to `<html>` for the dark theme.

## Brand guide

The File Drawer is a public repository for studies that didn't find what they were looking for. Researchers deposit null, inconclusive and failed-replication results so the next person asking the same question can find out it has already been tested. The brand is a calm, trustworthy academic utility. It sits alongside Harvard Dataverse, Dryad, Zenodo and Mendeley Data, with one difference: here the outcome of a study is front and centre.

## Principles

- **A null is a finding.** Visual and verbal language never treats a null result as a failure. No red, no warning icons, no "unfortunately." Null results get the brand's own navy.
- **Precision over significance.** The number that matters for a null is how tightly it was estimated. Effect sizes, confidence intervals, N and power go on every card in `mono-stat`, where other repositories show only views and downloads.
- **Search first.** Like Zenodo and Dataverse, the home page leads with one wide SearchBar. Most visitors arrive asking "has anyone tested X?"
- **Teal means contribute.** The logo's rising teal arrows become the one teal action, "Deposit a study." Navy is for finding and reading.

## Voice and content

- Plain, collegial, unembarrassed. Write like a careful methods section, not a press release.
- Sentence case everywhere except the tracked-caps `eyebrow` style. Titles state the finding: "Recalling past charitable acts does not reduce subsequent donations," not "Moral licensing?"
- Say "null result," "did not detect," "no reliable difference." Avoid "failed," "negative," and "didn't work." Exception: "failed replication" is fine when the study is a replication attempt.
- Address the reader as "you" and the repository as "we." No emoji, no exclamation marks.
- Real copy examples: hero "Every study deserves a record." · CTA "Deposit a study" · empty search "No deposits match yet. If you have tested this, yours could be the first." · confirmation "Your study is in the drawer. It will get a DOI once a moderator checks the metadata."

## Logo

- The logo is a shield (trust and preservation) around an open file drawer, with an ∅ folder (the null result), rising teal arrows (sharing), and data lines. Always use the supplied files in Logos; never redraw or recolour them.
- `logos/file-drawer-lockup-transparent.png`: the stacked mark and wordmark, for the About page, footer and print. `logos/file-drawer-lockup-reversed.png` goes on `surface-inverse` and in dark theme.
- `logos/file-drawer-mark-transparent.png` / `-reversed.png`: the shield alone, for the SiteHeader (44px tall, next to live type), avatars and social cards. `logos/file-drawer-favicon-256.png` is the favicon source.
- Clear space: at least the height of the ∅ folder on every side. Minimum size is 32px tall for the mark and 160px wide for the lockup.
- In the header, set the name live in Lato 700 caps `navy` with the tagline in `eyebrow` `slate`, matching the wordmark, instead of placing the wordmark PNG.

## Color

- Navy (`navy`, #145580) and teal (`teal`, #0d9082) are taken exactly from the logo. `slate` (#6d6e70) is the wordmark tagline's grey.
- Most of the page is `surface` and `surface-sunken`, with `ink` text. Navy is links, primary buttons and the null-result tag. Teal is sparing: deposit actions, data marks, icons.
- In light theme teal is too pale for small text (3.9:1). Use `teal-strong` for teal text and deposit fills, and keep `teal` for graphics.
- Use `surface-inverse` (deep navy) for the hero band, the "Deposit a study" call-to-action band and the footer. Put `ink-inverse` text and the reversed logo on it.
- Status tints: `navy-soft` for null results, `amber-soft` for inconclusive or underpowered, and `teal-soft` for openness and replication. `danger` is for form errors only.
- Each text token's usage note lists the surfaces it is legible on. Every listed pair meets WCAG AA in both themes.
- Focus: a 2px solid `focus` outline with a 2px offset on every interactive element.

## Typography

- **Lato** for everything. It is the wordmark's typeface, so the site and the logo match. Use 700 for headings and 400 for text; 900 is reserved for big numbers on landing pages.
- **IBM Plex Mono** for DOIs, IDs, file names and statistics (`mono`, `mono-stat`). Monospaced numerals keep effect sizes and CIs aligned in tables.
- Scale: `display` 52 → `heading-1` 34 → `heading-2` 24 → `heading-3` 19 → `body` 16 → `body-small` 14 → `label` / `eyebrow` 13. Keep body lines to 72 characters or fewer.
- `eyebrow` copies the wordmark's tracked-caps tagline. Use it for section kickers, once per section.

## Layout and spacing

- 4px base unit. Use `space-6` for card padding and between cards, `space-8` between the filter sidebar and results, `space-12` for vertical band padding, and `space-16` for hero padding.
- Content max width is 1200px. Results pages use a 260px FilterSidebar plus a fluid column of RecordCards, capped at 760px.
- Radii: `radius-sm` for tags, `radius-md` for controls, `radius-lg` for cards, `radius-pill` for chips only.
- Cards are flat with a `line` border. `shadow-hover` appears on hover only. Separate things with borders and `surface-sunken` bands, not shadows.

## Iconography

- The brand has no icon set of its own. Use **Lucide** (lucide-static@0.460.0) line icons at 18px with a 2px stroke and round caps, matching the logo's rounded line weight. Icons inherit `currentColor`. Flagged substitute: replace it if a custom set is drawn later.
- Icons with special meaning: arrow-up for deposit (echoing the logo's arrows), circle-slash ∅ for null result, copy, download, search. No emoji.

## Components

SiteHeader, Button, OutcomeTag, SearchBar, RecordCard, FilterSidebar and CitationBox, all styled by `css/components.css` with the `fd-` class prefix. Each has a README with its anatomy and rules. They are plain HTML and CSS, so they work in any front-end framework.

## What we borrowed, and from whom

- **Zenodo**: search-first home, and record cards with type tags and a DOI line.
- **Harvard Dataverse**: faceted FilterSidebar with counts, and the citation block on every record page (CitationBox).
- **Dryad**: a calm, light academic look with a deep colour band for the hero and footer, and plain-spoken deposit guidance.
- **Mendeley Data**: generous whitespace, a quiet header, and metadata kept to one muted line.
- **Ours alone**: outcome-first OutcomeTags, the "Tested" hypothesis line, and the statistics strip on every card.
