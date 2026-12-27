// SPDX-License-Identifier: AGPL-3.0-only
// What a number box holds, for the one box every calculator page draws (numBox in js/solo/shell.js). Pure.
// The tester's finding (SLAM-APP-ALL-1, sitting 3, major 1): a chip stayed lit while the box held another number,
// and a typed 5 in a box holding 0 read "05". One rule: a chip is lit only when the box holds exactly its value.

// The text a box keeps after a keystroke: a zero in front of another digit is dropped ("05" is "5", "007" is "7");
// "0", "0.5" and an empty box stay as they are. Anything that is not a digit, a comma or a point was never a number.
export function boxClean(text) {
  const t = String(text ?? '');
  return t.replace(/^(\s*)0+(?=\d)/, '$1');
}
// The number in the box, in the box's own unit (before the scale): null for empty or not a number.
export function boxNumber(text) {
  const n = String(text ?? '').replace(/[^\d.]/g, '');
  return n === '' || Number.isNaN(Number(n)) ? null : Number(n);
}
// Is this chip the one the box holds? Only on an exact match; an empty box lights nothing.
export const chipOn = (pick, value) => value != null && pick === value;
