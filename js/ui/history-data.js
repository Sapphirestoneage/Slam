// SPDX-License-Identifier: AGPL-3.0-only
// The history of market returns (data/history-returns.json), fetched once and only when something asks: the FIRE sheet's
// two replayed rows, and the market-history age on Plan, Goals. null with no connection: what needs it is left out.
let histData;
export async function historyData() {
  if (histData === undefined) { try { const r = await fetch('data/history-returns.json'); histData = r.ok ? await r.json() : null; } catch { histData = null; } }
  return histData;
}
