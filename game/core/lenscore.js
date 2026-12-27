/* ============================================================================
   SLAM the Game: core/lenscore.js
   PURPOSE     The Life Pyramid lens of the web app: five levels of needs, the level where a spending
               category starts, and the month's spending on each level as a share.
   INPUT       lnPyramid(cats, place): cats is [{ cat, key, amt }] (a line, its group, a month's amount),
               place is { [cat]: a level id } (the person's own taps). It reads no profile.
   OUTPUT      LN_PYRAMID (the levels, the base first), LN_PYRAMID_WORDS, LN_PYRAMID_START,
               lnPyramidStart, lnPyramid: { ready, need, total, placedTotal, unplaced, levels, cats,
               widest, base, above }. The small helpers lnBlank, lnNum and lnRound come with it.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The parts are taken from js/math/lenses.js of the main
               SLAM app. To change a level or the sum, change the source, then run:
               node tools/game_lenses_build.mjs. The tests fail when this copy is stale.
   ========================================================================= */
const lnBlank = v => v === null || v === undefined || v === "" || (typeof v === "number" && !Number.isFinite(v));
const lnNum = v => (lnBlank(v) || typeof v !== "number" ? null : v);
const lnRound = v => Math.round(v * 100) / 100;
// ---------- the Life Pyramid ----------
// The base first. The words are the quiz skin's, so one thing has one name.
const LN_PYRAMID = [
  ["basics", "Basics"],
  ["safety", "Safety"],
  ["belonging", "Belonging"],
  ["growth", "Growth"],
  ["purpose", "Purpose"],
];
const LN_PYRAMID_WORDS = {
  basics: "a roof, food, getting around",
  safety: "cover for when something breaks",
  belonging: "your people",
  growth: "learning, earning, building",
  purpose: "what it is all for",
};
// SLAM's own starting guess (not a source: Maslow's pyramid of 1943 is about needs, not about budget lines). A
// category named here starts on that level; any other starts on its group's level; one with neither starts unplaced.
const LN_PYRAMID_START = {
  group: { Accommodation: "basics", Food: "basics", Transportation: "basics", Taxes: "basics", Therapy: "safety" },
  cat: {
    "Renters or home insurance": "safety",
    "Car insurance": "safety",
    "Health insurance": "safety",
    Buffer: "safety",
    Fees: "basics",
    "Yearly fees": "basics",
    Phone: "basics",
    "Dining out": "belonging",
    Dates: "belonging",
    "Nights out": "belonging",
    Gifts: "belonging",
    Kids: "belonging",
    Pets: "belonging",
    "Family support": "belonging",
    Education: "growth",
    Tech: "growth",
    "Gym or fitness": "growth",
    Hobbies: "growth",
    Giving: "purpose",
    Travel: "purpose",
  },
};
const lnPyramidStart = (cat, key) => LN_PYRAMID_START.cat[cat] ?? LN_PYRAMID_START.group[key] ?? null;
// cats: [{ cat, key (the Budget group), amt (a month) }]; place: { [cat]: a level id } (the person's own taps).
function lnPyramid(cats, place = {}) {
  const ids = LN_PYRAMID.map(l => l[0]);
  const C = (cats || [])
    .filter(c => c && lnNum(c.amt) !== null && c.amt > 0)
    .map(c => {
      const own = ids.includes(place?.[c.cat]) ? place[c.cat] : null;
      return { cat: c.cat || "Not sorted", amt: c.amt, at: own ?? lnPyramidStart(c.cat, c.key), own: own !== null };
    });
  const total = lnRound(C.reduce((s, c) => s + c.amt, 0)),
    P = C.filter(c => c.at !== null),
    placedTotal = lnRound(P.reduce((s, c) => s + c.amt, 0));
  const levels = LN_PYRAMID.map(([id, label]) => {
    const mine = P.filter(c => c.at === id),
      amt = lnRound(mine.reduce((s, c) => s + c.amt, 0));
    return { id, label, amt, share: placedTotal > 0 ? amt / placedTotal : null, cats: mine.map(c => c.cat) };
  });
  if (!P.length)
    return {
      ready: false,
      need: C.length ? "a level tapped for at least one category" : "amounts on your Budget lines",
      total,
      of: C.length,
      placed: 0,
      own: 0,
      levels,
      cats: C,
    };
  const widest = [...levels].sort((a, b) => b.amt - a.amt)[0];
  return {
    ready: true,
    total,
    placedTotal,
    unplaced: lnRound(total - placedTotal),
    of: C.length,
    placed: P.length,
    own: C.filter(c => c.own).length,
    levels,
    cats: C,
    widest: widest.id,
    base: levels[0].share, // the share on Basics: the base of the pyramid
    above: lnRound(placedTotal - levels[0].amt - levels[1].amt),
  }; // a month on Belonging, Growth and Purpose together
}
