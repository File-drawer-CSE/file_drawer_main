# Button

Four variants, each with one job: `primary` (navy) to find and read, `deposit` (teal) to contribute, `secondary` (outlined) for record actions, `quiet` for dismissals.

## Variants
| Class | Fill / text | Use |
|---|---|---|
| `.fd-btn-primary` | `navy` / `on-navy` | Search, Apply, Save. At most one per view. |
| `.fd-btn-deposit` | `teal-strong` / `on-teal` | Anything that adds to the repository: "Deposit a study", "Submit for review". Teal means *contribute*, mirroring the logo's rising teal arrows. |
| `.fd-btn-secondary` | `surface-raised`, `line-strong` border, `navy` text | Download, Copy citation, Export metadata. |
| `.fd-btn-quiet` | transparent, `navy` text | Cancel, Log in, Back. |

Add `.fd-btn-sm` (32px) inside cards and toolbars. Default height is 40px, radius `radius-md`.

## The consumer provides
A verb-first label in sentence case ("Download data", not "DATA" or "Click here"), an optional 18px leading icon, and `disabled` while a form is incomplete.

## Don't
- Don't use `danger` for buttons; deleting a deposit is a secondary button plus a confirm dialog.
- Don't put two deposit buttons in one view.
