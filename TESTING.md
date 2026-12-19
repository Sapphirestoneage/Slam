# Testing the public site (SLAM-LADDER-1, Run 9)

Written Dec 19 2026 on the `beta` branch. This page says what was tested, what was found and fixed, what a script
cannot judge, and gives Eli a short script for two or three friends on their own phones.

## What an honest reading of this test is

The seven people below are scripted walks in a real browser at 360 wide, plus Claude reading the screenshots the way a
first-time visitor would (Steve Krug's "don't make me think" questions: what is this, what can I do here, where do I
start). No real person has used the site yet. A script finds what is broken. It does not find what is confusing to a
tired person on a train. The friend script at the end is the real think-aloud, and it is still to do.

## How to run it

| Check | Command | Result on Dec 19 |
|---|---|---|
| Seven people and every page | `node tools/e2e/persona_walk.cjs` | all seven finished; 44 pages passed |
| The public site, tool by tool | `node tools/e2e/site_walk.cjs` | passed at 360: home, Library, 20 questions, quizzes, a statement file, a shared link |
| The account, Work with Eli, admin | `node tools/e2e/account_walk.cjs` | passed at 360 and 1280 |
| Content security policy | `node tools/e2e/csp.cjs` | 141 pages, nothing refused |
| Accessibility rules | `node tools/e2e/a11y_pages.cjs` | 139 pages, no rule broken |
| Every test | `node --test` | 2,246 tests, 2,236 pass, 0 failed (7 skipped, 3 to do) |
| The game's tests | `npm run test:game` | 176 files, 7,195 checks, 0 failed |

The layout walk (`node tools/e2e/layout.cjs`, 33 minutes) covers the older coach's planner and the start pages, not
the new public site. It ended with nothing overflowing, covered or unlabeled, and 16 small findings that this prompt
did not touch: nine placeholder texts 2 to 5px wider than their box in the planner (credit cards, income, taxes,
scenarios, assets), six rows of `start.html#/tune` whose buttons do not line up, and one dropdown on `debt.html`.

Add `WALK_OUT=some/folder` in front of a walk to keep a screenshot of every step.

## The seven people

| # | Who | Task | Taps | Result |
|---|---|---|---|---|
| 1 | A stranger who opens a shared quiz card | See what was shared, take the quiz, open the next tool | 10 | Done. The card shows the friend's type and "Find yours. 8 taps". Their own result has a next tool, sharing, a coaching line, and no dollar amount. |
| 2 | Two friends, the pair quiz | A finishes and sends a link; B finishes on another phone | 9 for A | Done. B sees a match percent, where they click, where they clash, one thing to talk about, and a link to send back. A's answers stay private unless A allowed them. |
| 3 | A guest with "Can I afford this apartment?" who then signs up | Tap the question, get an answer, Save this, make an account | 4 to the answer | Done. One sentence, a chart, Show the math, a next tool. After sign-in (practice mode) the number typed as a guest is in the account. |
| 4 | A FIRE person | The FIRE quiz, then the fee X-Ray | 11 | Done. The FI Address shows with each character explained. The fee answer has its math and the trust line. |
| 5 | An account holder | Unlock three ratios, open Wrapped and the life plan | 19 | Done. Three numbers open three ratios with an unlock moment. Wrapped has 6 to 10 cards and ends with a way to a human. The life plan asks for one number (age) and then shows each wish in days. |
| 6 | A coaching prospect whose goal has not moved | See the invitation, answer the questions, pick a time | 14 | Done. After 70 days with no progress the path says so and offers a human. Five taps, then the Calendly address, then the prep page. No price on any screen. |
| 7 | A visitor from a partner link (`?ref=moishehouse`) | Use a tool, then book | 7 | Done. The partner word is remembered on the next page and rides along to the booking. |

No quiz took longer than two minutes. The longest is 10 taps.

## The Definition of Done, screen by screen

Checked by script on each of the 44 pages of the public site at 360 wide: the SLAM logo at the top, a Back button
(every page but the home page), nothing wider than the screen, no console error, no em dash, the line "Coaching and
education, not investment advice", no text under 12px, and something to tap (no dead end). All 44 pass.

Checked by script on every tool and quiz result: one sentence first, a chart, "Show the math", where the idea comes
from, a next tool, Save this (tools) or sharing and "Email me my full result" (quizzes).

Point 6 of the Definition of Done ("Eli could send it to Jonathan Mendonsa without saying it's still rough") is a
judgment only Eli can make. Claude's own reading: the home page, the tools, the quizzes and Work with Eli are at that
bar; the account is plain and correct but has had the least real use.

## What was found and fixed in Run 9

| Severity | Where | What was wrong | Fix |
|---|---|---|---|
| High | Spending map | The question promised "where does my money actually go" but only took three typed numbers | It now reads a statement (CSV, PDF, Rocket Money, Monarch) on the device and shows its math |
| Medium | My path | "Get the full match" and "Pay off high-interest debt" showed as Done for a person who never said anything about either, so the page read "2 of 8 steps done" on day one | Those steps now read "Nothing on file" with a button to check, and are not counted as done |
| Medium | My path | A step not open yet explained itself with words a new person has not met (Coast FI, SPARKS, big e) | Plain words: what opens it |
| Medium | My numbers | "Savings rate, with your employer's match" was locked with no button to the question that opens it, and the match tool did not open it | The card links to the match check, and that tool's answer now opens the ratio |
| Medium | Card checker | It ended with an old "Take it with you" card: no chart, next tool, Save this or Share this | It ends like every other tool |
| Medium | Spending map | The answer had no "Show the math" | Added |
| Low | Test walk | A hidden file input was mistaken for the first box on the page | The walk now skips hidden inputs |

## Known and left (low)

- FIRE result: in the FI Address list the small grey note follows its label with only a space. Readable; a line break would be cleaner.
- My numbers: a ratio below its usual range says "Outside the usual range". It is neutral and not red. A warmer line could say what moves it.
- The account has four tabs in a row at 360 wide. They fit. A longer tab name would not.

## QA.md scores for the screens Run 9 touched

Severity words are QA.md's. "None" means nothing open was found.

| Category | Spending map (statement) | Card checker ending | My path | My numbers |
|---|---|---|---|---|
| 1 Works | None | None | None | None |
| 2 Right | None (tested: `test/statement.test.js`) | None | None (tested: `test/account.test.js`) | None (tested) |
| 3 One answer | None: pay goes through the one profile | None | None | None |
| 4 Looks right | None | None | None | None |
| 5 Obvious | Low: the card is folded, a person may miss it | None | None | None |
| 6 Findable | None | None | None | None |
| 7 Easy | None: one file, no typing | None | None | None |
| 8 Plain words | None | None | None after the fix | Low: "Outside the usual range" |
| 9 Tells you | None: says rows, days, and what had no match | None | None | None |
| 10 Fits everywhere | None at 360 and 1280 | None | None | None |
| 11 Fast | None: the readers load only when a file is chosen | None | None | None |
| 12 Coachable | For Eli | For Eli | For Eli | For Eli |

## The math, before and after

Every number the plan works out (`metrics` and the order of operations) was computed for the 19 saved test households
on `main` and on `beta`: 96,783 numbers, none differ. The households test holds the same baseline inside `node --test`.
The database holds what it held before the prompt started: 4 games, 1 plan, 2 coaches. The prompt only added tables.

## Removed content, checked again

The tracked files were searched again on Dec 19: no sealed add-on file is in the tree, no swear word, no adult wording
on any page. The one add-on that remains is a row in the database, given only to an account the admin enabled.

## A script for two or three friends (15 minutes each)

Send them the preview address. Sit beside them or share screens. They use their own phone. Ask them to talk out loud.
Say nothing helpful. Write down where they stop, squint or sigh.

Say first: "I'm testing the site, not you. There are no wrong moves. Please say what you're thinking as you go."

1. "Look at this page for a few seconds. What is this site? What can you do here?" (Home page. Do not let them tap yet.)
2. "You're thinking about a new apartment. Find out if you can afford it." (Watch: do they find the question, do they tap amounts or type, do they read the answer out loud correctly.)
3. "How did it get that number?" (Do they find Show the math without help.)
4. "Take any quiz that looks fun." (Time it. Under two minutes?)
5. "Send your result to me." (Do they find sharing. Do they worry it shows their numbers.)
6. "Say you wanted to keep what you just did. What would you do?" (Do they find Save this. What do they expect an account to cost or ask for.)
7. "Find out what working with me looks like." (Do they find Work with Eli. Stop them before they book.)

Then ask three questions:

- "What was the most confusing moment?"
- "Was there a word you didn't know?"
- "Would you send this to a friend? Which part?"

What to write down for each person: the step, what they said, and whether they needed help (yes or no). Three people
who stumble in the same place is a fix. One person is a note.
