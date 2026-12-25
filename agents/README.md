# The loops

Two scheduled tasks work on this repository with nobody watching. This folder is their memory.
Each run starts from zero, so everything a run needs to know is written here.

| File | What it is | Who writes it |
| --- | --- | --- |
| `SCORECARD.md` | What "better" means. Every run is judged against it. | Eli (by voice note, a loop types it in) |
| `QUEUE.md` | The work, in order. The builder takes the top line of Ready. | The idea scout adds, the builder ticks off, Eli reorders |
| `LOG.md` | What each run did, newest first. Short. | Both loops |

## The builder (Monday, Wednesday, Friday)

1. Pull `main`. Read this folder, `CLAUDE.md`, and the last 5 entries of `LOG.md`.
2. Stop and only report when: the full test run fails on a clean `main`, or another commit landed on `main` in the last 30 minutes (someone else is working).
3. Take the top line of Ready in `QUEUE.md`. First check it is not built already (search the code and `git log`). When it is, move it to Done with the proof and take the next line.
4. Build that one item. One item for each run, small enough to finish. A big item is cut into parts first, and the parts go back in the queue.
5. Check it: `node --test`, `node tools/e2e/layout.cjs`, `node tools/e2e/clients_walk.cjs`, and the QA.md score for each screen touched.
6. All green: commit and push to `main` (the house rule, no pull requests). Not green after two tries: undo the change, write what blocked it in `LOG.md`, move the item to Blocked.
7. Fill in the scorecard table at the top of `LOG.md` for this run. Add what was learned as one line under "Lessons" in `SCORECARD.md` when it would change how the next run works.

## The idea scout (Sunday)

1. Read this folder, `docs/BENCHMARK.md` and `BACKLOG.md`.
2. Look outside: what YNAB, Monarch, Rocket Money, Boldin, ProjectionLab, eMoney and the FIRE community shipped or asked for this week.
3. Look inside: the last week of `LOG.md`. Where did the scorecard stay "Not yet"?
4. Write up to 5 ideas. Score each against the scorecard and through the panel in `SCORECARD.md`. Say what it costs: small (one run), medium (2 or 3 runs), big.
5. Small and medium ideas that raise a "Not yet" line go to the bottom of Ready. Big ideas go to "Big bets, waiting on Eli". Nothing is built by the scout.

## What no loop does by itself

- Change the live database (a migration is written and left for Eli to run).
- Touch the add-ons, pricing, or anything that sends a message to a real person.
- Commit real client data.
- Change `SCORECARD.md` above the "Lessons" line. Only Eli's words go there.
- Add a question for Eli anywhere but `QUESTIONS.md`. A run never waits for an answer: it uses the default it wrote down and keeps going.
