// SPDX-License-Identifier: AGPL-3.0-only
// What stays on this device and what is saved to the account. A small file of its own: the first screen needs it, and
// nothing else of the bank reader.
/** @typedef {import('../../types.js').Plan} Plan */

// The names of the places in someone's bank files stay on their device unless they choose to share them: a name
// can be personal (a doctor, a person paid by transfer). Monthly totals carry no names and are saved as before.
// A tap on a place (its joy, its step on the curve) is kept under the place's name, so it stays too.
const named = o => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => k.startsWith('place:')));
const unnamed = o => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => !k.startsWith('place:')));

// The plan as it is saved to the account: without the names, unless p.sharePlaces is on.
/** @param {Plan} p */
export function forAccount(p) {
  if (p.sharePlaces) return p;
  const out = { ...p };
  delete out.seen;
  delete out.places;
  if (p.joy) out.joy = unnamed(p.joy);
  if (p.curve) out.curve = unnamed(p.curve);
  return out;
}

// The saved plan coming back to this device, with this device's names put back where the saved copy has none.
export function withDevice(saved, here = {}) {
  const out = { ...saved };
  for (const k of ['seen', 'places']) if (out[k] == null && here[k] != null) out[k] = here[k];
  for (const k of ['joy', 'curve']) {
    const mine = named(here[k]);
    if (Object.keys(mine).length) out[k] = { ...mine, ...(out[k] ?? {}) };
  }
  return out;
}
