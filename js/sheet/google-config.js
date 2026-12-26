// SPDX-License-Identifier: AGPL-3.0-only
// The one switch for the live Google Sheets link (Send to Google Sheets, Update, Bring changes back).
// OFF by default. While it is off no Google script is loaded, no Google host is in any page's content security
// policy, and the buttons are not drawn.
// To turn it on (ELI-TODO.md, "Google Sheets link"): put the OAuth client id in clientId, set on to true, run
// node tools/csp.mjs (it reads this file and writes the three Google hosts into planner.html), then node tools/e2e/csp.cjs.
// The client id is not a secret (it is sent to the browser), but it is left empty here until the owner makes one.
export const GOOGLE_SHEETS = { on: false, clientId: '' };
