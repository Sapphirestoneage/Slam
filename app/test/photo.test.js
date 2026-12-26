// SPDX-License-Identifier: AGPL-3.0-only
// A picture of a paper (js/math/photocheck.js, photoread.js, docsums.js): every picture check on made-up dots,
// every number check on made-up papers, private numbers gone before a row or a crop can show them, and nothing in
// the plan before the person says Yes. The papers are the invented ones of docs.fixtures.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gray, checkPicture, tilt, REFUSE } from '../js/math/photocheck.js';
import { numberChecks, inOrder } from '../js/math/docsums.js';
import { linesFrom, valuesFrom, looksRead, sureness, inTurn, confirmRows } from '../js/math/photoread.js';
import { readDoc, FIELDS } from '../js/math/docread.js';
import * as F from './docs.fixtures.js';

// ---- made-up pictures: a white sheet with rows of small dark bars where the print would be ----
const W = 800,
  H = 600;
function sheet({ w = W, h = H, paper = 255, to = w - 60 } = {}) {
  const g = new Uint8Array(w * h).fill(paper);
  for (let y = 40; y < h - 50; y += 30)
    for (let x = 40; x < to; x += 4) {
      if ((x * 7 + y * 3) % 44 < 8) continue; // the gaps between words
      for (let dy = 0; dy < 12; dy++) for (let dx = 0; dx < 2; dx++) g[(y + dy) * w + x + dx] = 20;
    }
  return { g, w, h };
}
const each = (img, fn) => ({ ...img, g: img.g.map((v, i) => fn(v, i % img.w, Math.floor(i / img.w))) });
// Every dot becomes the average of the dots around it, three times over: out of focus.
function blurred(img, r = 3) {
  let g = img.g;
  for (let pass = 0; pass < 3; pass++) {
    const out = new Uint8Array(g.length);
    for (let y = 0; y < img.h; y++)
      for (let x = 0; x < img.w; x++) {
        let sum = 0,
          n = 0;
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            const X = x + dx,
              Y = y + dy;
            if (X >= 0 && Y >= 0 && X < img.w && Y < img.h) ((sum += g[Y * img.w + X]), n++);
          }
        out[y * img.w + x] = sum / n;
      }
    g = out;
  }
  return { ...img, g };
}
// The same sheet turned by some degrees around its middle, on white.
function turned(img, deg) {
  const rad = (deg * Math.PI) / 180,
    side = Math.ceil(Math.hypot(img.w, img.h)),
    g = new Uint8Array(side * side).fill(255);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const dx = x - side / 2,
        dy = y - side / 2,
        sx = Math.round(dx * Math.cos(rad) + dy * Math.sin(rad) + img.w / 2),
        sy = Math.round(-dx * Math.sin(rad) + dy * Math.cos(rad) + img.h / 2);
      if (sx >= 0 && sy >= 0 && sx < img.w && sy < img.h) g[y * side + x] = img.g[sy * img.w + sx];
    }
  return { g, w: side, h: side };
}

test('a sharp, bright, whole picture of a paper is let through', () => {
  assert.equal(checkPicture(sheet()), null);
  assert.equal(checkPicture(sheet({ paper: 215 })), null, 'paper that is not pure white');
});

test('each picture that cannot be read is refused with its own reason and one tip', () => {
  assert.equal(checkPicture(sheet({ w: 300, h: 220 })), 'small');
  assert.equal(checkPicture(each(sheet(), v => v * 0.3)), 'dark');
  assert.equal(checkPicture(blurred(sheet())), 'blurry');
  assert.equal(checkPicture(sheet({ to: W })), 'cut', 'the print runs off the right side');
  // A bright spot on paper that is not white itself: the flash.
  const spot = each(sheet({ paper: 205 }), (v, x, y) => (Math.hypot(x - 500, y - 300) < 150 ? 255 : v));
  assert.equal(checkPicture(spot), 'glare');
  assert.equal(checkPicture(each(sheet(), () => 250)), 'glare', 'all light, nothing to see');
  assert.equal(checkPicture(each(sheet(), (v, x) => 120 + (x % 7))), 'notdoc', 'one flat shade');
  for (const k of ['small', 'dark', 'glare', 'blurry', 'cut', 'notdoc']) {
    assert.ok(REFUSE[k].why.endsWith('.') && REFUSE[k].tip.endsWith('.'), k);
    assert.ok(!/\b(bad|wrong|fail|error|invalid)\b/i.test(REFUSE[k].why + REFUSE[k].tip), `plain words: ${k}`);
  }
});

test('a desk around the paper is not print running off the side', () => {
  const desk = each(sheet({ paper: 230 }), (v, x, y) => (x < 20 || y < 20 || x > W - 20 || y > H - 20 ? 60 : v));
  assert.equal(checkPicture(desk), null);
});

test('the lean of a picture is found, so it can be turned straight', () => {
  assert.equal(tilt(sheet()), 0);
  assert.ok(Math.abs(tilt(turned(sheet(), 6)) - 6) <= 1, 'leaning 6 degrees');
  assert.ok(Math.abs(tilt(turned(sheet(), -4)) + 4) <= 1, 'leaning the other way');
  assert.ok(Math.abs(tilt(turned(sheet(), 90)) - 90) <= 1, 'on its side');
  assert.equal(tilt({ g: new Uint8Array(100 * 100).fill(255), w: 100, h: 100 }), 0, 'nothing to go by');
});

test('gray: the dots of a canvas as shades', () => {
  const img = gray(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255]), 2, 2);
  assert.deepEqual([...img.g], [255, 0, 76, 28]);
  // A big picture is looked at every few dots, and the lean comes out the same.
  const big = { g: new Uint8Array(1600 * 1200).fill(255), w: 1600, h: 1200 },
    small = turned(sheet(), 5);
  for (let y = 0; y < 1200; y++)
    for (let x = 0; x < 1600; x++) big.g[y * 1600 + x] = small.g[(y >> 1) * small.w + (x >> 1)] ?? 255;
  assert.ok(Math.abs(tilt(big) - 5) <= 1);
});

// ---- the number checks ----
const vals = (doc, kind) => readDoc(doc, kind);
const swap = (doc, from, to) => doc.map(l => l.replace(from, to));

test('papers that add up break no check', () => {
  for (const [doc, kind] of [
    [F.STUB_A, 'stub'],
    [F.STUB_B, 'stub'],
    [F.STUB_C, 'stub'],
    [F.W2, 'w2'],
    [F.RETURN, 'return'],
    [F.BANK, 'bank'],
    [F.CARD, 'card'],
    [F.LOAN, 'loan'],
  ])
    assert.deepEqual(numberChecks(kind, vals(doc, kind), doc), {}, `${kind}: ${doc[0]}`);
});

test('pay stub: gross minus everything that comes out is the take-home pay, within a dollar', () => {
  const off = swap(F.STUB_A, 'Net Pay 1,742.04', 'Net Pay 1,942.04'),
    broke = numberChecks('stub', vals(off, 'stub'), off);
  assert.match(broke.net[0], /\$1,742\.04.*\$1,942\.04/);
  assert.ok(broke.gross && broke.federal && broke.k401, 'every part of the sum is marked');
  assert.equal(broke.every, undefined, 'how often is not a part of it');
  const cent = swap(F.STUB_A, 'Net Pay 1,742.04', 'Net Pay 1,742.90');
  assert.deepEqual(numberChecks('stub', vals(cent, 'stub'), cent), {}, 'under a dollar apart is the same');
});

test('pay stub: the year so far is never below this paycheck', () => {
  const off = swap(F.STUB_A, 'Medicare 35.38 778.36', 'Medicare 35.38 7.36'),
    broke = numberChecks('stub', vals(off, 'stub'), off);
  assert.deepEqual(Object.keys(broke), ['medicare']);
  assert.match(broke.medicare[0], /year so far/);
  // Two columns side by side: the amount after a word belongs to another line, not to the year so far.
  assert.deepEqual(numberChecks('stub', vals(F.STUB_C, 'stub'), F.STUB_C), {});
  const said = [
    { k: 'gross', v: 2500 },
    { k: 'ytd_gross', v: 2000 },
  ];
  assert.deepEqual(Object.keys(numberChecks('stub', said)), ['gross', 'ytd_gross'], 'said aloud, with no lines');
});

test('pay stub: hours times rate is the pay on that line', () => {
  const off = swap(F.STUB_B, 'Regular 36.0577 86.67 3,125.00', 'Regular 36.0577 80.00 3,125.00'),
    broke = numberChecks('stub', vals(off, 'stub'), off);
  assert.deepEqual(Object.keys(broke), ['gross']);
  assert.match(broke.gross[0], /Hours times rate/);
  const plain = ['Regular 80.00 2,500.00 15,000.00', 'Gross Pay 2,500.00 15,000.00', 'Net Pay 2,500.00'];
  assert.deepEqual(numberChecks('stub', vals(plain, 'stub'), plain), {}, 'a line with no rate is left alone');
});

test('pay stub: Social Security sits near 6.2% and Medicare near 1.45% of taxable pay', () => {
  const stub = (ss, med) => [
    { k: 'gross', v: 2500 },
    { k: 'health', v: 100 },
    { k: 'ss', v: ss },
    { k: 'medicare', v: med },
  ];
  assert.deepEqual(numberChecks('stub', stub(148.8, 34.8)), {}, 'worked out on pay after health insurance');
  assert.deepEqual(numberChecks('stub', stub(155, 36.25)), {}, 'worked out on all of the pay');
  assert.deepEqual(Object.keys(numberChecks('stub', stub(515, 36.25))), ['ss', 'gross'], 'a digit read as another');
  assert.match(numberChecks('stub', stub(155, 3.62)).medicare[0], /1\.45%/);
  assert.deepEqual(numberChecks('stub', stub(0, 36.25)), {}, 'none taken out after the yearly top');
});

test('statement: the start plus money in minus money out is the end', () => {
  const off = swap(F.BANK, 'Ending Balance on 11/30/2026 $2,345.67', 'Ending Balance on 11/30/2026 $2,845.67'),
    broke = numberChecks('bank', vals(off, 'bank'), off);
  assert.deepEqual(Object.keys(broke).sort(), ['bank_begin', 'bank_end', 'bank_in', 'bank_out']);
  assert.match(broke.bank_end[0], /\$2,345\.67.*\$2,845\.67/);
  const card = [
    { k: 'card_bal', v: 64 },
    { k: 'card_min', v: 2131.77 },
  ];
  assert.deepEqual(Object.keys(numberChecks('card', card)), ['card_min', 'card_bal']);
  const loan = [
    { k: 'loan_pay', v: 455 },
    { k: 'loan_escrow', v: 2020.56 },
  ];
  assert.deepEqual(Object.keys(numberChecks('loan', loan)), ['loan_escrow', 'loan_pay']);
});

test('W-2 and tax return: the boxes that must agree, agree', () => {
  const w2 = (more = {}) =>
    Object.entries({ w2_1: 61750, w2_2: 5460, w2_3: 65000, w2_4: 4030, w2_5: 65000, w2_6: 942.5, ...more }).map(
      ([k, v]) => ({ k, v })
    );
  assert.deepEqual(numberChecks('w2', w2()), {});
  assert.deepEqual(Object.keys(numberChecks('w2', w2({ w2_4: 4080 }))), ['w2_3', 'w2_4'], 'box 4 is 6.2% of box 3');
  assert.deepEqual(Object.keys(numberChecks('w2', w2({ w2_6: 94.25 }))), ['w2_5', 'w2_6'], 'box 6 is 1.45% of box 5');
  assert.ok(numberChecks('w2', w2({ w2_3: 85000, w2_4: 5270 })).w2_5, 'box 3 is never more than box 5');
  assert.deepEqual(Object.keys(numberChecks('w2', w2({ w2_2: 61750 }))), ['w2_2', 'w2_1'], 'tax as big as the pay');
  const form = (more = {}) =>
    Object.entries({ f_11: 61750, f_12: 23625, f_15: 38125, ...more }).map(([k, v]) => ({ k, v }));
  assert.deepEqual(numberChecks('return', form()), {});
  assert.deepEqual(Object.keys(numberChecks('return', form({ f_15: 58125 }))), ['f_11', 'f_12', 'f_15']);
  assert.deepEqual(Object.keys(numberChecks('return', form({ f_34: 1309, f_37: 220 }))), ['f_34', 'f_37']);
});

test('"Read it to me" goes down a pay stub in the order it is printed', () => {
  const order = inOrder('stub').map(f => f.k);
  assert.deepEqual(order.slice(0, 4), ['every', 'gross', 'ytd_gross', 'federal']);
  assert.equal(order.at(-1), 'net');
  assert.deepEqual([...order].sort(), FIELDS.stub.map(f => f.k).sort(), 'every field of a stub, once');
  assert.ok(inOrder('bank').every(f => !f.quiet));
});

// ---- from the words on a picture to rows ----
// A printed line as the reading code gives it: one word for each run of letters, with its place and how sure.
const wordsOf = (doc, sure = () => 95) =>
  doc.flatMap((line, row) => {
    let x = 40;
    return line.split(' ').map(text => {
      const w = {
        text,
        confidence: sure(text, row),
        bbox: { x0: x, y0: 50 + row * 40, x1: x + text.length * 12, y1: 70 + row * 40 },
      };
      x = w.bbox.x1 + 10;
      return w;
    });
  });
const blank = () => ({ v: 1, a: {}, st: {}, debts: [], accounts: [], sources: [], done: {}, log: [], started: null });

test('words at the same height become the printed lines, top to bottom', () => {
  const mixed = wordsOf(F.STUB_A).reverse(),
    lines = linesFrom(mixed);
  assert.equal(lines.length, F.STUB_A.length);
  assert.equal(lines[4].text, 'Gross Pay 2,500.00 55,000.00');
  assert.deepEqual(
    lines[4].words.map(w => w.t),
    ['Gross', 'Pay', '2,500.00', '55,000.00']
  );
  assert.ok(looksRead(mixed) && !looksRead(wordsOf(['a b c'])) && !looksRead(wordsOf(F.STUB_A, () => 20)));
  assert.ok(sureness(mixed) > sureness(wordsOf(F.STUB_A, () => 40)));
});

test('a Social Security number is gone before a line, a row or a crop can show it', () => {
  for (const doc of [F.STUB_A, F.STUB_B, F.STUB_C, F.W2, F.RETURN, F.INVEST]) {
    const lines = linesFrom(wordsOf(doc)),
      all = JSON.stringify(lines);
    assert.ok(!/123-45-6789|123 45 6789|123456789|XXX-XX-6789/.test(all), `still there: ${doc[0]}`);
    assert.ok(
      lines.some(l => l.hid),
      `one line is marked: ${doc[0]}`
    );
    for (const l of lines.filter(x => x.hid)) assert.deepEqual(l.words, [], 'a marked line keeps no words');
  }
  // A value read from a line that held a private number has no place on the picture: its crop stays blank.
  const rows = valuesFrom(linesFrom(wordsOf(F.INVEST)), 'invest');
  assert.equal(rows.find(r => r.k === 'inv_acct').box, null);
  assert.ok(rows.find(r => r.k === 'inv_end').box, 'a line with no private number shows');
});

test('only the last 4 of an account number go on', () => {
  for (const [doc, kind, k, last] of [
    [F.BANK, 'bank', 'bank_acct', '1234'],
    [F.CARD, 'card', 'card_acct', '9921'],
    [F.LOAN, 'loan', 'loan_acct', '3477'],
  ]) {
    const lines = linesFrom(wordsOf(doc)),
      rows = valuesFrom(lines, kind);
    assert.ok(!/\d{8,}|\d{4} \d{4} \d{4}/.test(JSON.stringify([lines, rows])), `a long number is left: ${kind}`);
    assert.equal(rows.find(r => r.k === k).v, last);
    assert.equal(rows.find(r => r.k === k).box, null, 'no crop of the line with the whole number');
  }
});

test('every value keeps how clearly it was read, and a faint one is a "Check this one" row', () => {
  const faint = text => (text === '151.28' ? 55 : 93),
    rows = valuesFrom(linesFrom(wordsOf(F.STUB_A, faint)), 'stub'),
    ss = rows.find(r => r.k === 'ss'),
    net = rows.find(r => r.k === 'net');
  assert.deepEqual([ss.sure, ss.mark, ss.check.length], [55, 'faint', 1]);
  assert.deepEqual([net.sure, net.mark, net.check], [93, 'clear', []]);
  assert.deepEqual(net.box, { x0: 40, y0: 610, x1: 228, y1: 630, from: 132 }, 'from the name to the value');
  const { top, rest } = inTurn(rows);
  assert.deepEqual(
    top.map(r => r.k),
    ['ss']
  );
  assert.equal(rest.length, rows.length - 1);
  // A value that breaks a number check is on top too, with the reason.
  const off = swap(F.STUB_A, 'Net Pay 1,742.04', 'Net Pay 1,942.04'),
    marked = inTurn(valuesFrom(linesFrom(wordsOf(off)), 'stub'));
  assert.ok(marked.top.some(r => r.k === 'net' && /take-home/.test(r.check[0])));
  assert.deepEqual(
    marked.rest.map(r => r.k),
    ['every', 'ytd_gross']
  );
});

test('nothing is in the plan before Yes, and Yes writes that row only', () => {
  const p = blank(),
    rows = valuesFrom(linesFrom(wordsOf(F.STUB_A)), 'stub');
  assert.ok(rows.length >= 10);
  assert.deepEqual(p, blank(), 'reading a picture changes nothing');
  confirmRows(p, 'stub', rows, ['net']);
  rows.find(r => r.k === 'net').done = true;
  assert.deepEqual(Object.keys(p.docs.values), ['net']);
  assert.deepEqual([p.a.pay_amt, p.st.pay_amt, p.docs.values.net.sure], [1742.04, 'exact', true]);
  assert.equal(p.pay?.gross, undefined, 'gross pay waits for its own Yes');
  assert.equal(p.a.pay_every, undefined);
  // Change: the number the person typed goes in, as their own.
  Object.assign(
    rows.find(r => r.k === 'gross'),
    { v: 2600, typed: true }
  );
  confirmRows(p, 'stub', rows, ['gross']);
  assert.deepEqual([p.pay.gross, p.docs.values.gross.from, p.docs.values.gross.sure], [2600, 'you', true]);
  assert.deepEqual(Object.keys(p.docs.values).sort(), ['gross', 'net']);
});

test('a statement: the rows land on one new line of the list, each on its own Yes', () => {
  const p = blank(),
    rows = valuesFrom(linesFrom(wordsOf(F.CARD)), 'card'),
    yes = (k, to) => {
      const line = confirmRows(p, 'card', rows, [k], to);
      rows.find(r => r.k === k).done = true;
      return line;
    };
  assert.equal(inTurn(rows).top[0].k, 'card_acct', 'which card it is comes first');
  let to = yes('card_acct', 'new');
  assert.deepEqual(p.debts, [], 'the last 4 alone make no card');
  to = yes('card_bal', to);
  to = yes('card_apr', to);
  assert.equal(p.debts.length, 1);
  assert.deepEqual([p.debts[0].bal, p.debts[0].rate, p.debts[0].min], [2131.77, 0.2499, undefined]);
  assert.match(p.debts[0].name, /9921/);
  assert.deepEqual(Object.keys(p.docs.values).sort(), ['card_acct:9921', 'card_apr:9921', 'card_bal:9921']);
});
