// SPDX-License-Identifier: AGPL-3.0-only
// File links: the token and its hash, the link, the text message, the status chip, and the QR code.
import { SITE } from '../../js/site/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  newToken,
  hashToken,
  joinLink,
  inviteText,
  smsHref,
  inviteStatus,
  newestByFile,
  splitJoined,
  JOINED_FOLD_DAYS,
} from '../js/math/people/invite.js';
import { qr } from '../js/math/people/qr.js';

test('a token is 32 random bytes, safe in a link, and never the same twice', () => {
  const a = newToken(),
    b = newToken();
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a, b);
  assert.equal(newToken(new Uint8Array(32).fill(255)), '_'.repeat(42) + '8');
});

test('the hash is the sha256 the database makes of the same token', async () => {
  const t = newToken();
  assert.equal(await hashToken(t), createHash('sha256').update(t, 'utf8').digest('hex'));
  assert.equal(await hashToken('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('the link is {site}/app/join?t=TOKEN, whatever screen the admin is on', () => {
  assert.equal(joinLink('https://x.test/app/#/coach', 'T0k'), 'https://x.test/app/join?t=T0k');
  assert.equal(joinLink('https://x.test/app/index.html#/coach?from=a', 'T0k'), 'https://x.test/app/join?t=T0k');
  assert.equal(joinLink('https://x.test/Slam/app/', 'T0k'), 'https://x.test/Slam/app/join?t=T0k');
});

test('the text message, and the link that opens the phone with it written', () => {
  const text = inviteText('Sam', 'https://x.test/app/join?t=T0k');
  assert.equal(
    text,
    'Hey Sam, I set up your Stress Less About Money plan. Tap to make your login and finish it: https://x.test/app/join?t=T0k'
  );
  const href = smsHref(text);
  assert.ok(href.startsWith('sms:?body=Hey%20Sam%2C%20I%20set%20up'));
  assert.equal(decodeURIComponent(href.slice('sms:?body='.length)), text);
});

test('the chip: Not opened, Opened, Joined with the email and the day, Expired, cancelled', () => {
  const now = new Date('2026-12-20T12:00:00Z'),
    base = { expires_at: '2027-01-03T12:00:00Z', opened_at: null, claimed_at: null, revoked_at: null };
  assert.deepEqual(inviteStatus(base, now), { key: 'none-opened', label: 'Not opened', live: true });
  assert.equal(inviteStatus({ ...base, opened_at: '2026-12-20T13:00:00Z' }, now).label, 'Opened');
  assert.equal(inviteStatus({ ...base, expires_at: '2026-12-20T11:59:00Z' }, now).label, 'Expired');
  assert.equal(inviteStatus({ ...base, opened_at: 'x', expires_at: '2026-12-01T00:00:00Z' }, now).live, false);
  const joined = { ...base, claimed_at: '2026-12-21T15:00:00Z', claimed_email: 'sam@example.com' };
  assert.equal(inviteStatus(joined, now).label, 'Joined (sam@example.com, Dec 21)');
  assert.deepEqual(inviteStatus({ ...base, revoked_at: 'x' }, now), {
    key: 'cancelled',
    label: 'Link cancelled',
    live: false,
  });
  assert.equal(inviteStatus(null).label, 'No link');
  // The newest link of a file is the one that counts.
  const rows = [
    { file_id: 'a', created_at: '2026-12-01', revoked_at: 'x' },
    { file_id: 'a', created_at: '2026-12-05' },
    { file_id: 'b', created_at: '2026-12-02' },
  ];
  assert.equal(newestByFile(rows).a.created_at, '2026-12-05');
  assert.equal(Object.keys(newestByFile(rows)).length, 2);
});

test('the QR code: the right size, the three corner squares, and too long a text gives none', () => {
  const link = `${SITE.PUBLIC_URL}/app/join?t=` + 'aB3-_'.repeat(8) + 'xyz'; // the picture was read back for this exact link
  const g = qr(link),
    n = g.length;
  assert.equal(n, 37, 'a link of this length takes size 5');
  assert.ok(g.every(row => row.length === n));
  const corner = (x0, y0) =>
    [0, 1, 2, 3, 4, 5, 6]
      .map(dy => [0, 1, 2, 3, 4, 5, 6].map(dx => (g[y0 + dy][x0 + dx] ? '#' : '.')).join(''))
      .join('/');
  const square = '#######/#.....#/#.###.#/#.###.#/#.###.#/#.....#/#######';
  for (const [x, y] of [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ])
    assert.equal(corner(x, y), square);
  assert.equal(qr('hi').length, 21);
  assert.equal(qr('x'.repeat(134)).length, 41);
  assert.equal(qr('x'.repeat(135)), null);
  // The same link always gives the same picture. (Read back with a QR reader when this file was written: each of
  // the sizes 1, 4, 5 and 6 gave its text again.)
  const sum = createHash('sha256')
    .update(g.map(r => r.map(Number).join('')).join(''))
    .digest('hex');
  assert.equal(sum.slice(0, 16), 'ce9ccedddfaf21bc');
});

test('someone who joined moves to the folded Joined section 30 days after, and nobody is dropped', () => {
  const now = new Date('2026-12-20T12:00:00Z');
  const files = [
    { id: 'waiting', claimed_at: null },
    { id: 'last-week', claimed_at: '2026-12-13T12:00:00Z' },
    { id: 'day-29', claimed_at: '2026-11-21T13:00:00Z' },
    { id: 'day-30', claimed_at: '2026-11-20T12:00:00Z' },
    { id: 'long-ago', claimed_at: '2026-06-01T12:00:00Z' },
  ];
  const { current, joined } = splitJoined(files, now);
  assert.equal(JOINED_FOLD_DAYS, 30);
  assert.deepEqual(
    current.map(f => f.id),
    ['waiting', 'last-week', 'day-29']
  );
  assert.deepEqual(
    joined.map(f => f.id),
    ['day-30', 'long-ago']
  );
  assert.equal(current.length + joined.length, files.length);
});

test('the link is built from the address the app is open at, never a fixed domain', () => {
  assert.equal(
    joinLink('https://slam.stresslessaboutmoney.workers.dev/app/#/coach', 'T'),
    'https://slam.stresslessaboutmoney.workers.dev/app/join?t=T'
  );
  assert.equal(joinLink('https://play.example.com/app/', 'T'), 'https://play.example.com/app/join?t=T');
});
