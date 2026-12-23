# Dom6 Browser

A reference browser for Illwinter's **Dominions 6**: units, spells, items, sites, mercenaries, events,
nations, weapons and armor, with mod (`.dm`) support. It is a rebuild of
[larzm42/dom6inspector](https://github.com/larzm42/dom6inspector) with a new interface. The data-derivation
logic comes from that project, and the names of effects and flags began as a copy of its lookup tables, so this project is also licensed under
**GPLv3**. The data is read from the game itself. Game data is copyrighted by Illwinter Game Design.

**Live site:** https://torybash.github.io/Dom6Browser/ (deployed from `master` by
`.github/workflows/deploy.yml`, which syncs the game data, runs the tests and builds).

## Running it

```bash
npm install
npm run sync      # copies data/gamedata/ and data/images/ into public/, and fetches the upstream repo at the
                  # pinned commit (upstream.json) into vendor/ for the golden tests
npm run dev       # http://localhost:5173
```

`npm run build && npm run preview` serves a production build.

## What's different from the original

- **3-pane workspace.** Pages and filters sit on the left, a virtualized sortable table in the middle,
  and a docked detail panel on the right with back/forward history. This replaces the draggable popups.
- **Unit cards modelled on the in-game window.** Stats, item slots and abilities use the game's own icons,
  the sprite sits on the right, and there is a row of path/ability icons. Weapons and armor share a parchment strip.
- **Hover previews** for every link. **Shift+click** a link or row to pin it; **Compare** shows pinned
  entries side by side and highlights the values that differ.
- **Cards view** (toggle in the top bar): dom6inspector-style floating cards instead of the docked panel.
  Links open new cards beside the one you clicked, pinned entries are cards, and cards snap to each other
  while dragged (Alt to place freely). The pin tray can tidy them into columns, collapse them, or
  highlight the values that differ between cards of the same kind.
- **Global search (Ctrl+K or /)** across every entity type.
- **The URL holds the whole view:** page, filters, sort, selection and pins. Any view can be bookmarked
  or shared, and the last view is restored on the next visit.
- **A Nations page** with recruitment lists, pretenders, heroes, capital sites and national spells.
- **Calculated values the game shows but the data files don't hold:** patrol strength, siege strength,
  siege defence, supply usage, upkeep and casting encumbrance. They appear in a Calculated section on
  unit cards, as optional table columns (column picker) and as min/max filters. Each value has its
  formula and source in a tooltip, and values not yet confirmed against the game are marked with ≈.
- **Mods are stored in IndexedDB.** You can reorder, enable or disable them, and parser errors and
  warnings are listed with line numbers.
- A parchment theme that suits the game's own art, and a mobile layout with bottom tabs and filter sheets.
- **Advanced options** in the settings menu: ids, mod commands, more info, database keys, property
  filters (`!`, `=~`, `==`, `>=`, `<=`) and an optional custom JS filter.

## How it is built

| Path | What |
| --- | --- |
| `src/data/legacy/` | Near-mechanical TypeScript port of upstream `scripts/DMI/*.js`, `parsemod.js` and `modconstants.js`. Data preparation, mod parsing and the html detail renderers are kept as-is; jQuery, the DOM and SlickGrid are removed. |
| `src/data/extensions/derived/` | Calculated unit values: pure formula functions (`formulas.ts`), their labels, confidence and sources (`registry.ts`), and how they read legacy unit fields (`inputs.ts`). Exposed on units as non-enumerable `calc_*` properties, so legacy code and the golden suite never see them. |
| `src/data/load.ts` | The loading pipeline (TSV tables → PreMod → mods → PostMod). It builds a fresh namespace for every load. |
| `src/ui/` | React UI. `legacy.ts` and `unitCard.ts` restyle the upstream html in the DOM without changing its content. |
| `public/gameicons/` | Stat, item-slot and ability icons extracted from the game's `.trs` texture archives with a script that is not in this repo. Unlike `public/images/`, which `npm run sync` fills, these are committed here. |
| `data/gamedata/` | Units, items, spells, weapons, armor, sites, mercenaries, nations, events and descriptions of Dominions 6.40, read from `Dominions6.exe` by a script that is not in this repo, and the names of effects and flags: do not edit them here. The files have dom6inspector's names and columns, and replace its files. |
| `data/images/` | Pictures of units, items, sites and magic paths, read from the game's `.trs` archives by the same script: do not edit them here. The files have dom6inspector's names, except that sites are numbered by their place in the game's archive. |
| `src/data/corrections/` | Empty now, because no data comes from dom6inspector any more. See below. |
| `src/data/poptypes/`, `src/data/garrisons/` | Independent types (read from `Dominions6.exe`) and the units seen in garrisons (read from the logs of generated games). Generated by scripts that are not in this repo: do not edit them here. |
| `scripts/build-data.mjs` | Writes the published data files for other tools, `public/data/independents.json` and `gamedata.zip`. See below. |
| `tests/golden/` | Runs the **original** upstream scripts in jsdom and records every entity's derived fields and detail html. |

### Corrections

`src/data/corrections/gamedata.json` listed what newer game versions changed in dom6inspector's tables. It is empty now,
because no table comes from there any more. It is a copy, made by a script that is not in this repo: do not edit it here.

### Data files for other tools

`npm run build` also writes two files. `data/independents.json` is served at
<https://torybash.github.io/Dom6Browser/data/independents.json>. It has the independent types with their
local recruits, the units seen in garrisons and throne guards, and the version of Dominions the unit ids
belong to. `format` goes up when a change would break a reader; new fields do not change it.
`src/data/extensions/independentsFile.ts` describes its shape.

`data/gamedata.zip` (16 MB, <https://torybash.github.io/Dom6Browser/data/gamedata.zip>) has the tables and pictures of the
same game version: `dom6-data/gamedata/`, without the descriptions, and `dom6-data/images/`. The folders below `dom6-data` are
those of dom6inspector. `gamedata/version.json` names the game version.

### Tests

```bash
npm test             # unit + parity tests
npm run golden       # regenerate golden fixtures from upstream (needs `npm run sync`)
npm run lint && npm run lint:legacy
```

The golden suite checks that, for dom6inspector's own data (all of it, without our tables and corrections) and for a test mod, the port produces the same derived
data and detail html as upstream for all ~12,000 entities.

`tests/fixtures/ingame-values.json` holds values read in the game itself (Dominions 6.37), and the
calculated values are tested against them. The game shows no per-unit upkeep, so upkeep was measured
from the nation's total upkeep in the top bar, in test games that own a known set of units. Entries marked `known` are mismatches with a recorded cause;
they run as expected failures, so a formula change that fixes one shows up. Intentional differences, such as markup for
the mod-command toggle, are normalised in `tests/golden/normalize.mjs`.
