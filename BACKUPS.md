# Backups: the weekly routine

Two backups exist. One runs by itself. The other is a button. Do both: the first is the full copy for a disaster,
the second is a file you can open and read today.

| Backup | Who makes it | What is in it | Where it is kept | How long |
|--------|--------------|---------------|------------------|----------|
| The weekly encrypted dump | GitHub, each Sunday at 07:17 UTC (`.github/workflows/backup.yml`) | The whole database: accounts, saved games, plans, everything | GitHub Actions, as an encrypted file | 90 days |
| "Export all data" | Eli, with one tap on the admin page | One readable file: each account, each saved game and plan, homework, coach notes, reports, the card library, the audit log | Wherever Eli saves it | As long as Eli keeps it |

## Each week (about 5 minutes, any day)

1. Open the admin page: `game/admin.html` on the site. Sign in as the admin.
2. Open **Backup**. Tap **Export all data**. A file named `slam-backup-<date>.json` downloads.
3. Move the file to a private place that is itself backed up (an encrypted drive, or a password manager's file
   storage). Not email, not a shared folder, not this repository: the file holds real money numbers.
4. Keep the last 8 weekly files. Delete older ones.
5. Open https://github.com/Sapphirestoneage/Slam/actions/workflows/backup.yml and look at the newest run. A check
   mark means Sunday's encrypted dump was made. If it shows a cross, open `RESTORE.md`, "Make a backup now".

## Each quarter (about 30 minutes)

1. Test that a backup opens: `RESTORE.md`, "Test a restore on a scratch database". A backup that was never opened
   is a hope, not a backup.
2. Check that the backup passphrase is still in your password manager.

## Before a big change (a launch, a database file)

Tap **Export all data** first, and run the workflow by hand ("Run workflow" on the page of step 5).

## What each backup does not hold

- "Export all data" leaves out the keys of add-ons and the list of admin emails. The weekly dump has them.
- Neither holds what a guest saved on their own device with no account. That never leaves their browser.

## If you need something back

`RESTORE.md` has each case: one person's saved game, or the whole database.
