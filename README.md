# The Analogist

Research papers explained in plain language. Static files served by GitHub Pages, with no build step.

## Add a paper

1. Copy an existing folder in `papers/` to the new number, such as `papers/TA-0004/`, and replace its text.
2. Add one record to `data/papers.json`. The home page, search, topics and counts all read this file.
3. To place it on a reading path, add its number to `data/path.json`.

A new field or method also needs a line in `data/topics.json`.

## Remove a paper

Set `"status": "removed"` in `data/papers.json`, delete its folder in `papers/`, and remove any "Read next" link to it on other paper pages.

## Preview

The pages load data files, so open them through a local server: `python3 -m http.server`.
