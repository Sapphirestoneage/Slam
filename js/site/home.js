// SPDX-License-Identifier: AGPL-3.0-only
// The home page and the Library: remember a partner link (?ref=name), show the return visit banner to a guest who
// has answers on this device, and count a tap on a question.
import { refOf, track } from './track.js';
import { showWelcome } from './welcome.js';

refOf(location.search);
const signedIn = (() => { try { return !!JSON.parse(localStorage.getItem('slam.session') || 'null')?.access_token; } catch { return false; } })();
showWelcome(document.querySelector('[data-welcome-slot]'), { signedIn });
document.addEventListener('click', e => { const a = e.target.closest?.('a[href="work.html"]'); if (a) track('coaching_tapped', 'home', { once: false }); });
