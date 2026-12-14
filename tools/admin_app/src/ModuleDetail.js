const ST = ["working", "partial", "broken", "unfinished", "dead", "unsure"];
const open = {};
let curId = null, steps = [], stepSig = "", localStatus = null, localEn = null, modSig = "";
function mod() { return model().module || null; }
function renderHead(m) {
  $("#name").textContent = m.name || m.id;
  $("#name").title = m.id;
  const st = localStatus || m.status;
  $("#pill").className = "pill st-" + st; $("#pill").textContent = word(st);
  $("#purpose").textContent = m.purpose || "No purpose written yet.";
  $("#purpose").title = m.purpose || "";
  $("#status").innerHTML = ST.map((s) => `<button class="btn ${st === s ? "on" : ""}" data-st="${s}">${word(s)}</button>`).join("");
  const en = localEn == null ? !!m.enabled : localEn;
  $("#en").className = "sw" + (en ? " on" : "");
  $("#enword").textContent = en ? "On" : "Off";
  const note = $("#note");
  if (document.activeElement !== note) note.value = m.admin_note || "";
}
function section(key, title, count, body) {
  return `<div class="sec ${open[key] ? "open" : ""}" data-sec="${key}">` +
    `<button class="sec-head" data-head="${key}"><span class="arrow">&#9656;</span>${title}<span class="n">${count}</span></button>` +
    `<div class="sec-body" ${open[key] ? "" : "hidden"}>${body}</div></div>`;
}
function flowBody() {
  if (!steps.length) return `<div class="muted">No steps yet.</div>`;
  const arrows = !SortableLib;
  return `<ol class="flow" id="flow">` + steps.map((s, i) =>
    `<li data-id="${esc(s.id)}" class="${s.enabled === false ? "off" : ""}"><span class="grip" title="Drag">&#8942;&#8942;</span>` +
    `<span class="num">${i + 1}.</span><span class="does">${esc(s.does || "")}<div class="scr">${esc(s.screen_id || "")}</div></span>` +
    (arrows ? `<button class="btn small" data-up="${i}" title="Move up">&#8593;</button><button class="btn small" data-down="${i}" title="Move down">&#8595;</button>` : "") +
    `</li>`).join("") + `</ol><div class="help">${arrows ? "Tap the arrows to move a step." : "Drag a step to move it."} It saves right away.</div>`;
}
function featBody() {
  const f = arr(model().features);
  if (!f.length) return `<div class="muted">No features yet.</div>`;
  return f.map((x) => `<div class="feat"><span class="fname">${esc(x.name)}</span><span class="pill st-${esc(x.status)}">${esc(word(x.status))}</span></div>`).join("");
}
function chips(list) {
  const names = model().names || {};
  if (!list.length) return `<div class="muted">None.</div>`;
  return `<div class="chips">` + list.map((l) => {
    const n = names[l.to_id];
    return n ? `<button class="btn small" data-jump="${esc(l.to_id)}" title="Open ${esc(n.name)}">${esc(n.name)}</button>`
      : `<span class="pill st-dead" title="${esc(l.to_type)}">${esc(l.to_id)}</span>`;
  }).join("") + `</div>`;
}
function linkBody() {
  const L = arr(model().links);
  const dep = L.filter((l) => l.kind === "depends_on"), feed = L.filter((l) => l.kind === "feeds_into");
  return `<div class="linklab">Depends on</div>${chips(dep)}<div class="linklab">Feeds into</div>${chips(feed)}<div class="help">Tap one to open that module.</div>`;
}
let sortable = null;
function renderSections() {
  const L = arr(model().links), f = arr(model().features);
  $("#sections").innerHTML =
    section("flow", "Flow", steps.length + (steps.length === 1 ? " step" : " steps"), flowBody()) +
    section("features", "Features", f.length, featBody()) +
    section("links", "Links", L.length, linkBody());
  if (sortable) { try { sortable.destroy(); } catch (e) {} sortable = null; }
  const el = $("#flow");
  if (el && SortableLib) {
    sortable = SortableLib.create(el, { animation: 150, ghostClass: "ghost", delay: 120, delayOnTouchOnly: true,
      onEnd: () => {
        const ids = Array.from(el.querySelectorAll("li")).map((li) => li.dataset.id);
        steps = ids.map((id) => steps.find((s) => s.id === id));
        saveOrder();
      } });
  }
}
function saveOrder() {
  const rows = steps.map((s, i) => ({ id: s.id, sort_order: (i + 1) * 10 }));
  fire("onReorder", { rows: rows });
  renderSections();
  toast("New order saved");
}
function render() {
  const m = mod();
  $("#empty").hidden = !!m; $("#main").hidden = !m;
  if (!m) return;
  const ms = JSON.stringify(m);
  if (m.id !== curId || ms !== modSig) { localStatus = null; localEn = null; }
  if (m.id !== curId) { $("#note").value = m.admin_note || ""; }
  curId = m.id; modSig = ms;
  const s = JSON.stringify(arr(model().steps));
  if (s !== stepSig) { stepSig = s; steps = arr(model().steps).slice(); }
  renderHead(m); renderSections();
}
document.addEventListener("click", (e) => {
  const m = mod(); if (!m) return;
  const st = e.target.closest("[data-st]");
  if (st) { localStatus = st.dataset.st; renderHead(m); fire("onStatus", { id: m.id, status: localStatus }); toast("Status saved"); return; }
  if (e.target.closest("#en")) {
    const next = !(localEn == null ? !!m.enabled : localEn);
    offCheck(m.id, !next, () => {
      localEn = next; renderHead(m);
      fire("onEnabled", { id: m.id, enabled: next }); toast(next ? "Turned on" : "Turned off");
    });
    return;
  }
  const h = e.target.closest("[data-head]");
  if (h) { const k = h.dataset.head; open[k] = !open[k]; renderSections(); return; }
  const j = e.target.closest("[data-jump]");
  if (j) { fire("onJump", { id: j.dataset.jump }); return; }
  const up = e.target.closest("[data-up]"), down = e.target.closest("[data-down]");
  if (up || down) {
    const i = Number((up || down).dataset[up ? "up" : "down"]), k = up ? i - 1 : i + 1;
    if (k < 0 || k >= steps.length) return;
    const t = steps[i]; steps[i] = steps[k]; steps[k] = t; saveOrder();
  }
});
$("#note").addEventListener("blur", () => {
  const m = mod(); if (!m) return;
  const v = $("#note").value.trim();
  if (v === (m.admin_note || "").trim()) return;
  fire("onNote", { id: m.id, note: v }); toast("Note saved");
});
appsmith.onReady(() => {
  render();
  appsmith.onModelChange(() => render());
  sortableReady.then(() => render());
});
