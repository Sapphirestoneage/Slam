# Inventory (SLAM-LADDER-1, Run 0, Dec 19 2026)

What exists today, where it is, and its state. Three products share this repository and one database.

State words: **works** means it has passing tests (the counts are at the end); it does not mean it was checked on a
phone against the prompt's Definition of Done. **rough** means it runs but misses a named part of that bar.
**broken** means a known defect. **off** means built and switched off. **none** means not built.

| Product | Address | Folder | Code style | Size |
|---------|---------|--------|------------|------|
| The web app (the coach's planner and about 87 tool pages) | `/`, `/one.html`, `/start.html`, `/<tool>.html` | `js/`, `css/`, `data/`, top `.html` files | ES modules, math in `js/math` | about 57,600 lines |
| The SLAM app (the plan, used on a live call) | `/app/` | `app/` | ES modules | about 22,400 lines (its own limit is 30,000) |
| SLAM the Game | `/game/` | `game/` | classic scripts, one global scope | about 142,000 lines |

The whole repository is about 328,000 lines. The prompt's ceiling of 20,000 lines cannot describe it; `DECISIONS.md`
says how the ceiling is read.

## 1. Tools

### Tool pages of the web app (one page each, answers kept in the address)

All of these are drawn by one renderer (`js/solo/calc.js`) from a spec, or by a small module of their own. All have
tests. **None has a chart. None has link preview tags. Most have a fold that explains the rule and names whose idea
it is, and "Copy my link"; few say "Show the math" in those words.** So against the new bar every one is **rough**.

NEXTQ-1 (Dec 20 2026): a spec can carry `ladder` (The next question, under the answer) and `effects` (Stack it). Six public tools have both: rent or buy, card payoff, how much car, emergency fund size, debt or invest, raise or bonus. `stack.html` (My stack) sets stacked answers on one timeline. Math: `js/math/effects.js`, `ripple.js`, `stack.js`, `nextq.js`. Walk: `node tools/e2e/nextq_walk.cjs`.

| Group (spec file) | Pages |
|-------------------|-------|
| Canon (`js/solo/canon.js`) | `years`, `coast`, `dollar`, `car`, `worth`, `wage`, `split`, `home` |
| Quick (`js/solo/quick.js`) | `hysa`, `dca`, `warranty`, `peruse`, `hassle`, `worthit`, `inflation`, `timemachine`, `cutinvest`, `waiting`, `consolidate`, `jobless`, `leave`, `kids`, `pet`, `apartment`, `roommates`, `w4`, `glance` |
| Working for yourself (`js/solo/gig.js`) | `freelance`, `setaside`, `gigretire`, `gigapps`, `profitfirst`, `invoices` |
| Frameworks (`js/solo/canonfw.js`) | `swan`, `trust`, `peak`, `zerotax`, `earned` |
| More ways to look at it (`js/solo/lenses.js`) | `commute`, `pocket`, `quadrant`, `stage`, `dreamline`, `offer`, `popup`, `algebra`, `regret`, `couplestage` |
| Family (`js/solo/family.js`) | `sandwich`, `boomerang`, `tuition` |
| Private pages, neutral tab title (`js/solo/ownpath.js`, `hard.js`) | `carecost`, `idpapers`, `twosides`, `package`, `ownway`, `searchfund`, `plancheck`, `family`, `agecare`, `untangle`, `roomexit`, `grief`, `widowed`, `medicalbills`, `sayno`, `crisis`, `safety` |
| From the whole plan (`js/solo/plans.js`) | `afford`, `cost`, `student` |
| Own modules | `debt`, `runway`, `habit`, `loan`, `trip`, `first`, `end`, `skills`, `cards`, `career`, `giving`, `invest`, `peers`, `ladder`, `drills`, `aliyah`, `return`, `heirs`, `married`, `kin` |
| Hubs | `one` (the self-serve front door), `pro` (for coaches), `start` (the self-serve plan), `quiz`, `staples` (a design demo) |

`planner.html` is the coach's planner (five tabs, client records on the device). `index.html` at the top is the public home page.

### The 20 questions of the new front page

| # | Question | What exists | State |
|---|----------|-------------|-------|
| 1 | Can I afford this apartment? | `apartment.html` is move-in cash; `afford.html` is the whole plan. No rent affordability tool. | none |
| 2 | Pay off debt or invest? | A grid inside `invest.html`; `cutinvest.html`; the game's sim | rough |
| 3 | How fast out of credit card debt? | `debt.html`, `cost.html`, `consolidate.html` | rough |
| 4 | Am I behind for my age? | `peers.html` (private page), `worth.html` | rough |
| 5 | Emergency fund size (Rule of 5) | The math is in `test/mathchecks.test.js` and the plan; `swan.html`, `runway.html` are near. No Rule of 5 page. | none |
| 6 | On track to retire? | `start.html` (FI date), `end.html`, `coast.html` | rough |
| 7 | My FIRE number | `end.html`, `coast.html`, `years.html` | rough |
| 8 | Where does my money go? | `split.html`, `glance.html`, the plan's books | rough |
| 9 | Guilt-free spending | A card inside `start.html`; Safe to spend in the app and the game | rough |
| 10 | Free 401(k) match | Copy in the plan steps only | none |
| 11 | Roth or traditional? | Part of `invest.html`; a sim in the app and the game | rough |
| 12 | Which credit card? | `cards.html` | rough |
| 13 | Hours of my life | `wage.html` | rough |
| 14 | What $100 a month becomes | `habit.html`, `dollar.html` | rough |
| 15 | Rent or buy? | `home.html` (true cost, break-even year) | rough |
| 16 | Combine money with a partner? | `married.html` is tax and benefits; `roommates.html` splits rent. No tool for this. | none |
| 17 | Paying my advisor too much? | Fee X-ray in `invest.html`; flat fee vs 1% in `coaching/index.html` (`js/math/coachfee.js`) | rough |
| 18 | Budget with uneven income | `setaside.html`, `profitfirst.html`, a card in `start.html` | rough |
| 19 | Lose my job | `runway.html`, `jobless.html`, `ladder.html` | rough |
| 20 | Raise or bonus | A card in `start.html`; `dca.html` | rough |

### Tools inside the SLAM app (`app/`)

19 simulators (`app/data/sims.json`: joblost, spend, break, job, side, stop, rentbuy, city, kid, car, payoff, order,
loans, refi, fees, roth, split, becomes, afford) and 28 decks in 8 groups (`app/data/decks.json`), behind the plan's
questions. **works**, and reachable only after starting a plan.

### Tools inside the game

12 simulators, retirement odds and stress tests, the debt plan, quick math, fee and product X-ray, Safe to spend,
What if, the card vault, fire drills, student loans, benefits, working for yourself, and a list of 72 links to the web
app's pages. **works** (named test files), with the weak points of `game/KNOWN-WEAK.md` (C5 federal tax only, C9 mixed
dollars in loan sims, C12 no city data, C13 two growth assumptions, C14 no spouse in the retirement engine).

## 2. Quizzes

One engine, `js/math/quizcore.js` (the game and the app use copies or load it). 14 skins in `js/quiz/skins/`, plus
the Money Chart.

| The prompt asks for | What exists | State |
|---------------------|-------------|-------|
| One quiz engine with data files | `js/math/quizcore.js`, skins as modules | works |
| Money personality, five elements | The Money Chart (10, 25 or 100 statements, five elements, `js/quiz.js`; in the game `features/chart.js`, `features/element.js` with strong against and weak to) | works; no 6 to 10 tap version with a share card |
| "Go deeper": Money Mirror | Only the Money Enneagram skin (9 types) and a `mirror` line on each element | rough |
| What kind of FIRE are you | Skin `fire` (lean, fat, coast, barista; 14 statements) and skin `address` (FI Address poles) are two quizzes | rough: not one quiz that ends in the code |
| Quantum Collapse follow-up | `first.html`, skin `collapse` (game), `docs/COLLAPSE.md` | works as a first-move finder; no "now vs who you want to be" |
| Money compatibility for any pair | Money Chart group link (side by side, 3 or more people too); a couple part of the sins quiz | rough: no invite link, no match percent, no control of what the other sees |
| Result share image, "Email me my result" | Text share card for the sins quiz only | none |
| Higher or Lower | In the game (`core/engine2.js`, `features/games.js`), as a way to enter a number | rough |
| What matters most? (3 years vs 3% vs $100) | Not built. (`features/values.js` in the game is a values ranking with the same name.) | none |
| Zombie apocalypse | A "Zombie mode" label on `runway.html` | none |
| Find your era (60 seconds) | `game/era/` | works |
| Biggest lever X-Ray | `game/features/lever.js` (six levers in dollars a year) | works, in the game only |
| Money score | `game/features/csp.js` "Money audit score" out of 10 | works, in the game only |
| New Yorker quiz, city template | Not built | none |
| Other skins | letters, houses, avatars, sheet, pyramid, mountain, stars, sins, scripts, snack, traits | works |

## 3. Ratios

- Web app and game: 26 ratios (`js/math/ratios.js`, copied to `game/core/ratios.js`): current, health, selfins,
  solvency, revolving, mix, intprin, equity, ltv, priceinc, realestate, discretionary, fixedvar, volatility, side,
  totalcomp, realwage, replace, ssreplace, investnw, nwincome, human, shelter, longevity, windfall, confidence.
  **works**.
- SLAM app: 23 ratios (`app/js/math/ratios.js`, `app/data/decks.json`). **works**.
- No "2 more answers to unlock this", no unlock moment. Savings rate with and without match, the emergency fund next
  to the Rule of 5 and percent to FI exist as plan numbers, not as registry ratios.

## 4. Wrapped pieces

- Game: `wrapped()` in `core/engine-moves.js`, the sheet "Your year" (`screens/ui-sheets.js`), more cards from
  `features/cjcheck.js`, the year in review (`features/year.js`), a receipt after each move. **works**; one sheet, not
  swipeable cards.
- SLAM app: nothing named Wrapped. The nearest are the call recaps and the monthly snapshots.

## 5. Sign-in and accounts

One Supabase project serves the game and the SLAM app. The web app's own cloud client (`js/cloud.js`) is **off** (its
config is empty and its tables do not exist).

| Thing | Game | SLAM app | State against the prompt |
|-------|------|----------|--------------------------|
| Sign-in | Email and password | Email and password | **none** of what is asked: no Google, no magic link |
| Password reset by email | off (`EMAIL_READY = false`) | no | waits on the email setup |
| Passkeys | off (`PASSKEY_READY = false`) | no | |
| Profile storage | table `games` (JSON, up to 50 rows a person) | table `plans` (JSON, one row a person) | two profiles, not one |
| Guess / Close / Exact | yes, on every number | yes (`p.st`) | no "source" on a value in either |
| Delete my account | yes (`delete_my_account`) | only "Sign out and clear this device" | rough |
| Download my data | spreadsheet and CSV export | .xlsx export | rough |
| 18+ confirmation at sign-up | no | no | none |
| Guest mode | yes, on the device | yes, on the device | works |

In the database on Dec 19 2026: 4 accounts, 4 game rows, 1 plan row, 2 coaches, 1 admin, no add-on turned on for
anyone. (Counts only; no row was read.)

## 6. Coach mode

- Game: `coach.html` (roster, what changed, open a client's game, assign a quest, notes, invite, CSV), the profile
  switcher "People I coach", Live Session (**off**: `LIVE_SESSION_READY = false`). **works**.
- SLAM app: the coach's list, started files by email, edits a shared plan, session agenda and homework, live call with
  Realtime, the what-if sandbox, a recap and a PDF. **works** (used for SLAM-LIVECALL-1).
- Rules in the database: a coach reads a plan or game only when its owner shares it and is that coach's client.

## 7. Admin

`game/admin.html` (password sign-in): the account list, the coach switch, add-on switches for each account, the card
library, Founding Testers (a fixed 50, hard-coded in the database function), the reports inbox, the audit log, health,
a backup download. The SLAM app adds a question editor and a small funnel (`app_steps`). **works**. No setting for
"founding spots left", no funnel by step and partner.

## 8. Add-ons

Two add-ons existed, each as a sealed (encrypted) file in `game/` and a key in the database, turned on for one
account at a time by the admin.

- The 18+ add-on (one extra theme with adult wording): **removed in Run 0**. Its sealed file is on the branch
  `archive-18plus`; its key is on a closed shelf in the database (`content_packs_shelf`), served to nobody.
- The other per-person add-on: its sealed text is now **in the database** (`content_packs`, `payload.d`) and the
  database gives the row only to an account the admin enabled. No sealed file is on the website.
- This repository cannot run an add-on (the source is private), so the add-on itself was not walked.

Left in public code and not part of an add-on: a giving tracker with a tenth as one preset, a tuition goal type,
`aliyah.html` with `data/sources/israel-2026.json`. They are ordinary tools; `QUESTIONS.md` asks if any should move.

## 9. Import routes

| Route | Where | State |
|-------|-------|-------|
| Bank or card CSV | game `features/import.js`; app `screens/actual.js` | works |
| Rocket Money export | game `features/import.js` | works |
| PDF statement | app `js/math/pdf.js` (rows from the text of a PDF) | rough; the game does not read PDFs |
| Photo of a statement or pay stub | | none |
| Intake CSV, coach fills and the client confirms | game `features/cofill.js`, `game/intake/` | rough (partial) |
| Tax return PDFs, on the device | `return.html` | works |
| Spreadsheet out and back | both (`js/sheet/`, `features/book.js`, `app/js/math/bookin.js`) | works; never opened in Google Sheets itself |

## 10. The game layer

Eras (10), quests and missions, the skill tree (50 tracks, 750 skills; the web app's own self-check, `skills.html`, still has 25 trees and 625 skills), six looks (sapphire, fae, coven, tabletop,
north, rings), a rival, guilds (partial, its database file is not applied), peers (partial), small games. **works**.

## 11. Trust and plumbing

| Thing | State |
|-------|-------|
| Privacy page | `game/privacy.html` only |
| Terms, guarantee terms, About Eli, FAQ, 404 page | none |
| Link preview tags and favicon | `game/index.html` only; no top page has them |
| Report a problem | yes, on every page (`js/report/page.js`, table `reports`) |
| Content security policy | yes, written into every page by `tools/csp.mjs` |
| Work with Eli | `coaching/index.html`, a draft marked noindex, with a price field and a disabled booking button |
| Email | none sent by code; Resend is described only as the sign-in mail server (`docs/EMAIL-SETUP.md`) |
| Funnel | `app_steps` (app), `link_opens` with `?ref=` (game), `first_numbers`. No `funnel_events`. |
| Backups | a weekly encrypted dump by GitHub Actions (`RESTORE.md`), and the admin's backup download |
| Hosting | GitHub Pages from this repository (`CNAME`), the whole tree served as it is; `docs/RELEASE.md` describes a `release` branch |

## 12. 18+ content found

| What | Where | Done |
|------|-------|------|
| The 18+ add-on (sealed) | `game/x2.json`, a database row | removed, archived (section 8) |
| One swear word | `game/screens/ui-month.js` | replaced |
| Looks with dark or romantic wording, not explicit: "rings" (a comic hell, with a money "lust" among seven sins), "coven", "fae" | `game/screens/ui-themes.js`, `js/quiz/skins/sins.js` | kept; question in `QUESTIONS.md` |
| Income options that name adult platforms, and a "house or stage fee" field for shift work | `js/math/earnings.js`, `js/ui/earnings-ui.js`, `data/reference-2026.json` | kept in the coach's planner (real client work, not 18+ content); not on any public page of the new site |

## 13. Test baseline (Dec 19 2026, before any change)

- `npm run test:quick`: 2,003 tests, 1,996 pass, 0 fail, 6 skipped, 1 todo.
- `npm run test:game`: 175 files, 7,184 checks ok, 0 failed.
- `npm run test:app`: 306 pass, 0 fail.
