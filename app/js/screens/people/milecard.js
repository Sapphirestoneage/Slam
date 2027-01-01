// SPDX-License-Identifier: AGPL-3.0-only
// A picture of one milestone to share, on the page Share (math/people/together.js shareCards). No amount and no name is on it.
// The picture is drawn on this device; it leaves only when the person saves it or picks where to send it.
import { fine, inRow } from '../../parts.js?v=3f1b98be';
import { h, btn, chip, toast } from '../../ui.js?v=3f1b98be';
import { shareCards } from '../../math/people/together.js?v=3f1b98be';

const SIDE = 1080; // a square, the size most apps show
let picked = null;

// The words over as many lines as they need, in the page's own colors and font.
function draw(card) {
  const c = h('canvas', { width: SIDE, height: SIDE, class: 'milecard', role: 'img' }),
    g = c.getContext('2d'),
    look = getComputedStyle(document.documentElement),
    color = k => look.getPropertyValue(k).trim(),
    font = getComputedStyle(document.body).fontFamily,
    write = (text, y, size, tone, weight = 700) => {
      g.font = `${weight} ${size}px ${font}`;
      g.fillStyle = color(tone);
      g.fillText(text, 90, y);
    };
  c.setAttribute('aria-label', `${card.top}: ${card.words}`);
  g.fillStyle = color('--panel');
  g.fillRect(0, 0, SIDE, SIDE);
  g.fillStyle = color('--fill');
  g.fillRect(90, 150, 120, 12);
  write(card.top, 270, 44, '--good');
  g.font = `700 92px ${font}`;
  const lines = [''];
  for (const word of card.words.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (g.measureText(longer).width > SIDE - 180) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  lines.forEach((line, i) => write(line, 420 + i * 112, 92, '--text'));
  write('Made with SLAM', SIDE - 90, 36, '--muted', 400);
  return c;
}

export function mileCard(p, again) {
  const cards = shareCards(p),
    card = cards.find(x => x.id === picked) ?? cards[0],
    pic = card && draw(card);
  const send = () =>
    pic.toBlob(async blob => {
      const file = new File([blob], 'slam-milestone.png', { type: 'image/png' });
      // Closed without picking: nothing is sent.
      if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => null);
      const a = h('a', { href: URL.createObjectURL(blob), download: file.name });
      a.click();
      URL.revokeObjectURL(a.href);
      toast('The picture is saved.');
    });
  return h(
    'details',
    { class: 'card fold', open: picked ? true : null },
    h('summary', {}, 'A picture of one milestone'),
    fine('No amounts, no names, no dates. What you see is all that is on it.'),
    !card && h('p', {}, 'A few answers more, and your first milestone shows here.'),
    card && [
      inRow(
        cards.map(x =>
          chip(x.id === 'now' ? `Working on: ${x.words}` : x.words, null, x === card, () => {
            picked = x.id;
            again();
          })
        )
      ),
      pic,
      btn('Share or save the picture', send, 'primary'),
    ]
  );
}
