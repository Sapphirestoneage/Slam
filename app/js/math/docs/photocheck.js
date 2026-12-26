// SPDX-License-Identifier: AGPL-3.0-only
// A picture of a paper, checked before it is read. All of it works on plain numbers: the picture as shades of grey, one number (0 black
// to 255 white) for each dot, and how coloured each dot is. No page, no canvas, no file. Pure.

// Why a picture is not read: one plain reason and one tip for each.
export const REFUSE = {
  small: { why: 'This picture is too small to read.', tip: 'Move closer, so the paper fills the screen.' },
  dark: { why: 'This picture is too dark to read.', tip: 'Try near a window, or turn on a light.' },
  glare: { why: 'Light washes out part of this picture.', tip: 'Tilt the paper a little, or turn off the flash.' },
  blurry: { why: 'This picture is too blurry to read.', tip: 'Hold still, and tap the paper on the screen first.' },
  cut: { why: 'Part of the paper is cut off at the edge.', tip: 'Move back until all four corners show.' },
  notdoc: { why: 'We do not see a paper with numbers here.', tip: 'Lay the paper flat and fill the screen with it.' },
  none: {
    why: 'We could not find the numbers on this picture.',
    tip: 'Move closer and hold still, so the print is sharp.',
  },
  file: { why: 'One file could not be opened as a picture.', tip: 'Pick it again, or take a new photo of that page.' },
  broke: { why: 'We could not read this picture.', tip: 'Try once more, or use the taps. What you confirmed is kept.' },
};
const MIN_SIDE = 420, // dots on the short side: under this the print is too small
  DARK = 110, // the bright parts of a paper are brighter than this
  FLAT = 45, // the print and the paper differ by more than this
  HOT = 250, // a dot this bright shows nothing
  SHARP = 0.42, // how crisp the edges of the print are (found by trying sharp and blurred pictures)
  EDGE = 40; // a step in brightness this big is the edge of a letter

/** The dots of a canvas (three colours and see-through for each) as { g: shades of grey, c: how coloured, w, h }. */
export function gray(rgba, w, h) {
  const g = new Uint8Array(w * h),
    c = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) {
    g[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
    c[i] = Math.max(rgba[j], rgba[j + 1], rgba[j + 2]) - Math.min(rgba[j], rgba[j + 1], rgba[j + 2]);
  }
  return { g, c, w, h };
}

// The shade that this share of the dots is darker than (0.5: the middle shade).
function shadeAt(g, share) {
  const count = new Uint32Array(256);
  for (let i = 0; i < g.length; i++) count[g[i]]++;
  for (let v = 0, n = 0; v < 256; v++) if ((n += count[v]) >= g.length * share) return v;
  return 255;
}

// How crisp the edges are (a sharp letter gives about 1, a blurred one much less), and the share of the dots that are an edge.
function edges({ g, w, h }) {
  let [steps, bends, n] = [0, 0, 0];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x,
        step = Math.abs(g[i + 1] - g[i - 1]) + Math.abs(g[i + w] - g[i - w]);
      if (step < EDGE) continue;
      steps += step;
      bends += Math.abs(g[i + 1] + g[i - 1] + g[i + w] + g[i - w] - 4 * g[i]);
      n++;
    }
  return { crisp: steps ? bends / steps : 0, share: n / (w * h) };
}

// Print that runs off one side: along a thin strip there, the shade flips between print and paper many times. A desk or a margin: once.
function runsOff({ g, w, h }, ink) {
  const deep = Math.max(3, Math.round(Math.min(w, h) * 0.012)),
    flips = (len, at) => {
      let [n, dark, was] = [0, 0, false];
      for (let i = 0; i < len; i++) {
        let is = false;
        for (let d = 1; d <= deep && !is; d++) is = at(i, d) < ink;
        if (is !== was) n++;
        if (is) dark++;
        was = is;
      }
      return n >= 12 && dark / len < 0.5;
    };
  return (
    flips(w, (x, d) => g[d * w + x]) ||
    flips(w, (x, d) => g[(h - 1 - d) * w + x]) ||
    flips(h, (y, d) => g[y * w + d]) ||
    flips(h, (y, d) => g[y * w + w - 1 - d])
  );
}

// The shades of the print and of the paper: the darkest dots, and the light ones (a paper far away is a small part).
const inkAndPaper = g => ({ low: shadeAt(g, 0.002), high: shadeAt(g, 0.97) });

/** Where the paper is: the rows and columns where many dots are as light as paper. { x0, y0, x1, y1 } in dots. */
export function paperBox({ g, w, h }) {
  const { low, high } = inkAndPaper(g),
    rows = new Uint32Array(h),
    cols = new Uint32Array(w),
    ends = n => [n.findIndex(v => v >= Math.max(...n) / 2), n.findLastIndex(v => v >= Math.max(...n) / 2)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y * w + x] > (low + high) / 2) (rows[y]++, cols[x]++);
  const [[x0, x1], [y0, y1]] = [ends(cols), ends(rows)];
  return { x0, y0, x1, y1 };
}

/** Can this picture be tried? null for yes, else a key of REFUSE. The first trouble found is the one named. */
export function checkPicture(img) {
  if (Math.min(img.w, img.h) < MIN_SIDE) return 'small';
  const { low, high } = inkAndPaper(img.g),
    mid = shadeAt(img.g, 0.5);
  if (high < DARK / 2) return 'dark';
  if (high - low < FLAT) return mid > 200 ? 'glare' : high < DARK ? 'dark' : 'notdoc';
  // A bright spot: pure white on a paper that is not. With hardly an edge of a letter anywhere it is a drawing, not a paper.
  let hot = 0;
  for (let i = 0; i < img.g.length; i++) if (img.g[i] >= HOT) hot++;
  if (mid < 232 && hot / img.g.length > 0.05 && hot / img.g.length < 0.5)
    return edges(img).share < 0.01 ? 'notdoc' : 'glare';
  // Hardly an edge anywhere: nothing is in focus. (A softer picture is tried, and whyNot names the reason when it cannot be read.)
  if (edges(img).share < 0.002) return 'blurry';
  return runsOff(img, (low + high) / 2) ? 'cut' : null;
}
/** The reading found no words on this picture. Why, most likely? A key of REFUSE. */
export const whyNot = img => (inkAndPaper(img.g).high < DARK ? 'dark' : edges(img).crisp < SHARP ? 'blurry' : 'notdoc');

/**
 * The shades for the reading. Each dot is set against the paper around it (the lightest dot of its small square), so
 * a shadow or a dim room does not hide the print: paper comes out white and print black. What is not paper (a desk)
 * comes out white too. Then every long straight line, a rule of a table, is made paper.
 */
export function forReading({ g, w, h }) {
  const { low, high } = inkAndPaper(g),
    across = Math.ceil(w / 16),
    paper = new Uint8Array(across * Math.ceil(h / 16)),
    square = i => ((i / w) >> 4) * across + ((i % w) >> 4);
  for (let i = 0; i < g.length; i++) if (g[i] > paper[square(i)]) paper[square(i)] = g[i];
  const lit = i => (paper[square(i)] < low + (high - low) * 0.4 ? 1 : (g[i] - low) / (paper[square(i)] - low)),
    was = Uint8ClampedArray.from(g, (_, i) => lit(i) * 255),
    out = was.slice(),
    long = Math.round(Math.max(w, h) * 0.04),
    // A run of dark dots longer than any letter is wide, along a row (side: one dot down) or a column (side: one across).
    wipe = (len, n, at, side) => {
      for (let j = 0; j < n; j++)
        for (let i = 0, from = -1; i <= len; i++) {
          const dark = i < len && was[at(i, j)] < 210;
          if (dark && from < 0) from = i;
          if (dark || from < 0) continue;
          if (i - from >= long)
            for (let k = from; k < i; k++) out[at(k, j)] = out[at(k, j) - side] = out[at(k, j) + side] = 255;
          from = -1;
        }
    };
  wipe(w, h, (x, y) => y * w + x, w);
  wipe(h, w, (y, x) => y * w + x, 1);
  return out;
}

/**
 * Is the picture unclean where a value was read (b: { x0, y0, x1, y1 } in dots)? lit: the shades of forReading, c: how
 * coloured each dot is. 'pen': ink of another colour is on it. 'washed': some of its print is much fainter than print
 * should be (glare, a fold, the shadow of a thumb). Else null.
 */
export function spoiled({ lit, c, w, h }, b) {
  let [pen, faint, dark] = [0, 0, 0];
  for (let x = Math.max(0, b.x0); x <= Math.min(w - 1, b.x1); x++) {
    let lo = 255;
    for (let y = Math.max(0, b.y0); y <= Math.min(h - 1, b.y1); y++) {
      if (c[y * w + x] > 20 && lit[y * w + x] < 200) pen++;
      lo = Math.min(lo, lit[y * w + x]);
    }
    if (lo < 128) dark++;
    else if (lo < 190) faint++;
  }
  return pen >= 3 ? 'pen' : faint > b.y1 - b.y0 && faint > dark / 2 ? 'washed' : null;
}

// How many degrees the lines of print lean from level (about 90 for a picture on its side). Each dot on the edge of a letter is counted
// on the row it would fall on if the picture were turned by an angle. At the right angle the dots pile up on the rows of print.
export function tilt({ g, w, h }) {
  const by = Math.ceil(Math.max(w, h) / 600), // a big picture is looked at every few dots: that is enough
    size = Math.ceil(Math.hypot(w, h) / by) * 2 + 2,
    rows = new Uint32Array(size),
    xs = [],
    ys = [];
  for (let y = by; y < h - by; y += by)
    for (let x = by; x < w - by; x += by) {
      const i = y * w + x;
      if (Math.abs(g[i + 1] - g[i - 1]) + Math.abs(g[i + w] - g[i - w]) >= EDGE) (xs.push(x / by), ys.push(y / by));
    }
  if (xs.length < 50) return 0;
  const pile = deg => {
    const sin = Math.sin((deg * Math.PI) / 180),
      cos = Math.cos((deg * Math.PI) / 180);
    let [lo, hi, sum] = [size, 0, 0];
    rows.fill(0);
    for (let i = 0; i < xs.length; i++) {
      const r = Math.round(ys[i] * cos - xs[i] * sin + size / 2);
      rows[r]++;
      lo = Math.min(lo, r);
      hi = Math.max(hi, r);
    }
    for (let r = lo; r <= hi; r++) sum += rows[r] * rows[r];
    return sum * (hi - lo + 1);
  };
  let [best, top] = [0, pile(0) * 1.03]; // a straight picture stays as it is unless an angle is clearly better
  for (const around of [0, 90])
    for (let d = -15; d <= 15; d += 0.5) if (pile(around + d) > top) [best, top] = [around + d, pile(around + d)];
  return Math.abs(best) < 0.75 ? 0 : best;
}
