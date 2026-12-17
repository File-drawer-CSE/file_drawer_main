# SiteHeader

The site-wide top bar: logo lockup, primary navigation, log-in and the teal Deposit button.

## Anatomy
- **Brand**: the shield mark (`file-drawer-mark-transparent.png`, 44px tall) beside the name set live in `heading-3` caps, `navy`, with the tagline in tracked caps `slate`. In dark theme swap to `file-drawer-mark-reversed.png` (the `.fd-logo-light` / `.fd-logo-dark` pair does this).
- **Nav**: 3–5 links, bold 15px `ink`. The current page gets `aria-current="page"`, which draws a 2px `navy` underline.
- **Actions**: a quiet "Log in" and exactly one `deposit` Button, "Deposit a study", with the up-arrow icon taken from the logo's rising arrows.

## The consumer provides
Nav items with hrefs, which one is current, and whether the user is signed in (swap "Log in" for an avatar menu).

## Do / don't
- Do keep the header white (`surface`) with a `line` bottom border, the way Zenodo and Dryad keep search and content the focus.
- Don't put the full stacked lockup PNG in the header; it is too tall. Use the mark plus live type.
- Below 880px collapse nav into a menu button; keep Deposit visible.
