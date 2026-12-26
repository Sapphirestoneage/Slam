# The loops

Two scheduled tasks work on this repository with nobody watching. This folder is their memory.
Each run starts from zero, so everything a run needs to know is written here.

| File | What it is | Who writes it |
| --- | --- | --- |
| `SCORECARD.md` | What "better" means. Every run is judged against it. | Eli (by voice note, a loop types it in) |
| `QUEUE.md` | The work, in order. The builder takes the top line of Ready. | The idea scout adds, the builder ticks off, Eli reorders |
| `LOG.md` | What each run did, newest first. Short. | Both loops |

## Where the work goes

- The files in this folder are read from `main` and pushed to `main`. Always, and only these files.
- Code goes to `beta` while `beta` has commits that `main` does not have (`git rev-list --count origin/main..origin/beta`). When that count is 0, code goes to `main`.
- No loop merges `beta` or `launch-1` into `main`. Making it live is Eli's word.
- Before building, search `beta` and `launch-1` too (`git grep` and `git log`), not only the branch that is checked out.

## The builder (Monday, Wednesday, Friday)

1. Fetch every branch. Read this folder from `main`, then `CLAUDE.md` and the last 5 entries of `LOG.md`. Check out the branch that "Where the work goes" names.
2. Stop and only report when: the full test run fails before any change, or a commit landed on `main`, `beta` or `launch-1` in the last 30 minutes (someone else is working).
3. Take the top line of today's list in `QUEUE.md` (see "The week"). First check it is not built already, on any branch. When it is, move it to Done with the proof and take the next line.
4. Build that one item. One item for each run, small enough to finish. A big item is cut into parts first, and the parts go back in the queue.
5. Check it: `node --test`, `node tools/e2e/layout.cjs`, `node tools/e2e/clients_walk.cjs`, and the QA.md score for each screen touched. The full test run takes more than 6 minutes: give it time, or run it in the background and wait for the end.
6. Run the client lab (below) for one client.
7. All green: commit and push to the branch from step 1 (the house rule, no pull requests). Not green after two tries: undo the change, write what blocked it in `LOG.md`, move the item to Blocked.
8. On `main`: fill in the log entry, update `QUEUE.md`, and add one line under "Lessons" in `SCORECARD.md` when it would change how the next run works.

## The week

Two runs out of three make better what is already there. Eli, Dec 25 night: "something that isn't just about new".

| Day | List in `QUEUE.md` | Turns |
| --- | --- | --- |
| Monday | Ready (new things) | |
| Wednesday | Better: old features, then the look | One, then the other. The log says which was last |
| Friday | Better: fast and lean, then safe | One, then the other |

When today's list is empty, take the oldest screen in `docs/FEATURES.md` marked Rough, or the one no run has touched for longest, and make it better.
Something broken or unsafe goes first on any day.

### Rules for a "Better" run

- Measure before, change, measure after, and put both numbers in the log. Taps to the answer, seconds to the first screen (`npm run load`), lines of code, or a QA.md score. When the number is not better, undo the change.
- Ask first: can this screen, word or file go away? Then: can two become one? Only then: change it. Taking out a whole feature is Eli's call: list it, do not do it.
- An improvement never changes a number a client sees, unless the old number was wrong. Then say so in the log, with the source.
- **The look.** Fix what breaks `DESIGN.md` and line 6 of the scorecard without asking. For a new look: try it on one screen, on its own branch named `look-` and the screen, and send Eli a picture of before and after. It spreads to other screens only after he says yes.
- **Fast and lean.** One slow or heavy thing in a run. Merge copies of the same code. Keep it easy for a beginner to read; short code that is hard to follow is not a win.
- **Safe.** One check in a run: who can read what (`test/doors.test.js`), outside code and its versions (`npm audit`), the page policy (`node tools/e2e/csp.cjs`), what stays in the browser, sign-in, uploaded files, the backup. This repository is public: a hole that is not fixed yet is never written in a file, a commit or an issue here. It goes only in the report to Eli. After the fix is live, the log says what changed.

## The client lab (part of every builder run)

This is the practice session. It finds what to build next from people, not from a list of features.

1. Take the next client in `app/test/clients.js`, in order. The log says who was last. Most of the time that is a person Eli wants as a client: good pay, does not know where it goes, some card debt, wants to invest, trusts nobody with money (`cards`, `high-spender`, `home-buyer`, `unsure`). Every second run takes one of those four.
2. Give the client one real question that person would bring to a call. Examples: "I got a $20,000 bonus, what do I do with it?" "Should I buy or keep renting?" "Can I take a year off?" "What does this car really cost me?"
3. Open the app at 390 wide and answer the question with taps only, as that person. Then do it again as Eli on a call, at 1280 wide.
4. Write down: taps to the answer, the first place that person would stop, and whether the answer had a graph they could read in five seconds with no help. Work the main number out by hand and compare.
5. The worst thing found becomes one line at the bottom of Ready, with the client's id and the question. When nothing was wrong, say so. Do not invent a problem.

A made-up client shows where the app breaks or confuses. It does not prove that a real person wants a thing. A note from a real client goes above anything the lab finds.

## The idea scout (Sunday)

1. Read this folder, `docs/BENCHMARK.md` and `BACKLOG.md`.
2. Look outside: what YNAB, Monarch, Rocket Money, Boldin, ProjectionLab, eMoney and the FIRE community shipped or asked for this week.
3. Look inside: the last week of `LOG.md`. Where did the scorecard stay "Not yet"? What did the client lab find more than once?
4. Write up to 5 ideas. Score each against the scorecard and through the panel in `SCORECARD.md`. Say what it costs: small (one run), medium (2 or 3 runs), big. At least 2 of the 5 make better, merge or take out something SLAM already has.
5. Small and medium ideas that raise a "Not yet" line go to the bottom of the list they fit (Ready for new, Better for the rest). Big ideas go to "Big bets, waiting on Eli". Nothing is built by the scout.

## What no loop does by itself

- Change the live database (a migration is written and left for Eli to run).
- Touch the add-ons, pricing, or anything that sends a message to a real person.
- Commit real client data.
- Change `SCORECARD.md` above the "Lessons" line. Only Eli's words go there.
- Add a question for Eli anywhere but `QUESTIONS.md`. A run never waits for an answer: it uses the default it wrote down and keeps going.
