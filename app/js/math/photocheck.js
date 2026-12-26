// SPDX-License-Identifier: AGPL-3.0-only
// A picture of a paper, checked before it is read. Everything here works on plain numbers: the picture as shades of
// grey, one number (0 black to 255 white) for each dot. No page, no canvas, no file.
//   gray          the dots of a canvas (4 numbers each) as shades of grey
//   checkPicture  null when the picture can be read, else why not: one of the keys of REFUSE
//   tilt          how many degrees the lines of print lean, so the screen can turn the picture straight
// Pure.

// Why a picture is not read: one plain reason and one tip for each.
export const REFUSE = {
  small: { why: 'This picture is too small to read.', tip: 'Move closer, so the paper fills the screen.' },
  dark: { why: 'This picture is too dark to read.', tip: 'Try near a window, or turn on a light.' },
  glare: { why: 'Light washes out part of this picture.', tip: 'Tilt the paper a little, or turn off the flash.' },
  blurry: { why: 'This picture is too blurry to read.', tip: 'Hold still, and tap the paper on the screen first.' },
  cut: { why: 'Part of the paper is cut off at the edge.', tip: 'Move back until all four corners show.' },
  notdoc: { why: 'We do not see a paper with numbers here.', tip: 'Lay the paper flat and fill the screen with it.' },
};
const MIN_SIDE = 420, // dots on the short side: under this the print is too small
  DARK = 110, // the bright parts of a paper are brighter than this
  FLAT = 45, // the print and the paper differ by more than this
  HOT = 250, // a dot this bright shows nothing
  SHARP = 0.42, // how crisp the edges of the print are (found by trying sharp and blurred pictures)
  EDGE = 40; // a step in brightness this big is the edge of a letter

/** The dots of a canvas (three colors and see-through for each) as shades of grey: { g, w, h }. */
export function gray(rgba, w, h) {
  const g = new Uint8Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = (rgba[i * 4] * 77 + rgba[i * 4 + 1] * 150 + rgba[i * 4 + 2] * 29) >> 8;
  return { g, w, h };
}

// The shade that this share of the dots is darker than (0.5: the middle shade).
function shadeAt(g, share) {
  const count = new Uint32Array(256);
  for (let i = 0; i < g.length; i++) count[g[i]]++;
  for (let v = 0, n = 0; v < 256; v++) if ((n += count[v]) >= g.length * share) return v;
  return 255;
}

// How crisp the edges are: at each edge, how fast the step itself changes, against how big the step is. A sharp
// letter gives about 1, a blurred one much less. Also the share of the dots that are an edge.
function edges({ g, w, h }) {
  let steps = 0,
    bends = 0,
    n = 0;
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

// Print that runs off one side: along a thin strip at that side, the shade flips between print and paper many
// times (twice for each line of print that reaches the side). A desk around the paper is one dark band, and an
// empty margin is one light band: neither flips.
function runsOff({ g, w, h }, ink) {
  const deep = Math.max(3, Math.round(Math.min(w, h) * 0.012)),
    flips = (len, at) => {
      let n = 0,
        dark = 0,
        was = false;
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

/** Can this picture be read? null for yes, else a key of REFUSE. The first trouble found is the one named. */
export function checkPicture(img) {
  if (Math.min(img.w, img.h) < MIN_SIDE) return 'small';
  const low = shadeAt(img.g, 0.002), // print covers little of a paper: the darkest dots are the print
    mid = shadeAt(img.g, 0.5),
    high = shadeAt(img.g, 0.9);
  if (high < DARK) return 'dark';
  if (high - low < FLAT) return mid > 200 ? 'glare' : 'notdoc';
  // A bright spot: a part of the picture is pure white while the paper around it is not.
  let hot = 0;
  for (let i = 0; i < img.g.length; i++) if (img.g[i] >= HOT) hot++;
  if (mid < 232 && hot / img.g.length > 0.05 && hot / img.g.length < 0.5) return 'glare';
  const e = edges(img);
  // Light and dark parts but hardly an edge between them: nothing is in focus.
  if (e.share < 0.002 || e.crisp < SHARP) return 'blurry';
  return runsOff(img, (low + high) / 2) ? 'cut' : null;
}

// How many degrees the lines of print lean from level: 0 for a straight picture, about 90 for one on its side.
// Each dot on the edge of a letter is counted on the row it would fall on if the picture were turned by an angle.
// At the right angle the dots pile up on the rows of print and leave the gaps between them empty.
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
    let lo = size,
      hi = 0,
      sum = 0;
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
  let best = 0,
    top = pile(0) * 1.03; // a straight picture stays as it is unless an angle is clearly better
  for (const around of [0, 90])
    for (let d = -15; d <= 15; d += 0.5) if (pile(around + d) > top) [best, top] = [around + d, pile(around + d)];
  return Math.abs(best) < 0.75 ? 0 : best;
}
