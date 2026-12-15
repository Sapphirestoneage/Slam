#!/usr/bin/env bash
# Freeze day: tag main as it is on GitHub as "known-good-YYYY-MM-DD", so it can be put back in one step (ROLLBACK.md).
# USAGE  bash tools/tag_good.sh [remote]     (or: npm run tag:good)
# DOES   Reads main on the remote, tags that commit, and pushes the tag. Never moves a branch. A second run on the
#        same day says the tag is there and stops.
set -eu
REMOTE="${1:-origin}"
TAG="known-good-$(date -u +%Y-%m-%d)"
git fetch -q "$REMOTE" main
if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null || git ls-remote --exit-code --tags "$REMOTE" "$TAG" >/dev/null; then
  echo "$TAG is already there: $(git rev-parse --short "$TAG^{commit}" 2>/dev/null || echo 'on the remote')"
  exit 0
fi
git tag -a "$TAG" -m "Known good build of $(date -u +%Y-%m-%d)" "$REMOTE/main"
git push -q "$REMOTE" "refs/tags/$TAG"
echo "$TAG is now $(git rev-parse --short "$TAG^{commit}") (main)"
