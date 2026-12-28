// SPDX-License-Identifier: AGPL-3.0-only
// A picture of a paper (js/math/docs/photocheck.js, photoread.js, docsums.js): every picture check on made-up dots,
// every number check on made-up papers, private numbers gone before a row or a crop can show them, and nothing in
// the plan before the person says Yes. The papers are the invented ones of docs.fixtures.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gray, checkPicture, whyNot, paperBox, forReading, spoiled, tilt, REFUSE } from '../js/math/docs/photocheck.js';
import { numberChecks, sumsOf, inOrder } from '../js/math/docs/docsums.js';
import { linesFrom, valuesFrom, paperOf, looksRead, sureness, inTurn, confirmRows } from '../js/math/docs/photoread.js';
import { readDoc, scrub, FIELDS } from '../js/math/docs/docread.js';
import { typedAmount } from '../js/math/docs/docpaper.js';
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
  assert.equal(checkPicture(each(sheet(), v => v * 0.15)), 'dark');
  // A dim or a soft picture is tried. When the reading finds no words on it, the reason is named after the fact.
  const dim = each(sheet(), v => v * 0.3),
    soft = blurred(sheet(), 1);
  assert.deepEqual([checkPicture(dim), whyNot(dim)], [null, 'dark']);
  assert.deepEqual([checkPicture(soft), whyNot(soft)], [null, 'blurry']);
  assert.equal(checkPicture(blurred(sheet())), 'blurry', 'nothing at all is in focus: not tried');
  assert.equal(whyNot(sheet()), 'notdoc', 'bright and sharp, and still no words: not a paper');
  assert.equal(checkPicture(sheet({ to: W })), 'cut', 'the print runs off the right side');
  // A bright spot on paper that is not white itself: the flash.
  const spot = each(sheet({ paper: 205 }), (v, x, y) => (Math.hypot(x - 500, y - 300) < 150 ? 255 : v));
  assert.equal(checkPicture(spot), 'glare');
  assert.equal(checkPicture(each(sheet(), () => 250)), 'glare', 'all light, nothing to see');
  // A bright patch with no print around it (a drawing, a wall) is not a paper in bad light.
  const bare = each(sheet(), (v, x, y) => (x > 300 && x < 500 && y > 200 && y < 500 ? 255 : 150));
  assert.equal(checkPicture(bare), 'notdoc');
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
    for (const l of lines.filter(x => x.hid)) {
      assert.ok(l.secret.length, 'a marked line says where its private words are');
      assert.ok(!l.words.some(w => /\d.*\d/.test(w.t) && !/[/.,%]/.test(w.t)), 'and keeps none of them');
    }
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
  assert.deepEqual([ss.sure, ss.mark, ss.check], [55, 'faint', ['This one was hard to read on the picture.']]);
  assert.deepEqual([net.sure, net.mark, net.check], [93, 'clear', []]);
  assert.deepEqual(net.box, { x0: 40, y0: 610, x1: 228, y1: 630, from: 132 }, 'from the name to the value');
  const { top, rest } = inTurn(rows);
  // The year so far and how often are in no sum: one misread digit would not show, so they are never clear.
  assert.deepEqual(top.map(r => r.k).sort(), ['every', 'ss', 'ytd_gross']);
  assert.equal(rest.length, rows.length - 3);
  // A value that breaks a number check is on top too, with the reason.
  const off = swap(F.STUB_A, 'Net Pay 1,742.04', 'Net Pay 1,942.04'),
    marked = inTurn(valuesFrom(linesFrom(wordsOf(off)), 'stub'));
  assert.ok(marked.top.some(r => r.k === 'net' && /take-home/.test(r.check[0])));
  assert.deepEqual(marked.rest, [], 'nothing of a paper that does not add up is clear');
});

// ---- A: the wrong paper on a card ----
test('A. a paper of another card gives no values, and an unsure paper gives only rows to check', () => {
  for (const [doc, card, is] of [
    [F.CARD, ['bank'], 'card'],
    [F.W2, ['bank'], 'w2'],
    [F.STUB_A, ['bank'], 'stub'],
    [F.STUB_A, ['card'], 'stub'],
    [F.BANK, ['card'], 'bank'],
  ])
    assert.deepEqual(paperOf(doc, card), { kind: is, other: true }, `${is} on the ${card[0]} card`);
  assert.deepEqual(paperOf(F.CARD, ['bank', 'card']), { kind: 'card', unsure: false }, 'the card that takes both');
  assert.deepEqual(paperOf(F.STUB_A, ['stub']), { kind: 'stub', unsure: false });
  // A stub whose words were read badly: a 401(k) line alone must not send it away as another paper.
  const poor = ['EMP NO: 20318', '401K Retirement 276.00 6,348.00', 'Fed Withholding 300.00 6,900.00'],
    paper = paperOf(poor, ['stub']);
  assert.deepEqual(paper, { kind: 'stub', unsure: true });
  const rows = valuesFrom(linesFrom(wordsOf(poor)), paper.kind, paper.unsure);
  assert.ok(rows.length >= 2 && rows.every(r => r.check.includes('We are not sure what kind of paper this is.')));
  assert.ok(rows.every(r => r.mark === 'faint'));
});

// ---- B: a number taken from the wrong place ----
test('B. a number cut at its comma is not offered, and a number with nothing to confirm it is one to check', () => {
  // 4,012.40 read as two pieces: "4,0" and "12.40", all but touching.
  const cut = wordsOf([
      'Beginning balance 1,512.40',
      'Withdrawals and other subtractions 4,0 12.40',
      'Ending balance 1,800.00',
    ]),
    piece = cut.find(w => w.text === '12.40');
  piece.bbox.x0 -= 6;
  assert.equal(
    valuesFrom(linesFrom(cut), 'bank').find(r => r.k === 'bank_out'),
    undefined
  );
  // The same with a space after the comma: 105, 800.00.
  const spaced = valuesFrom(linesFrom(wordsOf(['Gross Pay 105, 800.00'])), 'stub');
  assert.equal(
    spaced.find(r => r.k === 'gross'),
    undefined
  );
  // The total line of a stub prints the hours first: gross pay is the second amount, the year so far the third.
  const page1 = [
      'EARNINGS RATE HOURS THIS PERIOD YTD',
      'Regular 57.50 80.00 4,600.00 105,800.00',
      'Total Gross 80.00 4,600.00 105,800.00',
    ],
    got = Object.fromEntries(readDoc(page1, 'stub').map(x => [x.k, x.v]));
  assert.deepEqual(got, { gross: 4600, ytd_gross: 105800 });
  // One page of two: gross pay alone has no sum around it. It is never offered as clear.
  const alone = valuesFrom(linesFrom(wordsOf(page1)), 'stub');
  assert.ok(
    alone.length === 2 && alone.every(r => r.check.includes('Nothing else on the picture confirms this number.'))
  );
  // Gross pay below a deduction, or below the take-home pay.
  const low = [
      { k: 'gross', v: 80 },
      { k: 'federal', v: 300 },
      { k: 'net', v: 3300 },
    ],
    broke = numberChecks('stub', low);
  assert.ok(broke.gross.includes('Gross pay is below another line of this paycheck.') && broke.federal && broke.net);
  // A deposits line that was not read: the bank sum cannot be tested, so its rows are marked.
  const noIn = valuesFrom(linesFrom(wordsOf(F.BANK.filter(l => !/deposits/i.test(l)))), 'bank');
  for (const k of ['bank_begin', 'bank_out', 'bank_end']) assert.ok(noIn.find(r => r.k === k).check.length, k);
  assert.deepEqual(
    valuesFrom(linesFrom(wordsOf(F.BANK)), 'bank').filter(r => r.kind === 'money' && r.check.length),
    []
  );
});

// ---- C: glare and pen over a digit ----
// A strip of a picture as forReading gives it: white paper, and print as dark bars. c: how coloured each dot is.
function strip(ink = 20) {
  const w = 200,
    h = 20,
    lit = new Uint8ClampedArray(w * h).fill(255),
    c = new Uint8Array(w * h);
  for (let x = 10; x < 190; x += 6) for (let y = 4; y < 16; y++) lit[y * w + x] = lit[y * w + x + 1] = ink;
  return { lit, c, w, h };
}
const whole = { x0: 0, y0: 0, x1: 199, y1: 19 };

test('C. pen marks and washed-out print are seen where a value was read', () => {
  assert.equal(spoiled(strip(), whole), null, 'clean print');
  const pen = strip();
  for (let x = 100; x < 112; x++) Object.assign(pen, (pen.lit[10 * pen.w + x] = 90), (pen.c[10 * pen.w + x] = 80));
  assert.equal(spoiled(pen, whole), 'pen', 'a stroke of another colour');
  assert.equal(spoiled(strip(160), whole), 'washed', 'print that light has made faint');
  const half = strip();
  for (let x = 100; x < 190; x++)
    for (let y = 4; y < 16; y++) if (half.lit[y * half.w + x] < 255) half.lit[y * half.w + x] = 170;
  assert.equal(spoiled(half, whole), 'washed', 'half of the line is faint');
  // A row read from an unclean place is one to check, however sure the reading was.
  const words = wordsOf(F.STUB_A),
    img = { ...strip(160), w: 2000, h: 2000, lit: new Uint8ClampedArray(4e6).fill(160), c: new Uint8Array(4e6) },
    rows = valuesFrom(linesFrom(words, 0, img), 'stub');
  assert.ok(rows.filter(r => r.box).every(r => r.check.includes('Part of this line is hard to see on the picture.')));
  assert.ok(
    valuesFrom(linesFrom(words, 0, { ...img, dim: true }), 'stub').every(r =>
      r.check.includes('The picture is dark or soft here.')
    )
  );
});

test('C. a sum that does not close marks every row in it, and a sum that cannot be tested marks them too', () => {
  // Federal tax 300 read as 380: gross minus what comes out is no longer the take-home pay.
  const off = swap(F.STUB_A, /Federal Income Tax \S+/, 'Federal Income Tax 380.00'),
    rows = valuesFrom(linesFrom(wordsOf(off)), 'stub'),
    money = rows.filter(r => r.kind === 'money' || typeof r.v === 'number');
  assert.ok(money.length >= 8 && money.every(r => r.check.length), 'every number of the stub is one to check');
  // The take-home pay was not read (glare on it): no deduction can be confirmed.
  const noNet = valuesFrom(linesFrom(wordsOf(F.STUB_A.filter(l => !/net pay/i.test(l)))), 'stub');
  assert.ok(
    noNet
      .filter(r => typeof r.v === 'number')
      .every(r => r.check.includes('Nothing else on the picture confirms this number.'))
  );
  // A paper that adds up: its numbers are held by the sum, and none is marked.
  const { broke, held } = sumsOf('stub', readDoc(F.STUB_A, 'stub'), F.STUB_A);
  assert.deepEqual(broke, {});
  assert.ok(['gross', 'net', 'federal', 'ss', 'medicare'].every(k => held.includes(k)) && !held.includes('ytd_gross'));
  assert.deepEqual(sumsOf('w2', readDoc(F.W2, 'w2')).held.sort(), ['w2_3', 'w2_4', 'w2_5', 'w2_6']);
});

test('a sum that closes within a dollar but not to the cent confirms nothing', () => {
  // State tax printed 98.40, read as 98.48 under a pen stroke: 8 cents off. Not broken (a dollar is allowed), not clear.
  const off = swap(F.STUB_A, 'State Income Tax 98.40', 'State Income Tax 98.48'),
    found = readDoc(off, 'stub'),
    { broke, soft, held } = sumsOf('stub', found, off),
    rows = valuesFrom(linesFrom(wordsOf(off)), 'stub');
  assert.deepEqual([broke, held], [{}, []], 'the call pad says nothing, and no value is held');
  assert.deepEqual(soft.state, ['These add up to within a few cents, not exactly.']);
  assert.ok(rows.length >= 8 && rows.every(r => r.mark === 'faint'), 'every row is one to check');
  assert.ok(
    rows.find(r => r.k === 'state').check.includes(soft.state[0]) && rows.find(r => r.k === 'net').check.length
  );
  // The same for a statement and for the boxes of a W-2.
  const bank = sumsOf(
    'bank',
    [
      ['bank_begin', 100],
      ['bank_in', 50],
      ['bank_out', 30],
      ['bank_end', 120.3],
    ].map(([k, v]) => ({ k, v }))
  );
  assert.deepEqual([bank.broke, bank.held, Object.keys(bank.soft).length], [{}, [], 4]);
  const w2 = sumsOf(
    'w2',
    [
      ['w2_3', 55000],
      ['w2_4', 3410.4],
      ['w2_5', 55000],
      ['w2_6', 797.5],
    ].map(([k, v]) => ({ k, v }))
  );
  assert.deepEqual(
    [w2.held, Object.keys(w2.soft)],
    [
      ['w2_5', 'w2_6'],
      ['w2_3', 'w2_4'],
    ]
  );
  // A value in no sum is never clear, whatever the paper: box 1 of a W-2, the lines of a card statement.
  for (const [doc, kind] of [
    [F.W2, 'w2'],
    [F.CARD, 'card'],
    [F.LOAN, 'loan'],
    [F.INVEST, 'invest'],
  ]) {
    const { held: in_ } = sumsOf(kind, readDoc(doc, kind), doc);
    for (const r of valuesFrom(linesFrom(wordsOf(doc)), kind))
      assert.equal(r.mark === 'clear', in_.includes(r.k), `${kind} ${r.k}`);
  }
});

test('the rules of a table are taken out before the reading, and a dim picture is made light', () => {
  const img = sheet({ paper: 120 });
  for (let x = 30; x < 700; x++) img.g[200 * img.w + x] = img.g[201 * img.w + x] = 30; // a rule across the page
  for (let y = 30; y < 500; y++) img.g[y * img.w + 300] = 30; // and one down it
  const lit = forReading(img);
  assert.ok(lit[200 * img.w + 400] > 240 && lit[400 * img.w + 300] > 240, 'both rules are paper now');
  assert.ok(lit[45 * img.w + 44] < 40, 'the print stays');
  assert.ok(lit[20 * img.w + 20] > 240, 'paper that was grey is white');
});

test('a paper that is far away is found in the picture', () => {
  const far = each(sheet(), (v, x, y) => (x < 250 || x > 550 || y < 150 || y > 450 ? 70 : v)),
    box = paperBox(far);
  assert.ok(
    Math.abs(box.x0 - 250) <= 2 &&
      Math.abs(box.x1 - 550) <= 2 &&
      Math.abs(box.y0 - 150) <= 2 &&
      Math.abs(box.y1 - 450) <= 2
  );
  const full = paperBox(sheet());
  assert.deepEqual([full.x0, full.y0, full.x1, full.y1], [0, 0, W - 1, H - 1]);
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

test('1. a line with a card number in groups, or one that names an account, gives no crop', () => {
  // The engine put three of the four groups on the line above, as it did on a real picture.
  const card = ['Northfield Card Services 7634 0691 0468', 'Account number: 5412', 'New balance 7,400.00'],
    lines = linesFrom(wordsOf(card)),
    rows = valuesFrom(lines, 'card');
  assert.deepEqual(
    lines.map(l => l.hid),
    [true, true, false]
  );
  assert.ok(!JSON.stringify(lines).includes('7634 0691'), 'the groups are not kept as text');
  assert.deepEqual([rows.find(r => r.k === 'card_acct').v, rows.find(r => r.k === 'card_acct').box], ['0468', null]);
  assert.ok(rows.find(r => r.k === 'card_acct').check.length && rows.find(r => r.k === 'card_bal').box);
  for (const text of [
    '5412 7534 9921 0468',
    '5412-7534-9921-0468',
    '3782 822463 10005',
    'Routing 021000021',
    'Acct no 12345',
  ])
    assert.equal(valuesFrom(linesFrom(wordsOf([`Card ${text}`, 'New balance 7,400.00'])), 'card')[0].box, null, text);
  assert.equal(scrub('Card 3782 822463 10005'), 'Card ****0005');
  assert.equal(scrub('Paid 2,500.00 1,200.00 on 11/20/2026'), 'Paid 2,500.00 1,200.00 on 11/20/2026');
  // A line at the height of a hidden one is hidden too: its crop would show the number beside it.
  const words = wordsOf(['Account number: 5412 7534 9921 0468', 'New balance 7,400.00']);
  for (const w of words.filter(x => /New|balance|7,400/.test(x.text)))
    Object.assign(w.bbox, { y0: words[0].bbox.y0 + 4, y1: words[0].bbox.y1 + 6 });
  assert.ok(linesFrom(words).every(l => l.hid));
  // The crop of a value starts at its own name, not at a name from another column.
  const [bal] = valuesFrom(linesFrom(wordsOf(['Previous balance 7,512.18 New balance 7,400.00'])), 'card');
  assert.ok(bal.v === 7400 && bal.box.x0 > 200 && bal.box.x0 < bal.box.from);
});

test('2. what a person types over a value is an amount, to the cent, or it is not taken', () => {
  for (const no of ['abc', '-50', '', ' ', '12abc', '\u0661\u0662\u0663', '1.2.3', '$'])
    assert.equal(typedAmount(no), null, no);
  assert.deepEqual(
    ['350', '$350', '1,234.56', '3 5 0', '350.999', '0', '12.'].map(typedAmount),
    [350, 350, 1234.56, 350, 351, 0, 12]
  );
});

test('10. two papers picked as the pages of one are said, and every row is one to check', () => {
  const pages = (a, b) => [...linesFrom(wordsOf(a), 0), ...linesFrom(wordsOf(b), 1)],
    other = F.STUB_A.map(l => l.replace('2,500.00', '2,600.00').replace('1,742.04', '1,842.04')),
    two = valuesFrom(pages(F.STUB_A, other), 'stub');
  assert.ok(two.length >= 8 && two.every(r => r.check.includes('These pages do not look like one paper.')));
  assert.ok(
    valuesFrom(pages(F.STUB_A, F.W2), 'stub').every(r => r.mark === 'faint'),
    'a page of another kind'
  );
  // The two pages of one stub, in either order: the same values and the same marks.
  const top = F.STUB_A.slice(0, 6),
    foot = F.STUB_A.slice(6),
    key = rows => rows.map(r => `${r.k} ${r.v} ${r.mark}`).sort();
  assert.deepEqual(key(valuesFrom(pages(top, foot), 'stub')), key(valuesFrom(pages(foot, top), 'stub')));
  assert.ok(valuesFrom(pages(top, foot), 'stub').some(r => r.mark === 'clear'));
  // A row is done while the plan holds it: after Undo it waits again.
  const rows = [
    { k: 'net', check: [], done: true },
    { k: 'gross', check: [], done: true },
  ];
  assert.deepEqual(
    inTurn(rows, { docs: { values: { net: { v: 1 } } } }).rest.map(r => r.k),
    ['gross']
  );
});

test('a crop never reaches a private word, and a line is hidden only where one is', () => {
  // The Social Security number and how often the pay comes, printed on one line: the crop is the part beside the number.
  const stub = [
      'Social Security number: 523-45-6789 Pay frequency: Every two weeks',
      'Gross pay 3,080.00',
      'Net pay 2,150.00',
    ],
    lines = linesFrom(wordsOf(stub)),
    [ssn] = lines[0].secret,
    every = valuesFrom(lines, 'stub').find(r => r.k === 'every');
  assert.ok(every.box && every.box.x0 > ssn.x1, 'the crop starts after the number');
  assert.ok(!JSON.stringify(lines).includes('6789'));
  // A line named as private whose digits could not be read is private as a whole.
  const [bad] = linesFrom(wordsOf(['Account number: SAIZ TSEA', 'x']));
  assert.deepEqual([bad.hid, bad.words, bad.secret.length], [true, [], 1]);
  // A word read much too tall (a fold in the paper) does not make the line reach into the one under it.
  const words = wordsOf(['Dana Whitlock Everyday Checking', 'New balance 7,400.00']),
    tall = words.find(w => w.text === 'Everyday');
  tall.bbox.y1 += 40;
  assert.ok(linesFrom(words)[0].y1 < tall.bbox.y1 - 30);
  // A crop that would come within reach of a private word of the next line is not made.
  const near = wordsOf(['Everyday Checking statement', 'Account number: 4400 1234 9876']);
  for (const w of near.slice(3)) Object.assign(w.bbox, { y0: near[0].bbox.y1 + 2, y1: near[0].bbox.y1 + 22 });
  assert.equal(valuesFrom(linesFrom(near), 'bank').find(r => r.k === 'bank_kind').box, null);
  // The same when the line under it was read too poorly to know what it holds.
  const poor = wordsOf(['Everyday Checking statement', 'Aceount numbor: 44OO'], t =>
    /Aceount|numbor|44OO/.test(t) ? 20 : 95
  );
  for (const w of poor.slice(3)) Object.assign(w.bbox, { y0: poor[0].bbox.y1 + 2, y1: poor[0].bbox.y1 + 22 });
  assert.equal(valuesFrom(linesFrom(poor), 'bank').find(r => r.k === 'bank_kind').box, null);
  assert.deepEqual(['.5', '0.5', '.', ''].map(typedAmount), [0.5, 0.5, null, null]);
});
