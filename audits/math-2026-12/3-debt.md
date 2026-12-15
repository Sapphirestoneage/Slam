# SLAM audit 3: debt, cards, student loans, ratios, scorecard, sins

Scope: js/math/debt.js, cards.js, cardplan.js, studentloan.js, ratios.js, metrics.js (debt parts), scorecard.js, sins.js, js/registry/debt.js; cross-read with data/reference-2026.json, RULES, js/registry/math.js, MATH.md and callers in js/ui where a number reaches the screen.
Method: scratch scripts in /tmp/claude-0/s/000826007591/scratchpad/audit/t1.mjs to t10.mjs import the real modules (and build synthetic households through js/records.js Store plus metrics/scorecardOf). Payoffs were cross-checked against n = -ln(1 - rB/P)/ln(1+r). A 3,000-case fuzz of debtFirstPlan checked that more extra or more surplus never gives a later date or more interest.
Dates in the repros: now = 2026-12-15.

Severity: Critical = a wrong money number a user would act on. High = visibly wrong or contradictory. Medium = misleading or a questionable assumption. Low = polish.

---

## Critical

### C1. A 0% promo is ignored by "the one plan", the per-debt payoff, the card minimum and the carry cost
- **Where:** js/math/metrics.js:193-209 (the debt objects keep `promoEnd` but drop `promoApr`); js/math/debt.js:172 (`debtFirstPlan` charges `d.apr` every month and never looks at a promo); debt.js:14-19 (`cardMinimum` adds a month of interest at the go-to APR); debt.js:26-43 and 61-73 (M31/M32 ignore the promo); js/math/cardplan.js:514-519 (`carryCost`); ratios.js:133.
- **What is wrong:** The Debt form stores the go-to rate in `apr` and the offer in `promoApr` and `promoEnd` (lists.js:427). Only `payoffPlan` (debt.js:123) charges the promo rate. Every screen reads `debtFirstPlan` (metrics.js:382, plan-ui.js:414), and it charges the full APR from month 1.
- **Repro:**
  - Card $5,000, APR 27%, promo 0% to 2027-12, payment left at Minimum. Worked-out minimum $162.50 (real: 1% = $50). Per-debt payoff "53 months, $3,608 interest". With a $2,500 surplus the plan shows $168 of interest. The real figure is $0.
  - A $500 card at 0% to 2027-09 paying $25: `payoffPlan` gives 22 months and $44.54. `debtFirstPlan` and `payoffMonths` give 27 months and $171.74.
  - `carryCost` puts 27% a year on the promo balance.
- **Why people balk:** A planner sees interest charged on a 0% balance. The minimum is overstated by about 3x, so DTI, the surplus and the "Pay the minimums" plan are all off. The avalanche order also ranks the 0% card by its go-to rate.
- **Fix:** Pass `promoApr`/`promoEnd` through metrics and use one `rateAt(d, month)` helper in `debtFirstPlan`, `cardMinimum`, M31/M32, carryCost and intprin.

### C2. "If only the minimum is paid" holds the minimum flat
- **Where:** metrics.js:204-206 sets the payment to today's `cardMinimum` and treats it as a fixed payment. staples.js:794 labels it "If only the $X minimum is paid: ...".
- **Repro:** Card $6,000 at 29% on Minimum. The app says "$205 a month ... paid off in 52 months (Apr 2031)", about $4,549 of interest. If the real minimum (1% + interest, at least $25) is recomputed each month, payoff takes **261 months (about 22 years) and about $13,286 of interest** (t1.mjs).
- **Why people balk:** This is the classic Schumer-box fact that the CARD Act disclosure exists to show. Telling someone the minimum clears the card in 4 years, when it takes 22, is the wrong lesson at the exact moment it matters.
- **Fix:** Either recompute the minimum each month in the simulation (`paymentIsMinimum`), or relabel it "If you keep paying $205 a month" and add the true minimum-only line.

---

## High

### H1. A payment equal to the interest says "paid off in 1,488 months (Dec 2150)", and the "payment needed" never pays it off
- **Where:** debt.js:23 (`paymentNeeded = floor(B*apr/12)+1`) and debt.js:35 (`payment <= r*balance`, an exact float comparison).
- **Repro:**
  - `payoffMonths({balance:1000, apr:0.30, payment:25})` gives "paid off in 1488 months (Dec 2150)". This happens in 130 of the scanned cases where the interest is whole cents.
  - `paymentNeeded(6000, 0.29)` = $145. `payoffMonths` at $145 then says "never pays it off. It needs at least $145", which contradicts itself. The same happens for 12,000 and 13,200 at 29%.
  - At $146 the debt does clear, but in 209 months with $24,471 of interest. So "the smallest payment that ever pays it off" is a 17-year answer.
  - The plan engine returns `months: null` (never) for the same debt.
- **Why people balk:** A date in 2150 is nonsense. "Needs $145" followed by "$145 never pays it off" breaks trust instantly.
- **Fix:** Compare with a tolerance (`payment <= r*balance + 0.005`, or work in cents). Make "payment needed" a useful target, such as the payment that clears it in 60 months, and show the floor as "more than $X".

### H2. Interest-to-principal ratio shows 5,101,733,952,880,639x
- **Where:** ratios.js:133-138.
- **Repro:** `raInterestPrincipal({debts:[{balance:6000, apr:.29, payment:145}]})` gives value 5.1e15 with "Pays down the balance $0.00".
- **Fix:** Treat `principal < 0.005` as the `none` case.

### H3. A card paid in full every month counts as heavy debt
- **Where:** debt.js:11 (`isHeavyDebt` never checks `inFull`), scorecard.js:52 (its own copy), metrics.js:461-465 (the debt rule).
- **Repro:** A Visa with a $1,500 statement balance, payChoice In full, 24%. The Scorecard rates Debt as **Hole**: "$1,500 of heavy debt: Visa at 24.0%". Its payoff is "Interest a year on the heavy debt ... = $360", though no interest is paid. The FOO step reads "3" (heavy debt). The debt rule is on, with `toDebt` = $2,500 while `heavyMonths` = 0 (t5.mjs).
- **Why people balk:** A transactor is told they carry heavy debt and that it costs them $360 a year. This is the most common good-behaviour case.
- **Fix:** Add `&& !d.inFull` to `isHeavyDebt`, and make scorecard.js call `isHeavyDebt` instead of re-deriving it.

### H4. The Scorecard and the FOO disagree on a PSLF loan
- **Where:** scorecard.js:52 leaves out the `!d.forgiven` exclusion that `isHeavyDebt` has.
- **Repro:** A Grad PLUS loan, $60,000 at 8.5%, pslf Yes. The Scorecard says Debt **Hole** ("heavy debt"). `debtRule.on` is false, the heavy list is empty and the FOO step is 4 (t5.mjs).
- **Fix:** Use `isHeavyDebt` in `factsOf`.

### H5. Two different DTIs for the same household
- **Where:** js/ui/lists.js:177 and js/registry/math.js:433 (M36, and its sheet formula `SUM(Debt_payUsed)`) add `d.payment` for every debt. A card paid in full has `payment = balance` (metrics.js:203). scorecard.js:53 leaves in-full cards out.
- **Repro:** $72k gross, a $1,500 card paid in full and a $356 car payment. The Debt screen and the sheet's M36 show **30.9%**. The Scorecard says "payments take **5.9%** of gross" (t10.mjs). With a bigger statement balance the Debt screen crosses the 36% line while the Scorecard says Strong.
- **Fix:** Use one `dtiOf(x)` that skips `inFull` (or counts the issuer minimum, as lenders do), and point all three places at it.

### H6. The credit tip's "pay down $X" is wrong when a card has no limit typed
- **Where:** cards.js:138-139. `owed` adds every card's balance, but `overall` (the utilization) and `limit` only count cards with a limit.
- **Repro:**
  - Cards {4,000 / 10,000} and {3,000, no limit}. Utilization is 40%, and the tip says "Paying the cards down by about **$4,000**, to under 30%". $1,000 is enough.
  - At 30% utilization with a $2,000 no-limit card, it says $4,000 to reach 10%. $2,000 is enough.
- **Fix:** Compute `owed` over the cards that have a limit, the same set `utilization` uses.

### H7. "vs Avalanche" on the Debt payoff screen uses a different engine from the plan it sits beside
- **Where:** plan-ui.js:449 calls `orderCost` (debt.js:95-100), which runs `payoffPlan` with no surplus, the promo honoured and every freed payment rolled. The summary strip above it runs `debtFirstPlan` (plan-ui.js:414).
- **Repro:** The five-debt case with a $300 surplus and the custom order e, d, a, c, b. The screen shows custom at 93 months and $19,652, avalanche at 93 months and $19,529: $123 and 0 months apart. The "vs Avalanche" tile says **+$304 and 1 more month** (t3.mjs).
- **Fix:** Compute the cost as the difference of two `debtFirstPlan` runs with the same surplus, extra and `first`.

### H8. Federal student loans and IDR payments run through the card engine
- **Where:** metrics.js:356 (M31/M32 per debt), debt.js:172 (`debtFirstPlan` compounds monthly).
- **What is wrong:** Federal loans charge simple interest. RAP waives unpaid interest and forgives the rest. The general engine compounds the unpaid interest onto the balance.
- **Repro:** $45,000 federal at 6.5%, paying $150 a month (RAP-level, pslf No). Debt says "This payment never pays it off. It needs at least $244 a month." The Student loan page says "RAP: $142 a month for 360 payments ... then $27,000 forgiven". On the plan, the loan only clears because the car payment rolls onto it after month 61, giving 209 months (t9.mjs).
- **Why people balk:** The app tells an IDR borrower their plan "never pays off" while another page calls it the plan. That pushes them toward overpaying a loan that will be forgiven.
- **Fix:** For federal loans on an IDR plan, take the end month and forgiven amount from `repay()` (studentloan.js), or use simple, non-capitalising interest in the engine and mark them like `forgiven`.

---

## Medium

### M1. The plan engine and MATH.md disagree about rollover; `payoffPlan` and `debtFirstPlan` give different debt-free dates
- **Where:** debt.js:170-176 and 181. Freed heavy payments roll only while heavy debt is open; after that they go to investing, so low-rate debt never receives them. MATH.md section 4 still says "every payment freed by a cleared debt rolls to the first debt in the order".
- **Repro:** The same five debts with no surplus and no extra: `payoffPlan` gives 81 months, `debtFirstPlan` gives 93 months (t2.mjs). The `keyNumbers` fallback (metrics.js:451) and the `debtRerunOf` fallback (metrics.js:473) still use `payoffPlan`, so the number depends on which path runs.
- **Note:** This is defensible as a FOO choice, but it is undocumented and inconsistent.
- **Fix:** Update MATH.md, and drop the `payoffPlan` fallbacks (or give `payoffPlan` the same rule).

### M2. The RAP principal match over-credits
- **Where:** studentloan.js:61, `extra = toPrin < 50 ? min(50, toInt) : 0`.
- **What is wrong:** As the RAP rule is usually summarised (the 2025 law, HEA 455(q)), the Department tops the principal reduction up to $50, capped by the payment. The code adds up to $50 on top of whatever principal was paid, so the total reduction can approach $100.
- **Repro:** Interest $243.75 and payment $260 gives a reduction of $66.25 (statute reading: $50.00). The Dana test pins $61.25 a month (payment 231.25 against interest 220), where the statute reading gives $50. That overstates principal paid down by about $11 a month and understates the amount forgiven.
- **Fix:** `extra = toPrin < 50 ? Math.min(50 - toPrin, pay) : 0`. Confirm against the statute text first.

### M3. A $1 change flips Credit from Strong to Hole, and the text reads "30.0% used, over the 30.0% line"
- **Where:** scorecard.js:105, a hard `>` against 0.30 that overrides a 760 score.
- **Repro:** Balance $3,000 on a $10,000 limit reads Strong. $3,001 reads Hole (t5.mjs).
- **Fix:** Show one more decimal, or round before comparing. Consider a band where a strong score holds at OK.

### M4. Heavy debt by type alone: 0% medical plans, 0% BNPL and 8%+ mortgages
- **Where:** debt.js:11, LISTS.heavyDebt.
- **What is wrong:** A 0% hospital payment plan or 0% BNPL is "heavy". The surplus goes to it ahead of investing, and the Scorecard reads Hole with a $0 payoff. Any mortgage at or over 8% is also heavy.
- **Fix:** Make type-based heavy require apr > 0 (or a promo ending), or treat 0% type debts as low-rate.

### M5. A promo ending this month gets no warning and no payment
- **Where:** debt.js:241-246 (`monthsLeft` 0 returns null), debt.js:206-210 (YYYY-MM is read as the 1st, so it drops off once the 1st has passed).
- **Repro:** promoEnd "2026-12" on Dec 15: no line and no banner. promoEnd "2027-01" gives "$500 divided by the 1 months".
- **Fix:** Treat the current month as 1 month left and warn through the end of the month. Use the singular "month".

### M6. Student loan "lowest total" mixes units, and refinance compares against an assumed PSLF
- **Where:** studentloan.js:154 adds nominal `paid` to `tax` in today's dollars. studentloan.js:195 compares refinance against `lowestTotal`, which can be a PSLF row when pslf is "Not sure".
- **Repro:** The teacher persona: refinance at 5% over 10 years "is $44,444 more in all" than RAP with PSLF.
- **Why it matters:** That is fine for Yes. For "Not sure", the employer has not been confirmed.
- **Fix:** Compare `paidToday + tax`, and leave out PSLF rows unless pslf is Yes (or label them).

### M7. The Credit hole's payoff assumes 2% more APR on all debt
- **Where:** scorecard.js:188.
- **What is wrong:** This includes fixed-rate mortgages and federal student loans that a score cannot reprice. A $300k mortgage alone gives "$6,000 a year".
- **Fix:** Apply it to variable or new borrowing (cards, planned car or mortgage), or cap it.

### M8. No input guards in the money functions
- **Where:** debt.js:26-43, 14-19, 223-227, 76-80.
- **Repro:**
  - Negative payment gives "-20 months (Apr 2025)".
  - Payment 0 at 0% gives "Infinity months (undefined NaN)". A deferred 0% loan hits this.
  - Gross 0 gives DTI "Infinity%".
  - A negative APR gives "-$42 of interest".
  - A balance of -$100 gives "$50 of interest".
  - `cardMinimum` with balance -50 gives -50.
  - `feeApr` with amount 0 gives Infinity.
- **Fix:** Return `needs` for payment <= 0, gross <= 0, amount <= 0 and apr < 0. Treat balance <= 0 as 0 interest.

### M9. A 60-month car loan reads 61 months
- **Where:** debt.js:41 (`ceil`).
- **Repro:** $18,000 at 7% with the bank's $356.42 payment gives "61 months" with a last payment of $0.11. The exact payment is $356.4226.
- **Fix:** Fold a final remainder under $1 (or under 1% of the payment) into the last payment.

### M10. The current ratio counts personal and family loans as short-term debt
- **Where:** ratios.js:72.
- **What is wrong:** A 5-year personal loan is not a current liability. It deflates the "times your cash could pay off what comes due soonest" figure.
- **Fix:** Use cards, BNPL, payday and medical, or the next 12 months of installment payments.

### M11. The DTI denominator is job income only
- **Where:** scorecard.js:50, `x.grossAnnual`.
- **What is wrong:** 1099 and side income are left out of the denominator but debt payments are all in, so DTI is overstated for gig workers. Lenders count documented self-employment income.
- **Fix:** Use `grossAllAnnual`, or say "jobs only".

---

## Low
- **L1. Ties follow entry order.** Avalanche and snowball ties depend on the order debts were entered (debt.js:84-85, stable sort). Two 20% cards of $3,000 give X paid in month 19 and Y in 31, or Y in 23 and X in 31. Add a deterministic tiebreak (smaller balance, then id).
- **L2. Copy glitches:**
  - `payoffPlan([])` says "every debt is gone in 0 months with $0 interest".
  - debtFirstPlan text: "Every debt gets its own payment. every debt is gone..." (lower case after the full stop).
  - "the 1 months".
  - "$300 at 30.0% paying $8 a month" when $7.50 was typed (rounded to dollars).
  - The stepladder says "Before payments start (Nov 2025) they gather" in the future tense for a past date.
- **L3. Runaway interest on a never-ending plan.** A plan that never ends keeps `interest` = 5.2e15 (debt.js:199). It is hidden today because months is null, but any screen reading `.interest` without checking would show it. Cap it or set it to null.
- **L4. Debt-free card overstates the monthly amount.** `debtFreeCard.monthly` (debt.js:288) counts every payment plus the surplus "a month goes to debt", but after the heavy debt is gone only the own payments go to debt. `lastPayment` estimates with the highest APR.
- **L5. Credit health edges.** `creditHealth` gives a card opened in the future 0 months and does not flag it. Utilization can be negative with a credit balance (-20%). Clamp both.
- **L6. Student loan simplifications.** `interestDeduction` uses balance x APR, not the interest actually paid; on IDR the deduction is overstated. Stepladder ignores origination fees (1.057% Direct, 4.228% PLUS).
- **L7. sins.js check-in reason.** `snCheckinDue` tells a refund (amt <= 0) "Bills that are set by a contract are never asked about." Give it its own reason.
- **L8. MATH.md is stale.**
  - M34 rollover (see M1).
  - It says "Fee APR = fee x periods / balance", which matches the code, but the registry passes `balance || null` as the amount, so an amount of 0 becomes "needs".

---

## Checked and correct
- **Amortization:** M31 matches n = -ln(1 - rB/P)/ln(1+r), rounded up (2k@24%/$60: 55.48 to 56; 6k@29%/$180: 68.58 to 69; 45k@6.5%/$511: 120).
- **Interest and last payment:** M32 interest equals the month-by-month simulation to the cent, and the last payment is exact. 0% APR divides correctly.
- **Never pays off:** a payment below the interest is reported as never (with the float caveat in H1). The plan engines return `months: null` and "never clear every debt".
- **Card minimum:** M30 = max($25, 1% + interest), capped at the balance. This is a defensible issuer-style rule (aside from the promo, C1).
- **Rollover:** cleared payments roll to the next debt in `payoffPlan`. A debt's leftover payment in its last month joins the pool the same month.
- **Monotonicity:** across a 3,000-case fuzz, more extra or more surplus never delays the debt-free month, never delays the heavy-free month and never raises interest. Reversing the entry order gives identical results (except for exact ties, L1).
- **Orders:** avalanche, snowball, stress and hassle sort as documented. Promo-soon debts go to the top of their group. Custom order keeps heavy debt first.
- **Fee APR:** $15 per $100 every two weeks = 390%, the TILA simple-APR convention.
- **Utilization:** balances over limits for cards with a limit; over 100% is allowed (real over-limit). The scorecard and creditMove thresholds (30% and 10%) are consistent. FICO weights are cited correctly.
- **Student loans after the 2025 law:**
  - RAP bands: 1% to 10% of the whole AGI, $10 minimum, $50 per dependent a month, 360 payments, unpaid interest waived. The whole-AGI band is the statute's design, so $2 more income can add $50 a month; that is correct but worth a sentence.
  - IBR: 10% over 150% of poverty for 20 years (new borrowers), 15% for 25 years (old), capped at the 10-year standard payment.
  - The tiered Standard plan for loans from July 2026 (10/15/20/25 years by $25k/$50k/$100k). No IBR for July 2026 or later borrowers.
  - PSLF: 120 payments, tax-free. The tiered plan is excluded from PSLF.
  - IDR forgiveness taxed from 2026 (ARPA exclusion expired).
  - Simple, non-capitalising interest on federal loans in `repay`.
  - Subsidized loans accrue no interest in school or grace in the stepladder.
  - The interest deduction phase-out ($2,500; MFS none).
- **Ratios:** solvency, LTV, price-to-income, fixed/variable, volatility (population SD, months without data left out), human capital PV, longevity and windfall are all correctly formed. Zero denominators return `none`, not 0 or Infinity (except H2).
- **cardplan.js:** offer value, first-year net, 5/24 slots by month, months-to-earn and bestSetups all behave as described on spot checks. `carryCost`'s "interest a year = balance x APR" is a fair first-year approximation (aside from the promo).
- **sins.js:** no money numbers. Fading (half-life 30 days), quiz weight Q/(Q+E), the payday window, over-plan checks and the retake cadence work as documented. It is pure, with no NaN paths found.
