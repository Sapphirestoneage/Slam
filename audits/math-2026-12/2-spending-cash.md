# Audit 2: spending, cash flow, households, home and giving math

Scope: js/math/spending.js, flow.js, safetynet.js, safetyplan.js, statements.js, calendar.js, holidays.js, truecost.js, trip.js, hhold.js, household.js, family.js, giving.js, simple.js, quick.js, quickplan.js, afford.js, homebuy.js, lender.js. Some causes sit in metrics.js, which feeds every one of these files, so it is cited where the root cause is there.

Method: node scripts in this folder (t1.mjs to t17.mjs, plus lib.mjs) import the modules and run them on the personas in fixtures/personas (maya, tom, deficit, teacher, couple-joint, single-parent, bartender, creator, three-adults, job-loss, sandwich-parent), on a single renter with $3,200 take-home (Maya with her pay cut), and on edge inputs. `now` = 2026-11-05 (the personas' date). Every number below was printed by those scripts unless a finding says "from reading".

Severity: Critical = a wrong money number someone would act on. High = visibly wrong or contradictory. Medium = misleading, or an assumption a planner would question. Low = polish.

---

## Critical

### C1. The same spending, entered two ways, gives very different runway, emergency fund target and FI date
- Where: metrics.js:286 (`debtPaymentsOutsideSpending`), metrics.js:310 (`retirementSpending: a.retirementSpending ?? spending`), metrics.js:334 (runway on `x.spending`), metrics.js:358 (Rule of 5 on `x.spending`). The results show in assets.js runway/ruleOf5 and in every screen that reads them (safety nets, afford, true cost).
- What is wrong: with a gut number marked "does not include debt payments", `x.spending` leaves out every debt payment. Runway, the Rule of 5 target and retirement spending all read `x.spending`. With "includes debt payments", or in lines mode (each payment is a From Debt line), they all include every payment, mortgage and rental loan included, for good.
- Reproduction (t16.mjs, Tom: same $10,200 take-home, same $3,700 surplus):

  | Tom | gut $6,500 incl. debts (as shipped) | gut $2,250 excl. $4,250 of debts |
  |---|---|---|
  | Runway | 5.85 months | 16.89 months |
  | Rule of 5 target | $49,400 | $17,100 |
  | FI date | 129 months | **30 months** |

  Maya (t5.mjs): gut $3,500 excluding the $200 card payment gives an FI number of $1,050,000 (273 months). The same money entered as $3,700 including the payment, or as Budget lines, gives $1,110,000 (281 months). The card is paid off in Mar 2027 (4 months), yet its payment stays in retirement spending forever.
- Why people balk: a planner sizes the emergency fund on outflows that cannot stop, debt minimums included. The FI number should hold only what is still owed at FI. Today a checkbox that does not change a single dollar moves FI by 8 years for Tom. truecost.js `holdRetirement` already takes the right view ("only when still owed at FI"), so the base plan disagrees with the app's own true-cost screen.
- Fix: run runway and Rule of 5 on spending plus all debt payments, whatever the entry mode. Set retirement spending to non-debt spending plus the payments of debts still owed at FI.

### C2. The rental loan is counted twice: in the "net of its loan" rental income and again as a payment and as housing
- Where: lender.js:15 and :93 say the Rental income row is "net of its loan and costs" (Tom's row is named exactly that). But linked.js:20 `debtLines` turns every debt into a spending line and metrics.js:286 `debtPayments` sums every debt. metrics.js:264-267 `mortgagePay` adds every Mortgage to housing, the rental's included.
- Reproduction (t16.mjs, Tom): rental income $400 net, rental loan $1,850/mo.
  - Surplus $3,700, against $5,550 once the double count is gone (+$1,850/mo).
  - Savings rate 48%, against 63%.
  - Housing % 37% ($1,950 home + $1,850 rental over take-home), against 19%.
  - true cost (t15.mjs): "Still owed at FI: its $1,850 a month is in your spending then too, $555,000 of the FI number."
- Why people balk: rental owners are told they are $22k a year worse off than they are, their housing ratio is double, and their FI number is $555k too high. The lender screen on the same file nets the loan correctly, so the two screens disagree.
- Fix: when a Rental income row exists and a Mortgage is linked to a non-Home asset, leave that loan out of `debtPayments`, `debtLines` and `mortgagePay` (the same rule as `lenderDebts`). Or make the Rental row gross and keep the loan as a cost, but pick one.

### C3. Tuition: "put away a month" pre-funds every school year before the first one, with a jump at the 1-month boundary
- Where: family.js:317-331 `fmTuition`.
- What is wrong: `want = total * part` is the whole multi-year cost, and it must be saved in the `months` before the start. Saving does not continue during the school years. When `Math.round(start*12)` is 0 the answer flips to "pay as you go".
- Reproduction (t9.mjs):
  - 2 kids, yeshiva $20k a year, 13 years, starting in 2 years, 5% real: **$20,669/month** to put away (the whole $520,000 in 24 months).
  - $20k/yr, 4 years, `startIn: 0.04` (2 weeks): `monthly` null, `payGo` **$1,667/mo**.
  - Same with `startIn: 0.05` (about 18 days): **$80,000/mo**, payGo 0.
- Why people balk: no planner would tell a family to save 13 years of tuition before kindergarten. A two-week change in the start date moves the answer from $1,667 to $80,000.
- Fix: work out the level monthly saving from now until each year's bill (the present value of each year's cost, annuitised over the months until the last payment), and keep paying through the school years.

---

## High

### H1. Results depend on entry order when there are two gut numbers (couples)
- Where: metrics.js:236-243. `gutOf` adds up every All-in record, but `includesDebt` reads `allIns[0]` only.
- Reproduction (t14.mjs, Maya plus a second gut record of $500 "includes debt payments"): the same two records in two orders give:
  - surplus $1,000, FI 348 months (her record first);
  - surplus $1,200, FI 323 months (the new record first).
- Why people balk: one partner adding their number reorders the file, and FI moves 2 years.
- Fix: read `includesDebtPayments` per record and subtract debt payments only for the records that exclude them, or require one setting for the household.

### H2. Can I afford it?: a cost this month reads as nonsense, and savings are ignored
- Where: afford.js:91 (`k = max(1, ...)`), :119, :125, :139, :142, :169.
- Reproduction (t6.mjs, Maya: $1,500 free a month, $4,000 in savings, $2,000 trip in Nov 2026):
  - "Saving for the one-time cost by Nov 2026 takes $2,000 a month, $500 more than your $1,500 of free money. At $1,500 a month it is paid for by Jan 2027."
  - "...and $500 a month more than that, **Nov 2026 to Oct 2026**."
  - Headline number: "Tightest day in Nov = Nov 5: −$800 (under your $1,615 line)".
  - The path "paid from savings instead" (`alt`) is worked out but hidden whenever `over > 0.5`.
- Why people balk: the date range runs backwards, and "paid for by January" makes no sense for a trip this month. The obvious answer ("it comes out of your $4,000 savings") is computed and then dropped.
- Fix: when `a.ym === here`, answer from cash on hand and the layers (the `alt` branch) and never write a saving range. Guard the "X to Y" words when Y < X.

### H3. "Support received" counts a roommate's share as support
- Where: spending.js:146-158 `supportReceived` (`total += full - mine`, where `mine` also divides by the split).
- Reproduction (t17 inline): a $1,000 whole bill split 2 ways, 50% covered by parents. Result: "Others cover a line $750 = $750 a month. If it stopped, your spending would go up by that much." In fact your part goes from $250 to $500, up $250. The other $500 is the roommate's half.
- Why people balk: the "if support stopped" stress number is three times too high.
- Fix: support = `lineMonthly × covered / split` (with Your share: `lineMonthly × covered`).

### H4. Divisions with no zero guard reach the screen as Infinity, and $0 spending means FI today
- Where: spending.js:209 (savingsRate), :238 (housingPct), :230 (drafttShares). assets.js:31 (runway). metrics FI.
- Reproduction (t1.mjs, t3.mjs):
  - take-home 0: savings rate `-Infinity`, text "divided by $0 take-home = −Infinity%"; housing `Infinity`, "= Infinity%"; DRAFTT "Food Infinity%".
  - A blank paycheck amount entered as 0 does this to Maya.
  - spending $0: FI date **0 months** (FI now) with $15k invested; savings rate 96%.
  - cash overdrawn (−$800): runway **−0.23 months**.
- Why people balk: Infinity% and "you are FI" on a half-filled form are what make people quit.
- Fix: return `needs(['take-home'])` when take-home ≤ 0. Treat spending ≤ 0 as missing for the FI number. Clamp runway at 0 and say "overdrawn".

### H5. Cut it or invest it: the headline amounts are not what $100 a month comes to
- Where: quick.js:106-115 (`roundKept/roundInvested` use the rule's $30k/$90k at its own years and return).
- Reproduction (t11.mjs): $100/mo, 30 years, 7% gives the headline "$30,000 kept, $90,000 invested". The exact figures are `kept` **$36,000** ($100 × 360) and `invested` **$116,945**.
- Why people balk: anyone can work out $100 × 12 × 30 = $36,000. A rounded rule shown as the answer, 17% to 23% low, reads as an error.
- Fix: round the worked figures (qcRound(36,000) = $36,000, qcRound(116,945) = $120,000) and keep "about a third" as words.

---

## Medium

### M1. Two "money left over" numbers and two savings rates for the same household
- Where: metrics.js:335 (M27 surplus) against metrics.js:425-443 `flowOf().free`, used by afford.js:26 and truecost.js:175. spending.js:206 headline M28 against quickplan.js:302 `qcGlance`.
- Reproduction (t2.mjs, Tom):
  - Surplus $3,700, but "Free money" in Can I afford it / loan offers is $3,075. The difference is the $625 after-tax contributions.
  - Couple-joint: $1,100 against $900.
  - Savings rate: headline 48% against 36% of take-home. The glance calculator shows the 36% one.
- Why people balk: "$3,700 left over" on Home and "$3,075 free" one tap later, with no bridge between them.
- Fix: name them differently on screen ("Surplus before your set contributions" and "Free after them"), or show one with the other as its Show the math line.

### M2. Show the math says $1,000 while the number is $500 (Your share plus covered)
- Where: spending.js:76.
- Reproduction: `{amount:1000, whoPays:'Split', splitBy:2, amountIs:'Your share', coveredPct:0.5}` gives value 500, text "$1,000 a month is your share of a bill split 2 ways".
- Fix: include the covered part in that sentence, as line 81 does.

### M3. Percent splits do not have to add up to the bill
- Where: household.js:23-28 `rowShare`.
- Reproduction (t9.mjs), three adults:
  - Me 60%, P 60% gives [0.6, 0.6, 0]: **120%** of the bill assigned.
  - All three at 20% gives [0.2, 0.2, 0.2]: **60%** assigned, $400 of a $1,000 bill belongs to nobody.
- Why people balk: a split that does not add to the bill is the classic household fight starter.
- Fix: normalise the typed percents when every person has one (or when they pass 100%), and say so.

### M4. The lender's "home loan you clear" ignores PMI, HOA and the down payment
- Where: lender.js:143-147 `loanFromPayment` (P&I = payment × (1 − 25%)).
- Reproduction (t7.mjs, Maya, $86k gross, $15k invested): "a home payment of up to $2,007 a month: about a $222,000 loan".
  - With under 20% down, PMI (0.5% to 1% of the loan, $90 to $185/mo) and any HOA come out of the same 28%, so the real loan is about $200k to $210k.
  - Nothing checks that she has the down payment and closing costs.
  - Also: for owners, `D.housing` is the typed mortgage payment (often P&I only), which understates the front-end ratio.
- Fix: subtract PMI when a down payment under 20% is assumed (or show the loan at 20% down with that price), and name the cash needed to close.

### M5. Sandwich years: "peak" adds both sides even when they never overlap
- Where: family.js:261 and :272.
- Reproduction: parents $800 for years 0 to 3, kids $1,000 for years 5 to 9, take-home $6,000, spending $4,500. Result: `both: 0` months, yet `peak` $1,800, `leftAfter` −$300 and `share` 120% ("the family takes 120% of what is left").
- Fix: peak = the largest monthly total over the timeline (here $1,000).

### M6. Bunching ignores the 60%-of-AGI cap on cash gifts (and the 2026 35% itemized cap)
- Where: giving.js:95-99.
- Reproduction (t11.mjs): $50k a year bunched ×3 on $60k AGI gives itemized $149,700, tax $0.
- Fix: cap the gift deduction at `C.agiCap × agi` (carry the excess), and add the 2026 cap for the 37% bracket from reference data.

### M7. The net worth bridge has no line for buying an asset
- Where: statements.js:220-226 (from reading).
- `other = nwEnd.real − nwStart.real` counts a car bought with $20k cash or a loan as +$20k explained. The cash out or the new debt is in no term. Result: −$20k "unexplained" in a month where nothing is unexplained.
- On the personas the file began this month (`startKnown:false`), so the bridge shows −$651,664 (Tom) and −$340,370 (couple-joint). The UI should hide these, so check that it does.
- Fix: split `other` into purchases and sales (from the cash flow Investing bucket and new debt) and revaluation.

### M8. Can I afford it? gives absurd dates with no cap
- Where: afford.js:125.
- Reproduction: a $2,000,000 one-time cost gives "At $1,500 a month it is paid for by Jan 2138."
- A monthly cost with no end adds itself to retirement spending, so $400/mo moves FI 57 months. That is by design (QUESTIONS 273), but a planner would ask whether the cost lasts into retirement before assuming it does.
- Fix: past RULES.maxMonths, say it is not reachable on this plan.

### M9. A per-paycheck amount with no pay frequency is counted as monthly
- Where: income.js:15-17 via spending.js:18.
- Reproduction: `lineMonthly({amount:100, per:'paycheck'})` gives $100/mo. Biweekly pay means $216.67.
- The result carries `roughly:true`, but the number still enters the surplus, understated by 54%.
- Fix: return needs(['pay frequency']), or fall back to 26/12 and mark it a Guess.

### M10. A sinking fund lowers the savings rate
- Where: spending.js:192-200 and metrics.js:349.
- Saving $500/mo toward a known trip lowers the headline savings rate by 500/take-home, the same as spending it.
- A planner would count the sinking fund as saving and the trip as spending only when paid.
- Fix (choice): leave it out of surplus for the savings rate only, or say this in the M28 text.

---

## Low

- **L1. Gut split parts do not add up to the total** (spending.js:289). gut $1,000 gives 3 × 333.33 = 999.99. gut $100.01 gives 3 × 33.34 = 100.02. Fix: largest remainder, as tpSplit does.
- **L2. tpSplit on a negative total (a refund)** (trip.js:390-395). −$100 gives 3 × −33.34 = −100.02. The leftover loop runs only when `left > 0`. Fix: split the absolute value and apply the sign.
- **L3. No clamps on share inputs** (spending.js:35-39, 71-77, 128).
  - `sharePct 1.5` gives $4,500 as your share of a $3,000 bill.
  - `coveredPct 1.5` gives −$50 share and $150 of support on a $100 bill.
  - `splitBy 0` gives value Infinity and text "$∞ a month".
  - Fix: clamp each to 0 to 1, and split to ≥ 1.
- **L4. More missing guards.**
  - `prepaidLeft` with months 0: "$∞ a month".
  - `irregularSetAside(-1200)`: −$100 set aside.
  - `gutAccuracy` with a negative actual gives a negative "off by".
  - `loanPayment` takes a negative APR.
  - `hbRun` takes downPct 120 (loan −$80,000) or −5 (loan $420,000).
- **L5. runningBalance spreads a variable-date entry over the whole range** (calendar.js:304-306). A $300 monthly item on a Nov to Dec range puts $147.54 in December. That is correct only if callers always pass one month.
- **L6. Holidays.** Tisha B'Av is not moved to Sunday when 9 Av is Shabbat. In a Gregorian year with two Eid al-Fitr dates (2033), only the first is returned. holidays.js:257, 246.
- **L7. hhEquity when underwater** (hhold.js:161-165). By contributions, the person who put in more takes more of the loss (A −$36,364, B −$13,636). That is fine, but it should be said.
- **L8. Covered part on a yearly bill** (spending.js:39). `coveredAmount` is read "in the same period as the bill". Someone typing $50 (a month) on a $1,200/year line gets 4.2% covered instead of 50%. Label the field with the bill's period.
- **L9. homebuy leaves out the mortgage interest deduction and the $250k/$500k home-sale exclusion.** It also ends PMI at 80% of the original price, not the 78% automatic line or a new appraisal. The 80% line is acceptable as a borrower-request line.
- **L10. Rule of 5 gap uses all cash, not cash after the Buffer and little e.** MATH.md already flags this (item 4), together with the age ÷ 5 months against 3 to 6 months of essentials. Both are still open.

---

## Checked and correct

- **Mortgage payment**: `hbPayment`/`loanPayment` match the standard amortization formula ($360k at 6.5% for 30 years = $2,275.44). Balance paydown is exact. PMI runs 95 months to 80% LTV, which matches an independent schedule. A 20% down payment correctly drops PMI.
- **Rent-or-buy**: the comparison invests each side's money-out at the same return and gives the owner equity less selling costs, which is symmetric. Breakeven is monotone in rent (rent $2,500 gives year 10, $3,000 year 4, $4,000 year 2).
- **Lender**: 28/36, FHA 31/43 and the DU 50% lines match the cited Fannie/HUD sources. Declining self-employment income uses the latest year (Fannie B3-3.1-01). A Schedule C loss offsets income. Student loan with no payment = 1% of the balance (B3-6-05). The Rental loan is netted here (correct, see C2 for the rest of the app).
- **Statements**: the M63 surplus equals the M27 surplus on all 8 personas tested. The cash-flow buckets add up.
- **Arithmetic**: surplus arithmetic and the pretax savings-rate formula (numerator and denominator consistent, as documented). Card-in-full adds nothing to the surplus.
- **Debt and savings calculators**: `loanSchedule` interest and today's dollars; `qcConsolidate` (fee grossed up into principal); `qcHysa`, `qcStart`, `qcDca`, `qcApartment`, `qcBenefitRunway`.
- **Splits that do add up**: `tpSplit` for positive totals (100/3 gives 33.34 + 33.33 + 33.33). `qcRoommates` by size sums to rent plus bills.
- **Safety nets**: NY DBL ($170/wk, 50%, 1-week wait) and PFL (67%, $1,228.53/wk max, 12 weeks) are applied correctly. `ntRun` runway with fractional months. `ntDegrade` never lets a lower level burn more.
- **Calendar**: `bonusMonths` 2026 gives Jan and Jul for a Jan 2 biweekly payday. Holiday dates 2026 and 2027 checked against published calendars: Rosh Hashanah Sep 12/Oct 2, Chanukah Dec 5/Dec 25, Pesach Apr 2/Apr 22, Ramadan Feb 18, Eid al-Fitr Mar 20, Eid al-Adha May 27, Easter Apr 5/Mar 28, Pascha Apr 12/May 2, Memorial Day, Labor Day, Thanksgiving.
- **Giving**: the bracket math, the 2026 non-itemizer deduction ($1k/$2k) and the 0.5% floor (within M6's caveat); `gvCredit` with and without carry-ahead.
- **Shared engines**: `freedFlow` phases; `categoryTotals` "updated from" logic; `everythingElse` (pieces replace the bucket, never both).

Scripts: /tmp/claude-0/s/000826007591/scratchpad/audit/t1.mjs to t17.mjs, lib.mjs.
