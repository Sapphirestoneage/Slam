/* ============================================================================
   SLAM the Game: screens/ui-themes.js
   PURPOSE     The themes: a look (colors, type) and a voice (words) for each world, and the
               functions that read the active theme.
   OUTPUT      8 functions. Names: THEMES, LK, VO, V, VT, EP, eraN, eraT, realmN, pick,
               themeCard, themeSheet, thRedraw, applyLook, and 3 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- THEMES: a look (colors, type) and a voice (words). Mix any look with any voice. All original worlds. ---------- */
const THEMES = {
  sapphire: { n: "Sapphire", tag: "The classic. Plain words, nothing extra.", sw: ["#3f6dff", "#0c1d57"] },
  fae: {
    n: "Fae Courts",
    tag: "Romantic fantasy. Courts, bargains and starlight.",
    sw: ["#b06cff", "#250f4c"],
    eras: [
      "The Thornwood",
      "First Ward",
      "The Court's Gift",
      "Bargain Broken",
      "The Stone Keep",
      "Seed of Seasons",
      "The Quiet Throne",
      "Summerdrift",
      "Unbound",
      "Starlit Legacy",
    ],
    realm: ["The Hollow", "Open Sky"],
    next: "What the court asks next",
    path: "Your path through the courts",
    done: "Bargain kept",
    go: "Onward",
    upnext: "Next bargain",
    daily: "Morning glimmer",
    payday: "Tithe day",
    month: "Full moon reckoning",
    move: "Mark a turn of fortune",
    praise: ["The court takes notice.", "Power, earned and kept.", "A promise kept is a kind of magic."],
    whisper: [
      "Every bargain you keep makes you harder to bind.",
      "Even the oldest courts were built one stone at a time.",
      "Slow magic is still magic.",
    ],
  },
  coven: {
    n: "Night Coven",
    tag: "Gothic vampire romance. Patience, velvet and very long plans.",
    sw: ["#d42a4e", "#28070f"],
    eras: [
      "The Long Night",
      "First Candle",
      "Old Blood's Gift",
      "Unchained",
      "The Manor Walls",
      "The Long View",
      "Still Waters",
      "Moonlit Shore",
      "Free of the Night",
      "The Eternal Name",
    ],
    realm: ["The Crypt", "The Night Air"],
    next: "What tonight asks of you",
    path: "Your nights, in order",
    done: "It is done",
    go: "Onward",
    upnext: "Tomorrow night",
    daily: "Dusk check",
    payday: "Feast night",
    month: "Blood moon reckoning",
    move: "Record a turn of fate",
    praise: ["Patience is the oldest power.", "Stronger than you were at dusk.", "You have forever. You used tonight."],
    whisper: [
      "Immortals get rich the slow way. So can you.",
      "A century starts with one night.",
      "Nothing compounds like time.",
    ],
  },
  tabletop: {
    n: "Tabletop Quest",
    tag: "Dice, parties and dungeon crawls. Your money as a campaign.",
    sw: ["#3fb37f", "#0e2a1f"],
    eras: [
      "The Pit",
      "Camp Supplies",
      "Free Loot",
      "Curse Lifted",
      "The Keep",
      "The Long Campaign",
      "Side Quest Life",
      "Easy Mode",
      "Campaign Won",
      "New Game Plus",
    ],
    realm: ["The Depths", "The Overworld"],
    next: "Your next quest",
    path: "Quest log",
    done: "Quest complete",
    go: "Continue",
    upnext: "Next quest",
    daily: "Daily roll",
    payday: "Split the loot",
    month: "Long rest",
    move: "Log your loot",
    praise: ["Critical hit.", "Experience gained.", "The party levels up."],
    whisper: [
      "Roll for initiative. Then do the boring thing that works.",
      "Nobody beats the campaign at level 1.",
      "Loot is only loot if you keep it.",
    ],
  },
  north: {
    n: "Northlands",
    tag: "Open-world northern fantasy. Halls, sagas and long winters.",
    sw: ["#4a94ba", "#112838"],
    eras: [
      "The Deep Mine",
      "Winter Stores",
      "The Hold's Gift",
      "Debts Burned",
      "The Stone Hall",
      "Seeds for Spring",
      "The Quiet Hearth",
      "Fair Winds",
      "Free Folk",
      "A Saga Told",
    ],
    realm: ["The Mines", "The High Road"],
    next: "Your next deed",
    path: "Your road",
    done: "Deed done",
    go: "Onward",
    upnext: "Next deed",
    daily: "Dawn watch",
    payday: "Share the spoils",
    month: "Moot at the hall",
    move: "Carve it in the record",
    praise: ["The hall will hear of this.", "Steel sharpens with use.", "One more stone on the wall."],
    whisper: [
      "Winter comes for the unprepared. You are preparing.",
      "Every saga starts with a small deed.",
      "A full storehouse is the best armor.",
    ],
  },
  /* The Rings: dark comedy in a cheeky hell with seven rings, one ruler for each money sin (all original; the
     rulers and the themed words are in the sins skin, data/quizskins.js, and features/rings.js shows them). It roasts
     the sin, never the player: the player is always the one escaping. Off until a player picks it. */
  rings: {
    n: "The Rings",
    tag: "Dark comedy in a cheeky hell. Seven rings, seven rulers, and you are the one escaping.",
    sw: ["#b9581e", "#1c0f0a"],
    eras: [
      "The Bottom Ring",
      "First Foothold",
      "The Loose Gate",
      "Chains Off",
      "The Stone Stair",
      "Embers Banked",
      "The Quiet Ledge",
      "Cool Air",
      "Out in the Open",
      "The Story You Tell",
    ],
    realm: ["The Rings", "Up Top"],
    next: "Your next step up",
    path: "The climb out",
    done: "Climbed",
    go: "Up",
    upnext: "Next step up",
    daily: "Morning roll call",
    payday: "Payday in the rings",
    month: "The monthly fine print",
    move: "Log a step up",
    praise: ["A ruler just lost a tenant.", "One ring lighter.", "The fine print did not get you this time."],
    whisper: [
      "Every ruler down here runs on one trick. You only need to see it.",
      "The way out is a staircase, not a jump.",
      "The rulers hate a plan. Make one anyway.",
    ],
  },
};
const LK = () => thUse(G.look, "sapphire"),
  VC = () => thUse(G.voice, LK());
const VO = () => (typeof tbVO === "function" && tbVO()) || THEMES[VC()]; /* life.js: a blend of two voices */
const V = (k, plain) => VO()[k] || plain;
/* themed word with the plain one right next to it, so nothing gets confusing */
const VT = (k, plain) =>
  VO()[k]
    ? `${VO()[k]} <span class="tiny muted" style="font-family:var(--body);text-transform:none;letter-spacing:0">${plain}</span>`
    : plain;
const EP = i => ERAS[i]["n"];
function eraN(i) {
  const v = VO();
  return v.eras ? v.eras[i] + " (" + EP(i) + ")" : EP(i);
}
function eraT(i) {
  const v = VO();
  return v.eras ? v.eras[i] : EP(i);
}
function realmN(r) {
  const v = VO();
  return v.realm ? v.realm[r === "Underground" ? 0 : 1] : r;
}
function pick(a, seed) {
  return a[Math.abs(seed) % a.length];
}
function themeCard() {
  const lk = LK(),
    vc = VC(),
    ids = Object.keys(THEMES).filter(t => adOk(THEMES[t]) && !adThemeOff(t)),
    offIds = Object.keys(THEMES).filter(t => adOk(THEMES[t]) && adThemeOff(t));
  return `<div class="card"><div class="row between"><h3>Theme</h3><span class="tiny muted">${THEMES[lk].n}${vc !== lk ? " look, " + THEMES[vc].n + " voice" : ""}</span></div><div class="small muted">Changes how the game looks and talks. Your numbers and your steps stay exactly the same, and the plain word always sits next to the themed one.</div>
 <div class="stack" style="margin-top:8px">${ids.map(t => `<button class="rowbtn ${lk === t && vc === t ? "sel" : ""}" data-a="theme" data-v="${t}"><span><b>${THEMES[t].n}</b><div class="tiny muted">${THEMES[t].tag}</div></span><span class="swatch" style="background:linear-gradient(135deg,${THEMES[t].sw[0]},${THEMES[t].sw[1]})"></span></button>`).join("")}</div>${offIds.length ? `<details style="margin-top:10px"><summary>More themes</summary><div class="inner stack"><div class="tiny muted">Off by default for you. Tap to add one to your list. You can take it back out any time.</div>${offIds.map(t => `<button class="ghost wide" data-a="thshow" data-v="${t}">Show ${esc(THEMES[t].n)} in my list</button>`).join("")}</div></details>` : ""}
 <details style="margin-top:10px" ${lk !== vc || G.voice2 ? "open" : ""}><summary>Blend two themes</summary><div class="inner stack">${q("Looks like", `<div class="chips">${ids.map(t => `<button class="chip ${lk === t ? "on" : ""}" data-a="look" data-v="${t}">${THEMES[t].n}</button>`).join("")}</div>`)}${q("Talks like", `<div class="chips">${ids.map(t => `<button class="chip ${vc === t ? "on" : ""}" data-a="voice" data-v="${t}">${THEMES[t].n}</button>`).join("")}</div>`, "Example: Night Coven colors with Tabletop Quest words.")}${typeof tbBlendPart === "function" ? tbBlendPart(ids) : "" /* life.js: a second voice */}</div></details>
 <div class="row between" style="margin-top:10px"><span class="small">Show my freedom date<div class="tiny muted">Retirement math, for the FIRE crowd. Off by default.</div></span><div class="seg"><button class="${G.fire ? "on" : ""}" data-a="fire" data-v="1">On</button><button class="${G.fire ? "" : "on"}" data-a="fire" data-v="0">Off</button></div></div></div>`;
}
/* The theme picker as a sheet (the Theme button in the top bar, and the row of the money read). */
function themeSheet() {
  return head("Me", "Theme") + themeCard() + `<button class="ghost wide slim" data-a="close">Done</button>`;
}
/* After a theme tap: draw the theme sheet again when it is open, so the pick shows at once. */
function thRedraw() {
  if (W && W.kind === "themes" && SH === themeSheet) sheet(themeSheet);
}
function applyLook() {
  if (typeof document !== "undefined" && document.body && document.body.dataset) document.body.dataset.look = LK();
}

const T = (plain, game) => plain + (G.gamer ? ` <span class="tiny muted">(${game})</span>` : "");
const ib = k => `<button class="i" data-a="info" data-k="${k}" aria-label="What is this?">i</button>`;
const GLOSS = {
  runway: ["Runway", "How many months you could live on your cash if money stopped coming in."],
  protection: [
    "Protection",
    "How covered you are if something goes wrong: insurance, deductibles, and who gets your money.",
  ],
  level: ["How far to freedom", "How far you are toward your freedom number, as a percent."],
  fi: ["Freedom number", "25 times a year of your spending. At that point your investments can pay for your life."],
  eta: [
    "Freedom date",
    "How old you'll be when you reach your freedom number if nothing changes. Every good move pulls it closer.",
  ],
  spoons: [
    "How today went",
    "Your own score for how you handled money today, 1 to 5. After a rough day the game hands you smaller steps.",
  ],
  garden: [
    "Your focus",
    "Each track is a set of skills. You can only work on a few at once, because time and energy are limited. Pause a track and your next one gets a head start. Finished tracks stay finished.",
  ],
  free: [
    "Free to spend",
    "What's left for food, fun and everything else after your bills and your goals are covered. It's the number you can spend without thinking twice.",
  ],
  realm: [
    "Underground or Surface",
    "Underground means you owe more than you own. Surface means you own more than you owe. Crossing over is one of the biggest moments in the game.",
  ],
  eff: [
    "Efficiency",
    "How much this step moves you for the effort it takes, from 0 to 100. It weighs the payoff, how well it fits where you are right now, whether it makes you safer, and how long it takes.",
  ],
  ownowe: [
    "Own minus owe",
    "Everything you have (cash and investments) minus everything you owe. This is the number the game watches. Some call it net worth.",
  ],
};
