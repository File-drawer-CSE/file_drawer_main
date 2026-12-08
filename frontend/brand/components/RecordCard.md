# RecordCard

One deposited study in a results list: its outcome tags, what was tested, the key numbers, and how to cite it.

## Anatomy, top to bottom
1. **Tags** (OutcomeTag), outcome first, with the deposit date right-aligned in `ink-muted`.
2. **Title** in `heading-3`, linking to the record page. It states the finding in plain language ("…does not reduce…"), not a question.
3. **Authors · discipline · design** in `body-small`, `ink-muted`.
4. **Tested** line: the hypothesis in one sentence, prefixed by a `label` kicker.
5. **Stats strip** on `surface-sunken`: sample, effect with 95% CI, and achieved power, in `mono-stat`. This is the File Drawer's addition to the usual Zenodo / Dataverse card: readers judge a null by its precision.
6. **Footer**: DOI in `mono` `navy`, file count and size, and a small secondary Cite button.

## The consumer provides
Record fields: outcome, flags, title, authors, discipline, design, hypothesis, N, effect estimate and CI, power, DOI, files. If no effect size was reported, leave that stat out; don't show "—".

## Do / don't
- Do stack cards with `space-6` gaps. Resting state is flat; `shadow-hover` shows only on hover.
- Don't truncate the hypothesis line; truncate the author list ("+4 more").
- The names in this preview are placeholders.
