# SearchBar

The main way in: one wide search with a field-scope selector, then suggestion chips. Search comes first on the home page, as on Zenodo, Dryad and Dataverse.

## Anatomy
- **Scope select** on `surface-sunken`: All fields, Hypothesis, Title, Author, DOI. "Hypothesis" is the File Drawer's own field, since people usually arrive asking "has anyone tested X?"
- **Input**, 52px tall, with a placeholder that names searchable things.
- **Primary Button** joined to the right edge.
- **Chips** (`radius-pill`), with `aria-pressed="true"` for an active one. Use them for popular topics on Home and active filters on Results.

## The consumer provides
The scope options, the submit handler and the chip list. On Results, prefill the query.

## Do / don't
- Do keep it at most 760px wide, centred in the hero on `surface-inverse` or `surface`.
- Don't hide the scope select on mobile; move it above the input.
