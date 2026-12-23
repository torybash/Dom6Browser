# Dom6 Browser: agent brief

A public reference browser for Dominions 6. **`README.md` covers running it, how it is built and the tests.**
This file adds only what an agent needs on top.

## Facts about the game

Facts about Dominions 6, with their evidence, live in **Dom6Knowledge**, a private repo cloned as a
folder beside this one's main checkout. If it is there:

- **Read its `CLAUDE.md` and search its `findings/` before investigating anything about the game.**
- Record new facts there, following its rules. Facts about this app's code stay in this repo.
- Use the terms in its `GLOSSARY.md`. "Independent" describes who holds a province, never a unit.

**This repo is public and its site deploys from `master`.** Never copy notes, local paths or
screenshots from Dom6Knowledge into it. Only data meant to be published belongs here.

## Working here

- `src/data/legacy/` is a near-mechanical port of dom6inspector. Keep its behaviour the same: the
  golden suite compares it with the original. New behaviour goes in `src/data/extensions/`.
- `src/data/` must not import from `src/ui/` or `src/state/`, so it keeps running outside the browser.
- `data/gamedata/`, `data/images/`, `src/data/poptypes/`, `src/data/garrisons/`, `src/data/corrections/` and `tests/fixtures/ingame-values.json` are copies. Change them in
  Dom6Knowledge and publish from there, never here.
- Dominions Battle Helper downloads `data/independents.json` and `data/gamedata.zip` from the live site. Raise the
  `format` of `independents.json` when a change to either would break a reader.
- Before finishing, run what the deploy runs: `npm run lint`, `npm run lint:legacy`, `npm test`,
  `npm run build`.
