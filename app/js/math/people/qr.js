// SPDX-License-Identifier: AGPL-3.0-only
// A QR code for a short text (a link), made here so no link is sent to another service to be drawn.
// Kept small on purpose: bytes only, the lowest level of repair (L), sizes 1 to 6 (up to 134 characters).
// qr(text) gives back the grid as rows of true (dark) and false, or null when the text is too long.

// For sizes 1 to 6: how many bytes of text and filler, how many repair bytes for each block, and how many blocks.
const SIZES = [
  { data: 19, repair: 7, blocks: 1 },
  { data: 34, repair: 10, blocks: 1 },
  { data: 55, repair: 15, blocks: 1 },
  { data: 80, repair: 20, blocks: 1 },
  { data: 108, repair: 26, blocks: 1 },
  { data: 136, repair: 18, blocks: 2 },
];

// The arithmetic the repair bytes use: numbers 0 to 255 where "times" is looked up in two tables.
const EXP = [],
  LOG = [];
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x = (x * 2) ^ (x & 128 ? 0x11d : 0);
}
const times = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

// The repair bytes of one block (Reed-Solomon): the remainder of the block divided by a fixed polynomial.
function repairOf(block, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) gen = [...gen, 0].map((g, j, all) => times(g, EXP[i]) ^ (j ? all[j - 1] : 0));
  // gen is kept lowest power first; the division below walks it highest power first.
  const top = gen.slice(0, n).reverse();
  const rest = new Array(n).fill(0);
  for (const b of block) {
    const lead = b ^ rest.shift();
    rest.push(0);
    for (let j = 0; j < n; j++) rest[j] ^= times(top[j], lead);
  }
  return rest;
}

// The text as the code's bytes: a 4-bit "bytes" mark, the length, the text, then filler up to the size.
function dataBytes(bytes, room) {
  const bits = [0, 1, 0, 0];
  const push = (v, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1);
  };
  push(bytes.length, 8);
  for (const b of bytes) push(b, 8);
  push(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; out.length < room; pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  x => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

// The 15 bits that say "level L, mask m", with their own repair bits.
function formatBits(mask) {
  const data = (1 << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

// How hard a grid is to read: long runs of one color and 2 by 2 blocks of one color cost points.
function cost(grid) {
  const n = grid.length;
  let points = 0;
  for (let a = 0; a < n; a++)
    for (const at of [b => grid[a][b], b => grid[b][a]]) {
      let run = 1;
      for (let b = 1; b <= n; b++) {
        if (b < n && at(b) === at(b - 1)) run++;
        else {
          if (run >= 5) points += run - 2;
          run = 1;
        }
      }
    }
  for (let y = 0; y < n - 1; y++)
    for (let x = 0; x < n - 1; x++)
      if (grid[y][x] === grid[y][x + 1] && grid[y][x] === grid[y + 1][x] && grid[y][x] === grid[y + 1][x + 1])
        points += 3;
  return points;
}

/** @param {string} text @returns {boolean[][] | null} */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const v = SIZES.findIndex(s => bytes.length <= s.data - 2) + 1;
  if (!v) return null;
  const { data, repair, blocks } = SIZES[v - 1],
    n = 17 + 4 * v;
  // 1. The bytes, cut into blocks, each with its repair bytes, then dealt out one byte from each block in turn.
  const all = dataBytes(bytes, data),
    per = data / blocks;
  const parts = Array.from({ length: blocks }, (_, i) => all.slice(i * per, (i + 1) * per));
  const fixes = parts.map(p => repairOf(p, repair));
  const stream = [];
  for (let i = 0; i < per; i++) for (const p of parts) stream.push(p[i]);
  for (let i = 0; i < repair; i++) for (const f of fixes) stream.push(f[i]);
  // 2. The fixed marks: three corner squares, the dotted lines between them, one small square (size 2 and up).
  const grid = Array.from({ length: n }, () => new Array(n).fill(false)),
    fixed = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (x, y, dark) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    grid[y][x] = dark;
    fixed[y][x] = true;
  };
  for (let i = 0; i < n; i++) (set(6, i, i % 2 === 0), set(i, 6, i % 2 === 0));
  for (const [cx, cy] of [
    [3, 3],
    [n - 4, 3],
    [3, n - 4],
  ])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
  if (v > 1)
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) set(n - 7 + dx, n - 7 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  const format = mask => {
    const f = formatBits(mask),
      bit = i => ((f >> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    (set(8, 7, bit(6)), set(8, 8, bit(7)), set(7, 8, bit(8)));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, true);
  };
  format(0); // holds the places; the real bits go in once a mask is chosen
  // 3. The bytes go in two columns at a time, from the right, up and then down, around the fixed marks.
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < n; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j,
          y = ((right + 1) & 2) === 0 ? n - 1 - vert : vert;
        if (fixed[y][x]) continue;
        grid[y][x] = i < stream.length * 8 && ((stream[i >> 3] >> (7 - (i & 7))) & 1) === 1;
        i++;
      }
  }
  // 4. Flip the bytes' squares by each of the 8 patterns and keep the one that is easiest to read.
  let best = null;
  for (let m = 0; m < 8; m++) {
    format(m);
    const tried = grid.map((row, y) => row.map((dark, x) => (fixed[y][x] ? dark : dark !== MASKS[m](x, y))));
    const points = cost(tried);
    if (!best || points < best.points) best = { points, grid: tried };
  }
  return best.grid;
}
