// SPDX-License-Identifier: AGPL-3.0-only
// The plan as a Google Sheet in the person's own Drive: send, update, bring changes back. Drawn on Export only while the switch
// is on (js/sheet/google-config.js; it is off). Every call to Google is in js/sheet/google.js, which both apps share.
// tools: file() makes the workbook's bytes; read(bytes) shows what is different, as for a file picked by hand.
import { h, btn, toast } from '../ui.js?v=c7097efe';
import * as store from '../store.js?v=c7097efe';
import { googleLink, sheetsOn, sheetUrlOf } from '../../../js/sheet/google.js?v=c7097efe';

let link = null;
// A tap, then Google's sign-in if this tab has none, then the work. What Google said is shown when it fails.
const run = (work, again) => async () => {
  try {
    await link.signIn();
    await work();
    again();
  } catch (e) {
    toast(e.message || 'Google did not answer. Your plan is as it was.');
  }
};

export function googleCard(p, tools, again, use = null) {
  link = use ?? link ?? (sheetsOn() ? googleLink() : null);
  if (!link?.on()) return null;
  const id = p.gsheet,
    send = to => async () => {
      const made = await link.send(await tools.file(), { name: 'SLAM plan', id: to });
      store.change(pp => (pp.gsheet = made.id), null, true, false);
      toast(to ? 'The Google Sheet is up to date.' : 'Your Google Sheet is made.');
    };
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'In your Google Drive'),
    h('p', { class: 'muted small' }, 'Google asks you to sign in. SLAM can open only the sheets it made there.'),
    id
      ? h(
          'div',
          { class: 'row' },
          btn('Update the Google Sheet', run(send(id), again), 'primary'),
          btn(
            'Bring its changes back',
            run(async () => tools.read(await link.pull(id)), again),
            'ghost'
          ),
          h('a', { href: sheetUrlOf(id), target: '_blank', rel: 'noopener' }, 'Open the sheet'),
          btn('Make a new one', run(send(null), again), 'ghost small')
        )
      : btn('Send to Google Sheets', run(send(null), again), 'primary wide')
  );
}
