# Scorecard

What "better" means for SLAM. Eli's words, Dec 25 2026, turned into lines a run can check.
Each line is Yes or Not yet. A run that turns no line toward Yes, and breaks none, was still worth it only when it removed something.

## The bar

Every client type reaches a solid one-page plan that a CFP could hand to them, in under an hour, and it does not look vibe coded.

## The lines

| # | Line | How a run checks it |
| --- | --- | --- |
| 1 | Every made-up client reaches the one-page plan with no error and nothing off the screen | `node tools/e2e/clients_walk.cjs` prints no problems |
| 2 | The one-page plan prints on one sheet and every number on it has its math shown | `clients_walk.cjs`, then open the page for one client and tap each number |
| 3 | All the numbers work, agree with each other, and update when an answer changes | `node --test` passes, `npm run golden` passes |
| 4 | A solid plan in under an hour: the taps and typed characters to reach the plan do not go up | `node tools/e2e/effort.cjs` against the last run's count in `LOG.md` |
| 5 | Eli can jump ahead to any stage at any point, and is reminded which areas were skipped | Walk it as one client: jump from the second question to the plan and back |
| 6 | Nothing looks vibe coded: no colored left borders, no nested pop-ups, no layout shift, the full row is clickable, extra text is deleted, badges only for exceptions | `node tools/e2e/layout.cjs` passes, and one screenshot of each touched screen is looked at |
| 7 | Each touched screen passes the 12 categories of `QA.md` with no blocker and no major failure | The QA.md score in the run's log entry |
| 8 | A tap where a tap can do it. Eli does not type sentences and barely types numbers | QA.md category 7 on the touched screens |
| 9 | Plain words, from the client's side. No em dashes, no red, no verdict words | The lint and the copy tests inside `node --test` |
| 10 | Deeper than what is on the market, on the back end and not by more questions up front | One line in the log entry: what this item does that `docs/BENCHMARK.md` says the others do not |
| 11 | The code stays lean and a beginner can follow it | Lines added and removed in the log entry. More removed than added is a win |
| 12 | Better, not only new: old parts, the look, speed and safety improve too (Eli, Dec 25 night) | Two runs out of three come from the Better list, each with a before and an after in the log |
| 13 | More secure over time | `test/doors.test.js`, `npm audit` and `node tools/e2e/csp.cjs` show nothing new |

## Only Eli can say yes to these

- QA.md categories 5 (Obvious) and 12 (Coachable).
- "A CFP could hand this over." Barb Fallon's review is the test.
- Anything in "Big bets, waiting on Eli" in `QUEUE.md`.

## The panel

The idea scout scores each idea through these lenses, one line each, and says where they disagree:
The Money Guy Show, Scott Trench, Alan Donegan, Alex Hormozi, Scott Galloway, Brad Barrett and Jonathan Mendonsa, Mr. Money Mustache, Mindy Jensen, Gary Vee. Two everyday users: Alexis (avoids it) and Tom (technically right, cannot use it); both are in `fixtures/personas`. For usability: Steve Krug, think aloud, a real task.

## Lessons

One line each, newest first. A loop adds a line here when a run taught it something the next run needs. Eli's rejections go here too.

- Jan 1: when a number changes, look in `tests/golden/reference.js` first. Eli's stated answers were waiting there, and they showed that an old test held the old mistake.
- Jan 1: never run an old database file a second time because a note says it is safe. Compare each function on the live database with the file first (`md5(prosrc)`): later files had made three of them stricter, and the second run would have put the looser copies back. Write a small file with only what is missing, and run the door tests with it before it goes near the live database.
- Jan 1: a test that builds a plan without its own `now` reads the clock, and fails the day the year changes. Give every call the test's day.
- Dec 30: a sentence that names a future month must read that month from the forecast (`lifeChanges`, `freed`), not from today's left over. When a button changes where it leads, open that page and tap its main button too: that is how the double rent was found.
- Dec 28: to merge a branch that moved and reformatted files, run the same scripts and the formatter on the old common commit too, even out the version stamps, and merge from there. More than 75 conflicted files became 16. Take pictures for a comparison one run at a time: two at once gave false differences.
- Dec 25: look at the screens as one made-up client before reading the list of known problems. Learn offered investing to someone with 29% card debt, and no list had it.
- Dec 26: Eli raised the app's size limit to 36,000 lines (`app/test/budget.test.js`) and wants it trimmed as well. Raising it again is his call. Before a new feature, look for two parts that do one job.
- Dec 25: `layout.cjs` covers the older web app, not `app/`. For `app/`, measure the width and the lined-up boxes for every made-up client at 390, 1280 and 1440.
