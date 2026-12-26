// SPDX-License-Identifier: AGPL-3.0-only
// A file link: the one-time link the admin texts to a person so they can take the file made for them.
// The link holds a random token. The database keeps only the token's sha256, so this file makes both.

const SUBTLE = globalThis.crypto;

// 32 random bytes, written with letters, digits, - and _ (safe inside a link). 43 characters.
/** @param {Uint8Array} [bytes] @returns {string} */
export function newToken(bytes = SUBTLE.getRandomValues(new Uint8Array(32))) {
  const text = btoa(String.fromCharCode(...bytes));
  return text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

// The sha256 of the token, as 64 hex characters: what the database stores and compares.
/** @param {string} token @returns {Promise<string>} */
export async function hashToken(token) {
  const sum = await SUBTLE.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(sum)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// {site}/app/join?t=TOKEN. appUrl: the address of the app's page (anything after # is dropped).
/** @param {string} appUrl @param {string} token @returns {string} */
export const joinLink = (appUrl, token) => new URL(`join?t=${token}`, appUrl.split('#')[0]).href;

// The app's own front door, from the address it is open at now ({site}/app/). Links the app writes into a recap or a
// calendar note use this, so they work on the beta address today and on the real one after launch.
/** @param {string} appUrl @returns {string} */
export const appHome = appUrl => new URL('./', appUrl.split('#')[0]).href;

/** @param {string} name @param {string} link @returns {string} */
export const inviteText = (name, link) =>
  `Hey ${name}, I set up your Stress Less About Money plan. Tap to make your login and finish it: ${link}`;

// Opens the phone's text app with the message written and no number yet (Android and iPhone both read this form).
/** @param {string} text @returns {string} */
export const smsHref = text => `sms:?body=${encodeURIComponent(text)}`;

const day = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// The chip beside a person in the admin's list. inv: the newest link of their file (a row of file_invites), or null.
/** @returns {{key: string, label: string, live: boolean}} live: the link can still be used */
export function inviteStatus(inv, now = new Date()) {
  if (!inv) return { key: 'none', label: 'No link', live: false };
  if (inv.claimed_at) {
    const who = inv.claimed_email ? `${inv.claimed_email}, ` : '';
    return { key: 'joined', label: `Joined (${who}${day(inv.claimed_at)})`, live: false };
  }
  if (inv.revoked_at) return { key: 'cancelled', label: 'Link cancelled', live: false };
  if (new Date(inv.expires_at) <= now) return { key: 'expired', label: 'Expired', live: false };
  return inv.opened_at
    ? { key: 'opened', label: 'Opened', live: true }
    : { key: 'none-opened', label: 'Not opened', live: true };
}

// The newest link of each file. invites: rows of file_invites, in any order.
/** @returns {Record<string, object>} file id to its newest link */
export function newestByFile(invites) {
  const out = {};
  for (const i of invites ?? []) if (!out[i.file_id] || i.created_at > out[i.file_id].created_at) out[i.file_id] = i;
  return out;
}

// Someone who joined stays in the list for 30 days, then moves to the folded "Joined" section. Nothing is removed.
export const JOINED_FOLD_DAYS = 30;
/** @param {{claimed_at?: string | null}[]} files @returns {{current: object[], joined: object[]}} */
export function splitJoined(files, now = new Date()) {
  const old = f => !!f.claimed_at && now.getTime() - new Date(f.claimed_at).getTime() >= JOINED_FOLD_DAYS * 864e5;
  return { current: files.filter(f => !old(f)), joined: files.filter(old) };
}
