// SPDX-License-Identifier: AGPL-3.0-only
// The mail function of the public site (SLAM-LADDER-1, Run 8). It is the only thing that sends email and the only
// thing that writes the email list. It holds no key in code: the key of the email service (Resend) and the sender's
// address are secrets of the database project (docs/EMAIL-SETUP.md).
//
//   POST { kind: 'result', email, consent: true, item, result }   "Email me my full result": keeps the address with
//        its consent, sends email 1, and lines up the follow-ups (2 a lesson, 3 a client story when one is written,
//        4 a free tool, 5 an invite to the free call), two days apart.
//   POST { kind: 'tip', email, consent: true }   the weekly money tip: keeps the address with its yes and the date,
//        waiting (table tip_waiting), and answers { status: 'waiting' } (no email key yet) or { status: 'asked' }.
//        Each waiting address gets ONE confirm email once the key exists; no tip goes to it until it confirms.
//   GET ?c=<token>                          the confirm link of that email: puts the address on the email list.
//   POST { kind: 'send_tip', title, body, link }   the admin only: sends this week's tip to the list and keeps it in
//        the table sent_tips, which the Tips page reads (SLAM-INVITE-2). A tip is kept only when it was sent. link is
//        the page of one public tool (a file name of the site); the email's button opens it.
//        button: the words on that button ("Open: " and the tool's short name), from the admin page.
//   POST { kind: 'tip_ready' }              is sending switched on? { status: 'ready' } or { status: 'not_set_up' }.
//   POST { kind: 'brief', anonymous_id }    the one-page brief of the newest call request of that device, to the coach.
//   POST { kind: 'tick' }                   sends the follow-ups that are due. Safe for anyone to call: it only sends
//                                           what is already due, to people who asked.
//   GET or POST ?u=<token>                  one-click unsubscribe.
//   GET ?c=<token>                          the confirm link of the weekly tip. Good for 14 days; after that a tap
//                                           sends one fresh confirm email and confirms nothing (SLAM-INVITE-6).
//
// Until the key of the email service exists (RESEND_API_KEY), every branch that would send answers
// { status: 'not_set_up' } and changes nothing: nothing is lined up, no tip is saved. The one thing kept is a weekly
// tip sign-up, which waits (SLAM-INVITE-5). The day the key is added, the same deployed function starts sending and
// asks each waiting address to confirm; no new deploy is needed (SLAM-INVITE-4). No address is ever written to a log.
//
// Every email's words come from the site's own file data/site/mail.json (written by tools/mail_content.mjs), read
// from the live site. Nothing a visitor types is put in an email, so the function cannot be used to send someone
// else's words. Limits: 60 new addresses an hour, one send per address and item every ten minutes, and the brief only
// goes to the coach.
// deno-lint-ignore-file no-explicit-any
const env = (k: string) => Deno.env.get(k) ?? "";
const SITE = { name: "Stress Less About Money", origin: env("SITE_ORIGIN") || "https://play.stresslessaboutmoney.com", coach: "stresslessaboutmoney@gmail.com" };
let CONTENT: Record<string, any> = {}, STORY: any = { ready: false }, readAt = 0;
// The words, from the site, read again every ten minutes. If the site cannot be read the emails still go, in plain words.
async function words() {
  if (Date.now() - readAt < 600000) return;
  try { const r = await fetch(`${SITE.origin}/data/site/mail.json`); if (r.ok) { const j = await r.json(); CONTENT = j.content ?? {}; STORY = j.story ?? { ready: false }; readAt = Date.now(); } } catch { /* plain words below */ }
}
const DB = env("SUPABASE_URL"), SERVICE = env("SUPABASE_SERVICE_ROLE_KEY"), RESEND = env("RESEND_API_KEY");
const FROM = env("MAIL_FROM") || `${SITE.name} <onboarding@resend.dev>`, COACH = env("COACH_EMAIL") || SITE.coach;
const SELF = `${DB}/functions/v1/mail`, GAP_DAYS = 2, CAP_HOUR = 60, LINK_DAYS = 14;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const NOT_SET_UP = () => reply(200, { status: "not_set_up", sent: false }); // no email key yet: nothing is sent, kept or changed
const reply = (status: number, body: any) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const page = (text: string) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${SITE.name}</title><body style="font-family:system-ui,sans-serif;background:#050B24;color:#fff;padding:32px;max-width:480px;margin:auto"><h1 style="font-size:22px">${text}</h1><p><a style="color:#9db8ff" href="${SITE.origin}">Back to ${SITE.name}</a></p>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
const db = (path: string, init: any = {}) => fetch(`${DB}/rest/v1/${path}`, { ...init, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json", ...(init.headers || {}) } });
const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const okEmail = (v: any) => typeof v === "string" && /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(v);
const okId = (v: any) => typeof v === "string" && /^[a-z0-9_.-]{1,60}$/.test(v);
const later = (days: number) => new Date(Date.now() + days * 86400000).toISOString();

// One email: plain paragraphs, one button, the trust line, and the way out.
async function send(to: string, subject: string, lines: string[], button: [string, string] | null, unsub: string | null) {
  if (!RESEND) return false;
  const foot = `Coaching and education, not investment advice.${unsub ? ` Unsubscribe: ${unsub}` : ""}`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:520px">${lines.map(l => `<p>${esc(l)}</p>`).join("")}${button ? `<p><a href="${button[1]}" style="display:inline-block;padding:12px 18px;border-radius:10px;background:#2F5BEA;color:#fff;text-decoration:none;font-weight:700">${esc(button[0])}</a></p>` : ""}<p style="font-size:13px;color:#555">${esc(SITE.name)}. Coaching and education, not investment advice.${unsub ? ` <a href="${unsub}">Unsubscribe</a>` : ""}</p></div>`;
  const text = [...lines, button ? `${button[0]}: ${button[1]}` : "", foot].filter(Boolean).join("\n\n");
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, text, ...(unsub ? { headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}) }) });
  return r.ok;
}

// The five emails. n: 1 to 5. Returns null for one that is skipped (the story, until it is written).
function emailOf(n: number, row: any): { subject: string; lines: string[]; button: [string, string] | null } | null {
  const c = CONTENT[`${row.item}:${row.result}`] ?? CONTENT[row.item] ?? { title: "your result", lines: [], page: "", tool: null }, link = (p: string) => `${SITE.origin}/${p}`;
  if (n === 1) return { subject: `Your result: ${c.title}`, lines: [`Here is your result: ${c.title}.`, ...c.lines, c.strength ? `Your strength: ${c.strength}` : "", c.blind ? `Your blind spot: ${c.blind}.` : ""].filter(Boolean), button: ["Open it again", link(c.page)] };
  if (n === 2) return { subject: `One thing to watch: ${c.title}`, lines: [c.blind ? `The thing to watch for ${c.title} is ${c.blind}.` : `One thing worth watching after "${c.title}".`, "One move that helps: when you notice it, write the number down before you decide. A number on paper is smaller than a number in your head.", c.strength ? `And lean on what you are good at: ${c.strength}` : ""].filter(Boolean), button: ["See your result", link(c.page)] };
  if (n === 3) return STORY.ready ? { subject: STORY.subject, lines: STORY.lines, button: null } : null;
  if (n === 4) return c.tool ? { subject: `A free tool that fits: ${c.tool.q}`, lines: [`Since you got "${c.title}", this one is worth two minutes: ${c.tool.q}`, "It is free, there is no sign-up, and it shows the math."], button: [c.tool.q, link(c.tool.page)] } : null;
  if (n === 5) return { subject: "Want a human to look at this?", lines: ["This is the last email in this short series.", "If you want a person to look at your whole picture, the first call is free: 45 minutes, and you leave with your next move whether or not we work together."], button: ["Book a free call", link("work.html#book")] };
  return null;
}
// Send email n (or the next one that is not skipped) and line up the one after. Returns true when one went out.
async function advance(row: any, from: number) {
  let n = from, mail = emailOf(n, row);
  while (!mail && n < 5) { n += 1; mail = emailOf(n, row); }
  const ok = mail ? await send(row.email, mail.subject, mail.lines, mail.button, `${SELF}?u=${row.unsub_token}`) : false;
  if (ok || !mail) await db(`email_list?id=eq.${row.id}`, { method: "PATCH", body: JSON.stringify({ step: n, next_at: n < 5 && mail ? later(GAP_DAYS) : null }) });
  return ok;
}
async function tick(limit: number) {
  if (!RESEND) return 0;
  const r = await db(`email_list?select=*&unsubscribed_at=is.null&next_at=lte.${new Date().toISOString()}&order=next_at&limit=${limit}`), rows = r.ok ? await r.json() : [];
  let sent = 0; for (const row of rows) if (await advance(row, row.step + 1)) sent += 1;
  return sent;
}

// The confirm email of the weekly tip: one button, whose link carries the row's token.
const confirmMail = (row: any) => send(row.email, "Confirm your weekly money tip", ["You asked for the weekly money tip from Stress Less About Money: one short email a week.", "Tap the button to confirm. Until you do, no tip is sent to this address.", "If this was not you, do nothing: no more emails come to this address."], ["Yes, send me the tip", `${SELF}?c=${row.token}`], null);
// The one confirm email to each address that is waiting for the weekly tip (table tip_waiting). It runs by itself
// whenever the function is called and the email key exists: nothing waits for a new deploy. Each address is marked
// "asked" BEFORE its email goes, so two calls at the same moment never email one address twice. If the email does
// not go, the address goes back to "waiting" for the next call. Returns how many went.
async function askWaiting(limit: number) {
  if (!RESEND) return 0;
  const r = await db(`tip_waiting?select=id&status=eq.waiting&order=consent_at&limit=${limit}`), ids = r.ok ? (await r.json()).map((x: any) => x.id) : [];
  if (!ids.length) return 0;
  const c = await db(`tip_waiting?id=in.(${ids.join(",")})&status=eq.waiting`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status: "asked", asked_at: new Date().toISOString() }) }), rows = c.ok ? await c.json() : [];
  let sent = 0;
  for (const row of rows) {
    const ok = await confirmMail(row);
    if (ok) sent++; else await db(`tip_waiting?id=eq.${row.id}`, { method: "PATCH", body: JSON.stringify({ status: "waiting", asked_at: null }) });
  }
  return sent;
}
// A tap on the confirm link: the address goes on the email list as a weekly tip address (step 5: no result series),
// and its waiting row is marked "confirmed". A second tap changes nothing.
async function confirmTip(token: string) {
  const r = await db(`tip_waiting?select=*&token=eq.${token}`), row = r.ok ? (await r.json())[0] : null;
  if (!row) return page("That link does not work anymore. You can ask for the weekly tip again on the site.");
  // A confirm link works for LINK_DAYS days from the day its email went (SLAM-INVITE-6). A tap after that confirms
  // nothing: the row gets a new token, so the old link is dead for good, and ONE fresh confirm email goes. A second
  // resend cannot follow within a day: the old link no longer finds the row, and the new one is good for 14 days.
  // The change is made only where the old token still stands, so two taps at once send one email.
  if (row.status !== "confirmed" && Date.now() - Date.parse(row.asked_at ?? row.consent_at) > LINK_DAYS * 86400000) {
    const c = await db(`tip_waiting?id=eq.${row.id}&token=eq.${row.token}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ token: crypto.randomUUID(), status: "asked", asked_at: new Date().toISOString() }) }), fresh = c.ok ? (await c.json())[0] : null;
    if (fresh && await confirmMail(fresh)) return page("That link expired. We just sent you a new one.");
    if (fresh) await db(`tip_waiting?id=eq.${row.id}`, { method: "PATCH", body: JSON.stringify({ token: row.token, status: row.status, asked_at: row.asked_at ?? null }) }); // the email did not go: as it was
    return page("That link expired. You can ask for the weekly tip again on the site.");
  }
  if (row.status !== "confirmed") {
    const was = await db(`email_list?select=id&email=eq.${encodeURIComponent(row.email)}&item=eq.weeklytip`), old = was.ok ? (await was.json())[0] : null;
    const fields = { email: row.email, item: "weeklytip", result: null, ref: row.ref, anonymous_id: row.anonymous_id, consent_at: new Date().toISOString(), unsubscribed_at: null, step: 5, next_at: null };
    const w = await db(old ? `email_list?id=eq.${old.id}` : "email_list", { method: old ? "PATCH" : "POST", body: JSON.stringify(fields) });
    if (!w.ok) return page("That did not save. Try the link again in a bit.");
    await db(`tip_waiting?id=eq.${row.id}`, { method: "PATCH", body: JSON.stringify({ status: "confirmed", confirmed_at: new Date().toISOString() }) });
  }
  return page("You are confirmed. The weekly money tip comes to this address. Every email has a one-tap way out.");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url).searchParams.get("u");
  if (u) { // one-click unsubscribe, from the link or from the mail app's own button
    if (!/^[0-9a-f-]{36}$/.test(u)) return page("That link is not complete.");
    const gone = await db(`email_list?unsub_token=eq.${u}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ unsubscribed_at: new Date().toISOString(), next_at: null }) }), rows = gone.ok ? await gone.json() : [];
    // off the weekly tip: the address also leaves the waiting table, so a later yes starts again from the top
    for (const r of rows) if (r.item === "weeklytip") await db(`tip_waiting?email=eq.${encodeURIComponent(r.email)}`, { method: "DELETE" });
    return page("You are unsubscribed. No more emails.");
  }
  const c = new URL(req.url).searchParams.get("c");
  if (c) return /^[0-9a-f-]{36}$/.test(c) ? confirmTip(c) : page("That link is not complete."); // the confirm link of the weekly tip
  if (req.method !== "POST") return reply(405, { error: "POST only" });
  let body: any = null; try { body = await req.json(); } catch { return reply(400, { error: "not JSON" }); }
  await words();

  if (body?.kind === "tick") { await askWaiting(20); return reply(200, { sent: await tick(20) }); }

  if (body?.kind === "brief") {
    if (!RESEND) return NOT_SET_UP();
    if (!/^[0-9a-f-]{36}$/.test(String(body.anonymous_id ?? ""))) return reply(400, { error: "no id" });
    const since = new Date(Date.now() - 5 * 60000).toISOString();
    const r = await db(`call_requests?select=id,ref,brief&anonymous_id=eq.${body.anonymous_id}&created_at=gte.${since}&order=created_at.desc&limit=1`), row = r.ok ? (await r.json())[0] : null;
    if (!row?.brief) return reply(404, { error: "no request" });
    const ok = await send(COACH, `Free call request${row.ref ? ` (${row.ref})` : ""}`, String(row.brief).split("\n"), ["Open the admin page", `${SITE.origin}/admin.html`], null);
    return reply(ok ? 200 : 503, { sent: ok });
  }

  if (body?.kind === "result") {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!okEmail(email) || body.consent !== true || !okId(body.item) || (body.result != null && !okId(body.result))) return reply(400, { error: "an address, the consent tick and a result are needed" });
    if (!RESEND) return NOT_SET_UP();
    const hour = new Date(Date.now() - 3600000).toISOString(), n = await db(`email_list?select=id&consent_at=gte.${hour}`, { headers: { Prefer: "count=exact" }, method: "HEAD" });
    if (Number((n.headers.get("content-range") ?? "/0").split("/")[1]) >= CAP_HOUR) return reply(429, { error: "too many this hour" });
    const was = await db(`email_list?select=id,consent_at&email=eq.${encodeURIComponent(email)}&item=eq.${body.item}`), old = was.ok ? (await was.json())[0] : null;
    if (old && Date.now() - Date.parse(old.consent_at) < 600000) return reply(429, { error: "just sent" });
    const fields = { email, item: body.item, result: body.result ?? null, ref: okId(body.ref) ? body.ref : null, anonymous_id: /^[0-9a-f-]{36}$/.test(String(body.anonymous_id ?? "")) ? body.anonymous_id : null, consent_at: new Date().toISOString(), unsubscribed_at: null, step: 0, next_at: null };
    const w = await db(old ? `email_list?id=eq.${old.id}` : "email_list", { method: old ? "PATCH" : "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(fields) }), row = w.ok ? (await w.json())[0] : null;
    if (!row) return reply(500, { error: "not kept" });
    const ok = await advance(row, 1);
    tick(5).catch(() => {}); // a visit also moves along anyone whose next email is due
    return reply(ok ? 200 : 503, { sent: ok });
  }
  // The weekly money tip (the box on the home page). The address is kept with its yes and the date in the table
  // tip_waiting, status "waiting", whether or not the email service is switched on (SLAM-INVITE-5). It is not on the
  // email list yet: askWaiting (above) sends it one confirm email once the key exists, and only a tap on that
  // email's link puts it on the list. An address already kept (waiting, asked or confirmed) is not written again.
  // Only this one table is touched here. The answer is the same for an address that is new, waiting or on the list,
  // so the box cannot be used to find out who signed up.
  // SLAM-HOME-2 (Eli): the weekly tip will be Eli's best "tip of the day" of that week.
  if (body?.kind === "tip") {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!okEmail(email) || body.consent !== true) return reply(400, { error: "an address and a yes are needed" });
    const hour = new Date(Date.now() - 3600000).toISOString(), n = await db(`tip_waiting?select=id&consent_at=gte.${hour}`, { headers: { Prefer: "count=exact" }, method: "HEAD" });
    if (Number((n.headers.get("content-range") ?? "/0").split("/")[1]) >= CAP_HOUR) return reply(429, { error: "too many this hour" });
    const was = await db(`tip_waiting?select=id&email=eq.${encodeURIComponent(email)}`);
    if (!was.ok) return reply(500, { error: "not kept" });
    if (!(await was.json()).length) { // new here (or back after unsubscribing, which removed the old row)
      const fields = { email, consent_at: new Date().toISOString(), status: "waiting", ref: okId(body.ref) ? body.ref : null, anonymous_id: /^[0-9a-f-]{36}$/.test(String(body.anonymous_id ?? "")) ? body.anonymous_id : null };
      const w = await db("tip_waiting", { method: "POST", body: JSON.stringify(fields) });
      if (!w.ok) return reply(500, { error: "not kept" });
    }
    await askWaiting(20);
    return reply(200, { status: RESEND ? "asked" : "waiting", kept: true });
  }
  // This week's tip, to everyone on the weekly list, then kept for the Tips page (table sent_tips). The admin only:
  // the caller's own sign-in is asked "is this the admin?". The words are Eli's, typed by Eli. A tip is kept only
  // when at least one email went out. Like the branch above, it waits for the Resend key (SLAM-HOME-2).
  if (body?.kind === "tip_ready") return reply(200, { status: RESEND ? "ready" : "not_set_up" });
  if (body?.kind === "send_tip") {
    const who = await fetch(`${DB}/rest/v1/rpc/is_admin`, { method: "POST", headers: { apikey: SERVICE, Authorization: req.headers.get("authorization") ?? "", "Content-Type": "application/json" }, body: "{}" });
    if (!who.ok || (await who.json()) !== true) return reply(403, { error: "admin only" });
    const title = String(body.title ?? "").trim(), tip = String(body.body ?? "").trim(), link = /^[a-z0-9-]{1,60}\.html$/.test(String(body.link ?? "")) ? String(body.link) : null;
    if (!title || title.length > 140 || /[\n\r]/.test(title) || !tip || tip.length > 4000) return reply(400, { error: "a title and the tip are needed" });
    if (!RESEND) return NOT_SET_UP();
    const button = /^Open: [A-Za-z0-9 $()'&,.-]{1,40}$/.test(String(body.button ?? "")) ? String(body.button) : "Open the tool";
    const list = await db("email_list?select=email,unsub_token&item=eq.weeklytip&unsubscribed_at=is.null"), rows = list.ok ? await list.json() : [];
    let sent = 0;
    for (const r of rows) if (await send(r.email, title, tip.split(/\n\s*\n/), link ? [button, `${SITE.origin}/${link}`] : ["Open the site", SITE.origin], `${SELF}?u=${r.unsub_token}`)) sent++;
    if (!sent) return reply(503, { sent: 0 });
    const kept = await db("sent_tips", { method: "POST", body: JSON.stringify({ title, body: tip, link }) });
    return reply(200, { status: "sent", sent, kept: kept.ok });
  }
  return reply(400, { error: "kind?" });
});
