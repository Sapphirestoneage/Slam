# Working on SLAM

- No pull requests. When a piece of work is done, run `node --test`, then commit and push straight to `main`. The owner does not review PRs; every change stays undoable through git history.
- `npm test` is the same full run, several files at a time. While working, `npm run test:quick` (about a minute) leaves out the slow spreadsheet round trips named in `test/slow.json`. It is never the check before a commit.
- The walks in `tools/e2e` that use `local.cjs` (`layout.cjs`, `app_walk.cjs`) serve the repository themselves and stand in for the chart CDN from `node_modules`, so they run with no set-up and no network.

## House rules

- Math lives in `js/math`, with tests. Views never calculate: they show what the math returns.
- No red and no verdict words. No em dashes. Copy is written from the user's side.
- Buttons look like buttons. Inputs have visible borders. Slim or collapsed by default.
- A page loads and runs only what its content security policy names (`tools/csp.mjs` writes it into every page; the stamp tools run it). No inline `onclick`, no `eval`. A new host or a new page: change the policy there, then `node tools/e2e/csp.cjs` must print that nothing was refused.
- The lint runs inside `node --test` (`eslint.config.mjs`, `test/lint.test.js`): a name that does not exist, a key written twice, a branch that cannot run. Fix what it finds, or say why on the line above.
- Every screen works at 1440, 1280 and 390 wide.
- Read `DESIGN.md` before any UI work.
- A batch is not done until `node tools/e2e/layout.cjs` passes (or its remaining failures are listed in the batch report).
- Every batch report scores the screens it touched against `QA.md` (the 12 categories, with severity).

## Every field and formula is registered

- A new field goes in `js/registry/fields.js` with its sheet info: a column (`sheet: true`) or `sheet: { skip: 'why' }`.
- A new formula goes in `js/registry/math.js` with a `sheet` formula (named ranges only) or `fromApp` and a one-line reason.
- A new rate, limit or rule goes in `data/reference-2026.json` or `RULES` in `js/registry/assumptions.js`, with its source and date.
- `test/coverage.test.js` enforces all of this and fails the run when something is missing. When the registries change shape it also asks for one new line in `FORMATS` (js/sheet/format.js).

## The spec

- Every row on the spec's Fields tab names exactly what it is in code in its SLAM id column (a field like `debt.balance`, `type:debt:Credit card`, `line:Rent`, `math:M14`, or `notyet: why`), and every field is on a spec row. Drift fails the run.
- A new field: `node tools/registry_fields.mjs > /tmp/fields.json`, then `python3 tools/spec_link.py /tmp/fields.json` adds its spec row; then `python3 tools/xlsx_to_csv.py`. `SPEC-DRIFT.md` (written by `node --test`) lists any drift and the spec rows not built yet.
- A change to the program (`js/registry/program.js`: sessions, levels, weights, pace, unlocks): `python3 tools/program_tab.py` rewrites the spec's Program tab, then `python3 tools/xlsx_to_csv.py`. `test/program.test.js` fails when the tab and the registry differ.

## Data and questions

- Never commit real client data. Private fixtures stay in `fixtures/*.local.json` (git-ignored).
- A change to the database is a migration in `supabase/migrations`. A new table or function is closed to everyone until the migration grants it, and its doors are tried in `test/doors.test.js` (who may read, add, change, remove, call). `SECURITY.md` has the rest.
- A migration that only adds a new table or function the same prompt needs, closed by default and door-tested, may be applied to the live database without asking. A migration that changes or removes an existing table, column, policy or real data waits for Eli's yes.
- Questions from a prompt go in `QUESTIONS.md` (under "New", then `node tools/questions.mjs` files them by month) and in the list at the end of the run.

## SLAM the Game (the folder `game/`)

- Read `game/README.md` before any work on the game. Its sections 6, 9 and 10 are rules.
- Do not replace a function of a different file (`const old = home; home = function () {...}`). Add a named part to the feature file and call it from the screen function. `game/CODE-MAP.md` must show 0 replaced functions.
- After each change of a game script: `node tools/game_stamp.cjs`, `python3 tools/game_codemap.py`, `npm run test:game`.
- A `catch` block calls `report(e, "file.js: function")`.
- The add-on source is private. Put no add-on words in the repository.
