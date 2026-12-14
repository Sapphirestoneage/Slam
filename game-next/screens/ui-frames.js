/* ============================================================================
   SLAM the Game: screens/ui-frames.js
   PURPOSE     The words of each step by theme, the flow of the month, and the path card.
   OUTPUT      2 functions. Names: STEP_T, BTN_T, stepThemed, stepHTML, BT, PH, flowSign,
               monthFlow, pathCard.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- v8: time frames, schedules, one cash flow system, themed step names ---------- */
const STEP_T = {
  fae: {
    cd_list: "Name every bargain you're bound by",
    cd_auto: "Enchant the tithes to pay themselves",
    cd_method: "Choose which bargain to break first",
    cd_stop: "Cage your cards",
    cd_apr: "Renegotiate the bargain",
    cd_first: "Break your first bargain",
    cd_gone: "Every cruel bargain broken",
    cd_full: "Leave no debt past moonrise",
    cd_740: "Earn the courts' trust",
    sf_buffer: "Keep a little glamour in reserve",
    sf_little: "Hide away your first thousand",
    sf_hysa: "Plant your gold where it grows",
    sf_deduct: "Know the price of every ward",
    sf_bige: "Raise the Stone Keep",
    sf_renters: "Ward your home",
    sf_disab: "Ward your own two hands",
    sf_term: "A promise for those you'd leave behind",
    sf_benef: "Name your heirs",
  },
  coven: {
    cd_list: "Name everyone you owe blood to",
    cd_auto: "Let the dues pay themselves at dusk",
    cd_method: "Choose which debt to drain first",
    cd_stop: "Seal the cards in the crypt",
    cd_apr: "Ask the lender to loosen its bite",
    cd_first: "Drive a stake through your first debt",
    cd_gone: "Every bloodsucking debt gone",
    cd_full: "Leave nothing unpaid by dawn",
    cd_740: "A name the old houses trust",
    sf_buffer: "Keep a few drops in reserve",
    sf_little: "Bury your first thousand",
    sf_hysa: "A vault that feeds itself",
    sf_deduct: "Know what each misfortune costs",
    sf_bige: "Raise the Manor Walls",
    sf_renters: "Guard the manor",
    sf_disab: "Guard your strength",
    sf_term: "Provide for your mortals",
    sf_benef: "Name who inherits the estate",
  },
  tabletop: {
    cd_list: "Map every monster and its damage",
    cd_auto: "Hire a henchman to pay the minimums",
    cd_method: "Pick your battle order",
    cd_stop: "Sheathe the cards",
    cd_apr: "Roll persuasion on the lender",
    cd_first: "Slay your first debt",
    cd_gone: "Clear the dungeon of 8%+ debt",
    cd_full: "Pay the tavern tab in full",
    cd_740: "Reputation: Honored (740+)",
    sf_buffer: "Keep a healing potion in checking",
    sf_little: "Stash 1,000 gold",
    sf_hysa: "Open a vault that pays interest",
    sf_deduct: "Know every trap's damage",
    sf_bige: "Fill the Keep's treasury",
    sf_renters: "Insure your base",
    sf_disab: "Armor for your income",
    sf_term: "A resurrection fund for the party",
    sf_benef: "Name who gets your loot",
  },
  north: {
    cd_list: "Count every debt and its bite",
    cd_auto: "Set the dues to pay themselves",
    cd_method: "Choose which debt falls first",
    cd_stop: "Sheathe the cards for winter",
    cd_apr: "Bargain with the moneylender",
    cd_first: "Burn your first debt",
    cd_gone: "Every hungry debt burned",
    cd_full: "Settle up at every moon",
    cd_740: "A name known in every hall",
    sf_buffer: "Keep dry wood by the door",
    sf_little: "Lay in your first thousand",
    sf_hysa: "A storehouse that fills itself",
    sf_deduct: "Know what each storm costs",
    sf_bige: "Fill the Stone Hall for winter",
    sf_renters: "Shield the longhouse",
    sf_disab: "Shield your working hands",
    sf_term: "Provide for your kin",
    sf_benef: "Name who holds the hall after you",
  },
};
const BTN_T = {
  fae: { doit: "Accept", notyet: "Another season" },
  coven: { doit: "Tonight", notyet: "Another night" },
  tabletop: { doit: "Accept quest", notyet: "Later" },
  north: { doit: "Take it up", notyet: "Not yet" },
};
const stepThemed = id => {
  if (id && id.includes(":")) {
    const p = id.split(":"),
      T =
        typeof SKILL_T !== "undefined" &&
        (typeof tbPick === "function" ? tbPick(SKILL_T) : SKILL_T[VC()]); /* life.js: a blend */
    return T && T[p[0]] ? T[p[0]][+p[1]] || null : null;
  }
  return ((typeof tbPick === "function" ? tbPick(STEP_T) : STEP_T[VC()]) || {})[id] || null; /* life.js: a blend */
};
const stepHTML = (id, plain) => {
  const t = stepThemed(id);
  return t ? `${esc(t)}<div class="tiny muted" style="font-weight:400">${esc(plain)}</div>` : esc(plain);
};
const BT = (k, plain) => ((typeof tbPick === "function" ? tbPick(BTN_T) : BTN_T[VC()]) || {})[k] || plain;
let PH = null,
  PMORE = null;
const flowSign = m =>
  ["pay", "out", "paid", "cost"].includes(m.t) ? -m.amt : ["in", "extra"].includes(m.t) ? m.amt : 0;
function monthFlow(c, ym) {
  const o = { inn: 0, out: 0, debt: 0, n: 0 };
  c.moves
    .filter(m => m.d.slice(0, 7) === ym)
    .forEach(m => {
      o.n++;
      if (m.t === "in" || m.t === "extra") o.inn += m.amt;
      else if (m.t === "out" || m.t === "cost") o.out += m.amt;
      else if (m.t === "pay" || m.t === "paid") o.debt += m.amt;
    });
  return o;
}
/* path, split by how long things take */
function pathCard(c, d, t, ns, real, sec) {
  const all = candidates(c, d, t),
    hz = p => EFF_HZ[p.eff] || "month",
    due = routineDue(c, t),
    cnt = {};
  HZ.forEach(h => {
    cnt[h[0]] = all.filter(p => hz(p) === h[0]).length;
  });
  const ex = todayExtras(c, t);
  cnt.today += due.length + ex.length;
  const ph = PH && cnt[PH] !== undefined && (cnt[PH] || PH === "today") ? PH : (HZ.find(h => cnt[h[0]]) || HZ[0])[0],
    H = HZ.find(h => h[0] === ph),
    full = all.filter(p => hz(p) === ph),
    list = full.slice(0, PMORE === ph ? 8 : 3);
  return `<div class="card" ${sec || ""}><div class="row between"><h3>${VT("path", "Your path")}</h3>${ib("term:eff")}</div><div class="tiny muted">${real ? "" : "Built on guesses for now. "}Split by how long things take.</div>
 <div class="chips" style="margin-top:8px">${HZ.map(h => `<button class="chip ${ph === h[0] ? "on" : ""}" data-a="hz" data-v="${h[0]}">${h[1]}</button>`).join("")}</div><div class="tiny muted" style="margin-top:6px">${H[2]} In order. Start at 1.</div>
 <div class="stack" style="margin-top:8px">${ph === "today" ? due.map(r => `<div class="pathrow" data-fid="p:${r.id}" data-fmove="1"><div class="num">!</div><div class="grow"><b>${esc(routineLabel(c, r))}</b><div class="tiny muted">On your schedule · ${EVERY[r.every].toLowerCase()} · due ${nice(r.next)}</div><div class="row wrap" style="margin-top:6px"><button class="primary slim" data-a="rdo" data-v="${r.id}">${r.auto ? "Yes, it happened" : "Did it"}</button><button class="ghost slim" data-a="rskip" data-v="${r.id}">Skip this time</button></div></div></div>`).join("") + ex.map(x => `<div class="pathrow" data-fid="p:${x.id}" data-fmove="1"><div class="num">!</div><div class="grow"><b>${esc(x.t)}</b><div class="tiny muted">${esc(x.d)}</div><div class="row wrap" style="margin-top:6px"><button class="ghost slim" data-a="${x.a}" data-v="${x.id}">${x.l}</button></div></div></div>`).join("") : ""}
 ${list.length ? list.map((p, i) => `<div class="pathrow" data-fid="p:${p.id}" data-fmove="1"><div class="num">${i + 1}</div><div class="grow"><b>${stepHTML(p.id, p.title)}</b><div class="tiny muted">${EFFT[p.eff]} · ${tagLink(p.tag)}</div><div class="row wrap" style="margin-top:6px"><button class="${ns.best && ns.id === p.id ? "primary" : "ghost"} slim" data-a="${p.kind === "node" ? "node" : "skill"}" data-v="${p.id}">${BT("doit", "Do it")}</button>${p.kind === "node" && AUTO.includes(p.id) ? "" : `<button class="ghost slim" data-a="already" data-v="${p.id}">${BT("already", "Already done")}</button>`}<button class="ghost slim" data-a="park" data-v="${p.id}">${BT("notyet", "Not yet")}</button></div></div></div>`).join("") : ph === "today" && (due.length || ex.length) ? "" : `<div class="small muted">Nothing in this time frame right now. Try the next one.</div>`}</div>
 ${full.length > list.length ? `<button class="ghost slim" style="margin-top:8px" data-a="pmore" data-v="${ph}">Show ${Math.min(5, full.length - list.length)} more</button>` : ""}${ph === "today" ? `<button class="ghost slim" style="margin-top:8px" data-a="rnew">Add something that repeats, like a debt payment</button>` : ""}</div>`;
}
