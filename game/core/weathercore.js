/* ============================================================================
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
// ---------- The Money Weather: 6 taps, Clear to Storm ----------
const WEATHER_WINDOW = "Over the last two weeks";
// up: true when "A lot" means calmer (the answer is turned around before it counts).
const WEATHER_QUESTIONS = [
  { id: "w1", text: "Money has kept me up at night." },
  { id: "w2", text: "I have put off opening a bill, a statement or a money app." },
  { id: "w3", text: "I feel a knot when money comes up." },
  { id: "w4", text: "I can think clearly about a money choice.", up: true },
  { id: "w5", text: "Money came up in a tense moment with someone close." },
  { id: "w6", text: "I feel I have a handle on what is coming this month.", up: true },
];
const WEATHER_ANSWERS = [
  [0, "Not lately"],
  [1, "Sometimes"],
  [2, "A lot"],
];
// Levels by the score out of 12 (each answer 0 to 2): the most each level allows.
const WEATHER_LEVELS = [
  { id: "Clear", upTo: 2, word: "Clear skies" },
  { id: "Fair", upTo: 5, word: "A few clouds" },
  { id: "Overcast", upTo: 8, word: "Clouds that stay a while" },
  { id: "Storm", upTo: 12, word: "Rough weather today" },
];
const WEATHER_MIN = 4; // a weather shows once at least 4 of the 6 are answered (the rest can be skipped)
// ---------- The weather ----------
// answers: 6 values (0, 1, 2, or null), in WEATHER_QUESTIONS order. Scaled to 12 when some are skipped.
function weatherScore(answers = []) {
  const got = WEATHER_QUESTIONS.map((q, i) => ({ q, v: answers[i] })).filter(o => o.v === 0 || o.v === 1 || o.v === 2);
  const raw = got.reduce((t, o) => t + (o.q.up ? 2 - o.v : o.v), 0);
  if (got.length < WEATHER_MIN) return { answered: got.length, of: WEATHER_QUESTIONS.length, score: null, level: null };
  const score = Math.round((raw * WEATHER_QUESTIONS.length) / got.length);
  return {
    answered: got.length,
    of: WEATHER_QUESTIONS.length,
    score,
    raw,
    level: WEATHER_LEVELS.find(l => score <= l.upTo).id,
  };
}
