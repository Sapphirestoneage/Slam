const KINDS = [["modules", "Modules"], ["fields", "Fields"], ["charts", "Charts"]];
const NONE = "";
let kind = "modules", tab = null, q = "", openA = {}, moving = null, adding = null, sig = "", B = {}, places = [], sorters = [];
const norm = (k, r) => ({ id: r.id, name: r.name || r.label || r.title || r.id, status: r.status || r.kind || "", enabled: !!r.enabled,
  tab: r.placement_tab || NONE, area: r.placement_area || NONE, ord: r.sort_order == null ? 1e9 : r.sort_order });
function load() {
  const m = model(), s = JSON.stringify([m.modules, m.fields, m.charts, m.places]);
  if (s === sig) return;
  sig = s;
  B = {}; KINDS.forEach(([k]) => (B[k] = arr(m[k]).map((r) => norm(k, r))));
  places = arr(m.places).map((p) => ({ tab: p.tab, area: p.area || NONE, ord: p.sort_order == null ? 1e9 : p.sort_order }));
}
const pOrd = (t, a) => { const p = places.find((x) => x.tab === t && x.area === a); return p ? p.ord : 1e9; };
function tabs() {
  const set = new Set(places.map((p) => p.tab));
  KINDS.forEach(([k]) => B[k].forEach((b) => set.add(b.tab)));
  return Array.from(set).sort((a, b) => (a === NONE) - (b === NONE) || pOrd(a, NONE) - pOrd(b, NONE) || a.localeCompare(b));
}
function areas(t) {
  const set = new Set(places.filter((p) => p.tab === t && p.area !== NONE).map((p) => p.area));
  B[kind].filter((b) => b.tab === t).forEach((b) => set.add(b.area));
  return Array.from(set).sort((a, b) => (a === NONE) - (b === NONE) || pOrd(t, a) - pOrd(t, b) || a.localeCompare(b));
}
const inArea = (t, a) => B[kind].filter((b) => b.tab === t && b.area === a).sort((x, y) => x.ord - y.ord || x.name.localeCompare(y.name));
const tword = (t) => (t === NONE ? "No tab yet" : t), aword = (a) => (a === NONE ? "No area yet" : a);
const arrows = (what, i) => (SortableLib ? "" : `<button class="btn small" data-mv="${what}" data-i="${i}" data-d="-1" title="Move up">&#8593;</button><button class="btn small" data-mv="${what}" data-i="${i}" data-d="1" title="Move down">&#8595;</button>`);
function render() {
  const T = tabs();
  if (tab == null || !T.includes(tab)) tab = T[0] == null ? NONE : T[0];
  $("#kinds").innerHTML = KINDS.map(([k, w]) => `<button class="btn ${kind === k ? "on" : ""}" data-kind="${k}">${w}<span class="n">${B[k].length}</span></button>`).join("");
  $("#how").textContent = SortableLib ? "Drag a tab, an area or a block to move it. Open two areas to drag a block across. It saves when you let go."
    : "Tap the arrows to move a tab, an area or a block. It saves right away.";
  $("#tablist").innerHTML = T.map((t, i) => `<li class="tab ${t === tab ? "sel" : ""}" data-tab="${esc(t)}"><span class="grip">&#8942;&#8942;</span><span class="tname">${esc(tword(t))}</span><span class="n">${B[kind].filter((b) => b.tab === t).length}</span>${arrows("tab", i)}</li>`).join("");
  $("#newtab").innerHTML = adding === "tab" ? `<div class="inlineadd"><input class="box" id="addname" placeholder="Name of the new tab"><button class="btn on" data-add="tab">Add</button></div>`
    : `<button class="btn small" data-new="tab">New tab</button>`;
  $("#newarea").innerHTML = adding === "area" ? `<span class="inlineadd"><input class="box" id="addname" placeholder="Name of the new area"><button class="btn on" data-add="area">Add</button></span>`
    : `<button class="btn small" data-new="area">New area</button>`;
  $("#tabname").textContent = tword(tab);
  const ql = q.trim().toLowerCase(), A = areas(tab), T2 = T;
  $("#arealist").innerHTML = A.length ? A.map((a, i) => {
    let list = inArea(tab, a);
    const hit = ql ? list.filter((b) => (b.name + " " + b.id).toLowerCase().includes(ql)) : list;
    if (ql && !hit.length) return "";
    const isOpen = ql ? true : !!openA[tab + "|" + a];
    return `<div class="area ${isOpen ? "open" : ""}" data-area="${esc(a)}"><div class="ahead" data-ahead="${esc(a)}"><span class="grip agrip">&#8942;&#8942;</span><span class="arrow">&#9656;</span><span class="aname">${esc(aword(a))}</span><span class="n">${list.length}</span>${arrows("area", i)}</div>` +
      (isOpen ? `<ul class="blocks" data-blocks="${esc(a)}">` + hit.map((b, j) =>
        `<li class="block ${b.enabled ? "" : "off"}" data-id="${esc(b.id)}"><span class="grip">&#8942;&#8942;</span><span class="txt"><div class="bname" title="${esc(b.name)}">${esc(b.name)}</div><div class="sub">${esc(b.id)}</div></span>` +
        (b.status ? `<span class="pill st-${esc(b.status)}">${esc(word(b.status))}</span>` : "") +
        `<button class="sw ${b.enabled ? "on" : ""}" data-tog="${esc(b.id)}" title="${b.enabled ? "On" : "Off"}"></button>${ql ? "" : arrows("block", j)}<button class="btn small" data-move="${esc(b.id)}">Move</button>` +
        (moving === b.id ? `<div class="mover"><select class="box" id="mtab">${T2.map((t) => `<option value="${esc(t)}" ${t === b.tab ? "selected" : ""}>${esc(tword(t))}</option>`).join("")}</select>` +
          `<select class="box" id="marea"></select><button class="btn on" data-go="${esc(b.id)}">Move here</button></div>` : "") +
        `</li>`).join("") + `</ul>` : "") + `</div>`;
    }).join("") || `<div class="empty">No block matches.</div>` : `<div class="empty">This tab has no ${kind} yet. Use Move on a block to bring one here.</div>`;
  fillAreaPick();
  wire();
}
function fillAreaPick() {
  const mt = $("#mtab"), ma = $("#marea"); if (!mt || !ma) return;
  const cur = ma.value, A = areas(mt.value); if (!A.length) A.push(NONE);
  ma.innerHTML = A.map((a) => `<option value="${esc(a)}" ${a === cur ? "selected" : ""}>${esc(aword(a))}</option>`).join("");
}
function wire() {
  sorters.forEach((s) => { try { s.destroy(); } catch (e) {} }); sorters = [];
  if (!SortableLib) return;
  const o = { animation: 150, ghostClass: "ghost", delay: 120, delayOnTouchOnly: true };
  sorters.push(SortableLib.create($("#tablist"), Object.assign({ onEnd: () => saveTabs(Array.from(document.querySelectorAll("#tablist .tab")).map((x) => x.dataset.tab)) }, o)));
  sorters.push(SortableLib.create($("#arealist"), Object.assign({ handle: ".agrip", onEnd: () => saveAreas(Array.from(document.querySelectorAll("#arealist .area")).map((x) => x.dataset.area)) }, o)));
  if (q.trim()) return;
  document.querySelectorAll(".blocks").forEach((ul) => sorters.push(SortableLib.create(ul, Object.assign({ group: "blocks", filter: ".sw,.btn,.mover", preventOnFilter: false,
    onEnd: (ev) => { const done = new Set(); [ev.from, ev.to].forEach((u) => { if (!done.has(u)) { done.add(u); saveBlocks(u.dataset.blocks, Array.from(u.querySelectorAll(":scope > .block")).map((x) => x.dataset.id)); } }); flush(); } }, o))));
}
function saveTabs(order) {
  const rows = order.filter((t) => t !== NONE).map((t, i) => ({ tab: t, area: NONE, sort_order: (i + 1) * 10 }));
  rows.forEach((r) => setPlace(r));
  fire("onPlaces", { rows: rows }); render(); toast("Tab order saved");
}
function saveAreas(order) {
  if (tab === NONE) { toast("Give these blocks a tab first"); render(); return; }
  const rows = order.filter((a) => a !== NONE).map((a, i) => ({ tab: tab, area: a, sort_order: (i + 1) * 10 }));
  rows.forEach((r) => setPlace(r));
  fire("onPlaces", { rows: rows }); render(); toast("Area order saved");
}
function setPlace(r) {
  const p = places.find((x) => x.tab === r.tab && x.area === r.area);
  if (p) p.ord = r.sort_order; else places.push({ tab: r.tab, area: r.area, ord: r.sort_order });
}
let pend = [];
function saveBlocks(area, ids) {
  ids.forEach((id, i) => { const b = B[kind].find((x) => x.id === id); if (!b) return; b.tab = tab; b.area = area; b.ord = (i + 1) * 10; pend.push(b); });
}
function flush(msg) {
  if (!pend.length) { render(); return; }
  const rows = pend.map((b) => ({ id: b.id, tab: b.tab, area: b.area, sort_order: b.ord })); pend = [];
  fire("onBlocks", { kind: kind, rows: rows }); render(); toast(msg || "Saved");
}
document.addEventListener("click", (e) => {
  const t = e.target;
  const k = t.closest("[data-kind]"); if (k) { kind = k.dataset.kind; moving = null; render(); return; }
  const nw = t.closest("[data-new]"); if (nw) { adding = nw.dataset.new; render(); const i = $("#addname"); if (i) i.focus(); return; }
  const ad = t.closest("[data-add]");
  if (ad) {
    const name = ($("#addname").value || "").trim(); const what = ad.dataset.add; adding = null;
    if (!name) { render(); return; }
    if (what === "area" && tab === NONE) { toast("Pick a tab first"); render(); return; }
    const r = what === "tab" ? { tab: name, area: NONE, sort_order: (tabs().length + 1) * 10 } : { tab: tab, area: name, sort_order: (areas(tab).length + 1) * 10 };
    setPlace(r); if (what === "tab") tab = name; else openA[tab + "|" + name] = true;
    fire("onPlaces", { rows: [r] }); render(); toast(what === "tab" ? "Tab added" : "Area added"); return;
  }
  const mv = t.closest("[data-mv]");
  if (mv) {
    e.stopPropagation();
    const i = Number(mv.dataset.i), j = i + Number(mv.dataset.d), what = mv.dataset.mv;
    const sw = (a) => { if (j < 0 || j >= a.length) return null; const x = a[i]; a[i] = a[j]; a[j] = x; return a; };
    if (what === "tab") { const a = sw(tabs()); if (a) saveTabs(a); }
    else if (what === "area") { const a = sw(areas(tab)); if (a) saveAreas(a); }
    else { const ul = mv.closest(".blocks"), a = sw(inArea(tab, ul.dataset.blocks).map((b) => b.id)); if (a) { saveBlocks(ul.dataset.blocks, a); flush(); } }
    return;
  }
  const tg = t.closest("[data-tog]");
  if (tg) { const b = B[kind].find((x) => x.id === tg.dataset.tog); b.enabled = !b.enabled; fire("onEnabled", { kind: kind, id: b.id, enabled: b.enabled }); render(); toast(b.enabled ? "Turned on" : "Turned off"); return; }
  const mo = t.closest("[data-move]"); if (mo) { moving = moving === mo.dataset.move ? null : mo.dataset.move; render(); return; }
  const go = t.closest("[data-go]");
  if (go) {
    const b = B[kind].find((x) => x.id === go.dataset.go), nt = $("#mtab").value, na = $("#marea").value;
    const last = B[kind].filter((x) => x.tab === nt && x.area === na && x.id !== b.id).reduce((m, x) => Math.max(m, x.ord >= 1e9 ? 0 : x.ord), 0);
    b.tab = nt; b.area = na; b.ord = last + 10; pend.push(b); moving = null; tab = nt; openA[nt + "|" + na] = true; flush("Moved"); return;
  }
  if (t.closest(".mover")) return;
  const tb = t.closest(".tab"); if (tb) { tab = tb.dataset.tab; moving = null; render(); return; }
  const ah = t.closest("[data-ahead]"); if (ah) { const key = tab + "|" + ah.dataset.ahead; openA[key] = !openA[key]; render(); }
});
document.addEventListener("change", (e) => { if (e.target.id === "mtab") fillAreaPick(); });
$("#q").addEventListener("input", (e) => { q = e.target.value; render(); });
appsmith.onReady(() => {
  load(); render();
  appsmith.onModelChange(() => { const b = sig; load(); if (sig !== b) render(); });
  sortableReady.then(() => render());
});
