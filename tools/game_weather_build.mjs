#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The Money Weather is written once: the six statements, the three answers and the four levels are in
// js/registry/identity.js, and the score is weatherScore in js/math/identity.js. SLAM the Game has plain scripts, so
// this tool takes those declarations from the source text, removes the word "export", and writes them as one plain
// script: game/core/weathercore.js. The game writes no statement, no level and no sum of its own.
// Left in the web app: weatherHistory and weatherOf (they read the web app's document) and STORM_LINE (it speaks to a
// coach in a session; the game has its own line for a person alone).
// The copy is formatted with the repository's Prettier settings, so "npx prettier --write game" leaves it as it is.
// Usage: node tools/game_weather_build.mjs          write the copy
//        node tools/game_weather_build.mjs --check  change nothing; exit 1 when the copy is stale
// game/tests/money-weather.js runs the check.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';

const at = p => new URL(`../${p}`, import.meta.url);
const to = at('game/core/weathercore.js');
// One declaration, from its first line to the line that closes it, with the comment lines right above it.
function cut(src, name, file) {
  const lines = src.split('\n');
  const i = lines.findIndex(l => new RegExp(`^(?:export )?(?:function|const) ${name}\\b`).test(l));
  if (i < 0) throw new Error(`game_weather_build: ${name} was not found in ${file}`);
  let j = i;
  if (/[{[]\s*$/.test(lines[i])) { j = lines.findIndex((l, n) => n > i && /^(\};?|\];)\s*$/.test(l)); if (j < 0) throw new Error(`game_weather_build: the end of ${name} was not found in ${file}`); }
  let a = i;
  while (a > 0 && lines[a - 1].startsWith('//')) a--;
  return lines.slice(a, j + 1).join('\n').replace(/^export /m, '');
}
export async function built() {
  const reg = readFileSync(at('js/registry/identity.js'), 'utf8'), math = readFileSync(at('js/math/identity.js'), 'utf8');
  const inner = [
    ...['WEATHER_WINDOW', 'WEATHER_QUESTIONS', 'WEATHER_ANSWERS', 'WEATHER_LEVELS', 'WEATHER_MIN'].map(n => cut(reg, n, 'js/registry/identity.js')),
    cut(math, 'weatherScore', 'js/math/identity.js'),
  ].join('\n');
  if (/^\s*import /m.test(inner) || /^export /m.test(inner)) throw new Error('game_weather_build: a cut part still has an import or an export.');
  const text = `/* ============================================================================
   SLAM the Game: core/weathercore.js
   PURPOSE     The Money Weather of the web app: six statements about the last two weeks, three answers
               for each, and the score that gives one of four levels (Clear, Fair, Overcast, Storm).
   INPUT       weatherScore(answers): six values (0, 1, 2 or null) in the order of WEATHER_QUESTIONS.
               It reads no profile.
   OUTPUT      WEATHER_WINDOW, WEATHER_QUESTIONS, WEATHER_ANSWERS, WEATHER_LEVELS, WEATHER_MIN, and
               weatherScore: { answered, of, score, raw, level }. level is null under WEATHER_MIN answers.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The parts are taken from js/registry/identity.js (the
               words) and js/math/identity.js (weatherScore) of the main SLAM app. To change a statement,
               a level or the score, change the source, then run: node tools/game_weather_build.mjs.
               The tests fail when this copy is stale.
   ========================================================================= */
${inner}
`;
  const file = fileURLToPath(to);
  return prettier.format(text, { ...(await prettier.resolveConfig(file)), filepath: file });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await built();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/weathercore.js is stale. Run: node tools/game_weather_build.mjs'); process.exit(1); }
    console.log('game/core/weathercore.js matches its sources.');
  } else { writeFileSync(to, text); console.log('game/core/weathercore.js written.'); }
}
