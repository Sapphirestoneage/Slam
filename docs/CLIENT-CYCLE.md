# The client cycle: spec

Written Dec 26 2026 on branch `cycle-1`, joined to the rest of the app and checked against its math on Dec 27 2026. It follows one client from the invite to the wrap-up, and says for each part what the app does now and what comes next.

**Built** means it is in the app, with tests in `app/test/cycle.test.js` and `app/test/worth.test.js`. **Had** means the app already did it. **Next** means ready to build, no decision needed. **Later** means it can wait. **Eli** means it needs Eli's word.

The order of the stages is the order of the work: get the numbers in, make them exact, decide, act, keep going, finish.

## 1. Before the call

- 1.1 A file link to text, and the list of what to gather as a message. Had.
- 1.2 A dollar tag on each paper, what moves the plan most first, and among equals the most dollars (`math/worth.js gatherWorth`). A paper that barely moves the plan has no tag. Built.
- 1.3 The coach's brief before opening a client: their stage, the one thing in the way, how long the plan has been quiet. Built, on the client list and at the top of the session page.
- 1.4 One button that sends the link and the gather list together. Next.
- 1.5 A "before our call" mode: the first round of taps only, then "that's all until we talk". Next.

## 2. First call

- 2.1 The session kind "Money setup day", with its checklist (`math/coach.js SHAPES.setup`). Built.
- 2.2 The gap as the first number, and the five numbers on the call page. Had (beta).
- 2.3 Ask next: what the whole plan waits on comes first, then the guesses, most dollars first, each with "Up to $X a year rides on it". Built.
- 2.4 Top things to do, by dollars, with one tap to make each homework. Built.
- 2.5 Open tap questions ranked by what they unlock. Next. It needs a measure for a tap that has no dollars of its own.
- 2.6 A "do it now" walk-through for the top quick thing, so the first win happens on the call. Next.

## 3. Make the numbers exact

- 3.1 The session kind "Make the numbers exact". Built.
- 3.2 After the first rush, entry by area: one screen for all the lines of an area, typical numbers to accept with a tap. Next. This is the answer to "it gets slow after the start".
- 3.3 An inbox for bank files: "here is what I read, is this right?" before anything is saved. Documents already ask; bank files go straight in. Next.
- 3.4 A stop rule: when no guess left moves more than a set amount a year, the app says the numbers are solid enough. Next, on `math/worth.js rides`. Eli: the amount ($250 a year is the suggestion).
- 3.5 "Solid numbers" at 80% of the picture close or exact (`math/stage.js SOLID`). Built.

## 4. Decide

- 4.1 The session kind "Decide on the plan". Built.
- 4.2 The one-page plan shows the dollars of its first three things. Next.
- 4.3 A dated "This is my plan" tap. Today the stage "Plan picked" is worked out from solid numbers plus a first answer on a thing to do. Next.
- 4.4 Two orders side by side, the road and dollars first, for the client who asks "why not this one first". Later.

## 5. Act

- 5.1 A dollar tag on every thing to do (`math/worth.js worthOf`). Four kinds: "About $X a year", "$X, once", "Protects $X", "A year of it grows to about $X by 65". Built.
- 5.2 No honest figure, no tag. Health cover and autopay get none. Nor does investing when the money is not there: short each month, months without pay, retired. A tap on a tag shows how it was worked out. Built.
- 5.3 The road sets the order. Dollars sort only the "top by dollars" list of a session. Built.
- 5.4 Dollars next to the time a thing takes ("1 hour · About $1,342 a year"). Built. A sort by dollars for each hour (Return on Hassle) is worked out in the math and not yet a view. Next.
- 5.5 Money found: "I did this" adds the thing's dollars to a list, when they come in or are saved. Only what the tap makes true counts: a fee gone, a bonus, the rest of a match, high-yield savings, a debt paid from cash. Paying extra each month, closing a gap, and what only protects money or grows later are not counted (`math/found.js`). Built.
- 5.6 A line added by hand, with taps: what it was, how much. Remove on every line. Built.
- 5.7 What the coaching cost, set by the coach with a tap, and "that is X times what the coaching cost". Built.
- 5.8 An estimate is marked "(about)". Built. It should be replaced by itself when the real number comes in (the match). Next.
- 5.9 Proof on a line of money found: a photo or the statement line it came from, so a guarantee can be shown. Next.
- 5.10 An account set up in three stages. Had. Its last stage should add its money found. Next.
- 5.11 A thing with a day of the month becomes a repeating line on the calendar. Next.
- 5.12 The reason behind "Not now" and "Not for me" goes to the coach's notes. Later.

## 6. Keep going

- 6.1 The session kind "Monthly money date": balances, what moved, the next thing, money found. Built.
- 6.2 Every session has the same five parts, in the same order: where they are, the checklist, what changed and the top by dollars, homework, what to send. Built (`screens/session.js`).
- 6.3 The kind of session is picked from the stage, one tap to start, and another kind is one tap away. Built.
- 6.4 A stage on every client, from the plan itself: Invited, Rough plan, Solid numbers, Plan picked, Acting, Keeping it up, Finished (`math/stage.js`). Built.
- 6.5 The client list shows the stage, the one thing in the way and "Quiet for N days", the quietest first. Built.
- 6.6 Notes and homework by tap, with "Say or type something else" folded under. Built.
- 6.7 A session ends in one place, its own page: while one is on, the plan's banner leads back to it. "End call" is for a call with no session. "Send the recap": the phone's share sheet, or an email draft to the client. The recap carries what was updated today, the money found and the dollars of each thing to do. Built.
- 6.8 Ended sessions are kept: which, its kind, its days, how much of its checklist got done (`p.sessions`). Built. A timeline of them on the client's page. Next.
- 6.9 A nudge when a client is quiet for 14 days or a check-in is due. Next. Eli: a text or an email, and sent by you or by the app.
- 6.10 The recap sends itself at "End this session". Next, with the email sender.
- 6.11 A voice note turned into a note. Next.
- 6.12 When a check-in moves a date: the old date and the new one, side by side, in the words of a new route. Next.
- 6.13 A quarter check as its own kind. Later. Today the monthly kind covers it.

## 7. Finish

- 7.1 The wrap-up page (Plan, "Wrap-up"): then and now, how money feels then and now, money found next to the cost, what is going right, what comes next (`math/finish.js`, `screens/finish.js`). Built.
- 7.2 "Still missing for a full wrap-up", each line with the screen that fills it. Built.
- 7.3 Print, or save as a PDF. Built.
- 7.4 For the coach only: "Ask for a few words" and "Ask for an introduction", one tap each. Built.
- 7.5 "Mark the work finished", and "Open the work again". The stage becomes Finished. Built.
- 7.6 The session kind "Year review", picked by itself a year after the first check-in. Built.
- 7.7 The next three things with their dates and dollars. Built. A dated list for the twelve months ahead. Next.
- 7.8 Their words kept in the app, with a yes to using them, and a card of their progress to share. Next.
- 7.9 A year in review: spending by group, the biggest win, check-ins in a row. Later.
- 7.10 What is offered at Finished (the monthly money date as the next step). Eli.

## 8. Across the whole cycle

- 8.1 The new math has 27 tests with numbers worked by hand in the comments. Built. Add the dollar tags and money found to the independent proof. Next.
- 8.2 Two assumptions are new, both in `math/rules.js` with their sources and dates. Eli: confirm or change them.
  - A match nobody knows yet is valued at 3% of the person's own pay (the most common formula: half of the first 6%).
  - When only some of the match comes in, the missing part is valued at 2.4% of pay.
  - Cash moved to high-yield savings uses the app's own gap of 3.5 points (`RULES.hassle.yieldGap`), or the rate typed on their own account.
- 8.3 Size: this adds about 1,100 lines, and the limit went up by the same (`app/test/budget.test.js`).
- 8.4 Three real clients from stage 1 to stage 5 before the next batch of features. Their sessions will reorder this page better than any list.

## Where things are

| Part | Math | Screen |
|---|---|---|
| Dollar tags | `app/js/math/today/worth.js` | Today (a thing to do), On a call, What to gather, the session page |
| Money found | `app/js/math/money/found.js` | Wrap-up, the session page |
| Stages | `app/js/math/people/stage.js` | My clients, the session page |
| Session kinds | `app/js/math/people/coach.js` (`SHAPES`, `startSession`, `endSession`) | the session page, the checklist on Today |
| Wrap-up | `app/js/math/people/finish.js` | `#/finish` |
