/* ============================================================================
   SLAM the Game: core/papers.js
   PURPOSE     Read my papers: the lines of a Form 1040, a W-2 and a pay stub from the text of a PDF
               file (pieces of text with their place on the page), each paper in plain numbers, and
               where a paper and the plan disagree. The sheet "Read my papers" (features/papers.js)
               uses it.
   INPUT       Pages of text pieces { str, x, y, w }, or lines that the player typed. No profile, no
               screen.
   OUTPUT      One constant, PAPERS, with: LINES, W2_BOXES, W2_CODES, STUB_LINES, STATE_LINES (the
               lines of each paper), amountOf, rowsOf, read1040, readW2, readStub, readState, readPaper,
               bracketRoom, returnPicture, w2Picture, stubPicture, statePicture, paperGaps, pdfPages (the
               text of a PDF file, read on the device with vendor/pdfjs of the web app). And
               PAPERS_REF: the federal brackets of data/reference-2026.json with their source.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The sources are js/import/tax1040.js, js/import/papers.js,
               js/math/taxreturn.js, js/import/pdf-text.js and two pieces of js/math/lifetime.js of the main
               SLAM app. To
               change a rule, change the source, then run: node tools/game_papers_build.mjs. The tests
               fail when this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
const PAPERS = (() => {
  /* ---- from js/import/tax1040.js ---- */
  // Reads the main lines of a Form 1040 from the text of its PDF. Input: pages, each a list of text pieces
  // { str, x, y, w } (x from the left, y from the bottom, as a PDF gives them; filled-in form fields count as pieces at
  // their own spot). A line is found by the words printed on the form, not by its number, since numbers shift from year to
  // year. The amount is the last thing on that row, at the right edge. Pure: no PDF library here, so it is tested with rows.
  const LINES = [
    { id: 'wages', label: 'Wages', re: /Add lines 1a through 1h|Total amount from Form\(s\) W-2|Wages, salaries, tips/i },
    { id: 'interest', label: 'Taxable interest', re: /Taxable interest/i },
    { id: 'dividends', label: 'Ordinary dividends', re: /Ordinary dividends/i },
    { id: 'ira', label: 'IRA money taken out (taxable part)', re: /IRA distributions/i },
    { id: 'pensions', label: 'Pensions and annuities (taxable part)', re: /Pensions and annuities/i },
    { id: 'ss', label: 'Social Security (taxable part)', re: /Social security benefits/i },
    { id: 'gains', label: 'Capital gain or loss', re: /Capital gain or \(loss\)/i },
    { id: 'total', label: 'Total income', re: /your total income/i },
    { id: 'agi', label: 'Adjusted gross income', re: /your adjusted gross income/i },
    { id: 'deduction', label: 'Standard or itemized deduction', re: /Standard deduction or itemized deductions/i },
    { id: 'taxable', label: 'Taxable income', re: /your taxable income|Taxable income\. Subtract/i },
    { id: 'tax', label: 'Tax', re: /\bTax \(see instructions\)/i },
    { id: 'totalTax', label: 'Total tax', re: /your total tax/i },
    { id: 'withheld', label: 'Tax withheld', re: /Add lines 25a through 25c/i },
    { id: 'refund', label: 'Refund', re: /amount you overpaid/i },
    { id: 'owe', label: 'Amount owed', re: /Amount you owe/i },
  ];
  const AMOUNT = /^\(?-?\$?(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?\.?\)?$/;
  // A piece of text as a number, or null. "(1,200)" and "-1,200" are negative; "-0-" is zero.
  function amountOf(s) {
    const t = String(s ?? '').trim(); if (t === '-0-') return 0; if (!AMOUNT.test(t)) return null;
    const v = Number(t.replace(/[()$,]/g, '').replace(/\.$/, '')); return Number.isFinite(v) ? (/^\(/.test(t) ? -Math.abs(v) : v) : null;
  }
  // Pieces into rows: same height (within tol) is one row, read left to right, each piece split into words.
  function rowsOf(items, tol = 3) {
    const rows = [];
    for (const it of [...items].filter(i => String(i.str ?? '').trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
      let row = rows.find(r => Math.abs(r.y - it.y) <= tol); if (!row) rows.push(row = { y: it.y, words: [] });
      const parts = String(it.str).trim().split(/\s+/), step = (it.w ?? 0) / parts.length; parts.forEach((p, i) => row.words.push({ str: p, x: it.x + i * step }));
    }
    for (const r of rows) { r.words.sort((a, b) => a.x - b.x); r.text = r.words.map(w => w.str).join(' '); }
    return rows;
  }
  // The amount on a row: its last word, when that is a number. A bare one or two digit number there is the form's own
  // line number (the box at the right edge of an empty line), so it reads as blank; so does anything under $100 without cents.
  function amountOn(row) { const last = row.words.at(-1)?.str ?? ''; if (/^\d{1,2}$/.test(last)) return null; return amountOf(last); }
  function read1040(pages) {
    const rows = pages.flatMap(p => rowsOf(p)), all = rows.map(r => r.text).join('\n'), lines = {};
    for (const L of LINES) { const hit = rows.filter(r => L.re.test(r.text)).map(amountOn).find(v => v != null); if (hit != null) lines[L.id] = hit; }
    const year = Number((/(?:Income Tax Return|Form\s+1040(?:-SR)?)\D{0,40}(20[1-4]\d)/i.exec(all) || /(20[1-4]\d)\D{0,40}Form\s+1040/i.exec(all) || [])[1]) || null;
    const found = Object.keys(lines).length;
    return { is1040: /1040/.test(all) && found >= 3, year, lines, found, of: LINES.length };
  }

  /* ---- from js/import/papers.js ---- */
  // Reads the other money papers from the text of their PDFs: a W-2, a pay stub, and a state resident return
  // (New York, New Jersey or Connecticut). Same input as js/import/tax1040.js: pages of pieces { str, x, y, w }. readPaper works out which paper it is.
  // Pure: tested with pieces laid out like each paper.

  const CENTS = /^\(?-?\$?(\d{1,3}(,\d{3})+|\d+)\.\d{2}\)?$/; // a W-2 or a stub prints cents, which tells an amount from a box number
  const esc = re => re.source;

  // ---- W-2. A box's amount is either right after its label on the same row, or just under the label in the same column.
  const W2_BOXES = [
    { id: 'wages', label: 'Box 1: wages', re: /Wages, tips, other comp(ensation)?/i }, { id: 'fedTax', label: 'Box 2: federal tax withheld', re: /Federal income tax withheld/i },
    { id: 'ssWages', label: 'Box 3: Social Security wages', re: /Social security wages/i }, { id: 'ssTax', label: 'Box 4: Social Security tax', re: /Social security tax withheld/i },
    { id: 'medWages', label: 'Box 5: Medicare wages', re: /Medicare wages( and tips)?/i }, { id: 'medTax', label: 'Box 6: Medicare tax', re: /Medicare tax withheld/i },
    { id: 'stateWages', label: 'Box 16: state wages', re: /State wages, tips, etc\.?/i }, { id: 'stateTax', label: 'Box 17: state tax', re: /State income tax/i }, { id: 'localTax', label: 'Box 19: local tax', re: /Local income tax/i },
  ];
  const W2_CODES = { D: 'k401', E: 'k401', AA: 'roth401', BB: 'roth401', W: 'hsa', DD: 'healthCost' }; // box 12
  function near(items, rows, re) {
    const inline = new RegExp(`${esc(re)}[\\s:]*\\$?\\s*((?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2})`, 'i');
    for (const r of rows) { const m = inline.exec(r.text); if (m) return amountOf(m.at(-1)); } // the amount is the last group: a label's own pattern may hold groups
    const p = items.find(i => re.test(String(i.str ?? ''))); if (!p) return null;
    const under = rows.flatMap(r => r.words.filter(w => CENTS.test(w.str)).map(w => ({ ...w, y: r.y }))).filter(w => w.y < p.y - 1 && p.y - w.y <= 45 && w.x >= p.x - 15 && w.x <= p.x + Math.max(p.w ?? 0, 150));
    under.sort((a, b) => b.y - a.y || Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    return under.length ? amountOf(under[0].str) : null;
  }
  function readW2(pages) {
    const items = pages[0] || [], rows = rowsOf(items), all = rows.map(r => r.text).join('\n'), lines = {};
    for (const B of W2_BOXES) { const v = near(items, rows, B.re); if (v != null) lines[B.id] = v; }
    for (const m of all.matchAll(/(?:^|\s)(DD|AA|BB|D|E|W)\s+\$?((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})(?=\s|$)/gm)) { const k = W2_CODES[m[1]]; lines[k] = (lines[k] ?? 0) + amountOf(m[2]); }
    const year = Number((/(?:W-2|Wage and Tax Statement)\D{0,40}(20[1-4]\d)/i.exec(all) || /(20[1-4]\d)\D{0,40}(?:W-2|Wage and Tax Statement)/i.exec(all) || [])[1]) || null;
    return { kind: 'w2', ok: /W-2|Wage and Tax Statement/i.test(all) && lines.wages != null, year, lines, found: Object.keys(lines).length };
  }

  // ---- A pay stub. No two payroll companies lay one out alike, so each line is found by its words, and the row's
  // amounts are read as this pay period then the year so far (when there are two or more and the last is the larger).
  const STUB_LINES = [
    { id: 'gross', label: 'Gross pay', re: /gross (pay|earnings|wages)|total gross|total earnings|^gross\b/i }, { id: 'net', label: 'Net pay', re: /net (pay|check|amount|earnings)|take.?home|direct deposit( total| amount)?|amount deposited/i },
    { id: 'fedTax', label: 'Federal income tax', re: /fed(eral)?\.? ?(income )?(tax|withholding|w\/h|wh)\b|\bFIT\b|\bFITW\b|fed withh?old/i }, { id: 'ssTax', label: 'Social Security', re: /social security|OASDI|FICA.?(SS|OASDI)|\bSS (tax|ee)\b|soc\.? sec/i },
    { id: 'medTax', label: 'Medicare', re: /medicare|FICA.?MED|\bmed(icare)? ee\b/i }, { id: 'stateTax', label: 'State income tax', re: /state (income )?(tax|withholding|w\/h)|\bSIT\b|\b[A-Z]{2} (state )?(income tax|withholding)/i },
    { id: 'k401', label: 'Retirement plan', re: /40[13] ?\(?[kb]\)?|retirement/i, sum: true }, { id: 'health', label: 'Health, dental, vision', re: /medical|health ins|dental|vision/i, sum: true }, { id: 'hsa', label: 'HSA or FSA', re: /\bHSA\b|\bFSA\b/i, sum: true },
  ];
  const pair = row => { const a = row.words.filter(w => CENTS.test(w.str)).map(w => amountOf(w.str)); if (!a.length) return null; if (a.length === 1) return { now: a[0], ytd: null }; const last = a.at(-1), prev = a.at(-2); return last >= prev ? { now: prev, ytd: last } : { now: last, ytd: null }; };
  function readStub(pages) {
    const rows = pages.flatMap(p => rowsOf(p)), all = rows.map(r => r.text).join('\n'), lines = {}, ytd = {};
    for (const L of STUB_LINES) { const hits = rows.filter(r => L.re.test(r.text) && !(L.id === 'medTax' && /medical/i.test(r.text))).map(pair).filter(Boolean); if (!hits.length) continue;
      const use = L.sum ? hits : hits.slice(0, 1); lines[L.id] = use.reduce((t, h) => t + h.now, 0); const y = use.reduce((t, h) => t + (h.ytd ?? 0), 0); if (y > 0) ytd[L.id] = y; }
    return { kind: 'stub', ok: lines.gross != null && lines.net != null && lines.net <= lines.gross, lines, ytd, found: Object.keys(lines).length, looksLike: /pay (period|date|stub)|earnings statement|net pay|pay ?check/i.test(all) };
  }

  // ---- A state resident return: New York (IT-201), New Jersey (NJ-1040) or Connecticut (CT-1040). Each line is found by
  // the words on that state's form, the amount at the right edge of the row. The line ids are the same across states.
  const STATE_LINES = [
    { id: 'agi', label: 'State income' }, { id: 'taxable', label: 'State taxable income' }, { id: 'stateTax', label: 'State income tax' }, { id: 'cityTax', label: 'City resident tax' },
    { id: 'total', label: 'Total state taxes' }, { id: 'withheld', label: 'State tax withheld' }, { id: 'refund', label: 'Refund' }, { id: 'owe', label: 'Amount owed' },
  ];
  const STATE_FORMS = [
    { state: 'NY', name: 'New York', form: /IT-201/i, lines: { agi: /New York adjusted gross income/i, taxable: /Taxable income \(subtract line|New York taxable income/i, stateTax: /NYS tax on line|New York State tax on line/i, cityTax: /New York City resident tax|NYC resident tax on line/i,
      total: /Total New York State, New York City, Yonkers/i, withheld: /Total New York State tax withheld/i, refund: /Amount of line \d+ (to be|that you want) refunded|Amount overpaid/i, owe: /Amount you owe/i } },
    { state: 'NJ', name: 'New Jersey', form: /NJ-1040/i, lines: { agi: /New Jersey Gross Income/i, taxable: /New Jersey Taxable Income|Taxable Income \(Subtract line/i, stateTax: /Tax on amount on line|Tax \(From Tax Table|Balance of Tax\b/i,
      total: /Total Tax Due|Total Tax and Penalty|Total Tax, Use Tax/i, withheld: /Total New Jersey Income Tax Withheld|New Jersey Income Tax Withheld/i, refund: /Refund amount|Amount of.{0,30}to be refunded/i, owe: /Amount you owe|Balance due|Total amount due/i } },
    { state: 'CT', name: 'Connecticut', form: /CT-1040/i, lines: { agi: /Connecticut adjusted gross income/i, taxable: /Connecticut taxable income/i, stateTax: /Connecticut income tax\b|Income tax from tax (tables|calculation)/i,
      total: /Total (Connecticut )?tax\b(?! withheld)|Balance of Connecticut income tax/i, withheld: /Connecticut (income )?tax withheld|Total Connecticut tax withheld/i, refund: /want refunded|Balance of overpayment|Amount of.{0,30}refunded/i, owe: /Amount you owe|Total amount due|Balance due/i } },
  ];
  function readState(pages) {
    const rows = pages.flatMap(p => rowsOf(p)), all = rows.map(r => r.text).join('\n'), F = STATE_FORMS.find(f => f.form.test(all)), lines = {};
    if (!F) return { kind: 'state', ok: false, state: null, lines, found: 0 };
    for (const [id, re] of Object.entries(F.lines)) { const hit = rows.filter(r => re.test(r.text)).map(amountOn).find(v => v != null); if (hit != null) lines[id] = hit; }
    const src = F.form.source, year = Number((new RegExp(`${src}\\D{0,60}(20[1-4]\\d)`, 'i').exec(all) || new RegExp(`(20[1-4]\\d)\\D{0,60}${src}`, 'i').exec(all) || [])[1]) || null;
    return { kind: 'state', ok: Object.keys(lines).length >= 2, state: F.state, name: F.name, year, lines, found: Object.keys(lines).length };
  }

  // Which paper is this? The form's own name decides; a stub has no name, so it is whatever has gross and net pay.
  function readPaper(pages) {
    const all = pages.flatMap(p => p.map(i => String(i.str ?? ''))).join(' ');
    if (/Wage and Tax Statement|\bW-2\b/i.test(all)) { const r = readW2(pages); if (r.ok) return r; }
    if (STATE_FORMS.some(f => f.form.test(all))) { const r = readState(pages); if (r.ok) return r; } // before the federal form: "NJ-1040" and "CT-1040" hold "1040" too
    if (/\b1040\b/.test(all)) { const r = read1040(pages); if (r.found) return { kind: 'return', ok: r.is1040, year: r.year, lines: r.lines, found: r.found }; }
    const s = readStub(pages); if (s.ok) return s;
    return { kind: null, ok: false, lines: {}, found: 0 };
  }

  /* ---- from js/math/lifetime.js (two pieces) ---- */
  const keyOf = fs => (fs === 'Married jointly' ? 'joint' : fs === 'Head of household' ? 'head' : 'single');
  function bracketRoom(taxable, filingStatus, ref) {
    const list = ref.tax.brackets[keyOf(filingStatus)], t = Math.max(0, taxable ?? 0);
    let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
    const next = list[i + 1] ?? null;
    return { rate: list[i][1], top: next ? next[0] : null, room: next ? next[0] - t : null, nextRate: next ? next[1] : null };
  }

  /* ---- from js/math/taxreturn.js ---- */
  // What a tax return says in plain numbers. lines: the amounts read off a Form 1040 (js/import/tax1040.js).
  // effective: total tax over adjusted gross income. bracket: where taxable income sits against the brackets in ref
  // (this year's, so a guide for an older return). perMonth: a refund or a balance owed, spread over twelve months.
  // laterMoney: taxed-later money that came out (IRA, pensions). null wherever the return did not give the line.
  function returnPicture(lines, filingStatus, ref) {
    const L = lines || {}, has = k => typeof L[k] === 'number';
    return {
      effective: has('totalTax') && has('agi') && L.agi > 0 ? L.totalTax / L.agi : null,
      bracket: has('taxable') ? { taxable: L.taxable, ...bracketRoom(L.taxable, filingStatus, ref) } : null,
      refund: has('refund') && L.refund > 0 ? { amount: L.refund, perMonth: L.refund / 12 } : null,
      owe: has('owe') && L.owe > 0 ? { amount: L.owe, perMonth: L.owe / 12 } : null,
      laterMoney: has('ira') || has('pensions') ? (L.ira ?? 0) + (L.pensions ?? 0) : null,
      kept: has('agi') && has('totalTax') ? L.agi - L.totalTax : null,
    };
  }

  // A W-2 in plain numbers: the share of wages withheld for federal tax, what went into the plan at work, and state tax.
  function w2Picture(lines) {
    const L = lines || {}, has = k => typeof L[k] === 'number', w = has('wages') ? L.wages : null;
    return { wages: w, withheldShare: w > 0 && has('fedTax') ? L.fedTax / w : null, saved: (L.k401 ?? 0) + (L.roth401 ?? 0) || null, savedShare: has('medWages') && L.medWages > 0 && ((L.k401 ?? 0) + (L.roth401 ?? 0)) > 0 ? ((L.k401 ?? 0) + (L.roth401 ?? 0)) / L.medWages : null,
      hsa: has('hsa') ? L.hsa : null, stateTax: has('stateTax') || has('localTax') ? (L.stateTax ?? 0) + (L.localTax ?? 0) : null };
  }
  // A pay stub over a year: perYear is how many of these pays there are (52, 26, 24 or 12). Money a month is the pay
  // times perYear over twelve. Shares are of gross pay.
  function stubPicture(lines, perYear) {
    const L = lines || {}, g = typeof L.gross === 'number' && L.gross > 0 ? L.gross : null, n = perYear > 0 ? perYear : null, month = v => (typeof v === 'number' && n ? v * n / 12 : null);
    const taxes = (L.fedTax ?? 0) + (L.ssTax ?? 0) + (L.medTax ?? 0) + (L.stateTax ?? 0);
    return { grossMonth: month(L.gross), netMonth: month(L.net), grossYear: g && n ? g * n : null, taxShare: g && taxes > 0 ? taxes / g : null, savedShare: g && L.k401 > 0 ? L.k401 / g : null, keptShare: g && typeof L.net === 'number' ? L.net / g : null,
      other: g && typeof L.net === 'number' ? Math.max(0, g - L.net - taxes - (L.k401 ?? 0) - (L.health ?? 0) - (L.hsa ?? 0)) : null };
  }
  // A state return: state (and city) tax together as a share of that state's income, and a refund or balance a month.
  function statePicture(lines) {
    const L = lines || {}, has = k => typeof L[k] === 'number', tax = has('total') ? L.total : has('stateTax') ? L.stateTax + (L.cityTax ?? 0) : null;
    return { tax, effective: tax != null && has('agi') && L.agi > 0 ? tax / L.agi : null, city: has('cityTax') && L.cityTax > 0 ? L.cityTax : null,
      refund: has('refund') && L.refund > 0 ? { amount: L.refund, perMonth: L.refund / 12 } : null, owe: has('owe') && L.owe > 0 ? { amount: L.owe, perMonth: L.owe / 12 } : null };
  }
  // Where the papers and the plan disagree. Each gap: { id, paper, plan, by (paper minus plan), share (of the larger) }.
  // Only gaps wider than the tolerance are returned: 10% for a yearly figure against the plan's estimate, 5% for
  // take-home (the number the whole plan stands on), 1% for two papers that should agree to the dollar.
  function paperGaps({ ret = null, w2 = null, stub = null, perYear = null } = {}, { planGross = null, takeHome = null } = {}) {
    const out = [], add = (id, paper, plan, tol) => { if (typeof paper !== 'number' || typeof plan !== 'number' || !(Math.max(Math.abs(paper), Math.abs(plan)) > 0)) return; const share = Math.abs(paper - plan) / Math.max(Math.abs(paper), Math.abs(plan)); if (share > tol) out.push({ id, paper, plan, by: paper - plan, share }); };
    const S = stub ? stubPicture(stub, perYear) : null;
    add('takeHome', S?.netMonth ?? null, takeHome, 0.05);
    // once a pay stub and the plan's take-home agree, the plan is standing on today's pay: last year's wages no longer argue with it
    const settled = typeof S?.netMonth === 'number' && typeof takeHome === 'number' && !out.some(g => g.id === 'takeHome');
    if (!settled) add('wagesPlan', ret?.wages ?? w2?.wages ?? null, planGross, 0.10);
    add('stubYear', S?.grossYear ?? null, ret?.wages ?? w2?.wages ?? null, 0.10);
    add('w2Return', w2?.wages ?? null, ret?.wages ?? null, 0.01);
    return out;
  }

  const PDF_AT = name => new URL('../vendor/pdfjs/' + name, document.baseURI).href;
  /* ---- from js/import/pdf-text.js ---- */
  // The text of a PDF, read in the browser (vendor/pdfjs). The file never leaves the device. Returns pages of pieces
  // { str, x, y, w }: printed text, plus the value typed into each form field at the field's own spot.
  async function pdfPages(buffer, { max = 6 } = {}) {
    const lib = await import(PDF_AT('pdf.min.mjs'));
    lib.GlobalWorkerOptions.workerSrc = PDF_AT('pdf.worker.min.mjs');
    const doc = await lib.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, disableFontFace: true }).promise, pages = [];
    for (let n = 1; n <= Math.min(max, doc.numPages); n++) {
      const page = await doc.getPage(n), text = await page.getTextContent(), notes = await page.getAnnotations().catch(() => []);
      const items = text.items.filter(i => i.str != null).map(i => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width ?? 0 }));
      for (const a of notes) if (a.subtype === 'Widget' && typeof a.fieldValue === 'string' && a.fieldValue.trim() && a.rect) items.push({ str: a.fieldValue, x: a.rect[0], y: a.rect[1] + 2, w: a.rect[2] - a.rect[0] });
      pages.push(items);
    }
    return pages;
  }

  return { LINES, amountOf, rowsOf, read1040, W2_BOXES, W2_CODES, readW2, STUB_LINES, readStub, STATE_LINES, readState, readPaper, bracketRoom, returnPicture, w2Picture, stubPicture, statePicture, paperGaps, pdfPages };
})();
/* From data/reference-2026.json, written by tools/game_papers_build.mjs. */
const PAPERS_REF = {"year":2026,"source":"data/reference-2026.json, tax.brackets","tax":{"brackets":{"single":[[0,0.1],[12400,0.12],[50400,0.22],[105700,0.24],[201775,0.32],[256225,0.35],[640600,0.37]],"joint":[[0,0.1],[24800,0.12],[100800,0.22],[211400,0.24],[403550,0.32],[512450,0.35],[768700,0.37]],"head":[[0,0.1],[17700,0.12],[67450,0.22],[105700,0.24],[201750,0.32],[256200,0.35],[640600,0.37]]}}};
