// The picture operations of the photo proof. This file runs inside the browser page (make.cjs loads it), because
// the browser has a canvas and Node does not. Every operation takes the clean drawing of a paper and gives back a
// rougher picture of it, the way a phone would see it. Nothing here is random by luck: every "random" number comes
// from makeRandom(seed), so the same seed always draws the same picture.

// A small random number maker with a seed (the well known "mulberry32"). Gives numbers from 0 to 1.
function makeRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  // Ask for a canvas that is drawn in plain memory, not on the graphics card. The browser otherwise moves a canvas
  // between the two as it likes, and the two draw a few pixels a shade apart: the same seed must give the same picture.
  c.getContext('2d', { willReadFrequently: true });
  return c;
}

function loadImage(url) {
  return new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => fail(new Error('the picture did not load'));
    img.src = url;
  });
}

// A wooden desk: brown, a little lighter in the middle, with long grain lines.
function drawDesk(ctx, w, h, rand) {
  const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, '#8a6a4c');
  g.addColorStop(1, '#5d432e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = Math.max(1, w / 900);
  for (let i = 0; i < 90; i++) {
    const y = rand() * h;
    ctx.strokeStyle = `rgba(40,25,12,${0.05 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.3, y + (rand() - 0.5) * 30, w * 0.7, y + (rand() - 0.5) * 30, w, y + (rand() - 0.5) * 20);
    ctx.stroke();
  }
}

// Camera grain: every pixel moves a little lighter or darker.
function addGrain(ctx, w, h, rand, amount) {
  const data = ctx.getImageData(0, 0, w, h);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    const n = (rand() - 0.5) * 2 * amount;
    p[i] += n; p[i + 1] += n; p[i + 2] += n;
  }
  ctx.putImageData(data, 0, 0);
}

// The paper with its shadow, drawn around the point the canvas is moved to. The shadow is drawn from a plain white
// sheet and the paper is laid on top without one: a shadow taken from the picture itself came out a few pixels
// different from one run to the next, and the same seed must give the same picture.
function drawPaperWithShadow(ctx, img, w, h, blurSize) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = blurSize; ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 7;
  ctx.fillStyle = '#fff';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
}

// The paper lying on the desk, seen from straight above, with a margin of desk around it.
// Gives the canvas and where the paper sits on it (so a later step can find a printed value again).
function paperOnDesk(img, rand, { margin = 46, turn = 0 } = {}) {
  const c = newCanvas(img.width + margin * 2, img.height + margin * 2);
  const ctx = c.getContext('2d');
  drawDesk(ctx, c.width, c.height, rand);
  ctx.save();
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((turn * Math.PI) / 180);
  drawPaperWithShadow(ctx, img, img.width, img.height, 18);
  ctx.restore();
  return { c, ctx, left: margin, top: margin };
}

// Soft office light: the paper is not pure white in a photo.
function paperTone(ctx, w, h) {
  ctx.fillStyle = 'rgba(120,105,80,0.10)';
  ctx.fillRect(0, 0, w, h);
}

// A copy of a canvas after a filter such as blur(2px) or brightness(0.4).
function filtered(c, filter) {
  const out = newCanvas(c.width, c.height);
  const ctx = out.getContext('2d');
  ctx.filter = filter;
  ctx.drawImage(c, 0, 0);
  ctx.filter = 'none';
  return out;
}

const OPS = {
  // The drawing itself, like a flat scan.
  clean(img) {
    const c = newCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    return { c, type: 'image/png' };
  },

  // Out of focus. level 1: a hurried phone photo. level 2: clearly out of focus. level 0: only a little soft.
  blur(img, rand, { level, px }) {
    const d = paperOnDesk(img, rand);
    paperTone(d.ctx, d.c.width, d.c.height);
    const out = filtered(d.c, `blur(${px || [0.8, 1.6, 3.2][level]}px)`); // px: a blur size of its own (second run)
    addGrain(out.getContext('2d'), out.width, out.height, rand, 4);
    return { c: out };
  },

  // Held at an angle: the paper is turned about 7 degrees on the desk.
  tilted(img, rand, { angle = 7 } = {}) {
    const grow = Math.abs(angle) / 7; // a bigger turn needs more desk around the paper
    const big = newCanvas(img.width * (1 + 0.22 * grow), img.height * (1 + 0.16 * grow));
    const ctx = big.getContext('2d');
    drawDesk(ctx, big.width, big.height, rand);
    ctx.translate(big.width / 2, big.height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    drawPaperWithShadow(ctx, img, img.width, img.height, 18);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    paperTone(ctx, big.width, big.height);
    addGrain(ctx, big.width, big.height, rand, 4);
    return { c: big };
  },

  // The phone was held sideways: the whole photo is turned a quarter turn.
  sideways(img, rand) {
    const d = paperOnDesk(img, rand);
    paperTone(d.ctx, d.c.width, d.c.height);
    addGrain(d.ctx, d.c.width, d.c.height, rand, 4);
    const out = newCanvas(d.c.height, d.c.width);
    const ctx = out.getContext('2d');
    ctx.translate(out.width / 2, out.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(d.c, -d.c.width / 2, -d.c.height / 2);
    return { c: out };
  },

  // A dim room. level 1: evening lamp. level 2: almost no light. level 0: a dull day.
  dark(img, rand, { level }) {
    const d = paperOnDesk(img, rand);
    const w = d.c.width, h = d.c.height;
    // light falls off toward one corner
    const g = d.ctx.createRadialGradient(w * 0.3, h * 0.25, 50, w * 0.3, h * 0.25, Math.max(w, h));
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    d.ctx.fillStyle = g;
    d.ctx.fillRect(0, 0, w, h);
    const out = filtered(d.c, `brightness(${[0.6, 0.38, 0.16][level]}) contrast(0.85)`);
    addGrain(out.getContext('2d'), w, h, rand, level === 2 ? 9 : 7);
    return { c: out };
  },

  // A lamp reflects on the paper: a white blob over some of the numbers.
  glare(img, rand, { box }) {
    const d = paperOnDesk(img, rand);
    paperTone(d.ctx, d.c.width, d.c.height);
    const x = d.left + box.x + box.w * 0.5, y = d.top + box.y + box.h * 0.5;
    const r = 150;
    const g = d.ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.97)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    d.ctx.save();
    d.ctx.translate(x, y); d.ctx.scale(1.5, 1); d.ctx.translate(-x, -y); // wider than tall
    d.ctx.fillStyle = g;
    d.ctx.fillRect(x - r, y - r, r * 2, r * 2);
    d.ctx.restore();
    addGrain(d.ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // The right side of the paper did not fit in the photo: the edge goes through the numbers.
  cut(img, rand, { cutAt }) {
    const d = paperOnDesk(img, rand);
    paperTone(d.ctx, d.c.width, d.c.height);
    addGrain(d.ctx, d.c.width, d.c.height, rand, 4);
    const out = newCanvas(d.left + cutAt, d.c.height);
    out.getContext('2d').drawImage(d.c, 0, 0);
    return { c: out };
  },

  // The paper was folded in a pocket: it bends (every pixel moves a little) and the folds make light and dark bands.
  crumpled(img, rand) {
    const w = img.width, h = img.height;
    const src = newCanvas(w, h);
    const sctx = src.getContext('2d');
    sctx.drawImage(img, 0, 0);
    const from = sctx.getImageData(0, 0, w, h).data;
    const out = sctx.createImageData(w, h);
    const to = out.data;
    // a few slow waves for the bend
    const waves = [];
    for (let i = 0; i < 5; i++) waves.push({ fx: (rand() + 0.4) / 500, fy: (rand() + 0.4) / 500, p: rand() * 6.28, a: 1.2 + rand() * 1.8 });
    // a few straight folds, each with an angle and a place
    const folds = [];
    for (let i = 0; i < 5; i++) { const ang = rand() * Math.PI; folds.push({ nx: Math.cos(ang), ny: Math.sin(ang), at: (rand() - 0.5) * 0.8 * h, deep: 0.07 + rand() * 0.08 }); }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let dx = 0, dy = 0, shade = 1;
        for (const v of waves) {
          const t = x * v.fx * 6.28 + y * v.fy * 6.28 + v.p;
          dx += Math.sin(t) * v.a;
          dy += Math.cos(t * 0.9 + 1) * v.a;
          shade += Math.cos(t) * 0.018;
        }
        for (const f of folds) {
          const dist = (x - w / 2) * f.nx + (y - h / 2) * f.ny - f.at; // how far from the fold line
          const near = Math.exp(-(dist * dist) / 90);                  // 1 on the fold, 0 away from it
          shade -= near * f.deep;
          shade += (dist > 0 ? 0.035 : -0.035) * Math.exp(-Math.abs(dist) / 120); // one side catches the light
          dx += f.nx * near * 2; dy += f.ny * near * 2;
        }
        // take the colour from the moved place, mixing the four pixels around it
        const sx = Math.min(w - 2, Math.max(0, x + dx)), sy = Math.min(h - 2, Math.max(0, y + dy));
        const x0 = Math.floor(sx), y0 = Math.floor(sy), ax = sx - x0, ay = sy - y0;
        const i00 = (y0 * w + x0) * 4, i10 = i00 + 4, i01 = i00 + w * 4, i11 = i01 + 4, o = (y * w + x) * 4;
        for (let k = 0; k < 3; k++) {
          const top = from[i00 + k] * (1 - ax) + from[i10 + k] * ax, bottom = from[i01 + k] * (1 - ax) + from[i11 + k] * ax;
          to[o + k] = (top * (1 - ay) + bottom * ay) * shade * 0.94;
        }
        to[o + 3] = 255;
      }
    }
    sctx.putImageData(out, 0, 0);
    const d = paperOnDesk(src, rand);
    addGrain(d.ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // A screenshot from a phone: status bar on top, exact pixels, no paper edge, no desk.
  screenshot(img) {
    const w = 1170, h = 2532;
    const c = newCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f2f2f7';
    ctx.fillRect(0, 0, w, h);
    // status bar: the time, the signal bars, the battery
    ctx.fillStyle = '#111';
    ctx.font = 'bold 48px "Liberation Sans", Arial, sans-serif';
    ctx.fillText('9:41', 96, 96);
    for (let i = 0; i < 4; i++) ctx.fillRect(870 + i * 18, 92 - i * 9, 12, 8 + i * 9);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
    ctx.strokeRect(980, 60, 74, 36);
    ctx.fillRect(986, 66, 50, 24);
    // the bar of the file viewer
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 140, w, 120);
    ctx.fillStyle = '#0a60ff';
    ctx.font = '44px "Liberation Sans", Arial, sans-serif';
    ctx.fillText('Done', 48, 216);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 44px "Liberation Sans", Arial, sans-serif';
    ctx.fillText('document.pdf', 440, 216);
    // the paper, as wide as the screen
    const ph = Math.round((img.height * w) / img.width);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 290, w, ph);
    // the home line at the bottom
    ctx.fillStyle = '#111';
    ctx.fillRect(w / 2 - 210, h - 40, 420, 14);
    return { c, type: 'image/png' };
  },

  // A thumb holds the paper and covers one value.
  thumb(img, rand, { box }) {
    const d = paperOnDesk(img, rand);
    const ctx = d.ctx;
    paperTone(ctx, d.c.width, d.c.height);
    const x = d.left + box.x + box.w * 0.5, y = d.top + box.y + box.h * 0.5;
    // the thumb comes in from the nearest side or from below, a little slanted
    const fromBelow = d.c.height - y < d.c.width - x;
    const reach = fromBelow ? d.c.height - y : d.c.width - x;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(fromBelow ? Math.PI / 2 - 0.25 : 0.22);
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    const g = ctx.createLinearGradient(0, -70, 0, 70);
    g.addColorStop(0, '#e0aa86'); g.addColorStop(1, '#c98f6c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(10, 0, box.w * 0.5 + 34, 62, 0, 0, Math.PI * 2); // the tip, over the value
    ctx.fill();
    ctx.fillRect(10, -62, reach + 400, 124);                     // the rest of the thumb, off the picture
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(245,215,200,0.9)';                      // the nail
    ctx.beginPath();
    ctx.ellipse(-4, 0, box.w * 0.5 + 6, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    addGrain(ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // Someone wrote on the paper with a blue pen: a ring around one value, a note and a number of their own beside it.
  handwriting(img, rand, { box, noteText }) {
    const d = paperOnDesk(img, rand);
    const ctx = d.ctx;
    paperTone(ctx, d.c.width, d.c.height);
    const x = d.left + box.x, y = d.top + box.y;
    ctx.strokeStyle = '#1b2f8f'; ctx.fillStyle = '#1b2f8f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    // a wobbly ring around the value: it touches the digits here and there
    ctx.beginPath();
    for (let i = 0; i <= 44; i++) {
      const a = (i / 40) * Math.PI * 2;
      const px = x + box.w / 2 + Math.cos(a) * (box.w * 0.62 + (rand() - 0.5) * 6);
      const py = y + box.h / 2 + Math.sin(a) * (box.h * 0.78 + (rand() - 0.5) * 5);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // the note, each letter a little up or down, slanted like handwriting, to the left of the value
    ctx.font = 'italic 34px "Bitstream Charter", "DejaVu Serif", serif';
    let nx = Math.max(d.left + 10, x - 330), ny = y + box.h + 44;
    for (const ch of noteText) {
      ctx.save();
      ctx.translate(nx, ny + (rand() - 0.5) * 6);
      ctx.rotate(-0.12 + (rand() - 0.5) * 0.1);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      nx += ctx.measureText(ch).width + 1;
    }
    // an arrow from the note to the ring
    ctx.beginPath();
    ctx.moveTo(nx + 6, ny - 14);
    ctx.quadraticCurveTo(nx + 40, ny - 30, x + box.w * 0.4, y + box.h * 1.3);
    ctx.stroke();
    addGrain(ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // A pen mark changes how one digit looks: a stroke through the middle of a 0 makes it look like an 8.
  // (third run) color: the colour of the pen or pencil. shape: 'bar' goes through the middle of the digit (a 0 then
  // looks like an 8); 'top' is a stroke along the top of the digit to the left (a 1 then looks like a 7).
  pen_digit(img, rand, { charBox, color = '#151c3a', shape = 'bar' }) {
    const d = paperOnDesk(img, rand);
    const ctx = d.ctx;
    paperTone(ctx, d.c.width, d.c.height);
    const x = d.left + charBox.x, y = d.top + charBox.y, w = charBox.w, h = charBox.h;
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(2.4, h * 0.11); ctx.lineCap = 'round';
    ctx.beginPath();
    if (shape === 'top') {
      ctx.moveTo(x - w * 0.05, y + h * 0.27);
      ctx.quadraticCurveTo(x + w * 0.4, y + h * 0.2, x + w * 0.8, y + h * 0.25);
    } else {
      ctx.moveTo(x + w * 0.12, y + h * 0.53);
      ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.46, x + w * 0.9, y + h * 0.52);
    }
    ctx.stroke();
    addGrain(ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // (third run) A coffee ring or a thumb smudge that passes over one digit.
  // kind 'ring': the brown ring a cup leaves; its line crosses the digit. kind 'smudge': a grey rubbed patch on it.
  stain(img, rand, { charBox, kind }) {
    const d = paperOnDesk(img, rand);
    const ctx = d.ctx;
    paperTone(ctx, d.c.width, d.c.height);
    const x = d.left + charBox.x + charBox.w / 2, y = d.top + charBox.y + charBox.h / 2;
    if (kind === 'ring') {
      const r = 95; // the ring is centred up and to the left, so that its line runs through the digit
      const cx = x - r * 0.7, cy = y - r * 0.714;
      ctx.strokeStyle = 'rgba(92,58,24,0.62)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(92,58,24,0.25)'; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0.4, 4.4); ctx.stroke();
      ctx.fillStyle = 'rgba(120,80,40,0.07)';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    } else {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 26);
      g.addColorStop(0, 'rgba(60,60,60,0.55)');
      g.addColorStop(0.6, 'rgba(70,70,70,0.3)');
      g.addColorStop(1, 'rgba(80,80,80,0)');
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-0.35); ctx.scale(1.7, 0.75); ctx.translate(-x, -y);
      ctx.fillStyle = g;
      ctx.fillRect(x - 30, y - 30, 60, 60);
      ctx.restore();
    }
    addGrain(ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // (third run) The paper was folded once, and the fold runs along one row of numbers: a dark crease through the
  // digits, a light band above it, and everything below it sits two pixels lower.
  fold_row(img, rand, { box }) {
    const d = paperOnDesk(img, rand);
    const ctx = d.ctx;
    const y = Math.round(d.top + box.y + box.h * 0.5);
    const w = d.c.width, h = d.c.height;
    ctx.drawImage(d.c, 0, y, w, h - y - 2, 0, y + 2, w, h - y - 2); // the lower half slips down
    const g = ctx.createLinearGradient(0, y - 14, 0, y + 14);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(0.5, 'rgba(40,40,40,0.5)');
    g.addColorStop(0.62, 'rgba(60,60,60,0.18)');
    g.addColorStop(1, 'rgba(60,60,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(d.left, y - 14, img.width, 28);
    paperTone(ctx, w, h);
    addGrain(ctx, w, h, rand, 4);
    return { c: d.c };
  },

  // (third run) A yellow sticky note lies over one whole row, label and value: that line is missing from the picture.
  cover_row(img, rand, { box }) {
    const d = paperOnDesk(img, rand);
    const ctx = d.ctx;
    paperTone(ctx, d.c.width, d.c.height);
    const right = d.left + box.x + box.w + 26, y = d.top + box.y + box.h / 2;
    ctx.save();
    ctx.translate(right, y); ctx.rotate(-0.012);
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#f3e36b';
    ctx.fillRect(-(right - d.left - 40), -box.h * 0.5 - 6, right - d.left - 40, box.h + 12);
    ctx.restore();
    addGrain(ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // Trap: glare eats the left side of an 8, and what is left looks like a 3.
  eight_as_three(img, rand, { charBox }) {
    const d = paperOnDesk(img, rand);
    const ctx = d.ctx;
    const x = d.left + charBox.x, y = d.top + charBox.y, w = charBox.w, h = charBox.h;
    // the hard part of the glare: the left 45% of the digit goes white
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 1, y - 2, w * 0.45 + 1, h + 4);
    paperTone(ctx, d.c.width, d.c.height);
    // the soft part: a bright patch around it, so it looks like light and not like correction fluid
    const g = ctx.createRadialGradient(x, y + h / 2, 0, x, y + h / 2, 90);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 90, y - 90, 180, 180 + h);
    addGrain(ctx, d.c.width, d.c.height, rand, 4);
    return { c: d.c };
  },

  // Taken from far away: a full phone photo (3000 by 4000) where the paper is small on the desk.
  // level 1: the paper is 40% of the width. level 2: 20% of the width.
  far(img, rand, { level }) {
    const W = 3000, H = 4000;
    const c = newCanvas(W, H);
    const ctx = c.getContext('2d');
    drawDesk(ctx, W, H, rand);
    // things on the desk
    ctx.fillStyle = '#2b2b30'; ctx.fillRect(W * 0.72, H * 0.08, W * 0.2, H * 0.11);          // a phone or notebook
    ctx.fillStyle = '#d8d2c4'; ctx.beginPath(); ctx.arc(W * 0.18, H * 0.86, W * 0.07, 0, 6.3); ctx.fill(); // a mug
    ctx.fillStyle = '#3b2412'; ctx.beginPath(); ctx.arc(W * 0.18, H * 0.86, W * 0.055, 0, 6.3); ctx.fill();
    const pw = W * (level === 2 ? 0.2 : 0.4), ph = (img.height * pw) / img.width;
    ctx.save();
    ctx.translate(W * 0.5, H * 0.47);
    ctx.rotate((3 * Math.PI) / 180);
    ctx.imageSmoothingQuality = 'high';
    drawPaperWithShadow(ctx, img, pw, ph, 24);
    ctx.restore();
    paperTone(ctx, W, H);
    addGrain(ctx, W, H, rand, 4);
    return { c };
  },
};

// The one door make.cjs uses: draw one rough picture and give it back as a data address.
// Photos are saved as JPEG (as a phone does); the flat scan and the screenshot are saved as PNG (exact pixels).
window.makePicture = async function ({ url, op, seed, options }) {
  const img = await loadImage(url);
  const made = OPS[op](img, makeRandom(seed), options || {});
  const type = made.type || 'image/jpeg';
  return { data: made.c.toDataURL(type, 0.86), width: made.c.width, height: made.c.height, type };
};
