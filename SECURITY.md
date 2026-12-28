# SECURITY: what is kept, who can see it, and what to do when something goes wrong

Written 12 December 2026, after the ten-part security and quality pass. Three programs share this repository:
the SLAM app (`app/`), SLAM the Game (`game/`) and the older web app at the root. All three are plain files
served by GitHub Pages. On Dec 27 2026 the site is still built from `main` (each push to `main` starts a deployment);
`docs/RELEASE.md` has the one-minute step that moves it to the tested branch, `release`. One Supabase project holds the accounts and the saved data.

Found a problem? Write to stresslessaboutmoney@gmail.com. Do not open a public issue for it: this repository is
public, and so are its issues.

## 1. What data lives where

| Where | What is there | Who put it there |
| --- | --- | --- |
| The person's own browser (`localStorage`) | The plan of the SLAM app (`slam_plan_v1`), the saved games, the device lock of the game, small flags. It stays after sign-out, on purpose: the app works with no account. | The person |
| Supabase, tables `plans` and `games` | The same plan and saved games, for people who made an account. Each row has an owner and a "share with my coach" switch. | The person |
| Supabase, tables `homework`, `coach_notes`, `coach_clients`, `coaches` | What a coach gives a client, the coach's own notes, and who coaches whom. | Coach, admin |
| Supabase, tables `live_sessions`, `live_lines`, `live_invites` | A live session, its typed transcript lines (text, never audio) and the one-use invite links. | Coach and client |
| Supabase Auth (`auth.users`) | Email, a hash of the password (never the password), sign-in times. | The person |
| Supabase, tables `app_admins`, `admin_audit`, `account_setup`, `player_entitlements`, `content_packs` | The admin's email, the log of admin actions, the setup row, who holds which add-on, and the keys that open the sealed add-on files. | Admin, the database |
| Supabase, tables `reports`, `save_failures`, `app_steps`, `first_numbers`, `link_opens` | Bug reports and counters. A visitor can add a row. They hold no plan and no name, unless a person types one into a report. | Anyone |
| Supabase, tables `card_library`, `reg_*` | Reference lists. No personal data. | Admin |
| Supabase, table `sent_tips` (after migration `20261220120000_sent_tips.sql`) | The weekly tips that were emailed: title, words, day. No address and nothing about a person. Anyone reads it; only the mail function adds to it. | The mail function |
| Supabase, table `tip_waiting` (after migration `20261220160000_tip_waiting.sql`) | The addresses of people who asked for the weekly tip and have not confirmed yet: the address, when they tapped the button, whether the confirm email went. Only the mail function writes it; only the admin reads it. An address leaves it when the person unsubscribes. | The mail function |
| Supabase, table `tip_queue` (after migration `20261220140000_tip_queue.sql`) | The weekly tips Eli wrote and has not sent yet: title, words, the page of one tool, the order. Nothing about a person. Only the admin reads, adds, changes or removes one. | The admin page |
| Supabase, table `file_invites` (after migration `20261220100000_file_invites.sql`) | One row for each link the admin made for a file: the person's name, the sha256 of the link's token (never the token), when it was opened, who joined with it and when. A visitor holding a link can learn the name on it and whether it still works, nothing else. | Admin |
| Supabase, tables `plan_starts`, `plan_members`, `plan_links`, `question_edits` (after the migrations of section 5, items 4 to 9) | A file a coach started for someone by email; who is on a shared plan; the read-only copy a share link shows (made by the owner's app from what they switched on, never the plan itself); the admin's changes to the wording of the questions. | Coach, the person, the person, admin |
| Supabase, table `ai_passes` (after the migration of section 5) | One row for each AI pass: who and when. | The database |
| GitHub, this repository | Code, tests, documents. No client data: private fixtures are `fixtures/*.local.json` and git ignores them. | Developers |
| GitHub, workflow artifacts | The weekly backup of the database, encrypted before it touches a disk, kept 90 days (`RESTORE.md`). | The backup workflow |
| Anthropic (only when a coach runs the AI pass) | The transcript lines of one ended session and the optional recorder file. The function keeps nothing of them. | The edge function `live-ai-pass` |

Other hosts see a visitor's address, as any site they load from does: Google Fonts (the game and the root
pages), cdnjs (the chart file, on two root pages) and jsDelivr (the spreadsheet file, when a spreadsheet is made
or read; the SLAM app's Export and the game's Export load that one file too). Apart from it, the SLAM app
loads nothing from another site but the database.

## 2. Who can see what

- **A visitor (not signed in)** reads the card library and nothing else. A visitor can add a bug report, a step
  counter, a first number and a link open, and can ask whether an invite link is open. Nothing else.
- **A signed-in person** reads and writes their own plan, saved games, reports and setup row. They tick their
  own homework and change nothing else in it.
- **A coach** reads a client's plan or saved game only while that client has "share with my coach" on, and only
  for their own clients. A coach's notes are that coach's alone.
- **The admin** (the emails in `app_admins`, with a confirmed email) runs the admin page: sees accounts, grants
  add-ons, blocks or deletes an account. Each action is written to `admin_audit`.
- **The owner of the Supabase project** (the Supabase dashboard, the database password, the service key) sees
  everything. So does anyone who holds the backup passphrase and a backup file.
- **Anyone on the internet** reads this repository, its issues, its Actions logs, and can download the encrypted
  backup files when signed in to GitHub. The passphrase is the only lock on those files (`RESTORE.md`).

After the migrations of section 5, items 4 to 9, five things change. A new plan is not shared until its owner
turns coach on, and a plan that is not shared is read by its owner alone: not by the admin either. The admin and a
coach see, for such a person, only that they signed up, how many questions they answered and where they stopped.
The people an owner added to a plan, once each has said yes, read and change that plan. A coach changes (never
removes, takes or un-shares) a plan that is shared with them. Anyone with a share link that is on reads the copy
its owner made, and anyone reads the changes to the wording of the questions.

The key in the pages (`sb_publishable_...`) is meant to be public. It opens nothing by itself: every table has
row security, and the rules above are what the database enforces.

## 3. The locks, and the check that tries each one

| Lock | What it stops | The check |
| --- | --- | --- |
| Row security and grants on all tables, limits on size and count | One person reading or changing another's data; a flood of rows | `test/doors.test.js`: a scratch database built from `supabase/schema.sql` plus newer migrations, tried as a visitor, an outsider, three clients, two coaches and the admin |
| Text typed by one person is escaped before another person's page shows it | A name or note that carries HTML running as code on a coach's screen | `npm run taint` (the game walks with a probe in every free text) and `test/html-writes.test.js` |
| A content security policy on all 97 pages (`tools/csp.mjs`) | A piece of HTML that slipped in cannot run code: no inline script, no eval, outside code named by its exact file | `test/csp.test.js`, and `node tools/e2e/csp.cjs`, which opens every page under its policy and must print that nothing was refused |
| A password minimum of 8 for new and changed passwords | Very short passwords | `game/tests/trust-and-privacy.js`, `app/test/signin.test.js` |
| Invite links: 64 random characters, one use, 7 days, 40 new links a day for one coach | Guessing or reusing a link | `test/doors.test.js` |
| The AI pass: the coach of an ended session or the admin only, size caps, 6 an hour and 20 a day | Someone else's transcript being sent; a runaway bill | `test/doors.test.js`, `game/tests/live-ai-pass.js` |
| GitHub actions pinned to exact commits, read-only rights for the test run, installs from the lock file with no install scripts | A changed action or package running with the repository's rights | `test/workflows.test.js` |
| No secret in the repository | A key left in a file or in the history | Scanned on 12 December 2026: every file, and every line added in all 985 commits. Nothing found. `game/tests/live-ai-pass.js` rescans the files on each run |
| The tests have no network, and every browser walk asks the network for this machine only | A test run adding rows to the live database (one did until 12 December 2026: 219 of the 221 rows of `reports`) | `test/no-live-writes.test.js`, `game/tests/think-aloud-tester-drives.js` |
| A lint inside the tests (`eslint.config.mjs`) | A name that does not exist, eval, a key written twice | `test/lint.test.js` |
| The backup is encrypted with AES-256 before it is written | A backup file read by a stranger | `tools/backup.sh` refuses a short passphrase |

What the checks do not prove:

- The taint walks reached 321 of the game's 1,138 actions. The three places found were fixed; a place on a
  path no walk takes can still exist.
- All checks ran on a local copy. The live site, the live database host and the two CDNs cannot be reached
  from the build machine.
- The add-on source is private. The loader was tried under the policy with lines of its own, not with a real
  add-on. Try each add-on on the test build (`/game-next/`) before a publish.

## 4. Known, and accepted for now

- The chart library on two root pages is ECharts 5.5.1. Versions below 6.1.0 have a known issue in the tooltip
  of the "lines" series; no page uses that series. Moving to 6.x changes how charts draw and needs eyes on the
  live pages.
- `glob`, under the spreadsheet tool ExcelJS, has a known issue with no fix that ExcelJS accepts. It runs only
  in tests, on files the tests make.
- The chart script tag has no integrity hash: the hash of the CDN's copy could not be read from the build
  machine. The policy names the exact file, which limits what the tag can load to that one address.
- Styles may be inline (`style-src 'unsafe-inline'`): the screens set widths and colors that way. A style
  cannot run code.
- `game/index.html` allows scripts from blob addresses, for the sealed add-ons. Only code that already runs can
  make such an address.
- The retirement engine's bundled checker asks once whether it may build code from text, is told no, and takes
  its slower path.
- After sign-out the plan stays in the browser. On a shared computer the next person can open it. (Question
  for the owner in `QUESTIONS.md`.)
- A blocked account keeps working until its sign-in token runs out, about an hour by default. This is how
  Supabase tokens work: the database checks the token, not the block. See section 7.

## 5. What waits for the owner

Done on 14 December 2026 (Eli: "do all of these"): items 1 to 9 are applied to the live database, in order, and the
two privacy lines of item 4 are back in the app. No backup was made first (the backup secret is still not set); each
file adds only, and each has its undo under `supabase/undo`. Item 10 (pick your coach) is still NOT applied. Item 11,
the publish, was run the same day.

Nothing below item 9 has been done to the live database.

1. `supabase/migrations/20261212100000_doors.sql`: closes the six doors the audit found open a crack (truncate
   rights, the search path of functions, size limits, moving a saved game to another owner, coach notes about
   people who are not clients, flood limits).
2. `supabase/migrations/20261212110000_passes.sql`: the count of AI passes and the daily limit on invite links.
   Run it before the next deploy of the edge function (`docs/AI-PASS-SETUP.md`).
3. Six additions for the SLAM app, written on 12 December 2026 and not run: no backup could be made (the backup
   workflow has no `SUPABASE_DB_URL` secret, `RESTORE.md`), and they were to be run only with one. Make a backup
   first. Then run them in this order, one at a time, after items 1 and 2. Each adds only (a table, a function,
   a rule); each has its undo under `supabase/undo` with the same file name; `test/doors.test.js` tries each one
   and each undo.
4. `supabase/migrations/20261213100000_closed_by_default.sql`: a new plan starts private; a plan that is not
   shared is its owner's alone; progress with no numbers for the coach.
   **The day this one is applied, and not before** (Eli, 12 December 2026, answer to question 681): put the
   line "Eli can't see your numbers unless you turn coach on." back in the signed-in card of
   `app/js/screens/me/account.js` (`accountCard`, under "Signed in: ..."), and the words "only you can see your
   plan, plus a coach if you choose to share it" back on the start page (`app/js/screens/ask/start.js`). Until this
   migration runs, the admin account can still read a plan that is not shared, so the app says nothing of the
   kind anywhere. Commit `1a3f2c63` took both out and shows the exact lines.
5. `supabase/migrations/20261213110000_plan_starts.sql`: a file a coach starts by email, claimed by that email.
6. `supabase/migrations/20261213120000_plan_members.sql`: three or more people on one plan.
7. `supabase/migrations/20261213130000_coach_edits_plans.sql`: a coach changes a shared plan in a session.
8. `supabase/migrations/20261213140000_plan_links.sql`: the share link.
9. `supabase/migrations/20261213150000_question_edits.sql`: the question editor's history.
10. `supabase/migrations/20261213160000_pick_your_coach.sql`: for the game. A coach can put themselves on a list by
   a name of their choice (off by default, no email shown), and a signed-in player picks one coach from that list
   or leaves one. The invite link works as before. Its undo is under `supabase/undo`; `test/doors.test.js` tries
   its doors and its undo. Until it runs, "Pick your coach" and "Let players pick you" say that they wait.
11. A publish. The policy line, the escapes and the loader changes are on `main`; the live game and root pages
   change only through `tools/promote.sh` from the Actions tab (`docs/RELEASE.md`).

## 6. Settings only the owner can change

Supabase (the dashboard of the project):

- Authentication, the Email provider: set the minimum password length to 8. The programs already ask for 8;
  this makes the service refuse less as well.
- The same page: leaked password protection (refuses passwords known from breaches). Supabase offers it on the
  Pro plan and above.
- Two-factor sign-in on the Supabase account itself. It is the key to everything.
- Authentication, Rate limits: the defaults are in force. Lower them if sign-in attempts are abused.

GitHub (the repository's Settings):

- Two-factor sign-in on the GitHub account.
- Code security: turn on secret scanning and push protection. Both were off on 12 December 2026. They are free
  for a public repository.
- Branches: protect `main` and `release` against force pushes and deletion. This does not need pull requests.

Anthropic (the Console): a monthly spend limit on the key of the AI pass.

## 7. If something goes wrong

**A person's account was taken over, or a person misuses the game.**
1. Open the admin page, find the account, press Block. Blocking stops new sign-ins.
2. The account's current token still works until it runs out (about an hour by default), for what that
   account could already reach. If the account is a coach, turn its coach switch off on the admin page first:
   that takes hold at once, because every rule asks the `coaches` table each time. To end every token of every
   person at once, rotate the JWT secret in Supabase (everyone signs in again).
3. Read `admin_audit` and the Supabase logs for what the account did.
4. Tell the person, and ask them to choose a new password.

**The admin account or the Supabase account was taken over.**
1. Change the Supabase password and turn on two-factor sign-in. Remove team members you do not know.
2. In Supabase, Settings, API keys: roll the secret keys. In Database, Settings: reset the database password,
   then set the new address in the GitHub secret `SUPABASE_DB_URL` (`RESTORE.md`).
3. Remove unknown emails from `app_admins` and unknown rows from `coaches`.
4. Compare the database with the snapshot (section 8). A changed rule or function shows as a line that differs.
5. If data was changed or removed, restore from a backup (`RESTORE.md`).

**A key was pasted somewhere it should not be.**
- The Anthropic key: delete it in the Anthropic Console, make a new one, set it as the secret
  `ANTHROPIC_API_KEY` of the edge functions (`docs/AI-PASS-SETUP.md`, Parts 1 and 2). Check the usage page.
- The database password or a secret key of Supabase: roll it as above.
- The backup passphrase: choose a new one and set the GitHub secret `BACKUP_PASSPHRASE`. The old backups stay
  readable with the old passphrase for 90 days, to whoever holds both. If the old one is public, delete the old
  artifacts in the Actions tab.
- The key in the pages (`sb_publishable_...`) is public by design. Nothing to do.

**A publish broke the live site.** Undo the change on `main` (`git revert` of the commit), then promote again
(`docs/RELEASE.md`). `release` keeps every published version in its history (`git log release`), so the last
good one can be found. The game's test build at `/game-next/` is the place to look before a publish.

**A person asks for their data to be deleted.** Signed in, they can do it themselves on the privacy page
(`delete_my_account` takes every row of theirs). Otherwise the admin page deletes the account. Backups made
before that day still hold the rows until they age out after 90 days.

**People's data may have been read by someone who should not have it.** Write down what, whose, and from when
to when. Tell the people it concerns, plainly and soon. The law on notice depends on where they live; ask a
lawyer before you decide that no notice is needed.

## 8. The schema snapshot

`supabase/schema.sql` is the structure and rules of the live database as read on 12 December 2026 (no rows).
The doors test builds on it, so it must say what the live database is.

To compare:
1. Open the Supabase SQL editor, paste `tools/db_fingerprint.sql`, run it. It prints nine lines.
2. Here, run `node tools/db_scratch.mjs --fingerprint`. With every migration of section 5 run on the live
   database, run `node tools/db_scratch.mjs --fingerprint --newer` in its place.
3. The nine lines must be the same. A line that differs names the kind of thing (tables, functions, policies,
   grants, triggers).

To keep it true:
- Change the live database only by a file in `supabase/migrations`. Then the snapshot plus the newer files is
  the database, and nothing needs rewriting.
- If the live database was changed by hand, write a migration that says the same thing, so the two agree again.
- A new table or function is closed to everyone until its migration grants it, and its doors go into
  `test/doors.test.js`.

## 9. The commands

```
node --test test/doors.test.js        every door of the database, tried by the wrong person
npm run taint                         typed text followed to the screen (needs Playwright)
node tools/e2e/csp.cjs                every page opened under its policy (needs Playwright)
node tools/csp.mjs --check            the policy line of every page is current
node tools/db_scratch.mjs --fingerprint
npm audit                             known issues in the build tools
```

## 10. The security pass of Dec 19 2026 (SLAM-LADDER-1, Run 1)

What was checked, on the live database, and what it showed.

- **Every table has row security on.** 31 tables, none open. Four have row security and no rule at all, which
  means the app cannot read or write them, on purpose: `admin_audit`, `ai_passes`, `app_admins` and the new
  `content_packs_shelf`.
- **Each person sees only their own data.** A plan or a game is read by its owner; by a coach only when the owner
  shares it and is that coach's client; by the people the owner put on the plan; and by the admin. `test/doors.test.js`
  tries each door as a visitor, a stranger, a client, a coach and the admin (30 tests, all pass).
- **Supabase's own security check** reports no error. Its warnings are of three kinds:
  - Functions that run with the owner's rights and that a signed-in person may call (33). This is how the admin,
    coach and plan functions work; each one checks who is calling on its first line, and the door tests call each
    one as the wrong person. Two of them a visitor may call, by design: reading a share link and checking an
    invite link, each by a long random token.
  - Tables with row security and no rule (the four above). Intended.
  - "Leaked password protection" is off. It is a switch in the Supabase dashboard (Authentication, Passwords).
    Eli can turn it on today; it stops mattering when sign-in moves to Google and email links (Run 6).
- **New in this run:** the shelf for a retired add-on (closed to everyone), and "Export all data" now holds every
  table people save to. Both have door tests and an undo file.
- **Not checked here:** the Supabase dashboard settings of section 6, and the sign-in providers, which only the
  owner can open.
