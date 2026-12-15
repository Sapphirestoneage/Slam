#!/usr/bin/env bash
# Rollback: put a tagged build back on the public site (the branch release), in one step.
# USAGE  bash tools/rollback.sh known-good-2026-12-15 [remote]     (or: npm run rollback -- known-good-2026-12-15)
# DOES   Makes one new commit on top of release whose files are exactly the files of the tag, and pushes it (a plain
#        push, never forced). GitHub Pages publishes it in about a minute. main is not touched, so the newer work
#        stays there; the next promote (tools/promote.sh) puts it on the site again.
# NOTE   The test build folder game-next/ is not in a tag of main, so a rollback takes it off until the next promote.
set -eu
TAG="${1:?Name the tag, for example: bash tools/rollback.sh known-good-2026-12-15 (git tag -l 'known-good-*' lists them)}"
REMOTE="${2:-origin}"
git fetch -q "$REMOTE" release "refs/tags/$TAG:refs/tags/$TAG"
NEW=$(git commit-tree "$TAG^{tree}" -p "$REMOTE/release" -m "Rollback: the site is $TAG again")
git push -q "$REMOTE" "$NEW:refs/heads/release"
echo "release is now $TAG ($(git rev-parse --short "$TAG^{commit}")) as commit $(git rev-parse --short "$NEW")"
