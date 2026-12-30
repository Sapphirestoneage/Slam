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

export const loadQuestions = () => once('questions', () => fetch('data/questions.json?v=7736e8d6'));
export const loadGlossary = () => once('glossary', () => fetch('data/glossary.json?v=7736e8d6'));
export const loadSims = async () => (await once('sims', () => fetch('data/sims.json?v=7736e8d6'))).sims;
export const loadDecks = () => once('decks', () => fetch('data/decks.json?v=7736e8d6'));
export const loadSetup = () => once('setup', () => fetch('data/setup.json?v=7736e8d6'));
// Each year's market return since 1871, and the words in a bank description with the spending group they point to.
export const loadHistory = () => once('history', () => fetch('data/history.json?v=7736e8d6'));
export const loadWords = async () => (await once('places', () => fetch('data/places.json?v=7736e8d6'))).words;
// The travel agent's suggestions, and the typical bumps of a life by age.
export const loadSuggest = () => once('suggest', () => fetch('data/suggest.json?v=7736e8d6'));
export const loadBeats = () => once('heartbeat', () => fetch('data/heartbeat.json?v=7736e8d6'));
// Who each famous money rule was written for.
export const loadAdvice = () => once('advice', () => fetch('data/advice.json?v=7736e8d6'));
