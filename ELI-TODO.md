# Eli: what only you can do

Written Dec 25 2026 by the launch run (SLAM-LAUNCH-1), kept up to date since. Each part below is built and switched
off, and waits on a step in a screen that only you can open. Last checked against the live database: Dec 27 2026.

**No key goes in the repository, in a chat or in a note.** Each key below goes from the screen that shows it
straight into the Supabase screen named, and nowhere else.

The Supabase project is `twuxggigsfsdczsyvupk`. Every address below opens it directly.

| Part | Switch in the code | What waits on you | Time |
|------|--------------------|-------------------|------|
| 1. Live Session Mode | `LIVE_SESSION_READY` in `game/account/liveflag.js` | Run one SQL file again (the live copy is an older one) | 5 minutes, then a dry run |
| 2. The mail function and sign-in emails | `EMAIL_READY` in `game/account/supa.js`; the function `mail` switches itself on when it has its key | A Resend account, your domain's DNS, one key pasted in two Supabase screens | 30 minutes plus a wait |
| 3. Passkeys | `PASSKEY_READY` in `game/account/lock.js` | Turn passkeys on in Supabase, if your project offers them | 10 minutes |
| 4. Guilds between accounts | none (the game checks for the tables) | Done: applied Dec 26 2026 | none |
| 5 and 7. One plan, two phones, and cancelling its invite link | none (the game checks for the tables) | Two database files to run, or your yes for Claude to run them | 5 minutes, then a try on two phones |
| The public site waits for the tests | none | GitHub, Settings, Pages, Branch: change `main` to `release`. The steps are at the top of `docs/RELEASE.md` | 1 minute |
| 8. Pick your coach (game) | none (the game checks for the functions) | One database file to run, or your yes for Claude to run it. It adds two columns to your list of coaches | 5 minutes |
| 6. The Google Sheets link (web app) | `GOOGLE_SHEETS` in `js/sheet/google-config.js` (`on: false`, `clientId: ''`) | A Google Cloud project, the Drive API switched on, one OAuth client id | 20 minutes, then a test with one sheet |

---

## 1. Live Session Mode

**Why it is still off.** The live database has the four tables and the seven functions, but from an older copy of
the file. Read from the live database on Dec 25 2026 (a read only, nothing was changed):

- `live_sessions` has no `coach_mic` and no `client_mic` column. The room's microphone step writes them, and Start
  waits for them. With the switch on today, the microphone step would fail for both people.
- `live_lines` has no delete right and no rule "the two members delete the lines". "Delete this transcript" would
  do nothing.

The newest copy of the file adds both. It is safe to run two times.

**Steps.**

1. Open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/sql/new
   You should see: an empty SQL editor.
2. On GitHub, open `supabase/migrations/20261125210000_live_sessions.sql`, click **Raw**, select all, copy.
3. Paste it into the editor and click **Run**.
   You should see: "Success. No rows returned".
4. Check it. Paste this and click **Run**:

   ```sql
   select column_name from information_schema.columns
   where table_schema = 'public' and table_name = 'live_sessions' and column_name in ('coach_mic', 'client_mic');
   select policyname from pg_policies where tablename = 'live_lines';
   ```

   You should see: two columns, and three rules, one of them "the two members delete the lines".
5. Open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/realtime/settings
   You should see: "Allow public access" is ON. If it is off, turn it on and click **Save**.
6. Tell Claude: "The live sessions file ran. Switch on Live Session Mode." The switch is one word in
   `game/account/liveflag.js`; the tests run again before it goes out.
7. Do the dry run in `docs/LIVE-SESSION-BUILD.md`, "The real dry run, as a checklist", with a second laptop, before a
   real client.

The AI pass after a call (`AI_PASS_READY`) is a second switch. It stays off. Its steps are in
`docs/AI-PASS-SETUP.md` (an Anthropic key pasted into Supabase, Edge Functions, Secrets; the function
`live-ai-pass` is not deployed).

---

## 2. The mail function and the sign-in emails

Two things send email, and both wait on the same key.

- **Supabase's own emails**: confirm your email, set a new password, the sign-in link on `account.html` and in the
  app. Today they reach only the addresses of your Supabase team.
- **The function `mail`** (deployed, version 5): "Email me my full result", the follow-ups, the brief before a call,
  the weekly tip. It answers `not_set_up` and sends nothing until it has its key.

The long version, with what each screen should show, is `docs/EMAIL-SETUP.md`. The short version:

### 2a. Resend (the mail service)

1. Open https://resend.com and sign up with the address the account should belong to.
2. Left menu, **Domains**, then **Add Domain**. Type `mail.stresslessaboutmoney.com`. Click **Add**.
   You should see: a list of DNS records (type, name, value).
3. In a second tab, sign in where `stresslessaboutmoney.com` is managed and open its DNS page. Add each record from
   Resend, one at a time, with the copy button. In Cloudflare, each of these records is "DNS only" (grey cloud).
4. Back in Resend, click the button that checks the records. Wait until the domain says verified (often 15 minutes).
5. Left menu, **API Keys**, then **Create API Key**. Name: `supabase-slam`. Permission: **Sending access**.
   Domain: `mail.stresslessaboutmoney.com`. Click **Add**. Copy the key with the copy button. It is shown once.

### 2b. The key goes in two Supabase screens

**Screen one: the sign-in emails.**

6. Open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/auth/smtp
7. Turn on **Enable Custom SMTP** and fill in:

   | Field | What goes in it |
   |-------|-----------------|
   | Sender email | `hello@mail.stresslessaboutmoney.com` |
   | Sender name | `SLAM the Game` |
   | Host | `smtp.resend.com` |
   | Port number | `465` |
   | Username | `resend` |
   | Password | the key from step 5 |

8. Click **Save**.
9. Open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/auth/rate-limits . In the limit for sending
   emails, type `100`. Click **Save**.
10. Open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/auth/url-configuration . Under **Redirect
    URLs**, click **Add URL** for each of these, then **Save**:
    - `https://play.stresslessaboutmoney.com/account.html`
    - `https://play.stresslessaboutmoney.com/app/**`
    - `https://play.stresslessaboutmoney.com/game/**`
    - `https://play.stresslessaboutmoney.com/game-next/**`
11. Left menu, **Authentication**, **Emails**, the template **Magic Link**: keep the link, and add the code
    `{{ .Token }}` in the text so a person can type it when the link opens on another device. Click **Save**.

**Screen two: the function `mail`.**

12. Open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/functions/secrets
13. Click **Add new secret** two times:

    | Name | Value |
    |------|-------|
    | `RESEND_API_KEY` | the same key from step 5 |
    | `MAIL_FROM` | `Eli at Stress Less About Money <hello@mail.stresslessaboutmoney.com>` |

    Optional: `COACH_EMAIL` (where the brief before a call goes; without it, stresslessaboutmoney@gmail.com).
14. Click **Save**. Nothing has to be deployed. The next time the admin page opens, each address waiting for the
    weekly tip gets one email, "Confirm your weekly money tip".

### 2c. Test, then the two switches

15. On the site, finish a quiz, open "Email me my full result", tick the box, send it to your own address.
    You should see: the email within two minutes. If not: Resend, left menu, **Emails**, then **Logs**.
16. On the admin page of the game, open your own second account and tap "Email them a link to set a new password".
    You should see: the email, from `SLAM the Game`.
17. Only after 16 worked: open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/auth/providers , click
    the row **Email**, turn on **Confirm email**, click **Save**.
18. Tell Claude: "Email works. Turn on EMAIL_READY." That shows "Forgot my password" on the game's sign-in screen.

Not part of this: **Continue with Google** (`GOOGLE_READY` in `js/site/config.js`) needs a client id and secret from
Google Cloud, pasted in Supabase, Authentication, Sign In / Providers, Google. It stays off.

---

## 3. Passkeys

App lock (a PIN, and the device's own lock) is on today and needs nothing. Passkey **sign-in** is built and off.

1. Open https://supabase.com/dashboard/project/twuxggigsfsdczsyvupk/auth/providers
2. Look for **Passkeys** (it may say WebAuthn, and it may be marked beta). If it is not in the list, your project
   does not offer it yet: stop here, and passkeys stay off.
3. Turn it on. Where it asks for the site (the "relying party"), type `play.stresslessaboutmoney.com`. Where it asks
   for allowed origins, type `https://play.stresslessaboutmoney.com`. Click **Save**.
4. No key is copied anywhere. The game uses only the public key it already has.
5. Tell Claude: "Passkeys are on in Supabase. Check the call names and turn on PASSKEY_READY." Claude then checks
   that the sign-in library the game ships (`game/vendor/supabase.js`) has the passkey calls under the names
   `lkPasskeyApi()` looks for, sets the switch, and runs the game's tests.
6. Test one sign-in with a test account on the live site before telling players.

One thing to know: `docs/PASSKEYS.md` (Nov 26) names the site as `sapphirestoneage.github.io`. The game has since
moved to `play.stresslessaboutmoney.com`. A passkey is tied to the site's name, so it has to be the new one.

---

## 4. Guilds between accounts: done, nothing for you to do

A guild works today for the people of one game on one device. To reach people on other accounts it needs
`supabase/migrations/20261126120000_guilds.sql`. You said yes on Dec 26 2026 and it was applied that day. What is left
is on Claude's side: the game writing to these tables (being built Dec 27 2026).

What the file does, all of it new (it changes no existing table, rule or function):

- **Three tables**, each with row rules on, each closed to visitors who are not signed in:
  - `guilds`: a name (40 letters at most), the day of the month of the money date (1 to 28), who made it, when.
  - `guild_members`: one row for each person in a guild: what they chose to show (a small JSON, under 4,000 bytes,
    never a money number), whether they offer to be asked as a mentor, when they joined.
  - `guild_invites`: a one-time code, its guild, who made it, who used it.
- **Two functions**, for signed-in people only:
  - `is_guild_member(guild)`: is the person asking a member of that guild. The rules below use it.
  - `join_guild(code)`: uses a code one time and adds the person asking as a member.
- **What a signed-in person may do:**
  - `guilds`: read a guild they are a member of; make one (as themself); change one they are a member of; delete
    one they made.
  - `guild_members`: read the members of their own guilds; add themself to a guild they made; change their own
    row; remove their own row (leave).
  - `guild_invites`: read and make invites for a guild they are a member of. No change, no delete.

**Eli said yes on Dec 26 2026, with the column locked.** The file now holds that, and its doors are tried in
`test/doors-guilds.test.js` (7 tests):

- A member changes only a guild's name and its day. Who made it never changes, so nobody can take a guild and
  delete it.
- A member changes only their own switches and the mentor offer. A member row cannot move to another guild.
- The person who made a guild reads it at once, before they join it.
- Delete my account removes that person's guild rows. A guild they made goes with them, with its members' rows.

**Applied to the live database on Dec 26 2026 by Claude** (new tables only, closed by default, doors tried). Read
back from the live database after: the three tables have row security on, a visitor has no right on any of them,
a signed-in person can change only `guilds.name`, `guilds.date_day`, `guild_members.shown` and
`guild_members.mentor`, and neither function runs for a visitor. Nothing is left for you to do here.
`supabase/schema.sql` does not hold these tables yet: the next refresh of that file adds them.

---

## 5. One plan, two phones: DONE, the database file ran on Dec 27 2026

**Nothing to run.** Eli said yes on Dec 27 2026 and both files (this one and section 7) ran on the live database. Read back
after: visitors can do nothing, a signed-in person can only read, and every write goes through a function. What is left is
to try it on two phones ("To try it after", below).

Built on Dec 27 2026 (run SLAM-GAME-ALL-1, order item 1). In the game: Menu, **One plan, two phones**. Each person
signs in to their own account, and both change the same plan. A game with no account works as before.

Before the file below ran, the screen said "This part is not switched on yet. Your game works as before", and
nothing else changes for anyone.

The file: `supabase/migrations/20261227100000_together_plans.sql`. It ran on Dec 27 2026. All of it was new. It
changes no table, column, rule or row that exists.

- **Four tables**, each with row rules on, each closed to visitors who are not signed in:
  - `together_plans`: a name (40 letters at most), who made it, when.
  - `together_members`: one row for each person on a plan, with the name the others see.
  - `together_invites`: a one-time code, good for 7 days, its plan, who made it, who used it.
  - `together_fields`: the plan, one row for each part (pay, spending, each list): the value, who changed it last
    and when, and the value before with who wrote that.
- **What a signed-in person may do with the tables:** read, and only the plans they are on. Nothing else. Nobody
  writes to a table directly.
- **Seven functions.** Every write is one of them, and each checks who is asking: `make_together` (make a plan and
  be its first person; 5 plans at most for one person), `together_invite` (a member makes a code), `join_together`
  (a code works one time; 6 people at most on a plan), `together_put` (write parts; the value before is kept; 400
  parts and 120,000 bytes for one part at most), `leave_together` (the last one out removes the plan),
  `is_together_member` (the row rules use it), `together_last_member` (the trigger behind "the last one out").
- **Delete my account** takes the person off each plan. A plan stays for the other person. It is removed when its
  last person is gone.
- The doors are tried in `test/doors-together.test.js` (12 tests): a visitor, a signed-in outsider, a member, and
  the undo (`supabase/undo/20261227100000_together_plans.sql`).

How it could be run by hand (already done):

1. Open https://supabase.com/dashboard and pick the SLAM project.
2. In the left bar, click **SQL Editor**, then the button **New query** (the plus sign).
3. Open `supabase/migrations/20261227100000_together_plans.sql` on GitHub, click **Raw**, select all, copy.
4. Paste into the editor and click **Run** (bottom right). It should say "Success. No rows returned".
5. Tell Claude: "The shared plan file is run." Claude then reads the tables back and adds the patch note.

To try it after: sign in on your phone, Menu, One plan, two phones, **Share ... with one more person**, **Copy the
link**. Open the link on a second phone (or a private window), make a second account there, tap **Join the plan**.
Change the pay on one phone. Within about 20 seconds the other phone's Home says who changed it.

## 6. The Google Sheets link (web app)

Written Dec 27 2026 (SLAM-APP-ALL-1, sitting 2). Built and switched off. While it is off, no Google script is loaded,
no page's content security policy names a Google sign-in or Drive host, and the buttons are not drawn.

What it does when on: in the planner, **More**, **Export** (and Coach tools, Data) get **Send to Google Sheets**,
**Update the Google Sheet**, **Bring changes back from Google Sheets** and a tick box **Update the sheet when the plan
changes**. The sheet is made in the signed-in person's own Drive. The app asks Google for one permission only,
`drive.file`: it can reach the sheets it made and nothing else in the Drive. There is no server and no secret. The
client id below is not a secret (every browser that opens the page sees it), but it is yours to make.

The names of Google's screens are as I know them and Google moves them. If a name differs, the search box at the top of
the console finds each one.

### 6a. Google Cloud console (about 15 minutes)

1. Open `https://console.cloud.google.com/` signed in as the Google account that should own this. Top bar, the project
   picker, **New project**. Name: `SLAM`. Click **Create**, then pick it in the project picker.
2. Left menu, **APIs & Services**, **Library**. Search `Google Drive API`. Open it. Click **Enable**.
   (Only this one. The Sheets API is not used: the app sends and reads the workbook through Drive.)
3. Left menu, **APIs & Services**, **OAuth consent screen** (Google may call it **Google Auth Platform**, **Branding**).
   Click **Get started**.
   - App name: `SLAM`. User support email: yours.
   - Audience: **External**.
   - Contact email: yours. Agree, **Create**.
4. Same area, **Data access** (or **Scopes**). **Add or remove scopes**. Tick the row whose scope ends in
   `/auth/drive.file` ("See, edit, create, and delete only the specific Google Drive files you use with this app").
   **Update**, **Save**. Add no other scope. This one is in Google's non-sensitive group, so it needs no review by
   Google.
5. Same area, **Audience**. While "Publishing status" says **Testing**, only the people you list can sign in: under
   **Test users**, **Add users**, add your own Google address (and each beta tester who should try it). When you want
   everyone to be able to use it, click **Publish app** on this screen.
6. Left menu, **APIs & Services**, **Credentials**. **Create credentials**, **OAuth client ID**.
   - Application type: **Web application**. Name: `SLAM web`.
   - **Authorized JavaScript origins**, **Add URI**, one for each address the planner is opened at. An origin is the
     start of the address only, with no path and no slash at the end:
     - `https://play.stresslessaboutmoney.com`
     - the address of the beta site, if it is a different host (for example `https://<your-name>.github.io`)
     - `http://localhost:8080` (only if you test on your own computer; use the port you serve on)
   - **Authorized redirect URIs**: leave empty. The app uses a pop-up, not a redirect.
   - **Create**. Copy the **Client ID** (it ends in `.apps.googleusercontent.com`). There is also a "client secret"
     on that screen: the app does not use it. Do not copy it anywhere.

### 6b. The id goes in one file, then the switch

1. Open `js/sheet/google-config.js`. Paste the client id between the quotes of `clientId`, and change `on: false` to
   `on: true`. The line then reads:
   `export const GOOGLE_SHEETS = { on: true, clientId: '1234-abc.apps.googleusercontent.com' };`
2. Run `node tools/csp.mjs`. It reads that file and writes Google's sign-in script, the Drive address and the sign-in
   pop-up's address into `planner.html`'s policy line, and into no other page. It should print `1 of 148 pages written`
   (the count of pages may differ; one page changes).
3. Run `node tools/e2e/csp.cjs web`. Its last line must say that nothing was refused.
   **The SLAM app too** (added Dec 27 2026): the same switch draws Send to Google Sheets, Update and Bring its changes
   back on Me, Export in `app/`. Its page needs the same three hosts: in `tools/csp.mjs`, function `lineFor`, the line
   `const sheets = kind === 'web' && ...` must also hold for the app's page (`js/main.js`). Ask Claude to add it when
   the switch goes on; until then the app's policy names no Google host, and its buttons are not drawn. If the app opens at
   another host than the planner, add that host under 6a, step 6, too.
4. Run `node --test test/google.test.js`. Two of its tests state that the repository's switch is off ("the switch is
   off in the repository", "switch off loads nothing") and will now fail: that is those tests doing their job. Ask
   Claude to turn them into "the switch is on" tests in the same commit, or tell Claude "turn the Google Sheets link
   on" and it does steps 1 to 4.
5. Commit and push as usual.

To turn it off again: `on: false`, `node tools/csp.mjs`, commit. Sheets already made stay in people's Drives.

### 6c. Test with one sheet (5 minutes)

1. Open the planner at one of the origins you entered. Open a client with a few numbers in (or **Try with example
   numbers**). **More**, **Export**.
2. Click **Send to Google Sheets**. A Google pop-up opens. Pick your account. It should ask for one thing: to see and
   edit only the files you use with this app. **Continue**. (If the pop-up says "Access blocked", the address you are
   on is missing from the origins in 6a step 6, or your account is not in the test users of step 5.)
3. The buttons change to **Update the Google Sheet** with a link **Open the sheet**. Click the link. Check: the sheet
   opens in Google Sheets, the first tab is the FIRE sheet, and the tabs match the downloaded file's.
4. In the sheet, on the **Assumptions** tab, change "Return a year, after inflation". Back in the planner, click
   **Bring changes back from Google Sheets**. The screen "What's changed" should list that one change. Click
   **Cancel** (or keep it and then Undo).
5. Change any number in the planner, click **Update the Google Sheet**, reload the sheet's tab. Check: the number is
   there and it is still a Google Sheet with the same address. **This is the one step I could not prove from here**
   (no Google host is reachable from where the code was written): that Drive converts the new workbook into the sheet
   that is already there. If the sheet does not change or turns into an .xlsx file, tell Claude; the fix is small
   (make a new sheet on each update and point the plan at it).
6. Tick **Update the sheet when the plan changes**, change a number, wait half a minute, reload the sheet.

### 6d. What is not built

- Picking any sheet in the Drive. That needs Google's file picker, which needs a second key. A sheet this app made
  before can be connected again by pasting its link.
- Staying signed in. Google's token lasts about an hour and is kept in memory only; after that, or after a reload,
  the next click on a Google button asks Google again (usually with no typing).
- The SLAM app in `app/` has the same buttons on Me, Export, built and switched off with the same switch (see 6b, step 3).


## 7. One plan, two phones: DONE, the file to cancel an invite link ran on Dec 27 2026

**Nothing to run.** See section 5.

Written Dec 27 2026 (SLAM-GAME-ALL-1, sitting 2, after the tester's sitting). Run it after the file of section 5.
Before it ran, the button **Cancel this link** said "Cancelling a link is not switched on yet. The link stops
working by itself 7 days after it was made", and nothing else changes for anyone.

The file: `supabase/migrations/20261228100000_together_uninvite.sql`. It ran on Dec 27 2026. All of it was new: one
function, no table, no column, no rule and no row that exists.

- **One function**, `together_uninvite(code)`. A visitor cannot call it. A signed-in person removes only an invite
  code that they made themselves, that nobody has used, on a plan they are still on. A used code stays (it is the
  record of who joined with it). The answer is true or false, and it says nothing about another person's code.
- The door is tried in `test/doors-together-uninvite.test.js` (7 tests): a visitor, the person who made the code,
  another member, an outsider, a person who left, a used code, and the undo
  (`supabase/undo/20261228100000_together_uninvite.sql`).

How it could be run by hand (already done):

1. Open https://supabase.com/dashboard and pick the SLAM project.
2. In the left bar, click **SQL Editor**, then the button **New query** (the plus sign).
3. Open `supabase/migrations/20261228100000_together_uninvite.sql` on GitHub, click **Raw**, select all, copy.
4. Paste into the editor and click **Run** (bottom right). It should say "Success. No rows returned".
5. Tell Claude: "The cancel-a-link file is run."

To try it after: on the shared plan, tap **Get the invite link**, then **Cancel this link**. The sheet says "That
link no longer works." Open the old link on a second phone: it says the link was used already or is too old.

One rule question waits for you, and nothing was built for it: may a person on a plan **take another person off**
it? Today each person can only leave by themselves.

---

## 8. Pick your coach: one database file to run

Written Dec 27 2026. You asked for this on Dec 13 2026 ("Both": the invite link, and a step in the game). The screens
are live in the game: **Your account, Pick your coach** for a player, and **Let players pick you** on the coach page.
Until the file is run, the player's screen says "This step waits for one change to the database. An invite link from
your coach works now", and yours says that it waits for this file. The invite link works as before.

The file: `supabase/migrations/20261213160000_pick_your_coach.sql`. It is **not applied** (read from the live database
on Dec 27 2026). It needs your yes because it touches a table that exists:

- **Two new columns on your list of coaches** (`coaches`): "is this coach on the list" (off for everyone) and "the
  name to show". No row that exists changes, and nothing is removed.
- **Four functions.** A coach turns the listing on or off; a signed-in player reads the names on the list, picks one,
  or leaves one. A visitor can call none of them. No email address is ever shown.
- The doors are tried in `test/doors.test.js`. To take it back: `supabase/undo/20261213160000_pick_your_coach.sql`.

To run it yourself:

1. Open https://supabase.com/dashboard and pick the SLAM project.
2. In the left bar, click **SQL Editor**, then the button **New query** (the plus sign).
3. Open `supabase/migrations/20261213160000_pick_your_coach.sql` on GitHub, click **Raw**, select all, copy.
4. Paste into the editor and click **Run** (bottom right). It should say "Success. No rows returned".
5. In the game, open the coach page, then **Let players pick you**, type the name to show, and turn it on. No player
   sees a coach on the list before that.
