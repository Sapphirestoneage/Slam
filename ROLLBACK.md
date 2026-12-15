# Rollback: put a known good build back on the site

The public site is the branch `release` (docs/RELEASE.md). Main keeps all the newer work; a rollback only changes
what people see.

## Freeze day (before a client call)

Tag what is on main today as known good:

```
npm run tag:good
```

It makes the tag `known-good-YYYY-MM-DD` on main as it is on GitHub, and pushes the tag. `git tag -l 'known-good-*'`
lists every one.

## Roll back: the one step

```
bash tools/rollback.sh known-good-2026-12-15
```

Use the name of the tag you want. The script adds one commit on top of `release` with exactly the files of that tag,
and pushes it (never forced). GitHub Pages publishes it in about a minute; reload the page to see it.

To go forward again, publish main as usual: `bash tools/promote.sh` (or Actions, publish, Run workflow).

Good to know:

- Nothing is deleted. The history of `release` shows the rollback as its own commit.
- The test build folder `game-next/` is not part of a tag, so it is gone from the site until the next promote.
- The coach's list shows "New build today, test before your call" for 24 hours after any publish, a rollback too.
