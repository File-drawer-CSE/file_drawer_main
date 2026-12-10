# FilterSidebar

Faceted filters to the left of search results, with counts, the pattern Dataverse and Zenodo use for browsing.

## Anatomy
- `surface-sunken` panel, 260px wide, `radius-lg`, with an `eyebrow` heading ("Refine results").
- One `fieldset` per facet, split by `line` hairlines. The `legend` uses the `label` style.
- Checkbox rows: native checkbox with `accent-color: navy`, the label, and a right-aligned count in `mono`. Hover tints with `navy-soft`.

## Facet order
Outcome → Discipline → Design → Openness → Year deposited. Show the top 5 values per facet with a "Show more" quiet button.

## The consumer provides
Facets, values, live counts and checked state. Counts update as filters apply. Active filters also show as chips under the SearchBar so they can be cleared in one click.

## Don't
- Don't remove zero-count values silently; show them disabled at 45% opacity so people know the option exists.
