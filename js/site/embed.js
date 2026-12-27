// SPDX-License-Identifier: AGPL-3.0-only
// A tool page shown inside another website (Eli's GoHighLevel site): add ?embed=1 to its address. The top bar, the
// strip and the footer go away, the page tells the site around it how tall it is, "Next" opens the next tool in the
// same place, and every other link opens in a new tab. No number a person types is ever sent to the site around it.
// The block that goes on the website is tools/ghl/tools-page.html.

// Where a link goes when the page is embedded: 'here' (stays in the frame) or 'tab'. A pure function, so a test can ask it.
export const linkGoes = a => (a.id === 'nexttool' ? 'here' : 'tab');
export const isEmbed = search => new URLSearchParams(search).get('embed') === '1';

if (typeof document !== 'undefined' && isEmbed(location.search)) {
  document.documentElement.dataset.embed = '1';
  const page = location.pathname.split('/').pop();
  const tell = () => window.parent.postMessage({ slam: 'size', page, height: Math.ceil(document.getElementById('main').getBoundingClientRect().height) }, '*');
  new ResizeObserver(tell).observe(document.getElementById('main'));
  tell();
  // On the way down, before a link's own code runs. A link that loads with code (Save this) keeps that code.
  document.addEventListener('click', e => {
    const a = e.target?.closest?.('a[href]');
    if (!a || a.getAttribute('href').startsWith('#')) return;
    if (linkGoes(a) === 'tab') { a.target = '_blank'; a.rel = 'noopener'; return; }
    const to = new URL(a.href);
    to.searchParams.set('embed', '1');
    a.href = to.href;
  }, true);
}
