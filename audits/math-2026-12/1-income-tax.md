# Audit 1: income, tax, pay, gig, cliff, benefits, Social Security, career

Scope: js/math/income.js, taxcore.js, taxreturn.js, paylayers.js, earnings.js, raise.js, match.js (this is the fixture
comparer, not the employer match; M15 lives in income.js), gig.js, gigplan.js, shiftpnl.js, cliff.js, benefitsplan.js,
socialsecurity.js, coachfee.js, jobs.js, career.js; data/reference-2026.json.
Method: read every function, then ran scratch scripts (t1.mjs to t8.mjs in this folder) on realistic households and on
edge inputs. Every reproduction below is from those runs (Node, today's repo, nothing edited).

Severity: Critical = a wrong money number a user would act on. High = visibly wrong or contradictory. Medium =
misleading or a questionable assumption. Low = polish.

---

## Critical

### C1. 401(k) and HSA/FSA deferrals are never capped at the 2026 limits
- Where: js/math/income.js:446 (`k401`), :448 (`others`), used by rowCore :458-:476.
- What: the 401(k) is `gross x contributionPct` with no ceiling; HSA/FSA is `hsaFsa x paychecks` with no ceiling. The
  limits ($24,500 / $8,000 / $11,250 at 60 to 63; HSA $4,400 / $8,750) are in reference data but not read here.
- Repro (t2.mjs): Job, gross $200,000, every 2 weeks, contributionPct 30% -> `pretax = 60,000` (limit 24,500).
  Job, gross $80,000, hsaFsa $500 a paycheck -> `pretax = 13,000` (self-only limit 4,400).
- Why it matters: federal and NY tax fall by the bracket rate on $35,500 (about $12,000 a year at 35% in the first case),
  take-home drops by far more than real paychecks would (payroll stops deferring at the limit), and the savings rate and
  FI date are inflated by money that can never go in. A planner would catch this instantly; a user would not.
- Fix: clamp the elective deferral to limits['401k'] (+ age catch-up) per person and HSA to the coverage limit, and say
  so on the row ("the plan stops at $24,500").

### C2. The marginal and effective rates for a two-earner couple are worked on the combined gross (wage base applied once)
- Where: js/math/income.js:330-341 (`taxRates`, M14), called with the household's combined gross from
  js/math/scorecard.js:64, js/ui/profile.js:235, js/journey.js:329, js/sheet/context.js:34, report-ui fallback.
- What: `taxRates({ gross: 300000, joint })` runs FICA as if one person earned $300k: Social Security stops at $184,500,
  so the FICA marginal is 1.45% and FICA total $16,239. Each spouse really pays 6.2% to their own wage base.
- Repro (t8.mjs): couple $150k + $150k, Married jointly.
  `taxRates` -> marginal 25.45%, FICA marginal 1.45%, effective 21.90%.
  `householdRates(householdTax(...))` (Taxes screen) -> marginal 32.55%, FICA marginal 8.55%, effective 24.29%.
  FICA $16,239 vs $23,400 (understated by $7,161 a year).
- Why it matters: the Scorecard / Profile / Journey say "the next dollar is taxed at 25%" while the Taxes screen says 33%
  for the same household. Roth vs traditional, the value of a pre-tax dollar and the raise math all read this rate.
- Fix: delete the combined-gross path; every caller reads `householdRates` (per-person wage base, Additional Medicare,
  1099 rows).

### C3. People 65 and older: the extra standard deduction and the $6,000 senior deduction are missing from the web app's federal tax
- Where: js/math/income.js:61-73 (`federalTax`) and :128-:176 (`householdTax`): no age input. `tax.seniorExtra`
  ($2,050 single/HoH, $1,650 per spouse) and `tax.seniorBonus` ($6,000 a person, 2025 to 2028, 6% phase-out over
  $75k/$150k MAGI) are in data/reference-2026.json and are read only by the SLAM app (app/js/math/tax.js).
- Repro: a 67-year-old single with $50,000 of W-2 pay. App: taxable $33,900, tax $3,820. Correct 2026: taxable
  $25,850 (16,100 + 2,050 + 6,000 off), tax about $2,854. Overstated by about $966 a year ($80 a month). A married
  couple both 65+ is overstated by about $1,830.
- Why it matters: the two apps of the same product give two federal taxes for the same person, and the retirement-age
  persona (the one claiming Social Security) sees the wrong take-home.
- Fix: pass the ages into householdTax and add seniorExtra + the phased seniorBonus to the deduction (share the
  SLAM app's function through taxcore.js).

### C4. No state income tax outside New York (41 states with a wage tax)
- Where: js/math/income.js:98-106 (`stateTax`), :128 (householdTax `st`), stateTaxLine :249-:254.
- What: only `tax.state.NY` exists; every other state with a wage tax is counted as $0.
- Repro: $120,000 MFJ in California, Illinois, Georgia, etc.: take-home includes $0 state tax. In California that is
  roughly $4,000 a year missing (confidence: medium on the exact dollars, high that it is several thousand). When the
  user types take-home instead, grossFromTakeHome solves a gross that is too low, which then feeds MAGI, the cliff,
  Social Security and the retirement base.
- It is disclosed in one line ("not counted yet: Phase 5"), but the number itself is used by every screen without a
  flag.
- Fix: until other states exist, mark take-home and every rate as "Guess, without state tax" on the number itself, or
  use a flat state-average placeholder from reference data with a source.

---

## High

### H1. A gig worker's "next dollar" rate leaves out self-employment tax entirely (and two functions disagree)
- Where: js/math/income.js:265-268 (`householdRates`: `mine` drops 1099 rows, so `ficaMarginal = 0` when a person has
  only 1099 income); :336 (`taxRates`: uses 7.65% for selfEmployed).
- Repro (t1.mjs): Single, $60,000 1099 only.
  householdRates -> marginal 12.0%, FICA 0. taxRates (selfEmployed) -> 19.65%. quarterlySetAside -> "22 cents of each
  dollar". True next-dollar rate: about 25% (12% x (1 - 0.0707) + 15.3% x 92.35% = 25.3%; lower with QBI).
- Why: the Taxes screen, Shift P&L's cash-tips set-aside (shiftpnl.js:125 via unreportedTaxRate), truecost.js and the
  projection all read householdRates, so a gig worker is told 12% on one screen and 22% on another.
- Fix: in householdRates, add 15.3% x 92.35% (or 2.9% x 92.35% past the wage base) for a person whose last dollar is
  1099, and make taxRates call the same code.

### H2. taxRates ignores the Additional Medicare 0.9% in the marginal rate
- Where: js/math/income.js:336.
- Repro (t1.mjs): Single $250,000 W-2: taxRates marginal 33.45% (FICA 1.45%); householdRates 34.35% (FICA 2.35%).
  NY/NYC same household: 44.18% vs 45.08%.
- Fix: same as C2 (one function).

### H3. A one-tap raise on a Platform row raises the amount by 7.3%, not 10%
- Where: js/math/raise.js:12-16 and :26-32. A Platform row's `amount` is the gross a month (before the platform fee),
  but raiseOf treats it as take-home: it scales `amount` by takeHomeAfter / takeHomeBefore. Also asGross rewrites the
  row as `basis: 'Gross', per: 'year'` and platformOf then takes the fee off a second time, so t1 - t0 is too small.
- Repro (t7.mjs, maya persona turned into an OnlyFans 1099 row at $5,000 a month): +10% -> patch `amount: 5363`
  (expected 5,500); takeHomeAfter $3,094 a month vs $3,147 when the row is really set to $5,500.
- Fix: for Platform rows patch `amount: round(r.amount * (1 + pct))` and work t0/t1 on the Platform row itself.

### H4. Social Security claimed at 62 while still working: the earnings test is known but the full benefit is still counted
- Where: js/math/socialsecurity.js (header line 19, "Not in"); projection.js:319 only adds a note.
  `socialSecurity.earningsTest` ($24,480, $1 for $2) is in reference data.
- Repro (t5.mjs): born 1964, $60,000 pay, claims at 62 and keeps working: benefit $1,642 a month ($19,705 a year) is
  counted. SSA would hold back ($60,000 - $24,480) / 2 = $17,760 of it, leaving about $1,945 for the year.
- Why: this is exactly the "62-year-old claiming" household; the plan shows about $17,800 a year that will not arrive
  (it comes back later as a higher benefit at FRA, which is also not modelled).
- Fix: apply the held-back amount in each year before FRA while pay > exempt line, and add it back as the FRA
  recomputation.

### H5. The marketplace cliff prices every adult at age 40, and children not at all outside NY
- Where: js/math/benefitsplan.js:120 (`bpBenchmark`: `benchmark40 x 12 x adults`). `cliff.acaAgeCurve` is in the data
  but read only by the SLAM app.
- Repro (t4.mjs): Texas couple at 401% of the line: the cliff shows $8,864 of lost help. At 60 the benchmark is
  2.12x the age-40 price, so the real loss is about $28,000 a year (help = benchmark - 9.96% of income).
- Why: the 400% cliff is the largest single number on the cliff screen for pre-Medicare early retirees; it is
  understated by a factor of two to three for the users it matters to most.
- Fix: bpBenchmark multiplies by acaAgeCurve for each adult's age (NY and VT flat) and adds the child rate per child.

### H6. FICA is charged on Section 125 deductions (health premium, HSA/FSA, commuter)
- Where: js/math/income.js:307-312 (`takeHomeFromGross` calls `fica({ gross })`) and householdTax :160-:166 (FICA on
  `r.gross`, pretax ignored). Premiums, payroll HSA, health/dependent-care FSA and commuter benefits are exempt from
  Social Security and Medicare; 401(k) deferrals are not (that part is right).
- Repro (t2.mjs): $60,000 gross, premium $200 every 2 weeks ($5,200 a year): take-home drops by $4,576, should drop by
  $4,178. FICA overstated by $398 a year. Family coverage + HSA of $15,000 -> about $1,150 a year.
- Also: MATH.md line 25 says these are "before-tax deductions" without saying FICA is still charged on them.
- Fix: pass a `ficaExempt` amount (premium, hsaFsa, benefitPretax) separately from the 401(k) and subtract it from the
  FICA base in both functions.

### H7. Self-employed: no QBI deduction anywhere (federal tax overstated about 20% for typical sole owners)
- Where: income.js federalTax :61 and householdTax :167; gigplan.js (set-aside, price floor). js/solo/gig.js:18 says it
  is left out "on the safe side".
- Repro (t1.mjs, t6.mjs): $60,000 1099, single: federal $4,511. With the section 199A deduction (20% of QBI, capped at
  20% of taxable income = $7,932) it is about $3,559: $952 too high. $20,000 of gig profit on top of an $80,000 job:
  set-aside 34.6% vs about 30.5% with QBI.
- Why: OBBBA made QBI permanent; every gig persona over-reserves and the price floor (gigRate) is set too high.
  Acceptable as a disclosed conservative choice for the set-aside, but not for take-home and the effective rate.
- Fix: add QBI (below the 2026 threshold, $201,750 single / $403,500 joint per Rev. Proc. 2025-32; confidence medium on
  those two numbers) to federalTax/householdTax for 1099 rows.

---

## Medium

### M1. "Per paycheck" with no pay frequency: the pay is read as monthly, the deductions as every 2 weeks
- Where: income.js:12-21 (`monthlyFrom`: unknown period -> monthly, `roughly: true`) vs :441 (`perYear =
  PAYCHECKS[...] ?? 26`).
- Repro (t2.mjs): take-home $2,000 a paycheck, no frequency, premium $100 a paycheck, 5% 401(k): take-home $2,000 a
  month, solved gross $31,766; with "2 weeks" set: $4,333 a month, gross $64,852. The premium is counted 26 times a year
  in both. An unrecognised frequency string ("biweekly") does the same.
- Fast track fills in "2 weeks", but the record editor can leave it blank.
- Fix: one default for both (26, marked Guess), or refuse "paycheck" until a frequency is picked.

### M2. Child Tax Credit is never in take-home, so a typed take-home over-solves the gross for parents
- Where: income.js householdTax :186-:193 (CTC said apart), rowCore :469.
- Repro: $120,000 MFJ, 2 kids: take-home excludes the $4,400 credit ($367 a month). Most parents claim it on W-4 step 3,
  so their real paycheck is $4,400 a year higher; when they type that paycheck, grossFromTakeHome returns a gross about
  $5,500 too high, which then feeds MAGI, the cliff and the retirement base.
- Fix: ask "Do your paychecks already count the children (W-4 step 3)?" and, if yes, take the CTC off the withholding
  used to solve the gross.

### M3. Identical jobs show very different tax depending on record order
- Where: income.js:128-:176 (stacking: each row's share is the tax it adds on top of the rows before it).
- Repro (t3.mjs): couple, each $150,000, joint: row A federal $15,340, row B $34,128.
- Why: users read "my job pays $34k of tax, yours $15k". The stacking is a defensible choice for a second job or a side
  hustle, but for two equal earners it looks arbitrary and flips when the rows are re-ordered.
- Fix: for W-2 rows of different people on one joint return, split the return's tax pro rata by taxable income; keep
  stacking for 1099 and unemployment on top.

### M4. New York's tax benefit recapture is not modelled (disclosed in the data source only)
- Where: data/reference-2026.json tax.state.NY.source; income.js stateTax.
- Repro (t1.mjs): Single $250,000 in NYC: NY tax $13,962. With the recapture (NY AGI over $107,650 claws back the lower
  brackets; at $242k taxable it is close to a flat rate) it is about $15,900 (confidence: medium on the exact figure,
  high that it is roughly $1,500 to $2,500 too low).
- Fix: add the recapture worksheet (IT-201 instructions) or say on the NY line that over $107,650 the tax is
  understated.

### M5. Social Security estimate: a missing stop age gives "$0 a month ... for 0 years"
- Where: socialsecurity.js:67-71 (`stopAge ?? 0`).
- Repro (t5.mjs): stopAge null -> "About $0 a month at full retirement age (67), estimated from $60,000 a year for 0
  years". Fix: default to `defaults.retireAge` (65) as a Guess.

### M6. Social Security estimate can exceed the 2026 maximum benefit
- Where: socialsecurity.js:67-71 (wage base taken for all 35 years at today's value).
- Repro: $250,000 earner -> PIA $4,369 at FRA. The most anyone retiring at FRA in 2026 can get is about $4,152
  (confidence high on the order). Overstated about 5% for every high earner.
- Fix: cap the estimate at the SSA maximum for the year of FRA, or index the historical wage bases.

### M7. Dependent care FSA is valued without the child care credit it replaces
- Where: benefitsplan.js:59-68 (`bpDcfsa` = put x rate). `tax.careCredit` (OBBBA: 50% down to 35% down to 20%) is in the
  data, read only by the SLAM app.
- Repro: $60,000 MFJ, 2 kids, $12,000 of care, rate 19.65%: optimizer shows $1,474 a year for a $7,500 FSA. The FSA
  removes the same dollars from the credit (35% x $6,000 = $2,100), so the household is about $600 worse off.
- Fix: value the FSA as tax saved minus the credit lost on the dollars it takes.

### M8. Career: "the raise after tax" uses the federal bracket only
- Where: career.js:82, :88, :223 (`gainNet = gain x (1 - taxPct)`); js/solo/career.js:56 tells the user to pick "your
  top federal bracket".
- Repro: $10,000 raise at 22%: shown $7,800; with FICA it is $7,035, with NYC tax about $6,100. Payback years and the
  job-hop FI date are too optimistic by 10% to 25%.
- Fix: default taxPct from householdRates().marginal (which includes FICA and state).

### M9. Two jobs past the Social Security wage base: the second row's take-home assumes the refund in each paycheck
- Where: income.js:157-:160 (per-person base). Correct for the return, but the second employer withholds 6.2% on all of
  its pay. Repro (t3.mjs): $150k + $100k, one person: row B Social Security $2,139; its paychecks take $6,200. Row
  take-home (Gross-typed) is $338 a month higher than the stub. Fix: say "about $4,061 comes back when you file", as the
  tips line does.

### M10. Married filing separately reads the single table everywhere
- Where: income.js:58 (`filingKey`), :84, :146.
- Additional Medicare starts at $125,000 for MFS (code: $200,000); the 35% bracket ends at $384,350 for MFS (code:
  $640,600); the EITC is given to MFS filers (taxcore.js:34-44 never checks). Repro: `fica({ gross: 150000, filingStatus:
  'Married separately' })` -> no 0.9% (should add $225). Fix: add an MFS key to brackets and thresholds; EITC 0 for MFS.

### M11. Coach fee comparison sets one flat fee against 30 years of a 1% fee
- Where: coachfee.js:192-213. Math is right; the frame compares a one-time fee with a recurring one over 30 years.
  Fix: let the flat fee repeat yearly (or say "one fee, once" in the headline).

---

## Low

- L1. income.js:77-92: negative gross gives negative FICA and a negative take-home (`takeHomeFromGross({ gross: -5000 })`
  -> -$4,617.50). NaN gross -> `value: null, needs: []` (nothing listed as needed). Clamp to 0 / return needs.
- L2. EITC 3+ children, joint, end of phase-out: data has $70,224; the 21.06% rate and the single line ($62,974) imply
  $70,244 (Rev. Proc. 2025-32; confidence medium). The slope differs by 0.05%.
- L3. NY/NYC tax on 1099 income does not subtract half the SE tax (NY starts from federal AGI): $60k gig in NYC about
  $390 too high. income.js:171 (`sOwn`) and :102.
- L4. career.js:54 chip `yearly: 23500` is the 2025 401(k) limit; 2026 is $24,500 (js/solo/quick.js:239 too).
- L5. career.js:232 (`crRothTrad`): the traditional advantage at equal take-home is yearly x (n - l) / (1 - n), not
  yearly x (n - l); understated by 1/(1-n) (about 28% at a 22% rate).
- L6. taxRates text says "All income tax (... FICA ...)": FICA is not income tax. Wording.
- L7. EITC (cliff.js:178-180) is read on gross earnings including pre-tax 401(k) and on 1099 gross before half the SE
  tax; the EITC's earned income is net of both. Overstates earned income slightly near the phase-out.
- L8. The "By income" bill split (metrics.js:177-:181, outside my files but fed by incomeRow) uses each row's take-home
  before the household tax, not the take-home the screens show; for a joint couple the split can differ from the shown
  take-homes by a few points.

---

## Checked and correct (with runs)

Reference data, 2026 (confidence high unless noted): federal brackets single/joint/HoH and standard deduction
($16,100 / $32,200 / $24,150, OBBBA + Rev. Proc. 2025-32); SS wage base $184,500; 6.2% / 1.45% / 0.9% and the
$200k/$250k/$200k Additional Medicare lines; SE 92.35% and 15.3%; 401(k) $24,500, catch-up $8,000, 60 to 63 $11,250;
415(c) $72,000; 401(a)(17) $360,000; IRA $7,500 + $1,100; HSA $4,400 / $8,750 + $1,000; commuter $340; Roth phase-out
$153k / $242k; capital gains 0%/15% lines; SALT cap $40,400; CTC $2,200 / $1,700 refundable / $500 other dependent /
$200k-$400k phase-out at $50 per $1,000; EITC rows 0 to 2 children (all three lines consistent with the phase-out
rates); tips deduction $25,000, $150k/$300k, $100 per $1,000, 2025 to 2028; senior extra $2,050 / $1,650 and $6,000
bonus (data only); saver's credit lines; care credit (OBBBA); DCFSA $7,500; ESPP $25,000 / 15%; SS bend points $1,286 /
$7,749, 90/32/15, FRA table, 5/9 and 5/12 reductions, 8% delayed credits, 25/36 spousal, 82.5% survivor floor, COLA
2.8%, earnings test $24,480 / $65,160; Medicare Part B $202.90 and IRMAA lines; NY 2026 brackets and standard deduction;
NYC brackets; nine no-wage-tax states; mileage $0.725 (confidence medium).

Math verified by hand against runs:
- federalTax / byBrackets: $45k single $3,220; $120k MFJ $10,040; $250k single $51,304 (all exact).
- fica: $250k single $15,514; SE $60k $8,477.70 with the deductible half excluding the 0.9% (Schedule SE correct).
- householdTax: per-person SS base across W-2 + 1099 ($170k W-2 + $60k 1099: SE Social Security on $14,500 only,
  0.9% on the household's base over the line); couple Additional Medicare on the joint base; unemployment no FICA.
- CTC: nonrefundable/refundable split, 15% over $2,500, $1,700 a child cap, phase-out rounding up per $1,000.
- EITC: phase-in, plateau, phase-out on the larger of earned and AGI, NY 30%.
- Tips deduction: cap, phase-out, MFS none, shared across rows by tips.
- grossFromTakeHome inverts takeHomeFromGross exactly ($45k, $120k, $250k); take-home is monotone in gross from $0 to
  $800k in NY/NYC (no bracket cliff); the 401(k)% re-solve converges to the cent.
- Roth 401(k) and after-tax money leave take-home without lowering tax.
- Safe harbor: 90% / 100% / 110% over $150k, the $1,000 floor, the zero-tax prior year, four equal quarters.
- Solo 401(k) / SEP / IRA: 20% of (profit - half SE tax), the $360k pay cap, the $72k 415(c) total with catch-up on
  top, the per-person deferral shared with a job.
- Cliff: SNAP gross/net/benefit, the NY 150%/200% lines, the 400% ACA cliff (post-2025 law), applicable-percentage
  bands (the step at 133% matches the IRS table), health cost monotone in MAGI; break-even search.
- ESPP gain = put x d / (1 - d); HSA room after the employer's money; plan comparison light/typical/heavy.
- Social Security: PIA, early/late factors, spousal timing (from the later of the two claims), survivor 82.5% floor,
  claim age clamped to 62 to 70.
- paylayers: layers plus gap equal the line by construction; earnings, shiftpnl, jobs, coachfee: arithmetic consistent
  (Shift P&L's tax is the residual, so it ties to the row to the cent).
