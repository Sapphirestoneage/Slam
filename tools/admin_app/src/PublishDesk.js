const open = {};
const TBL = { modules: "Module", reg_modules: "Module", fields: "Field", reg_fields: "Field", flow_steps: "Flow step", reg_flow_steps: "Flow step",
  features: "Feature", reg_features: "Feature", charts: "Chart", reg_charts: "Chart", places: "Tab or area", reg_places: "Tab or area" };
const COL = { enabled: "On or off", sort_order: "Order", placement_tab: "Tab", placement_area: "Area", status: "Status", admin_note: "Note",
  module_id: "Module", admin_label: "Label words", admin_help: "Help words", title: "Title", kind: "Kind", field_ids: "Numbers", new: "New", gone: "Removed" };
const val = (c, v) => (v == null || v === "" ? "empty" : c === "enabled" ? (String(v) === "true" ? "On" : "Off") : c === "status" ? word(v) : String(v));
const when = (s) => { const d = new Date(s); return isNaN(d) ? String(s || "") : d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }); };
function sec(key, title, n, body) {
  return `<div class="sec ${open[key] ? "open" : ""}"><button class="sec-head" data-head="${key}"><span class="arrow">&#9656;</span>${title}<span class="n">${n}</span></button>` +
    (open[key] ? `<div class="sec-body">${body}</div>` : "") + `</div>`;
}
const diffLine = (r) => `<div class="line"><span>${esc(TBL[r.tbl] || r.tbl)}</span><span title="${esc(r.row_id)}">${esc(r.row_id)}</span><span>${esc(COL[r.col] || r.col)}</span>` +
  `<span title="${esc(val(r.col, r.was) + " to " + val(r.col, r.is_now))}"><span class="was">${esc(val(r.col, r.was))}</span> &rarr; ${esc(val(r.col, r.is_now))}</span></div>`;
function render() {
  const m = model(), ok = Array.isArray(m.releases);
  if (!ok) { $("#live").hidden = true; $("#what").textContent = ""; $("#body").innerHTML = notReady("the releases"); return; }
  const rel = m.releases, ch = arr(m.changes), hist = arr(m.history), live = rel.find((r) => r.is_live);
  $("#live").hidden = false;
  $("#live").className = "pill " + (live ? "st-working" : "st-dead");
  $("#live").textContent = live ? "Live: release " + live.id : "Nothing is live yet";
  $("#what").textContent = "Your changes in this app are a draft. Players see nothing until you publish. Undo is one tap.";
  const keepNote = ($("#note") || {}).value || "";
  const head = !live ? "Nothing is published yet. The game uses its built-in layout."
    : ch.length ? `${ch.length} ${ch.length === 1 ? "change is" : "changes are"} waiting.` : "The draft and the live game match. Nothing to publish.";
  $("#body").innerHTML =
    `<div class="card"><div class="big">${head}</div><div class="pubrow"><div class="notebox"><input class="box" id="note" placeholder="What changed? (you can skip this)" value="${esc(keepNote)}"><div class="help">A short note helps you find this release later.</div></div>` +
    `<button class="btn on" data-pub="1">${live ? "Publish the draft" : "Publish for the first time"}</button></div></div>` +
    sec("changes", "What will change", ch.length, ch.length ? ch.slice(0, 300).map(diffLine).join("") + (ch.length > 300 ? `<div class="help">And ${ch.length - 300} more.</div>` : "") : `<div class="muted">Nothing.</div>`) +
    sec("releases", "Past releases", rel.length, rel.length ? rel.map((r) =>
      `<div class="rel"><b>Release ${esc(r.id)}</b><span class="muted">${esc(when(r.made_at))}</span><span class="rnote">${esc(r.note || "")}</span>` +
      (r.is_live ? `<span class="pill st-working">Live now</span>` : `<button class="btn small" data-live="${esc(r.id)}">Make this live</button>`) +
      `<button class="btn small" data-restore="${esc(r.id)}">Copy to draft</button></div>`).join("") +
      `<div class="help">Make this live: players see that release again. Copy to draft: your draft goes back to that release.</div>` : `<div class="muted">None yet.</div>`) +
    sec("history", "Every change you made", hist.length, hist.length ? hist.map((r) => diffLine(r).replace(`<div class="line">`, `<div class="line" title="${esc(when(r.at))}">`)).join("") : `<div class="muted">Nothing yet.</div>`);
}
document.addEventListener("click", (e) => {
  const t = e.target;
  const h = t.closest("[data-head]"); if (h) { open[h.dataset.head] = !open[h.dataset.head]; render(); return; }
  if (t.closest("[data-pub]")) {
    const note = ($("#note").value || "").trim();
    ask("Publish the draft? Players will see it the next time they open the game.", "Publish", () => { $("#note").value = ""; fire("onPublish", { note: note }); toast("Published"); });
    return;
  }
  const l = t.closest("[data-live]");
  if (l) { ask(`Make release ${l.dataset.live} live again? Players will see that one.`, "Make it live", () => { fire("onSetLive", { id: Number(l.dataset.live) }); toast("Done"); }); return; }
  const r = t.closest("[data-restore]");
  if (r) { ask(`Copy release ${r.dataset.restore} into your draft? Your draft changes since then go away.`, "Copy to draft", () => { fire("onRestore", { id: Number(r.dataset.restore) }); toast("Draft restored"); }); }
});
let sig = "";
appsmith.onReady(() => {
  render();
  appsmith.onModelChange(() => { const m = model(), s = JSON.stringify([m.releases, m.changes, m.history]); if (s !== sig) { sig = s; render(); } });
});
