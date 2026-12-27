/* ============================================================================
   SLAM the Game: features/weather.js
   PURPOSE     Money weather: how it feels, Clear to Storm (run SLAM-GAME-ALL-1, order item 4). Six
               statements about the last two weeks, three answers for each, by taps. From four answers on
               the sheet says the weather in one of four words. It describes; it does not judge. Next to
               the feeling the sheet puts three numbers the game already has, and it keeps each day's
               weather so the player can look back.
   INPUT       The profile: c.x.wx = { log: [{ at: "<day>", a: [six answers: 0, 1, 2 or null] }] } (one
               entry for a day, the newest last, at most 60). Old saves have none of it. The open sheet
               (W.kind): weather.
   OUTPUT      Functions: wxToday, wxOf, wxSheet, wxBook, wxHomeCard. Actions (ACT): weather, wxset,
               wxclear. Menu: "Money weather". A card for Home (ARR_MORE of arrange.js).
   DEPENDS ON  core/weathercore.js (WEATHER_QUESTIONS, WEATHER_ANSWERS, WEATHER_LEVELS, WEATHER_MIN,
               WEATHER_WINDOW, weatherScore: the web app's own words and score, made by
               tools/game_weather_build.mjs; write no statement and no sum here), core/engine.js
               (derive, freeToSpend, hiDebt, todayISO, money), features/catch.js (ccOf: the months of
               cash), screens/ui.js, screens/dash.js (dkSec), features/kit.js, features/book.js.
   RULES       The weather is the player's own taps and nothing else: no number of the plan changes it.
               The words describe. No color says good or bad: each level has a picture of the sky, and no
               red. A number that the game does not have is "not known yet", never zero. The score is
               not shown as a grade.
   ========================================================================= */
const WX_SKY = { Clear: "☀️", Fair: "🌤️", Overcast: "☁️", Storm: "⛈️" };
const WX_KEEP = 60;
const WX_MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function wxDay(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? WX_MONTH[+m[2] - 1] + " " + +m[3] + " " + m[1] : "";
}
function wxLog(c) {
  const L = c && c.x && c.x.wx && Array.isArray(c.x.wx.log) ? c.x.wx.log : [];
  return L.filter(e => e && typeof e.at === "string" && Array.isArray(e.a));
}
/* Today's six answers (null where there is none), and whether today has an entry. */
function wxToday(c, today) {
  today = today || todayISO();
  const e = wxLog(c).find(x => x.at === today);
  return {
    at: today,
    a: WEATHER_QUESTIONS.map((q, i) => (e && [0, 1, 2].includes(e.a[i]) ? e.a[i] : null)),
    kept: !!e,
  };
}
/* One level in words: { id, word, sky }. */
function wxLevel(id) {
  const l = WEATHER_LEVELS.find(x => x.id === id);
  return l ? { id: l.id, word: l.word, sky: WX_SKY[l.id] || "" } : null;
}
/* THE WEATHER FOR ONE PROFILE: today's answers and level, what the player said "A lot" or "Not lately" to in a
   way that adds clouds, the latest day with a level, the days before, and three numbers of the plan to read
   next to the feeling. */
function wxOf(c, d, today) {
  d = d || derive(c);
  const T = wxToday(c, today),
    S = weatherScore(T.a),
    past = wxLog(c)
      .map(e => ({ at: e.at, level: wxLevel(weatherScore(e.a).level) }))
      .filter(e => e.level)
      .sort((a, b) => (a.at < b.at ? -1 : 1)),
    last = past.length ? past[past.length - 1] : null,
    /* the statements that add the most to today's clouds: "A lot" on a plain one, "Not lately" on one that is turned around */
    /* each line with the player's own answer in words, so a line that is turned around still reads true */
    said = n =>
      WEATHER_QUESTIONS.map((q, i) => ({ q, v: T.a[i] }))
        .filter(o => o.v != null && (o.q.up ? 2 - o.v : o.v) === n)
        .map(o => o.q.text.replace(/\.$/, "") + " (" + WEATHER_ANSWERS.find(a => a[0] === o.v)[1].toLowerCase() + ")"),
    heavy = said(2),
    light = said(0),
    F = c.take > 0 || c.spend > 0 ? freeToSpend(c, d) : null,
    K = typeof ccOf === "function" ? ccOf(c, d) : null;
  return {
    at: T.at,
    answers: T.a,
    answered: S.answered,
    of: S.of,
    min: WEATHER_MIN,
    level: wxLevel(S.level),
    heavy,
    light,
    last,
    past,
    /* the numbers: null when the game does not have them */
    nums: {
      free: F ? F.free : null,
      freeGuess: F ? !F.real : false,
      cashMonths: K ? K.cashMonths : null,
      /* the debt is known once the debt lines are the player's own; a typical guess is not known */
      hiDebt: c.led && balKnown(c, "debt") ? hiDebt(c) : null,
    },
  };
}
function wxNumsView(N) {
  const nk = `<span class="muted">not known yet</span>`,
    mo = m => (m < 10 ? Math.round(m * 10) / 10 : Math.round(m)) + (m === 1 ? " month" : " months");
  return (
    `<div class="tile stack" style="gap:4px" data-fid="wx:nums"><div class="tiny muted">Next to the feeling, three numbers from your game</div>` +
    `<div class="small">Free to spend this month: <b>${N.free == null ? nk : money(N.free)}</b>${N.free != null && N.freeGuess ? " (a guess)" : ""}</div>` +
    `<div class="small">Emergency fund: <b>${N.cashMonths == null ? nk : mo(N.cashMonths)}</b>${N.cashMonths == null ? "" : " of your spending"}</div>` +
    `<div class="small">High-interest debt: <b>${N.hiDebt == null ? nk : N.hiDebt > 0 ? money(N.hiDebt) : "none"}</b></div>` +
    `<div class="tiny muted">A feeling and a number can point different ways. Both are real, and neither one is the whole picture.</div></div>`
  );
}
function wxSheet() {
  const c = C(),
    d = D || derive(c),
    X = wxOf(c, d);
  let b =
    head("My money", "Money weather") +
    `<div class="small muted">How money feels, in six taps. ${esc(WEATHER_WINDOW)}, how true was each line for you? Skip any line. The weather shows after ${X.min}.</div>`;
  b += WEATHER_QUESTIONS.map(
    (q, i) =>
      `<div class="card stack" style="gap:6px" data-fid="wx:q" data-q="${q.id}"><div class="small"><b>${i + 1}.</b> ${esc(q.text)}</div><div class="chips">${WEATHER_ANSWERS.map(a => `<button class="chip sm ${X.answers[i] === a[0] ? "on" : ""}" data-a="wxset" data-k="${i}" data-v="${a[0]}" aria-pressed="${X.answers[i] === a[0]}">${esc(a[1])}</button>`).join("")}</div></div>`
  ).join("");
  b += X.level
    ? `<div class="tile stack" style="gap:4px" data-fid="wx:now"><div class="tiny muted">Your money weather today, ${esc(wxDay(X.at))}</div><div class="bignum" style="font-size:24px" data-fid="wx:word"><span aria-hidden="true">${X.level.sky}</span> ${esc(X.level.word)}</div><div class="small">${X.answered} of ${X.of} lines answered.</div>` +
      (X.heavy.length
        ? `<div class="small" data-fid="wx:heavy"><b>What the clouds are made of:</b> ${X.heavy.map(esc).join("; ")}.</div>`
        : "") +
      (X.light.length
        ? `<div class="small" data-fid="wx:light"><b>Where the sky is open:</b> ${X.light.map(esc).join("; ")}.</div>`
        : "") +
      `<div class="tiny muted">This is a reading of how the last two weeks felt. It is not a grade, and it says nothing about what you did.</div></div>` +
      (X.level.id === "Storm"
        ? `<div class="banner stack" style="gap:6px" data-fid="wx:storm"><div class="small">Rough weather is a day for one small step and nothing more. If money is weighing on you a lot, telling one person you trust is a real step too.</div><button class="ghost slim" data-a="worry" style="align-self:flex-start;min-height:44px">Start from one worry</button></div>`
        : "")
    : `<div class="tile small" data-fid="wx:wait">${X.answered} of ${X.of} answered. The weather shows after ${X.min}.</div>`;
  b += wxNumsView(X.nums);
  const before = X.past.filter(e => e.at !== X.at).slice(-8);
  if (before.length)
    b += `<details class="math" data-fid="wx:past"><summary>Your weather before (${before.length})</summary><div class="inner small stack" style="gap:2px">${before
      .slice()
      .reverse()
      .map(e => `<div><span aria-hidden="true">${e.level.sky}</span> ${esc(wxDay(e.at))}: ${esc(e.level.word)}</div>`)
      .join("")}</div></details>`;
  b +=
    mathBox([
      'Each line counts 0, 1 or 2. On lines 4 and 6, where "A lot" is the calm answer, the count is turned around.',
      "The counts are added and scaled to all " + X.of + " lines when some are skipped.",
      WEATHER_LEVELS.map((l, i) => l.word + ": " + (i ? WEATHER_LEVELS[i - 1].upTo + 1 : 0) + " to " + l.upTo).join(
        ". "
      ) + ".",
      "The statements, the answers and the levels are the same as in the SLAM web app. No number of your plan changes the weather.",
    ]) +
    (wxToday(c).kept
      ? `<button class="ghost slim" data-a="wxclear" style="align-self:flex-start;min-height:44px">Clear today's answers</button>`
      : "") +
    `<div class="tiny muted">Your answers are kept with your game, one entry for each day.</div>` +
    `<button class="ghost wide" data-a="close">Close</button>`;
  return b;
}
/* The card for Home (arrange.js): the latest weather in words, and the way to the sheet. */
function wxHomeCard(c, d) {
  const X = wxOf(c, d),
    L = X.level ? { at: X.at, level: X.level } : X.last;
  return dkSec(
    "home-weather",
    L ? L.level.sky : "🌡️",
    "Money weather",
    "How money feels, in six taps.",
    L ? esc(L.level.word) : "not answered yet",
    `<div class="small">${L ? "Your last reading, " + esc(wxDay(L.at)) + ": " + esc(L.level.word) + "." : "Six taps about the last two weeks."}</div><button class="ghost slim" data-a="weather" style="align-self:flex-start;min-height:44px">${L ? "Check the weather today" : "Check the weather"}</button>`
  );
}
if (typeof ARR_MORE !== "undefined" && !ARR_MORE.some(x => x.id === "weather"))
  ARR_MORE.push({
    id: "weather",
    title: "Money weather",
    one: "How money feels, in six taps.",
    card: (c, d) => wxHomeCard(c, d),
  });
/* The rows of the spreadsheet of the plan: the latest reading, in words. */
function wxBook(c) {
  const X = wxOf(c),
    L = X.level ? { at: X.at, level: X.level } : X.last;
  if (!L) return { title: "Money weather", rows: [] };
  return {
    title: "Money weather",
    rows: [
      {
        id: "wx_level",
        label: "Money weather, latest",
        v: L.level.word,
        note: "Your own taps. No number of the plan changes it.",
      },
      { id: "wx_day", label: "On", v: wxDay(L.at) },
      { id: "wx_days", label: "Days with a reading", v: X.past.length },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(wxBook) < 0) BOOK_PARTS.push(wxBook);

kitScreen(
  "weather",
  "Money weather",
  "How money has felt over the last two weeks, from six taps.",
  "One of four words, Clear to Storm. It describes and does not judge."
);
Object.assign(ACT, {
  weather: () => {
    W = { kind: "weather", o: {} };
    sheet(wxSheet);
  },
  wxset: t => {
    const c = C(),
      i = +t.dataset.k,
      v = +t.dataset.v;
    if (!(i >= 0 && i < WEATHER_QUESTIONS.length) || !WEATHER_ANSWERS.some(a => a[0] === v) || t.dataset.v === "")
      return;
    c.x = c.x || {};
    c.x.wx = c.x.wx || {};
    const log = wxLog(c),
      today = todayISO();
    let e = log.find(x => x.at === today);
    if (!e) {
      e = { at: today, a: WEATHER_QUESTIONS.map(() => null) };
      log.push(e);
    }
    /* a second tap on the same answer takes it away: a line can be skipped again */
    e.a[i] = e.a[i] === v ? null : v;
    c.x.wx.log = log.filter(x => x.a.some(y => y != null)).slice(-WX_KEEP);
    save();
    drawSheet();
  },
  wxclear: () => {
    const c = C(),
      today = todayISO();
    if (!c.x || !c.x.wx) return;
    c.x.wx.log = wxLog(c).filter(x => x.at !== today);
    save();
    drawSheet();
  },
});
kitMenu("Money weather", "weather", "How money feels, Clear to Storm, in six taps", "okay");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("weather") < 0)
    grp[3].splice(grp[3].indexOf("okay") >= 0 ? grp[3].indexOf("okay") + 1 : grp[3].length, 0, "weather");
}
/* The sheet uses neither rate of the engine: the last line of Show the math is left out. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.weather = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.weather = "weather feel feeling stress worry anxious calm clear storm mood check-in";
