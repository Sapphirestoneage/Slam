// SPDX-License-Identifier: AGPL-3.0-only
// The data files, each fetched the first time a screen asks for it and kept after that.
const kept = {};
const once = (name, ask) =>
  (kept[name] ??= ask()
    .then(r => r.json())
    .catch(e => {
      delete kept[name]; // the connection dropped: the next ask tries again
      throw e;
    }));

export const loadQuestions = () => once('questions', () => fetch('data/questions.json?v=4647d968'));
export const loadGlossary = () => once('glossary', () => fetch('data/glossary.json?v=4647d968'));
export const loadSims = async () => (await once('sims', () => fetch('data/sims.json?v=4647d968'))).sims;
export const loadDecks = () => once('decks', () => fetch('data/decks.json?v=4647d968'));
export const loadSetup = () => once('setup', () => fetch('data/setup.json?v=4647d968'));
// Each year's market return since 1871, and the words in a bank description with the spending group they point to.
export const loadHistory = () => once('history', () => fetch('data/history.json?v=4647d968'));
export const loadWords = async () => (await once('places', () => fetch('data/places.json?v=4647d968'))).words;
