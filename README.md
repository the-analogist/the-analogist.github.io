# The Analogist

Research papers explained in plain language. Static files served by GitHub Pages, with no build step.

## Add a paper

1. Copy an existing folder in `papers/` to the new number, such as `papers/TA-0004/`, and replace its text.
2. Add one record to `data/papers.json`. The home page, search, topics and counts all read this file.
3. To place it on a reading path, add its number to `data/path.json`. The path pages list it from there, 20 papers to a page.

A new field or method also needs a line in `data/topics.json`.

The home page shows the 15 fields with the most papers, and the Topics page shows every field. "All topics" at the end of that page lists the two-character JEL codes from each record's `jel`; the address `/topics/#all` opens it. Both count the `fields` list, so a paper can count in more than one field, and each number matches the list that its link opens. Use only names from `data/topics.json` in `fields`. A paper whose `field` says "Research methods" counts in that field too.

The Papers page shows 20 papers at a time, highest TA number first, and builds its filters from each record:

- `jel`: a list of JEL codes, such as `["I12", "J13"]`. Leave it out for a paper from a discipline that has no JEL codes.
- `jel_source`: `"paper"` when the paper, its abstract or its manuscript prints the codes, or `"suggested"` when we chose them. Suggested codes have two characters, such as `"I1"`, and the page marks them as our suggestion.
- `published_in`: the journal's name. For a paper that is not in a journal yet, include "preprint" or "working paper"; the published or preprint filter reads this.

The names of the JEL codes are in `data/topics.json`.

## When an author approves a page

An author's approval is final: the page does not wait for our team's check.

1. In `data/papers.json`, set the paper's `review` to `"Reviewed by the author"` and add `approved` with the date of the author's reply, such as `"2026-12-31"`. The home page then shows the paper under "Recently approved by authors" (the latest three), and the Papers page can filter and sort by it.
2. On the paper's page, replace the lines "Not yet checked by our team" and "Not yet approved by the author" with the one line "Reviewed by the author". Never write that our team checked a page if it did not.

The icon beside the words comes from `assets/site.js`, so keep the words exactly as written, each on its own line.

If the author takes the approval back, undo both steps.

## When our team approves a page

Add `team_approved` with the date, such as `"2027-01-15"`, to the paper's record in `data/papers.json`, and on the paper's page replace "Not yet checked by our team" with "Checked by our team". Do this only after a person on the team has compared the page with the paper.

The "Approved by" filter on the Papers page reads `approved` (the author) and `team_approved` (our team). A paper with neither counts as "No one yet".

## Add a reading path

1. Add it to `data/path.json` with a `slug`, which becomes its address, such as `/paths/first-steps/`. Never change a slug later.
2. Copy an existing folder in `paths/` to the slug, and change its title, note, descriptions and `data-path`.
3. Add its link to the `noscript` list in `paths/index.html`.

## Menu and page length

The top menu is Topics, Papers, Reading paths, About, in that order, on every page. About The Analogist, How we check (`about/#check`) and Contact (`about/#contact`) share `about/`; `contact/` only sends old links there. Split any list that would make a page very long into pages.

## Remove a paper

Set `"status": "removed"` in `data/papers.json`, delete its folder in `papers/`, and remove any "Read next" link to it on other paper pages.

## Preview

The pages load data files, so open them through a local server: `python3 -m http.server`.
