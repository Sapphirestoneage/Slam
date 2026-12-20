// SPDX-License-Identifier: AGPL-3.0-only
// The home page, the Questions page and the Quizzes page: remember a partner link (?ref=name), show the return visit
// banner to a guest who has answers on this device, run the search box, take an address for the weekly tip, and count
// a tap on the coaching links.
import { refOf, track, anonId } from './track.js';
import { showWelcome } from './welcome.js';
import { searchBox } from './search.js';
import { okEmail, mailBody, askMail, tipSays } from './mail.js';

refOf(location.search);
const signedIn = (() => { try { return !!JSON.parse(localStorage.getItem('slam.session') || 'null')?.access_token; } catch { return false; } })();
showWelcome(document.querySelector('[data-welcome-slot]'), { signedIn });
searchBox();
document.addEventListener('click', e => { const a = e.target.closest?.('a[href="work.html"]'); if (a) track('coaching_tapped', 'home', { once: false }); });

// The weekly money tip: one box and one button. Tapping the button is the yes (its words say what is sent), so the
// address goes to the mail function with consent. It is kept, waiting, and gets one email to confirm once tips
// start (SLAM-INVITE-5). The words on the page are data/site/home.json ("tip").
const tip = document.querySelector('[data-tip]');
if (tip) {
  const box = tip.querySelector('input'), say = tip.querySelector('[data-tip-say]'), btn = tip.querySelector('[data-tip-go]');
  const go = async () => {
    if (!okEmail(box.value)) { say.textContent = tip.dataset.bad; box.focus(); return; }
    btn.disabled = true; say.textContent = 'Sending.';
    const answer = await askMail(mailBody({ email: box.value, consent: true, kind: 'tip', item: 'weeklytip', anon: anonId(), ref: refOf(location.search) }));
    const words = tipSays(answer, tip.dataset), ok = words !== tip.dataset.off; // kept: it waits, or the confirm email is on its way
    if (ok) { track('email_given', 'weeklytip', { once: false }); box.value = ''; }
    btn.disabled = false; say.textContent = words;
  };
  btn.addEventListener('click', go);
  box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}
