# CitationBox

A ready-to-copy citation at the top of every record page, like the citation block Dataverse puts above each dataset. Citing a null result should take one click.

## Anatomy
- Header row: title "Cite this null result", a style select (APA 7, BibTeX, RIS, Chicago), and a small secondary Copy button. After copying, the button label changes to "Copied" for 2 seconds.
- Body on `surface-sunken`, `body-small`, with the title in italics, the bracketed "[Null result, …]" descriptor, and the DOI as a full URL in `mono` `navy`.

## The consumer provides
Formatted strings per style (generate them server-side from the DOI metadata) and the copy handler.

## Rules
- Always include the bracketed outcome descriptor so the reference says what kind of record it is.
- BibTeX and RIS render in `mono` with preserved line breaks.
