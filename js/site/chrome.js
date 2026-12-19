// SPDX-License-Identifier: AGPL-3.0-only
// The frame of a page of the public site. One job today: the Back button. It goes back to where the person came
// from when that was a page of this site, and to the home page when it was not (a shared link, a search result),
// so Back never leaves the site and never does nothing. Without this file the button is a plain link home.

// Where Back goes: 'back' (the browser's own step back) or 'home'. A pure function, so a test can ask it.
export function backTarget(referrer, origin, steps) {
  if (!referrer || steps < 2) return 'home';
  try { return new URL(referrer).origin === origin ? 'back' : 'home'; } catch { return 'home'; }
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const a = e.target?.closest?.('[data-back]');
    if (!a || backTarget(document.referrer, location.origin, history.length) !== 'back') return;
    e.preventDefault();
    history.back();
  });
}
