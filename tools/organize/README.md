# Bringing `organize-1` into `beta`

`organize-1` holds the trim and the folders (Dec 26 2026). No screen looks different: 192 pictures before and after are
the same. It waits because another run was working on `beta`, and it touches almost every file of `app/`.

When `beta` has been quiet for 30 minutes:

1. `git checkout -b beta-in origin/beta`, then make that copy look like this branch before you merge:
   `git checkout origin/organize-1 -- tools/organize app/js/parts.js app/js/data.js`
2. `node tools/organize/pieces.cjs`, then `node tools/organize/unused.cjs` until it says 0, then
   `node tools/organize/folders.mjs`. A new file that is in no folder yet is named at the end: add it to the list in
   `folders.mjs`.
3. Commit, then `git merge origin/organize-1`. The conflicts left are the version stamps (take either side, step 4
   writes them again) and the lines both sides really changed.
4. `npm run format:app`, `node tools/app_plan.mjs`, the full tests, and
   `node tools/e2e/app_shots.cjs` before and after with `--compare`.
5. Push to `beta`, then delete this folder.
