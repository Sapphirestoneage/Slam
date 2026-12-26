# Audit 5: the plan, scoring and "what to do next" layer

Scope: js/math/{recalc, canonmath, picture, nextbest, priors, proposed, foo, frameworks, frameworks-plan, layers, control, feel, identity, quest, quizcore, play, statuses, transitions, moves, changes, linked, markers, result, recap, library, peers, ownpath, destinations, askrank, hard, hardplan, gap, time}.js, read against MATH.md sections 5, 7, 8, 10, 12.
How I checked: I read the code and ran node scripts on synthetic households. The scripts are in `/tmp/claude-0/s/000826007591/scratchpad/audit/p5/` (h.mjs builds the households; s1 to s14 are the checks), all dated 2026-12-15.
The households:
- **young**: age 24, $8.7k cash, $43k brokerage, no debt, $1,433 surplus.
- **card**: age 35, $65k gross, a 4% match not taken, a $9k Visa at 27% paying $300, $500 cash.
- **couple**: age 41, kids, a $340k mortgage at 3%, a $14k car loan at 6.9%, $180k in a 401(k).
- Edge cases: an empty file, no age, zero income, zero spending, age 70 past the FI age.

Each finding gives severity, file:line, the problem, how to reproduce it, why it matters, and a one-line fix.

---

## Critical (wrong money number or harmful advice a user would act on)

### C1. A monthly Roth contribution is read as the whole year, so someone already maxing is told to put in about $2,400 more a month
- **Where:** js/math/flow.js:27 (`taxFreeRoom`), read by foo.js:77 and step 5 (foo.js:100), then moves.js:325.
- **What is wrong:**
  - `rothThisYear = contribution * (contributionPer === 'Paycheck' ? 26 : 1)`. A contribution entered per **Month** counts once for the year, not 12 times.
  - A **Paycheck** contribution always counts 26 times, whatever the pay frequency.
  - linked.js:491 (afterTaxContributions) reads the same fields correctly: Paycheck × pays ÷ 12, Month as typed, Year ÷ 12.
- **Reproduce (s11.mjs):** Roth IRA account with `contribution: 625, contributionPer: 'Month'` ($7,500 a year, the limit). Results:
  - Step 5 reads In progress with $6,875 left.
  - The top move is "Put $2,375 a month into a Roth IRA: $6,875 by Mar 2027".
  - `289 / Paycheck` on a monthly payer is $3,468 a year, yet step 5 reads Done.
- **Why it matters:** a planner would never tell someone already at the limit to add $6,875. Following it creates an excess contribution, which carries a 6% excise tax every year until it is removed. The Paycheck case says Done at less than half the limit.
- **Fix:** annualise with the same `PAYS[payFrequency]` and Month × 12 that afterTaxContributions uses (one shared helper).

### C2. "Extra to debt" money appears from nowhere: Proposed (and "Make it the plan") pays debt faster without taking anything from the surplus or investing
- **Where:** proposed.js:193, which sets `debtExtra` on the copy. metrics.js:382 adds `extra` on top of `toDebt` (the whole surplus). metrics.js:387 leaves `invested` unchanged.
- **Reproduce (s5.mjs):** card household plus $2k brokerage, `proposed = { extraDebt: 300 }`.
  - The plan text reads: "$1,234 of surplus **and $300 extra** a month goes to the heavy debt".
  - The surplus stays $1,234 on both sides and investing stays $1,534 a month.
  - Savings rate is unchanged (27.2% on both sides), yet net worth in 5 years rises by **$3,748**, debt-free moves 2 months sooner and FI 2 months sooner.
- **Why it matters:** a $300 a month that does not exist is counted twice: once on debt, once still invested. A coach would present this "gain" as real. The same field is set by "Make $X more a month the plan" (home-ui.js:129, recalc-ui.js:51), so the live plan carries the same double count after the click.
- **Fix:** take `debtExtra` out of the surplus that goes to investing (or the flow), or make Proposed's extra-to-debt lower spending or raise income by the same amount. Show it as "from where".

### C3. "Put $6,245 a month into a Roth IRA: $7,500 by Oct 2027": the whole surplus is labelled as a Roth deposit far above the yearly limit
- **Where:** moves.js:325 uses `s.flowMonthly`, the whole freed-money flow, as the amount for any step. Steps 4 and 5 both get it.
- **Reproduce (s13.mjs):**
  - couple: "Then: Put $6,245 a month into a Roth IRA: $7,500 by Oct 2027".
  - young: "Put $1,433 a month into a Roth IRA: $7,500 by Dec 2027".
  - card: "Put $1,534 a month into a Roth IRA".
- **Why it matters:** read literally, it is an instruction to over-contribute (the limit is reached in about 1.2 months). For a 2026 limit, "by Dec 2027" or "by Aug 2027" is also past the April 15, 2027 deadline for that tax year.
- **Fix:** for step 5, the amount is `min(flowMonthly, left / monthsToDeadline)` and the words say "until the $7,500 limit, then the rest goes to step 6"; date it against the tax-year deadline.

---

## High (visibly wrong or contradictory)

### H1. The "skip the match" cost uses the employee contribution, not the match
- **Where:** foo.js:132 (`skipCost`), and MATH.md section 8 ("costs the match left on the table").
- **What is wrong:** `s2.left` = (fullMatchAt − pctIn) × gross, which is what the *employee* must add. The text calls it "$X of match a year" and turns it into FI days.
- **Reproduce (s2.mjs):** a 50% match up to 6% on $65k shows "Skipping **$3,900** of match a year (about 36 FI days)". The match actually missed is **$1,950** (18 FI days). It is only right for a 100% match.
- **Fix:** use `matchFromTiers` at fullMatchAt minus at pctIn (match dollars). Keep `s2.left` as "add $X a year to the 401(k)".

### H2. "Make Proposed the plan" drops extra-to-debt and clears the proposal
- **Where:** proposed.js:311-321. There are branches for spending, debtOrder, fiAge, investSurplus and extraIncome, but none for `p.extraDebt`. It then sets `program.proposed` to undefined.
- **Reproduce (s4.mjs):** with extraDebt 300, Proposed shows debt-free 2027-07. After makeProposedThePlan, Current shows debt-free 2027-09 and `settings` has no `debtExtra`.
- **Why it matters:** the user accepts a plan and silently gets a different one, and the proposal they accepted is gone.
- **Fix:** add `if (p.extraDebt) store.setDoc('settings', { debtExtra: (doc.settings.debtExtra ?? 0) + p.extraDebt })` (after fixing C2).

### H3. No age means the emergency fund is skipped and the plan sends money to the Roth
- **Where:** foo.js:146 locks step 4 when `L.needsAge`; foo.js:151 says a Locked step "never blocks the path".
- **Reproduce (s6.mjs, "nullAge"):** $4,000 take-home, $3,000 spending, $5,000 cash, age blank. `here = 5`, and the move reads "Put $1,000 a month into a Roth IRA: $7,500 by Aug 2027". The only cushion is the 2-week buffer plus $1,000.
- **Why it matters:** a missing input changes the advice from "build 6 months of cash" to "invest". A planner would hold at the emergency fund, or use a default of 3 to 6 months.
- **Fix:** when big e needs the age, make step 4 count as "here" (status "Add your age"), or use a default months figure flagged as a guess. Do not let it fall through to step 5.

### H4. With a 27% card, the app says idle cash "could be invested", and cash fills big e ahead of the heavy-debt step
- **Where:** data/flags.json `cash-above-layers` and foo.js:244 (`cashAboveLayers: L.extra > 100`), with no heavy-debt test. layers.js:67-70 fills buffer, little e and big e with all cash before step 3 is considered.
- **Reproduce (s12.mjs):** card household with $30k cash and the 4% match taken.
  - Step 4 shows Done with the flag "Cash is sitting above big e and your sinking funds. That extra could be invested."
  - At the same time, step 3 pays the $9k card from the surplus over 8 months with $868 of interest.
- **Why it matters:** "invest it" while carrying 27% debt is the advice a planner would reject most firmly. The FOO order says heavy debt (3) before big e (4), but the cash layers ignore that order.
- **Fix:** have the flag also require `!heavy.length` (or reword it as "could pay the card"). When heavy debt exists, show cash above buffer plus little e as available for step 3.

### H5. Paying off the last of a card makes later dates move *later*
- **Where:** foo.js:186-189, which reads `m.fooFlow`. metrics.js:386 counts `freed = heavyPayments` only while a heavy debt has a balance. At balance 0 the card's $300 disappears from the flow, although the gut spending number did not change.
- **Reproduce (s2.mjs, s3.mjs):** card household.
  - With a $500 balance: big e 2028-06, Roth 2028-11, flow $1,534 a month after payoff.
  - With a $0 balance: big e **2028-07**, Roth **2029-02**, flow $1,234 a month.
- **Why it matters:** good news (the card paid off) delays the next two steps by 1 to 3 months. That breaks trust at exactly the moment the user should feel the win.
- **Fix:** when a debt reaches 0, keep its last payment as freed money in the flow (or ask whether the gut number still includes it), the same as an in-plan payoff.

### H6. A lower APR gives a later FI date: low-rate debt payments are never freed after payoff
- **Where:** metrics.js:386 (`freed` is heavy-only); visible in foo.js step 9 and path, and in Proposed.
- **Reproduce (s8.mjs, s9.mjs):** $6k student loan paying $250 a month.
  - At **7.99%**: FI **2047-10**; investing stays $2,000 a month even after the loan ends in month 27.
  - At **8.00%**: FI **2046-09**; the $250 is freed after month 3 and investing becomes $2,250.
  - So 0.01 point less interest gives an FI date 13 months later. The step also flips (`here` 4 to 3).
- **Fix:** free the low-rate payments into the flow from each debt's payoff month too (`planMonths`), using `changes`.

### H7. Two Coast FI dates that disagree by about a year
- **Where:** foo.js:176 (`monthsTo(m, coast)` against a fixed Coast number) vs recalc.js:180 (`rcCoast`, where the Coast number grows every month).
- **Reproduce (s14.mjs):**
  - young with $5k invested: FOO step 6 **2030-02**, rcCoast **2030-12**.
  - couple: FOO **2030-01**, rcCoast **2031-03**.
- **Why it matters:** the FOO path and Recalculating ("New Coast date: ...") show different months for the same goal. The FOO date is the wrong one, because the Coast number rises as the years to the FI age shrink.
- **Fix:** date step 6 and the path's Coast FI item with `rcCoast` (or `monthsTo` with a growing target).

### H8. Progress bars that are made up
- **Where:** foo.js:162-171.
- **What is wrong:**
  - Step 3 (and step 2) has parts with no target, so it falls to `s.started ? 0.4 : 0`. A $9k card paying only the minimum shows a **40%** bar. Contributing 1% toward a 4% match also shows 40%.
  - On an **empty file**, step 1 reads **75%**: no late bills, no payday debt, and a $0 buffer target all count as done. Steps 2 and 3 read **Done** ("No match on file", no debts typed) before the user has said anything about debt or a job.
  - Step 6 uses the two `done` flags, so it reads 50% whenever Quiet Quitting FI is reached (young: 50% while 77% of Coast is invested) and 0% otherwise.
  - Step 9's line 168 (`invested / fiN`) can never run, because the FI part's boolean `done` takes the earlier branch. Step 9 reads 0% until FI (couple: 8% of the way, bar at 0).
- **Fix:**
  - Step 3: share of the day-0 heavy balance paid.
  - Step 2: pctIn / fullMatchAt.
  - Steps 6 and 9: dollar ratios before the flags.
  - Steps 2 and 3: "Not answered", not Done, when the areas (`profile.areas`) are unknown.

### H9. A contribution rate treated as a lump sum delays every later step
- **Where:** foo.js:189 (else branch) adds `s.left / surplus` to `months` for step 2. moves.js:324 then says "...$2,600 a year more going in, **from Apr 2027**".
- **Reproduce (s1.mjs, s13.mjs):** card household. Step 2 dated 2027-04. With a 50% match to 6%, step 2 reads 2027-05, and the running `months` pushes step 3 and later.
- **Why it matters:** raising a 401(k) percent is a form change that takes effect next paycheck. It is not $2,600 to save up first. Mixing a per-year amount with a monthly surplus also shifts later dates.
- **Fix:** step 2 gets `months = 0` (date = next paycheck) and does not add to `months`. Show its cost as the take-home drop a month.

### H10. "Until your FI number: $2,424,000 more" includes the mortgage balance
- **Where:** foo.js:123 (step 9 `left` = low-debt balances + FI gap), and moves.js:323 calls that "your FI number".
- **Reproduce (s13.mjs, couple):** the FI number is $2.25M and $180k is invested, so the gap is $2.07M. The move says **$2,424,000** because the $340k mortgage and $14k car are added. The gut spending already includes the $2,100 mortgage payment, so the FI number already funds it.
- **Fix:** the move's amount is `fiN − invested`; low-rate debt gets its own line. (Also: debt payments that end before retirement should come out of retirement spending. That is the FI-number engine's job, and noted here.)

### H11. Zero inputs produce Infinity, and "Full Freedom: Done"
- **Where:** proposed.js:276 (`savingsSteps` echoes `m.savingsRate.text`); picture.js:389 (`fiWordsOf` `over / fiN`); foo.js:123.
- **Reproduce (s6.mjs):**
  - Zero income: Compare's "how" line reads "divided by $0 take-home = **−Infinity%**".
  - Gut spending typed as 0: FI number $0, and fiWords reads "You are past your FI number: $1,000 invested against $0, $1,000 (**Infinity%**) over." Steps 4, 6 and **9 (Make work optional)** are Done with $1,000 invested.
  - In the same case, step 7 is "Locked" while its note says "Open: pick a launch move and date".
- **Fix:** treat spending ≤ 0 and take-home ≤ 0 as missing (needs, not a number). Guard the percentage in fiWordsOf.

---

## Medium (misleading or questionable)

| # | Where | What | Reproduce | One-line fix |
|---|---|---|---|---|
| M1 | debt.js:11 HEAVY_TYPES, via foo.js:61 | A **0% promo card** is "heavy": the whole $2,000 surplus goes to it ahead of big e, and no Worth a look appears (rateOf '3' is 0). | s8.mjs: 0% promo to 2028-06 gives "Pay $2,250 a month to the cards: debt free Mar 2027", with big e after. | Treat a card at 0% with a promo end as low-rate until about 3 months before the promo ends, with the payment sized to clear it by then. |
| M2 | foo.js:63 vs metrics.js:285 | The FOO defaults the debt order to **stress**, the debt plan to **avalanche**. The step 3 note says "(stress)" and sorts its parts that way, while the dates come from an avalanche plan. | s1, s5: FOO note "(stress)", debtPlan.text "(avalanche)". | One default, read from one place. |
| M3 | foo.js:54, flow.js:25 | IRA catch-up (+$1,100 at 50+) and HSA catch-up (55+) are ignored. Step 5 is Done at $7,500 for a 55-year-old, and Quiet Quitting FI uses the base limit. | s11.mjs, age 55. | Use `ref.limits.ira.catchUp50` and `hsa.catchUp55` by age. |
| M4 | picture.js:285-288 | Picture % falls on good news. Adding a Roth at "Roughly": 73.5% to 70.0%. Deleting a paid-off card record: 69.4% to 60.7%. | s7.mjs | Show "Answered/Solid" counts as the headline, or don't let a removed or new row lower the shown %. Say why when it drops. |
| M5 | moves.js:322 vs 325 | One list shows "$6,245 a month into big e/Roth" and then "Invest $7,070 a month". The first is `flowMonthly`, the second `m.investing.monthly` (which includes payroll money). | s13.mjs, couple. | Use one per-month basis for all moves, or label the 401(k) part. |
| M6 | foo.js:32, moves.js:322 | Past the FI age (70 with fiAge 65), Coast = FI number. Two moves read the same: "Invest $1,000 a month until Coast FI: $800,000 more, Jan 2047" and "... until your FI number: $800,000 more, Jan 2047" (the user would be 90). | s6.mjs, age70 | When age ≥ fiAge, hide step 6 and ask for a new FI age. |
| M7 | foo.js:132 | `skipCost` is attached to step 5 whenever the match is not taken, even when step 5 is "Later" after step 2. Its words ("while this comes before the full match") are then false. | s1.mjs, card: step 5 Later carries the line. | Attach it only when step 5 is In progress or funded before step 2. |
| M8 | quest.js:66 | The game's "Reach" is **net worth** ÷ FI number. The app's step 9 and destinations use **invested** ÷ FI number. For the couple, home equity makes Reach about 16% while the FOO is at 8%. | read | Use invested on both sides, or name it "net worth of FI". |
| M9 | foo.js:111, data/flags.json `past-quiet-quitting-no-goal` | `contributingPastNeed` = any saving > 0. The flag says "you are putting in more than Quiet Quitting FI needs" when someone saves $100 a month, far under the Roth minimum it assumes. | read (foo.js:241) | Compare yearly saving with `yearlyMinimum`. |
| M10 | MATH.md §7, §8 | Self-review drift. §8 says step 5 is "locked while match is left on the table" (the code never locks it; answer 175). §8 says the override cost is the match left on the table (the code uses the contribution gap, H1). §7 gives pace as 40/70/90 (registry: 95/95/99 on Answered and then Solid). | read | Update MATH.md from the registry. |
| M11 | nextbest.js/foo.js (via flow) | Moves give dates for a Roth step in the next calendar year ("$7,500 by Dec 2027"), while `rothThisYear` counts 2026. On Jan 1 step 5 resets, so dates jump. | s13.mjs | Name the tax year in the step ("2026 Roth IRA, by Apr 15 2027"). |

## Low (polish)

- **L1.** Mixed local time and UTC: rcYm, changes.ymOfDate and fiWordsOf use local `getMonth()`/`getFullYear()`, while foo.js uses `getUTC*`. Near midnight at month end, the Recalculating months and the FOO months can disagree by one. (recalc.js:17, changes.js:366, picture.js:390.)
- **L2.** recap.js:62: a savings-rate change reads "up 5%" when it is 5 percentage **points**.
- **L3.** recap.js:67: when the last debt is paid (debtFreeMonths becomes null), the recap says nothing about being debt free. That is the best news of the session.
- **L4.** recalc.js:204 `rcSafeLine({cap:0, spent:null})` returns `ranOut: false` but `{cap:0, spent:0}` returns `ranOut: true` (a $0 line "ran out").
- **L5.** peers.js:71: if a band median were ≤ 0, `peWhere` gives null and the line reads "Yours is $X: undefined." The current data does not trigger it; guard anyway.
- **L6.** foo.js:49: pay frequency defaults to 26 when the job has none, so `incomePerPaycheck` turns into a % at 26 pays even for a monthly payer.
- **L7.** The 8% heavy line is a hard edge on student and car loans (7.99% vs 8.00% flips the step; see H6 for the date effect). Consider a band or showing both options near the line.

---

## Checked and correct

- `quietQuittingFi` and `coastFiNumber` match the written formula: (FI − min × (g−1)/r)/g, and FI/(1+r)^n.
- With no proposal, or a proposal equal to Current, Current vs Proposed shows a 0 difference on every row for all three households (no phantom change).
- The FOO and the FIRE board (destinations.js) agree on the Coast number, the FI number and the FI date.
- Order of operations on the sample households:
  - Starter cash, then the match, then the 27% card, then big e, then the Roth, then Coast.
  - The 3% mortgage and 6.9% car loan wait until step 9.
  - Giving is locked behind heavy debt.
  - Worth a look correctly says a 100% match beats paying the 27% card.
  - No move tells the card household to invest before the card is gone (apart from the H4 flag).
- Cash layers: buffer = 2 weeks (×12/52); little e = min($1,000, the highest deductible); big e = age/5 months, nested FAT inside DRAFTT inside full; the dip order is buffer, then little e, then big e.
- Card shortfall math (`shortfallOwed`, `shortfallPath`, the room cap) matches MATH.md section 12.
- canonmath: `cmYearsAtRate` reproduces Shockingly Simple Math (take-home cancels out); `cmFyou`, `cmNoodle` and `cmPayFirst` follow "empty is not zero".
- recalc: `rcRoute`/`rcWords` say "sooner" as a win and "later" calmly; `rcRefill` and `rcCoast` (moving target) are right; `rcAudit` compounds from the event date to the plan's end.
- askrank: `arRank`'s near-tie rule and `arStop`'s 80/20 cover behave as documented. `certaintyOf` is clamped to 0..1.
- peers: `peNetWorth`, `peIncome` and `peSaving` return `ready: false` without age, net worth or income, so there is no "ahead of peers" without data. The BEA comparison says it is a different measure.
- `paceOf`: session 1 can never read "Catch up" (floor 0); words follow the registry.
- gap.js: the lever amounts are capped at the shortfall; `gapProposal` gives spending first, then income for the rest.
- statuses.js: reached means invested ≥ number, and dates are never shown for a guess (`stCard` needs `sure`).
