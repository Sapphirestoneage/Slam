// SPDX-License-Identifier: AGPL-3.0-only
// The pieces most screens are laid out with, made once so every screen has one skeleton: the page, a card with its
// title, the two sizes of quiet text, and two rows. Each is a short name for an h(...) that was written out in full.
import { h, btn, rail, mount, back } from './ui.js?v=b047a86d';

// A whole screen: the menu on the left (on a desk), a way back, the title, then what belongs to the screen.
// kind: its class in the style sheets. up: the button above the title.
export const page = (root, go, { title, kind, up = null }, ...kids) =>
  mount(root, rail(go), h('main', { class: kind }, up, h('h1', {}, title), kids));
export const backBtn = () => btn('← Back', back, 'ghost small');
// A card with a title.
export const panel = (title, ...kids) => h('section', { class: 'card' }, h('h2', {}, title), kids);
// Quiet text: soft is the normal size, fine is the small print.
export const soft = (...kids) => h('p', { class: 'muted' }, kids);
export const fine = (...kids) => h('p', { class: 'muted small' }, kids);
// Things side by side, and chips that wrap on to the next line.
export const inRow = (...kids) => h('div', { class: 'row' }, kids);
export const chipRow = (...kids) => h('div', { class: 'chips wrap' }, kids);
