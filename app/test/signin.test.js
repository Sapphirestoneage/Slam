// A new account needs a password of at least PW_MIN characters. The check runs before anything is sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signIn, PW_MIN } from '../js/auth.js';

test('a short password for a new account is refused before the sign-in service is asked', async () => {
  assert.equal(PW_MIN, 8);
  // No sign-in client exists in this test: reaching it would throw, so a refusal proves the check came first.
  assert.match(await signIn('new@example.com', '1234567', true), /at least 8/);
  assert.match(await signIn('new@example.com', '', true), /at least 8/);
  await assert.rejects(
    () => signIn('new@example.com', '12345678', true),
    'eight characters pass the check and go on to the service'
  );
  // An account from before the limit signs in with the password it has.
  await assert.rejects(() => signIn('old@example.com', '123456', false));
});

// SLAM-INVITE-6: "Email me a link", the same sign-in link the website sends.
import { sendLink, okEmail, fromLink, arrive, cameByLink } from '../js/auth.js';
import { readFileSync } from 'node:fs';

test('Email me a link asks for an address first, and nothing is sent without one', async () => {
  assert.match(await sendLink(''), /Type your email first/);
  assert.match(await sendLink('not an address'), /Type your email first/);
  assert.equal(okEmail('a@b.co'), true);
});

test("a page opened from the link is told apart from the app's own addresses, and an old link is known", () => {
  assert.equal(fromLink('#access_token=abc&refresh_token=def&type=magiclink'), true);
  assert.equal(fromLink('#error=access_denied&error_code=otp_expired'), true);
  for (const own of ['', '#/plan', '#/signin', '#/q/income', '#/s/token']) assert.equal(fromLink(own), false);
  assert.equal(cameByLink(), null);
  assert.deepEqual(arrive('#access_token=abc&refresh_token=def&type=magiclink'), {
    access_token: 'abc',
    refresh_token: 'def',
    failed: false,
  });
  assert.equal(arrive('#error=access_denied&error_code=otp_expired').failed, true);
});

test('the sign-in screen: a bordered button reads Email me a link, password sign-in stays, and the words are the ones asked for', () => {
  const src = readFileSync(new URL('../js/screens/me/account.js', import.meta.url), 'utf8');
  assert.match(src, /btn\('Email me a link', link, 'ghost wide'\)/); // .btn has a 2px border in base.css; ghost keeps it
  assert.match(src, /btn\('Continue', go1, 'primary wide'\)/);
  assert.ok(
    src.includes(
      "Use your password, or get a sign-in link by email. The app keeps its own sign-in, separate from the website's."
    )
  );
  assert.ok(!src.includes('with its own password'));
  assert.match(readFileSync(new URL('../base.css', import.meta.url), 'utf8'), /\.btn \{[^}]*border: 2px solid/);
});
