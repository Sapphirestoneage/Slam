# What a first visit costs

Measured with `npm run load` (`tools/e2e/load.cjs`): a fresh browser with nothing saved, a phone's screen, a
processor slowed 4 times, and a mid-range phone network (1.6 megabits down, 150 ms of delay). The page is served from
the build machine, gzipped as the live host sends it. The seconds are for comparing before with after. They are not
a promise about the live site, which sends many files at once and sits further away.

## The SLAM app (`app/`)

| | Before (2026-12-11) | After |
|---|---|---|
| First screen can be tapped | 3.2 s | 1.1 s |
| Everything in | 3.4 s | 3.4 s |
| Files, bytes over the wire | 68 files, 241 KB | the same, in a different order |

What changed:

- `js/main.js` fetches a screen's file the first time it is opened. A first visit needs Start and nine small files,
  not all 60. Once the first screen is up, the rest are fetched in the background, so a later tap does not wait.
- `index.html` names the first screen's files (`modulepreload`), so the browser fetches them side by side. Before,
  it found them one import at a time. `tools/app_stamp.cjs` writes that list, so it cannot go out of date.
- The questions (`data/questions.json`) are fetched alongside the code, not after it.
- The sign-in library (55 KB, the largest file) is fetched after the first screen is up. Before, it was fetched
  and run ahead of the app's own code.
- When a screen's file does not arrive (the connection dropped), the screen says so and offers "Try again".

## SLAM the Game (`game/`)

| | 2026-12-11 |
|---|---|
| First draw | 5.6 s |
| Every script has run | 12.3 s |
| Files, bytes over the wire | 276 files, 1,990 KB (6,336 KB unpacked) |

Nothing was changed here, on purpose. What the measurement shows:

- The game already draws before all files are in: the first draw comes after script 93 of 274 (717 KB). The other
  181 files (features, 1,057 KB) load after it.
- No one file is the problem. The five largest (the retirement engine, the sign-in library, the skills, their
  themes, the quiz skins) are 255 KB together, 13% of the total. The weight is 180 feature files of 2 to 34 KB.
- Loading a data file only when its screen opens needs every reader of that data to wait for it. The game is one
  global scope with a fixed load order (`game/README.md`, fact 1), and six files use names from later files with
  no test (`game/KNOWN-WEAK.md`, A11). A change of the order can break a screen with no warning.
- The lever that would count is one packed file made at publish time: 274 requests become 1, and 1,950 KB becomes
  about 1,330 KB (spaces and comments out, names kept). It is not a plain join: in one file every function exists
  from the start, and the first draw relies on later parts not existing yet (`KNOWN-WEAK.md`, A10). It also means
  the file that ships is not the files the tests read. That is a decision about how the game is published, so it is
  a question for the owner (QUESTIONS.md).
