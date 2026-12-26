# Log

Newest first. Each run adds one entry of at most 14 lines.

## How an entry looks

```
### 2026-12-28 builder
Item: (the queue line)
Result: shipped (commit abc1234) | blocked (why) | already built (proof)
Before and after: (Better runs only, the same measure two times)
Scorecard: 1 Yes, 2 Yes, 3 Yes, 4 same (212 taps), 5 Not yet, 6 Yes on Today, 7 Today 12 of 12, 11 +40 / -95 lines
Lab: (client id, the question, taps to the answer, the worst thing found)
Lesson: (one line, or none)
Next: (the queue line now on top)
```

## Entries

### 2026-12-25 first Better run, from a chat with Eli
Item: old features and the look, on the screens of the client `cards` first
Result: shipped to `beta` (commit caa6972e). Not live
Before and after, on a phone: Learn 2,665 to 990 pixels tall; card vault with card debt 1,858 to 844; check-in update of a balance from typing to 1 tap; Calculators 844 to 1,213 (four picks added on top)
Scorecard: 1 Yes, 2 Yes, 3 Yes, 6 better (no more side stripe on a picked button), 8 better, 11 the whole app grew by 3 lines (new tests apart)
Lab: `cards`, "what do I do next?", Learn told a person with 29% card debt to buy a first investment. Fixed
Lesson: look at the screens as one made-up client before reading the list of known problems. The worst thing was not on the list
Merged two into one: "Quick sliders" and "Change one thing". App size 31,999 of 32,000 lines, so the next addition needs a cut first
Not checked: `layout.cjs` was stopped before its end (it covers the older web app; `app/` was measured apart, 576 screens, no problem)
Next: Ready line 1 on Monday

### 2026-12-25 set up, part 2
Windfall, opportunity cost, rent or buy, graphs and practice mode joined Ready. The client lab joined every builder run.
The week joined: Monday new, Wednesday old features or the look, Friday fast or safe.
Code goes to `beta` while it is ahead of `main` (55 commits today). Baseline on `main`: all 16 clients open every tab and print one sheet.

### 2026-12-25 set up
The loops were set up from a chat with Eli. Nothing built yet. The first builder run takes Ready line 1.
