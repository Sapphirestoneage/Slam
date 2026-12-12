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
