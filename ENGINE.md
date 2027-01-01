# One money engine

SLAM has three programs: the web app (the root, `js/`), SLAM the Game (`game/`) and the SLAM app (`app/`). Each is
published on its own and none has a build step, so none can import another's files while it runs. They still must give
the same number for the same rule. This file says how, and where each rule lives.

## The rule

**`js/math` is the engine.** A money rule is written there once, with its tests in `test/`.

- **The web app** imports `js/math` as it is.
- **The game** reads copies in `game/core`. Each copy is made by its tool (`tools/game_<name>_build.mjs`), which takes
  the word `export` off and adds the game's file header with a hash of the source. The copy says "Do not edit".
- **The SLAM app** reads copies in `app/js/math/shared`, made by one tool for all of them: `tools/app_engine.mjs`.
  Its table `SHARED` names the files.

A file can be copied to the SLAM app when it is **shared core**: no imports, plain numbers in and out, and the
rates passed in (never read from a file). Its header says `SHARED CORE`.

A test fails when a copy is older than its source: `test/*.test.js` for each game copy, `app/test/engine.test.js` for
the app's.

## To change a rule

1. Change it in `js/math`, and its test in `test/`.
2. Run the copy tools: `node tools/app_engine.mjs`, and the game tool for that file if it has one. Then
   `npm run format:app`, and the game steps in `CLAUDE.md`.
3. `npm test` and `npm run test:game`.

## Where each rule lives

| Rule | The engine (`js/math`) | Game | SLAM app |
| --- | --- | --- | --- |
| Tax by brackets, Child Tax Credit, earned income credit | `taxcore.js` | reads the numbers through its own tax code | copy: `shared/taxcore.js` |
| Social Security: full retirement age, the benefit formula, claiming early or late, a spouse | `socialsecurity.js` | its own | copy: `shared/socialsecurity.js` |
| Joy per dollar, the fulfillment curve, the Enough number | `enough.js` | copy: `core/enough.js` | copy: `shared/enough.js` |
| Rent or buy: the loan payment, both sides month by month, the year buying pulls ahead | `homebuy.js` | copy: `core/homebuy.js` | copy: `shared/homebuy.js` |
| Benefits and health (HSA, marketplace, the health cliff) | `benefitsplan.js` | copy: `core/benefitsplan.js` | not used |
| The canon meters (F-You money, Money Guy's nine, and so on) | `canonmath.js` | copy: `core/canonmath.js` | not used |
| Quizzes (Money Letters and the lenses) | `quizcore.js` | copy: `core/quizcore.js` | loads the engine's file when a quiz opens |
| Ratios, withdrawals, investing, giving, estate, jobs, career, trips, and 20 more | one file each | copy in `core/`, one each | the app's own, simpler versions where it has them |

The game's 31 copies are listed by `ls tools/game_*_build.mjs`: each tool names its source and its copy.

## Still two versions, held equal by tests

These are written twice: once in the engine and once, shorter, in the SLAM app. A test runs both on the same
household and fails when they differ. They are the next ones to move into shared core.

| Rule | The engine | SLAM app | The test |
| --- | --- | --- | --- |
| Federal tax, payroll tax, New York and New York City tax | `income.js` | `app/js/math/tax/tax.js` | `app/test/tax.test.js` |
| FI date, Coast FI, what to save a month | `fi.js` | `app/js/math/retire/retire.js`, `forecast.js` | `app/test/parity.test.js` |
| Quiet Quitting FI | `foo.js` | `app/js/math/retire/retire.js` | `app/test/parity.test.js` |
| Card minimum, the payoff order | `debt.js` | `app/js/math/core/debt.js`, `picture.js` | `app/test/parity.test.js` |
| The big cushion (Rule of 5) | `assets.js` | `app/js/math/core/picture.js` | `app/test/parity.test.js` |
| Student loan plans (level, income-based, forgiveness) | `studentloan.js` | `app/js/math/whatif/sims-money.js` | `app/test/more.test.js` |

Why they are not shared yet: each engine file here imports other engine files (the household model, the result
wording), so it cannot be copied alone. The way through is the one `taxcore.js` took: lift the pure number part into
a file with no imports, let the engine file call it, and add it to `SHARED`.

## Only in one program

- **The game's own engine** (`game/core/engine.js` and its 16 parts, `metrics.js`, `engine2.js`): the game's
  profile, its steps and its screens' numbers. It is hand written and has no source in `js/math`.
- **The SLAM app's plan math** (`picture.js`, `path.js`, `moves.js`, `forecast.js`, `later.js`, `actual.js` and the
  rest of `app/js/math`): the plan object of the app and what its screens show. `app/README.md` names each file.

## The numbers

Rates, limits and tables are not in the code. They are in `data/reference-2026.json`, each with its source and
date. The web app reads that file; the game and the SLAM app read rows of it copied by `tools/game_*_build.mjs` and
`tools/app_reference.cjs` (which writes `app/js/math/core/ref.js`).
