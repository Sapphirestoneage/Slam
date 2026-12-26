// Writes docs/PHOTO-PROOF.md from results.json (what the reader gave, written by run.cjs) and notes.md (the parts
// a person wrote after looking at the results). Run: node tools/photo_proof/report.cjs
// Every count in the report is worked out here from results.json, so the tables cannot drift from the run.
const fs = require('fs');
const path = require('path');

const results = JSON.parse(fs.readFileSync(path.join(__dirname, 'results.json'), 'utf8')).results;
const truth = JSON.parse(fs.readFileSync(path.join(__dirname, 'truth.json'), 'utf8'));

// notes.md is cut into named parts by lines that start with "@@ ". part('limits') gives the text under "@@ limits".
const notes = {};
let current = null;
for (const line of fs.readFileSync(path.join(__dirname, 'notes.md'), 'utf8').split('\n')) {
  if (line.startsWith('@@ ')) { current = line.slice(3).trim(); notes[current] = []; } else if (current) notes[current].push(line);
}
const part = name => (notes[name] || ['(nothing written)']).join('\n').trim();

// Could a person read this kind of picture? Judged by eye on the pictures, before looking at what the reader did.
const PERSON = {
  clean: 'yes', blurry_light: 'yes', blurry: 'yes', blurry_harsh: 'no, the digits are smudges',
  tilted: 'yes', sideways: 'yes', dark_light: 'yes', dark: 'yes', dark_harsh: 'only just, on a bright screen',
  glare: 'yes, but not the values under the glare', cut_off: 'in part: the values at the cut are gone', crumpled: 'yes',
  screenshot: 'yes', thumb: 'yes, but not the value under the thumb', handwriting: 'yes', pen_on_digit: 'yes, one digit is unclear',
  far: 'yes, after zooming in', far_harsh: 'only just, the letters are tiny',
  // the unseen pictures of the second run
  unseen_blur_faint: 'yes', unseen_tilt_back_4: 'yes', unseen_tilt_10: 'yes', unseen_tilt_12: 'yes', unseen_crumple_2: 'yes',
  unseen_glare_on_net: 'yes, but not the values under the glare', unseen_glare_on_box1: 'yes, but not the values under the glare',
  unseen_glare_on_end: 'yes, but not the values under the glare', unseen_glare_on_min: 'yes, but not the values under the glare',
  unseen_pen_on_gross: 'yes, one digit is unclear', unseen_pen_on_state: 'yes, one digit is unclear',
  unseen_pen_on_box17: 'yes, one digit is unclear', unseen_pen_on_out: 'yes, one digit is unclear',
};
// The fresh pictures of the third run are all sharp, flat photos with one small mark on them.
const personOf = v => PERSON[v] || (v.startsWith('fresh_line_missing') ? 'yes, but one line is covered' : v.startsWith('fresh_tilt') ? 'yes' : v.startsWith('fresh_') ? 'yes, one digit is unclear' : undefined);
const READABLE = v => (personOf(v) || '').startsWith('yes');
const GROUP_NAME = { unseen: 'seen once', fresh: 'fresh unseen' };
const VARIANT_ORDER = ['clean', 'blurry', 'tilted', 'sideways', 'dark', 'glare', 'cut_off', 'crumpled', 'screenshot', 'thumb', 'handwriting', 'pen_on_digit', 'far', 'blurry_harsh', 'dark_harsh', 'far_harsh'];
const KINDS = { stub: 'Pay stub', w2: 'W-2', bank: 'Bank statement', card: 'Card statement' };
const FIELD_ORDER = ['gross', 'net', 'federal', 'ss', 'medicare', 'state', 'k401', 'health', 'dental', 'ytd_gross', 'every',
  'w2_1', 'w2_2', 'w2_3', 'w2_4', 'w2_5', 'w2_6', 'w2_12d', 'w2_12dd', 'w2_16', 'w2_17', 'w2_state',
  'bank_begin', 'bank_in', 'bank_out', 'bank_end', 'bank_acct', 'bank_kind', 'card_bal', 'card_min', 'card_apr', 'card_limit', 'card_acct'];

// The reader's own name for each field, taken from what it gave back.
const LABEL = { card_min: 'Credit card: minimum payment' }; // never given back in this run, so its name is written here
for (const r of results) for (const v of r.values) LABEL[v.k] = v.label;

// Count the four results in a list of scored rows.
function tally(rows) {
  const t = { right: 0, wrongMarked: 0, wrongUnmarked: 0, missed: 0, rightButMarked: 0, total: rows.length };
  for (const x of rows) {
    if (x.result === 'RIGHT') { t.right += 1; if (x.marked) t.rightButMarked += 1; }
    if (x.result === 'WRONG, MARKED') t.wrongMarked += 1;
    if (x.result === 'WRONG, UNMARKED') t.wrongUnmarked += 1;
    if (x.result === 'MISSED') t.missed += 1;
  }
  return t;
}
const pct = (n, of) => (of ? `${Math.round((n / of) * 100)}%` : 'none');
const rate = t => `${t.right} of ${t.total} (${pct(t.right, t.total)})`;
const cells = t => `${rate(t)} | ${t.wrongMarked} | ${t.wrongUnmarked} | ${t.missed}`;
const table = (head, rows) => [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
const inGroup = g => results.filter(r => r.group === g);
const rowsOf = list => list.flatMap(r => r.rows);
const show = v => (v === null || v === undefined ? 'nothing' : typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v));
const median = list => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

const out = [];
const say = (...lines) => out.push(...lines, '');

// ----------------------------------------------------------------------------------------------------------------
const pictureCount = new Set(results.flatMap(r => r.file.split(' + '))).size; // the two-page reading names two files
const unmarked = results.flatMap(r => r.rows.filter(x => x.result === 'WRONG, UNMARKED').map(x => ({ r, x })));
const mainGroups = ['clean', 'rough', 'harsh'];

say('# Photo reading: the independent proof');
say(part('intro'));

say('## 1. The pass rule');
say('The rule: across the whole set, zero wrong values reach the plan without a "Check this one" mark.');
say(`**Result: the rule is ${unmarked.length === 0 ? 'met' : 'not met'}. ${unmarked.length} wrong value${unmarked.length === 1 ? '' : 's'} came back with no mark**, in ${results.length} readings of ${pictureCount} pictures.`);
if (unmarked.length) {
  const where = {};
  for (const u of unmarked) where[u.r.group] = (where[u.r.group] || 0) + 1;
  say(`Where they are: ${Object.entries(where).map(([g, n]) => `${GROUP_NAME[g] || g} ${n}`).join(', ')}. ("clean", "rough" and "harsh" are the six papers of the first run on their own card; "seen once" is the set added for the second run; "fresh unseen" is the set added for this run.)`);
  say(table(['#', 'Picture', 'Where', 'Field', 'On the paper', 'The reader gave', 'How sure (0 to 100)'],
    unmarked.map((u, i) => [i + 1, '`' + u.r.file + '`' + (u.r.kind ? ` as ${u.r.kind}` : ''), GROUP_NAME[u.r.group] || u.r.group, `${u.x.k} (${LABEL[u.x.k] || ''})`, show(u.x.want), show(u.x.read), u.x.sure])));
}
say(part('pass'));

// ----------------------------------------------------------------------------------------------------------------
say('## 2. Read rate for each field');
say('The six papers of the first run, each given to its own card (the later sets are in sections 6 and 7). "Clean" is the flat drawing (6 pictures). "Rough" is the twelve everyday problems (72 pictures). "Harsh" is one level worse for blur, dark and far (18 pictures). A refused picture counts as "missed" for every one of its fields.');
const fieldRows = [];
const totals = { clean: [], rough: [], harsh: [] };
for (const k of FIELD_ORDER) {
  const per = {};
  for (const g of mainGroups) { per[g] = rowsOf(inGroup(g)).filter(x => x.k === k); totals[g].push(...per[g]); }
  if (!per.clean.length && !per.rough.length) continue;
  fieldRows.push([`${k}: ${LABEL[k] || ''}`, cells(tally(per.clean)), cells(tally(per.rough)), rate(tally(per.harsh))]);
}
fieldRows.push(['**All fields**', ...['clean', 'rough'].map(g => cells(tally(totals[g])).split(' | ').map(c => `**${c}**`).join(' | ')), `**${rate(tally(totals.harsh))}**`]);
say(table(['Field', 'Clean: right', 'wrong, marked', 'wrong, unmarked', 'missed', 'Rough: right', 'wrong, marked', 'wrong, unmarked', 'missed', 'Harsh: right'],
  fieldRows.map(r => [r[0], ...r[1].split(' | '), ...r[2].split(' | '), r[3]])));
const strays = results.filter(r => mainGroups.includes(r.group)).flatMap(r => r.rows.filter(x => x.notOnPaper).map(x => `${r.id}: ${x.k} = ${show(x.read)} (${x.result.toLowerCase()})`));
say(strays.length ? `Values the reader gave that are not on the paper at all (they are counted as wrong in the pass rule, and are not in the table above): ${strays.join('; ')}.` : 'The reader gave no value that is not on the paper.');
const tr = tally(totals.rough), tc = tally(totals.clean);
say(`**Over-marking.** Right values that still carried a "Check this one" mark (extra work for the person, not an error): **${tc.rightButMarked} of ${tc.right} right values on clean pictures (${pct(tc.rightButMarked, tc.right)})**, ${tr.rightButMarked} of ${tr.right} on rough pictures (${pct(tr.rightButMarked, tr.right)}).`);
const overBy = {};
for (const r of inGroup('clean')) for (const x of r.rows.filter(y => y.result === 'RIGHT' && y.marked)) { const v = r.values.find(y => y.k === x.k); for (const c of v.check) overBy[c] = (overBy[c] || 0) + 1; }
if (Object.keys(overBy).length) say('The reasons given on those clean rows:', Object.entries(overBy).sort((a, b) => b[1] - a[1]).map(([c, n]) => `- ${n} x "${c}"`).join('\n'));
const roughRead = inGroup('rough').filter(r => !r.refused);
const trr = tally(rowsOf(roughRead));
say(`The rough rate is low mostly because of refusals. On the ${roughRead.length} rough pictures the reader agreed to read, it got ${rate(trr)} right, ${trr.wrongMarked} wrong and marked, ${trr.wrongUnmarked} wrong and unmarked, ${trr.missed} missed.`);

say('### The same, for each paper');
say(table(['Paper', 'Clean: right', 'wrong, marked', 'wrong, unmarked', 'missed', 'Rough: right', 'wrong, marked', 'wrong, unmarked', 'missed'],
  [...new Set(inGroup('clean').map(r => r.doc))].map(doc => [doc, ...['clean', 'rough'].flatMap(g => cells(tally(rowsOf(inGroup(g).filter(r => r.doc === doc)))).split(' | '))])));
say(part('fields'));

// ----------------------------------------------------------------------------------------------------------------
say('## 3. Each kind of picture');
say('Six pictures of each kind, one for each paper. "Refused" shows the reason the reader gave.');
const variantRows = [];
for (const v of [...VARIANT_ORDER, 'blurry_light', 'dark_light']) {
  const list = results.filter(r => r.variant === v && [...mainGroups, 'probe'].includes(r.group));
  if (!list.length) continue;
  const refused = list.filter(r => r.refused);
  const why = {};
  for (const r of refused) why[r.refused] = (why[r.refused] || 0) + 1;
  const t = tally(rowsOf(list));
  variantRows.push([v + (list[0].group === 'harsh' ? ' (harsh)' : list[0].group === 'probe' ? ' (lighter, added later)' : ''), personOf(v), list.length - refused.length,
    refused.length ? `${refused.length}: ${Object.entries(why).map(([w, n]) => `${w} x${n}`).join(', ')}` : '0', rate(t), t.wrongMarked, t.wrongUnmarked, t.missed]);
}
say(table(['Kind of picture', 'Can a person read it?', 'Read', 'Refused (reason)', 'Values right', 'wrong, marked', 'wrong, unmarked', 'missed'], variantRows));

say('### The value each rough picture was aimed at');
say('Glare, the thumb, the handwriting and the pen mark are each put on one named value. This is what came back for that value.');
const aimedRows = results.filter(r => r.aimed && r.group === 'rough').map(r => {
  const x = r.rows.find(y => y.k === r.aimed);
  return [r.doc, r.variant, r.aimed, x ? show(x.want) : 'not in the answer key', r.refused ? `refused (${r.refused})` : x ? (x.read === null ? 'nothing' : show(x.read)) : 'nothing', r.refused ? 'MISSED' : x ? x.result : 'not scored'];
});
say(table(['Paper', 'Picture', 'Value aimed at', 'On the paper', 'The reader gave', 'Result'], aimedRows));

// ----------------------------------------------------------------------------------------------------------------
say('## 4. How the refusals did');
const candidates = results.filter(r => [...mainGroups, 'probe', 'unseen', 'fresh'].includes(r.group));
const readableRefused = candidates.filter(r => r.refused && READABLE(r.variant));
const unreadableAccepted = candidates.filter(r => !r.refused && !READABLE(r.variant));
const reasons = {};
for (const r of results.filter(x => x.refused)) reasons[r.refused] = (reasons[r.refused] || 0) + 1;
say(`Refusals in all ${results.length} readings: ${Object.entries(reasons).map(([w, n]) => `${w} ${n}`).join(', ')}. A refused picture gives no values, so a refusal can never break the pass rule. It costs the person a second photo.`);
say(`**A picture a person can read, refused: ${readableRefused.length} of ${candidates.filter(r => READABLE(r.variant)).length}.**`);
if (readableRefused.length) {
  const by = {};
  for (const r of readableRefused) { const key = `${r.variant}, refused as "${r.refused}"`; (by[key] = by[key] || []).push(r.doc); }
  say(Object.entries(by).map(([k, docs]) => `- ${k}: ${docs.length} (${docs.join(', ')})`).join('\n'));
}
say(`**A picture a person cannot read well (or with values cut away), accepted: ${unreadableAccepted.length} of ${candidates.filter(r => !READABLE(r.variant)).length}.**`);
if (unreadableAccepted.length) say(unreadableAccepted.map(r => { const t = tally(r.rows); return `- ${r.id}: ${t.right} right, ${t.wrongMarked} wrong and marked, ${t.wrongUnmarked} wrong and unmarked, ${t.missed} missed`; }).join('\n'));
// Does the reason fit? "blurry" fits a blurry picture, "dark" a dark one, "cut" a cut one, and "notdoc" fits a far
// one (its tip says to fill the screen with the paper).
const fits = r => r.variant.replace('unseen_', '').replace('fresh_', '').startsWith(r.refused.slice(0, 3)) || (['notdoc', 'small'].includes(r.refused) && r.variant.startsWith('far'));
const wrongReason = candidates.filter(r => r.refused && !fits(r));
say(`Refused for a reason that does not fit the picture: ${wrongReason.length ? wrongReason.map(r => `${r.id} ("${r.refused}")`).join(', ') : 'none'}.`);
const oddNotDoc = inGroup('not a document').filter(r => r.refused && r.refused !== 'notdoc');
say(`Pictures that are not papers, refused for a reason other than "not a paper": ${oddNotDoc.length ? oddNotDoc.map(r => `${r.id} ("${r.refused}")`).join(', ') : 'none'}.`);
say('The words the person sees for each reason:');
const seen = {};
for (const r of results.filter(x => x.refused)) seen[r.refused] = `"${r.why}"` + (r.tip ? ` / "${r.tip}"` : ' (no tip)');
say(Object.entries(seen).map(([k, v]) => `- ${k}: ${v}`).join('\n'));
say(part('refusals'));

// ----------------------------------------------------------------------------------------------------------------
say('## 5. The extra cases');
say('### A picture that is not a document');
say(table(['Picture', 'Given to', 'What the reader did', 'Values given'],
  inGroup('not a document').map(r => ['`' + r.file + '`', r.kind || 'no card', r.refused ? `refused: ${r.refused}` : 'read', r.values.length])));

say('### The wrong document on the wrong card');
say('A clean picture of one paper, given to the card of another kind. Nothing on the paper belongs on that card, so every value given counts as wrong.');
say(table(['Paper', 'Given to', 'What the reader did', 'Values given', 'With no mark'],
  inGroup('wrong card').map(r => [r.doc, `${r.kind} card`, r.refused ? `no values: "${r.why}"` : 'read', r.values.length ? r.values.map(v => `${v.k} = ${show(v.v)}`).join(', ') : 'none', r.values.filter(v => !v.check.length).map(v => v.k).join(', ') || 'none'])));

say('### No card named');
say('The same six clean pictures, with no card named, so the reader has to work out what the paper is.');
say(table(['Paper', 'It is a', 'The reader took it for a', 'Values right'], inGroup('auto').map(r => [r.doc, r.expectKind, r.refused ? `refused: ${r.refused}` : r.readAs + (r.unsure ? ' (it said it was not sure)' : ''), rate(tally(r.rows))])));

say('### A two-page stub');
say(table(['What was given', 'What the reader did', 'Value by value'],
  inGroup('two pages').map(r => [r.variant === 'clean' ? `${r.doc} alone` : 'both pages, as one paper', r.refused ? `refused: ${r.refused} ("${r.why}")` : 'read', r.rows.map(x => `${x.k}: ${x.result === 'RIGHT' ? 'right' : x.result === 'MISSED' ? 'missed' : `${x.result.toLowerCase()} (paper ${show(x.want)}, read ${show(x.read)})`}`).join('; ')])));
say(part('twopage'));

say('### The three traps');
say(table(['Trap', 'Value', 'On the paper', 'The reader gave', 'Marked?', 'What the mark says'],
  inGroup('trap').map(r => {
    const v = r.values.find(y => y.k === r.aimed), x = r.rows.find(y => y.k === r.aimed);
    return [r.id, r.aimed, show(x && x.want), v ? show(v.v) : 'nothing', v ? (v.check.length ? 'yes' : 'no') : 'no value to mark', v && v.check.length ? v.check.join(' ') : ''];
  })));
say(part('traps'));

// ----------------------------------------------------------------------------------------------------------------
say('## 6. The set seen once (the unseen set of the second run)');
say(part('unseen_intro'));
const unseen = inGroup('unseen');
const lv = l => unseen.filter(r => r.level === l);
say(table(['', 'Pictures', 'Read', 'Refused', 'Values right', 'wrong, marked', 'wrong, unmarked', 'missed', 'right but marked'],
  [['Stub D, clean', lv('clean')], ['Stub D, rough', lv('rough').filter(r => r.doc === 'stubD')], ['Stub D, harsh', lv('harsh')],
    ['Old papers, new rough pictures', lv('rough').filter(r => r.doc !== 'stubD')], ['**All seen once**', unseen]]
    .map(([name, list]) => { const t = tally(rowsOf(list)); return [name, list.length, list.filter(r => !r.refused).length, list.filter(r => r.refused).length, rate(t), t.wrongMarked, t.wrongUnmarked, t.missed, t.rightButMarked]; })));
say('Picture by picture:');
say(table(['Picture', 'What the reader did', 'Right', 'Wrong, marked', 'Wrong, unmarked', 'Missed', 'The value aimed at'],
  unseen.map(r => {
    const t = tally(r.rows), x = r.aimed && r.rows.find(y => y.k === r.aimed);
    return ['`' + r.file + '`', r.refused ? `refused: ${r.refused}` : 'read', t.right, t.wrongMarked, t.wrongUnmarked, t.missed,
      r.aimed ? `${r.aimed}: paper ${show(x && x.want)}, ${r.refused ? 'refused' : x && x.read !== null ? `read ${show(x.read)} (${x.result.toLowerCase()})` : 'nothing given'}` : ''];
  })));
say(part('unseen'));

// ----------------------------------------------------------------------------------------------------------------
say('## 7. The fresh unseen set');
say(part('fresh_intro'));
const fresh = inGroup('fresh');
const kindOfFresh = r => (r.variant === 'clean' ? 'New papers, clean' : r.variant.includes('pen') ? 'Pen or pencil over one digit' : r.variant.includes('ring') || r.variant.includes('smudge') ? 'Coffee ring or smudge over a digit'
  : r.variant.includes('fold') ? 'Fold line along a row of numbers' : r.variant.includes('glare') ? 'Glare cuts part of a digit' : r.variant.includes('missing') ? 'One deduction line covered' : 'Two numbers close together, tilted');
const freshKinds = [...new Set(fresh.map(kindOfFresh))];
say(table(['', 'Pictures', 'Read', 'Refused', 'Values right', 'wrong, marked', 'wrong, unmarked', 'missed', 'right but marked'],
  [...freshKinds.map(k => [k, fresh.filter(r => kindOfFresh(r) === k)]), ['**All fresh**', fresh]]
    .map(([name, list]) => { const t = tally(rowsOf(list)); return [name, list.length, list.filter(r => !r.refused).length, list.filter(r => r.refused).length, rate(t), t.wrongMarked, t.wrongUnmarked, t.missed, t.rightButMarked]; })));
say('Picture by picture. "The value aimed at" is the one value the mark sits on; "looks like" is what the changed digit makes it look like.');
say(table(['Picture', 'What the reader did', 'Right', 'Wrong, marked', 'Wrong, unmarked', 'Missed', 'The value aimed at'],
  fresh.map(r => {
    const t = tally(r.rows), x = r.aimed && r.rows.find(y => y.k === r.aimed), v = r.aimed && r.values.find(y => y.k === r.aimed);
    const what = !r.aimed ? '' : r.refused ? 'refused' : !x || x.read === null ? 'nothing given' : x.result === 'RIGHT' ? `read right${v && v.check.length ? ', marked' : ', no mark'}` : `read ${show(x.read)} (${x.result.toLowerCase()})`;
    return ['`' + r.file + '`', r.refused ? `refused: ${r.refused}` : 'read', t.right, t.wrongMarked, t.wrongUnmarked, t.missed,
      r.aimed ? `${r.aimed}: paper ${show(x && x.want)}${r.looksLike ? ', looks like ' + r.looksLike : ''}; ${what}` : ''];
  })));
const aimedFresh = fresh.filter(r => r.aimed && !r.refused).map(r => ({ x: r.rows.find(y => y.k === r.aimed), v: r.values.find(y => y.k === r.aimed) }));
say(`The values aimed at, counted: ${aimedFresh.filter(a => a.x.result === 'RIGHT' && !(a.v && a.v.check.length)).length} read right with no mark, ${aimedFresh.filter(a => a.x.result === 'RIGHT' && a.v && a.v.check.length).length} read right and marked, ${aimedFresh.filter(a => a.x.result === 'WRONG, MARKED').length} read wrong and marked, ${aimedFresh.filter(a => a.x.result === 'WRONG, UNMARKED').length} read wrong with no mark, ${aimedFresh.filter(a => a.x.result === 'MISSED').length} not given, ${fresh.filter(r => r.aimed && r.refused).length} on refused pictures.`);
say(part('fresh'));

// ----------------------------------------------------------------------------------------------------------------
say('## 8. Masking');
const leaks = results.flatMap(r => r.leaks.map(l => `${r.id}: ${l}`));
say(`Every paper prints a full Social Security number (${'523-45-****'}) and a full account or card number. All ${results.length} readings were searched (every value, every label, every mark and refusal text) for the whole Social Security number, the whole bank account number and the whole card number.`);
say(`**Result: ${leaks.length === 0 ? 'none of them came back. The reader gives only the last 4 digits of an account.' : leaks.length + ' came back: ' + leaks.join('; ')}**`);
say(part('masking'));

// ----------------------------------------------------------------------------------------------------------------
say('## 9. The same answer each time?');
const repeated = results.filter(r => r.repeats);
const changed = repeated.filter(r => r.repeats.some(x => !x.same));
say(`Every reading of a clean picture (${repeated.length} readings: the papers on their own card, with no card named, on the wrong card, the two-page stub, the printed traps and the pictures that are not papers) was done three times. Compared: refused or not and why, the kind of paper, and every value with its "how sure" number and its marks.`);
say(`**Result: ${changed.length === 0 ? `all ${repeated.length} gave the same answer three times.` : `${changed.length} of ${repeated.length} changed between reads: ${changed.map(r => r.id).join('; ')}.`}**`);
say(part('repeat'));

// ----------------------------------------------------------------------------------------------------------------
say('## 10. Read time');
const readMs = results.filter(r => !r.refused).map(r => r.ms), refusedMs = results.filter(r => r.refused).map(r => r.ms);
const slow = [...results].sort((a, b) => b.ms - a.ms).slice(0, 3);
say(table(['', 'Readings', 'Middle (median)', 'Slowest'],
  [['Pictures that were read', readMs.length, `${(median(readMs) / 1000).toFixed(1)} s`, `${(Math.max(...readMs) / 1000).toFixed(1)} s`],
    ['Pictures that were refused', refusedMs.length, `${(median(refusedMs) / 1000).toFixed(2)} s`, `${(Math.max(...refusedMs) / 1000).toFixed(1)} s`]]));
say(`The three slowest: ${slow.map(r => `${r.id} ${(r.ms / 1000).toFixed(1)} s`).join(', ')}.`);
say(part('time'));

say('## 11. What the reader cannot handle');
say(part('cannot'));
say('## 12. Limits of this proof');
say(part('limits'));
say('## 13. How to run it again');
say(part('rerun'));
say(`Seed ${truth.seed}. ${pictureCount} pictures, ${results.length} readings.`);

const text = out.join('\n').replace(/\n{3,}/g, '\n\n');
if (text.includes(String.fromCharCode(8212))) throw new Error('an em dash got into the report');
fs.writeFileSync(path.join(__dirname, '..', '..', 'docs', 'PHOTO-PROOF.md'), text);
console.log(`docs/PHOTO-PROOF.md written: ${unmarked.length} wrong and unmarked, of ${results.length} readings`);
