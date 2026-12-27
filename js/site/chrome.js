// SPDX-License-Identifier: AGPL-3.0-only
// The frame of a page of the public site: the name of the account link, the three-bar menu, the label strip's fade,
// and a Back link where a page has one. Back goes back to where the person came
// from when that was a page of this site, and to the home page when it was not (a shared link, a search result),
// so Back never leaves the site and never does nothing. Without this file the button is a plain link home.
import './embed.js';

// Where Back goes: 'back' (the browser's own step back) or 'home'. A pure function, so a test can ask it.
export function backTarget(referrer, origin, steps) {
  if (!referrer || steps < 2) return 'home';
  try { return new URL(referrer).origin === origin ? 'back' : 'home'; } catch { return 'home'; }
}

// What the frame does to the page once it is there: the account words, the menu, the strip's fade, the search box.
if (typeof document !== 'undefined') {
  const $$ = sel => [...document.querySelectorAll(sel)];
  // "Sign in" reads "My account" for someone who is signed in on this device, and the menu shows their own links.
  let signedIn = false; try { signedIn = !!JSON.parse(localStorage.getItem('slam.session') || 'null')?.access_token; } catch { /* stays signed out */ }
  if (signedIn) { for (const a of $$('[data-account-link]')) a.textContent = a.dataset.accountLink || 'My account'; for (const u of $$('[data-menu] [data-when]')) u.hidden = u.dataset.when !== 'in'; }
  // The three-bar menu: the button opens and closes the panel; a heading folds its own section and leaves the others;
  // Escape and a tap outside close the panel.
  const menu = document.querySelector('[data-menu]'), bars = document.querySelector('[data-menu-btn]');
  const setMenu = open => { if (!menu || !bars) return; menu.hidden = !open; bars.setAttribute('aria-expanded', open ? 'true' : 'false'); bars.setAttribute('aria-label', open ? 'Close the menu' : 'Menu'); };
  bars?.addEventListener('click', () => setMenu(menu.hidden));
  menu?.addEventListener('click', e => { const hd = e.target.closest?.('.si-mhead'); if (!hd) return; const body = document.getElementById(hd.getAttribute('aria-controls')), open = hd.getAttribute('aria-expanded') !== 'true'; hd.setAttribute('aria-expanded', open ? 'true' : 'false'); body.hidden = !open; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); bars.focus(); } });
  document.addEventListener('click', e => { if (menu && !menu.hidden && !e.target.closest?.('[data-menu], [data-menu-btn]')) setMenu(false); });
  // The strip: when its labels do not fit, it scrolls sideways and the far edge fades until the end is reached.
  const strip = document.querySelector('[data-strip]');
  const fade = () => strip?.classList.toggle('more', strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 2);
  if (strip) { fade(); strip.addEventListener('scroll', fade, { passive: true }); addEventListener('resize', fade); strip.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
  // The top bar: scrolling down, once the page's heading is under it, the tagline hides and the bar is slim. Scrolling
  // up, or back at the top, the full bar returns. The height the bar gives up is kept under it, so the page does not jump.
  const bar = document.querySelector('.si-top'), hero = document.querySelector('main h1');
  let lastY = scrollY;
  const slim = () => {
    if (!bar) return;
    const y = scrollY, moved = y - lastY, is = bar.classList.contains('slim');
    if (Math.abs(moved) < 6 && y > 4) return; // a wobble of the finger is not a change of direction
    lastY = y;
    const want = y > 4 && moved > 0 && !!hero && hero.getBoundingClientRect().bottom < bar.getBoundingClientRect().height;
    if (want === is) return;
    const tall = () => bar.getBoundingClientRect().height, before = tall() + (parseFloat(bar.style.marginBottom) || 0); // to the part of a pixel, so nothing shifts
    bar.classList.toggle('slim', want);
    bar.style.marginBottom = want ? `${before - tall()}px` : '';
  };
  addEventListener('scroll', slim, { passive: true }); addEventListener('resize', () => { if (bar?.classList.contains('slim')) { bar.classList.remove('slim'); bar.style.marginBottom = ''; } });
  // The search button opens the tools page at its search box.
  const find = () => { if (location.hash === '#q') { setMenu(false); document.getElementById('q')?.focus(); } };
  find(); addEventListener('hashchange', find);
  document.addEventListener('click', e => {
    const a = e.target?.closest?.('[data-back]');
    if (!a || backTarget(document.referrer, location.origin, history.length) !== 'back') return;
    e.preventDefault();
    history.back();
  });
}
