# OutcomeTag

Small labels that say what kind of null a study is and what comes with it, so a researcher can judge a record at a glance.

## Tones
| Class | Tokens | Labels |
|---|---|---|
| `.fd-tag-null` | `navy-soft` / `navy-soft-ink` + ∅ icon | "Null result": the default outcome. The ∅ glyph comes from the folder in the logo. |
| `.fd-tag-caution` | `amber-soft` / `amber-ink` | "Inconclusive", "Underpowered", "Stopped early". |
| `.fd-tag-open` | `teal-soft` / `teal-soft-ink` | "Open data", "Open materials", "Replication attempt". |
| `.fd-tag-outline` | `line-strong` border | "Preregistered" (link it to the registration). |
| `.fd-tag` (plain) | `surface-sunken` / `ink-muted` | Design or method: "Experiment", "Survey", "Field study". |

## Rules
- Every tag is a word; colour only supports it. Amber and navy also differ in lightness, so they hold up for colour-blind readers.
- Order on a card: outcome first, then caution, then openness, then design.
- Never red. A null result is a finding, not an error.
