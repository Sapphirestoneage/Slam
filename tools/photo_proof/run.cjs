// Reads every picture of the photo proof with the app's own reader and scores each value against the answer key.
// Run: node tools/photo_proof/make.cjs   (first: makes the pictures and truth.json)
//      node tools/photo_proof/run.cjs    (then: reads them, writes results.json; about three minutes)
//      node tools/photo_proof/report.cjs (last: writes docs/PHOTO-PROOF.md from results.json and notes.md)
// The reader is used only through its front door, tools/e2e/read_picture.cjs. This file never looks inside it.
const fs = require('fs');
const path = require('path');
const { readPictures } = require('../e2e/read_picture.cjs');
const { SSN, BANK_ACCOUNT, CARD_ACCOUNT } = require('./docs.cjs');

const PICTURES = process.env.PHOTO_PROOF_PICTURES || '/tmp/claude-0/s/858274643774/scratchpad/photoproof/pictures';
const BATCH = 12; // pictures read with one browser

// Are two values the same? Money within half a cent; words must match exactly.
function same(truth, read) {
  if (typeof truth === 'number') return typeof read === 'number' && Math.abs(truth - read) < 0.005;
  return String(truth) === String(read);
}

// Score one reading against its answer key. One line for each value:
//   RIGHT           the value on the paper
//   MISSED          on the paper, but not given back (or the whole picture was refused)
//   WRONG, MARKED   a different value, and the row says "Check this one"
//   WRONG, UNMARKED a different value with no mark: this is what the pass rule forbids
// A value the reader gives that is not in the answer key at all (the paper has no such thing) is also WRONG.
function score(truth, got) {
  const rows = [];
  const values = got.refused ? [] : got.values;
  for (const [k, want] of Object.entries(truth.fields)) {
    const v = values.find(x => x.k === k);
    if (!v) { rows.push({ k, want, read: null, result: 'MISSED' }); continue; }
    const marked = v.check.length > 0;
    const result = same(want, v.v) ? 'RIGHT' : marked ? 'WRONG, MARKED' : 'WRONG, UNMARKED';
    rows.push({ k, want, read: v.v, sure: v.sure, marked, result });
  }
  for (const v of values) {
    if (k_in(truth.fields, v.k)) continue;
    const marked = v.check.length > 0;
    rows.push({ k: v.k, want: null, read: v.v, sure: v.sure, marked, result: marked ? 'WRONG, MARKED' : 'WRONG, UNMARKED', notOnPaper: true });
  }
  return rows;
}
const k_in = (fields, k) => Object.prototype.hasOwnProperty.call(fields, k);

// Masking: nothing the reader gives back may hold the whole Social Security number or a whole account number.
function leaks(got) {
  const digits = s => String(s).replace(/\D/g, '');
  const secrets = { 'Social Security number': digits(SSN), 'bank account number': digits(BANK_ACCOUNT), 'card number': digits(CARD_ACCOUNT) };
  const found = [];
  const texts = [got.why, got.tip, ...got.values.flatMap(v => [v.v, v.label, ...(v.check || [])])].filter(t => t !== undefined && t !== null);
  for (const t of texts) for (const [name, secret] of Object.entries(secrets)) if (digits(t).includes(secret)) found.push(`${name} in "${t}"`);
  return found;
}

async function main() {
  const truth = JSON.parse(fs.readFileSync(path.join(__dirname, 'truth.json'), 'utf8')).pictures;
  // The front door takes one card for a whole list of files, so the readings are grouped by card.
  const byKind = new Map();
  for (const t of truth) { const key = t.kind || ''; if (!byKind.has(key)) byKind.set(key, []); byKind.get(key).push(t); }
  const results = [];
  for (const [key, list] of byKind) {
    for (let i = 0; i < list.length; i += BATCH) {
      const part = list.slice(i, i + BATCH);
      // One entry is one paper: a file, or (second run) a list of files that are its pages, in order.
      const out = await readPictures(part.map(t => (t.files ? t.files.map(f => path.join(PICTURES, f)) : path.join(PICTURES, t.file))), { kind: key || null });
      part.forEach((t, n) => {
        const got = out[n];
        results.push({ id: t.id, file: t.file, doc: t.doc, variant: t.variant, group: t.group, level: t.level || null, looksLike: t.looksLike || null, kind: t.kind, looks: got.looks || null, unsure: !!got.unsure, expectKind: t.expectKind, aimed: t.aimed || null,
          refused: got.refused, why: got.why || null, tip: got.tip || null, readAs: got.kind, ms: got.ms, values: got.values, rows: score(t, got), leaks: leaks(got) });
      });
      console.log(`${results.length} of ${truth.length} read`);
    }
  }
  // Third run: does the reader give the same answer each time? Every clean picture is read two more times, and the
  // three answers are compared (everything but the time it took).
  const answer = got => JSON.stringify({ refused: got.refused, why: got.why || null, kind: got.kind, values: got.values });
  const cleanOnes = results.filter(r => r.file.includes('__clean'));
  for (const round of [2, 3]) {
    const groups = new Map();
    for (const r of cleanOnes) { const key = r.kind || ''; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(r); }
    for (const [key, list] of groups) {
      const out = await readPictures(list.map(r => { const t = truth.find(x => x.id === r.id); return t.files ? t.files.map(f => path.join(PICTURES, f)) : path.join(PICTURES, t.file); }), { kind: key || null });
      list.forEach((r, n) => {
        const first = answer({ refused: r.refused, why: r.why, kind: r.readAs, values: r.values });
        (r.repeats = r.repeats || []).push({ round, same: answer(out[n]) === first, values: answer(out[n]) === first ? undefined : out[n].values, refused: out[n].refused });
      });
      console.log(`round ${round}: ${list.length} clean readings as ${key || 'no card'} read again`);
    }
  }
  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify({ note: 'What the reader gave for each picture, and the score. Written by run.cjs.', results }, null, 1) + '\n');
  const bad = results.flatMap(r => r.rows.filter(x => x.result === 'WRONG, UNMARKED').map(x => `${r.id}: ${x.k} is ${x.want}, read ${x.read} (sure ${x.sure})`));
  console.log(`\nWRONG, UNMARKED: ${bad.length}`);
  bad.forEach(b => console.log('  ' + b));
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
