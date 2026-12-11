// For the editor only (jsconfig.json). The app's imports end in a version stamp (?v=...), which the editor cannot
// follow to a file, so it treats what they bring in as "anything". Types inside one file still work: a function
// whose plan is marked {Plan} gets a wavy line under a key that is not in types.js.
// The full check, across files, is npm run check:app (tools/app_check.mjs takes the stamps off a copy first).
declare module '*';
