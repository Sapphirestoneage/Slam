# Audit 4: FI, projection, invest, whole-life, estate, aliyah math

Scope: js/math/projection.js, fi.js, firedrill.js, firesheet.js, withdraw.js, portfolio.js, invest.js, enough.js, lifetime.js, ladder.js, stress.js, ranges.js, agestart.js, assets.js, estate.js, aliyah.js. Callers read where needed: js/math/metrics.js, js/plan.js, js/math/foo.js, js/lifetime/inputs.js, js/ui/plan-ui.js, js/solo/invest.js. Read-only: nothing in the repo was changed.

Scripts (all runnable with `node`): /tmp/claude-0/s/000826007591/scratchpad/audit/h.mjs (household builder) and t1.mjs to t11.mjs.

Households used (today = 2026-12-15, take-home basis unless noted):
- **Young**: 24, $3,170 take-home, $1,737/mo spending ($1,433 surplus), $21k cash + $30k brokerage ($51k liquid).
- **Couple**: 40, couple, $9k take-home, $6k spending, $30k cash + $300k brokerage.
- **Late**: 58, $7k take-home, $5k spending, $20k cash, $800k 401(k) + $100k brokerage.
- Edges: $0 saved/$0 surplus, negative surplus, $0 spending, no age, age 70 and 80, FI age at or before today's age, 0% return, 0 withdrawal rate.

Independent check: the closed form n = ln((T(g-1)+c)/(P(g-1)+c))/ln g, with g = 1.07^(1/12), matches `fiDate` to the month on all 6 test cases (t2.mjs). The engine uses (1+r)^(1/12), not r/12. With r/12 the result would be 2 to 3 months sooner. Every FI-date function returns the same month on the same input: M53 (metrics), `project()` in plan and today modes, the ladder FI marker, bigDeals baseline, the fiStress 4% x 7% cell, and fiRangeOf base. For example 179 / 189 / 76 months for the three households.

---

## Critical (a wrong money number someone would act on)

### C1. "Hopeful 12%" is a nominal return fed into a real-dollar engine
- **Where**: js/ui/plan-ui.js:159-166 (`HOPEFUL = 0.12`, `setA({ realReturn: v })`). data/reference-2026.json `presets.realReturn.values` includes 0.12, labelled "Hopeful (no inflation taken out)". It is consumed as a real rate in js/math/fi.js:59 (`g = (1 + realReturn) ** (1/12)`), the same in projection.js:254 and lifetime.js. bigDeals (fi.js:148) also puts it in the Return row.
- **What is wrong**: the screen says the 12% has no inflation taken out (nominal). The FI number is in today's dollars and the engine treats 12% as 12% *after* inflation. Inflation is never applied. The real equivalent at the app's own 2% inflation is 1.12/1.02 - 1 = 9.8%.
- **Reproduction** (t2/t7, `fiDate`): Young household, 179 months at 7% real, 154 at 9.8% (the honest Hopeful), **139** as shown. Couple: 183 / 150 / **131**. Hopeful is about 1.3 to 1.7 years too early on top of being an optimistic rate. bigDeals reports the Return row spread as 51 months, and 30 of those come from the mislabeled preset.
- **Why people balk**: a planner sees 12% nominal (a Ramsey number) set next to today's-dollar spending, the textbook real/nominal mix-up. A user picks "Hopeful", sees FI 3 to 4 years sooner, and may cut saving.
- **Fix**: store Hopeful as (1.12)/(1+inflation)-1 (9.8% real), or drop it. Never write a nominal rate into `assumptions.realReturn`.

---

## High (visibly wrong or contradictory)

### H1. Plan and Whole life contradict each other by years for the same household (FI number ignores Social Security and tax)
- **Where**: js/math/metrics.js:360 (M50 = spending x 12 / WR, gross of Social Security, and pretax dollars counted at face value). Against js/lifetime/inputs.js:52-80 (`lifeOf`: Social Security from the claim age, taxes, RMDs).
- **Reproduction** (t5.mjs, gross pay entered so Social Security can be estimated):
  | household | Plan FI date (M53) | Whole life, smooth | Whole life, history-safe |
  |---|---|---|---|
  | Young | age 37.7 | 33 | 38 |
  | Couple | age 54.8 | 48 | 53 |
  | Late (58, $800k 401(k)) | **age 63.8, needs $1.5M** | 58 | **58 (stop now, $900k)** |
- **Why people balk**: the 58-year-old reads "FI in Apr 2033, need $1.5M" on Plan and "you can stop today" on Whole life. A planner sees one number that ignores Social Security entirely and treats a pretax $800k as fully spendable (the flat 15% "True FI" appears only inside FOO step 9). MATH.md flags this as a known simplification, but nothing on Plan says so and the two screens never reconcile.
- **Fix**: show the Social Security-net FI test (projection's `fiNet`, already built) or a "Whole life says X" line beside the M53 date. Gross up the pretax share of the FI number by an effective tax rate.

### H2. Whole life drops Social Security silently when only age (not birth year) is typed
- **Where**: js/lifetime/inputs.js:38-39 (`born = p.birthYear != null ? ... : null`; `ssFor` returns 0 when `born == null`). The only note is "No pay on file", which fires only when gross is missing. projection.js:72 `peopleOf` does fall back to `p.age`, so the two engines disagree.
- **Reproduction** (t5.mjs): Late household, same numbers except birthYear vs age only. ssYearly is $42,759 vs **$0**. The history-safe stop age moves **58 to 63** and the need at stop moves $900k to $1.41M.
- **Fix**: derive `born` from `p.age` (as `peopleOf` does), or add a note "Social Security not counted: add your birth year".

### H3. "Quiet Quitting FI: reached" with $0 invested and no surplus
- **Where**: js/math/foo.js:54-57 (`yearlyMinimum = IRA limit $7,500`, QQ = max(0, ...)). js/math/ladder.js:94-96 (`reached = investedKnown && invested >= target`, so 0 >= 0).
- **Reproduction** (t3.mjs): the "zero" household (take-home = spending, $0 invested) and the negative-surplus household both show the ladder marker `qq: 0, reached`. So does every young household. 41 years of $7,500 at 7% is about $1.6M, so the target is $0.
- **Why people balk**: a person who cannot save anything is told they reached a FI milestone. The formula also assumes they put $7,500 a year in, which their surplus cannot cover.
- **Fix**: QQ is reached only when the surplus (or payroll saving) covers `yearlyMinimum`. Otherwise show it as not reachable on this path.

### H4. The solver gives nonsense when the FI age is today or past, or the target cannot be hit
- **Where**: js/plan.js:95 (`months = Math.max(1, round((fiAge - age)*12))`). js/math/fi.js:174-175 (`bisect` returns null, then `Math.ceil(null)` = 0).
- **Reproduction** (t8.mjs, t2.mjs): Young household with FI age 24 or 20 shows **"Invest $490,931 a month, $489,498 more than now"** and "Or spend no more than $110 a month". `solveMonthlySaving({..., months: 0})` returns **"Investing $0 a month reaches $521,100 in 0 months."** M54 at FI age 20 says "for each of the 0 years to age 20 ... you could stop adding and still reach FI at 20".
- **Fix**: when `fiAge <= age` show "pick an age after today". In `solveMonthlySaving`, return `needs(...)` when `bisect` gives null.

### H5. FI dates past life expectancy are shown as ages ("FI at 103")
- **Where**: js/math/fi.js:56-63 (cap of 840 months whatever the age). js/ui/plan-ui.js:46 (`ageAt` prints the age). Coast at fi.js:117-122.
- **Reproduction** (t8.mjs): an 80-year-old with $10k invested and $1k/mo surplus gets M53 = 276 months, "At 103". A 70-year-old gets FI at 86. Coast FI for the 80-year-old reads "$600,000 ... for each of the 0 years to age 65 ... still reach FI at 65".
- **Fix**: cap the search at life expectancy (`ref.defaults.lifeExpectancy`) and say "not before 90 on this path". Coast needs `retireAge > age`, otherwise needs a later age.

### H6. The New York estate "cliff" ignores the marital deduction
- **Where**: js/math/estate.js `esHeirs`, `ny: { state: total > cliff ? 'over' ... }`. It uses `total`, while federal correctly uses `fedBase = total - toSpouse`.
- **Reproduction** (t10.mjs): $8M taxable account, all to a spouse. Federal reads "under". NY reads **"over" the cliff, room $0**.
- **Why people balk**: NY allows an unlimited marital deduction. A couple is told their whole estate falls off the NY cliff and may pay a lawyer for a credit-shelter plan built on a wrong premise.
- **Fix**: compare `fedBase` (total less what goes to a citizen spouse) with the NY line and cliff.

### H7. Aliyah "remote" shows Israel taxes as $0 and $2,229/month more left, because the unpriced items count as 0
- **Where**: js/math/aliyah.js `aliyahOf`. `usStill = (x.usTaxAbroad ?? 0) / 12`. `loose` national insurance counts `x.niOther ?? 0`. With `window`, the 0% olim rate zeroes Israeli income tax.
- **Reproduction** (t10.mjs): $120k US remote job, ₪3.6/$, year 1 in the window. US tax is $2,229/mo. Israel tax is **$0/mo**. "Left" is $6,200 vs $3,971, which reads as +$26.8k a year in Israel.
- **Why people balk**: under the US-Israel totalization agreement a US employer normally keeps withholding FICA (about $765/mo here). With a 0% Israeli rate the foreign tax credit is empty, so US income tax above the foreign earned income exclusion stays. The items are listed in `notPriced`, but the headline difference is presented as a result.
- **Fix**: while `usTaxAbroad` or `niOther` is unpriced, show the difference as "before what is not priced yet", or withhold the total. At least keep FICA on the US-employer remote path.

---

## Medium (misleading or questionable assumption)

### M1. Return presets are optimistic and not sourced to the market
- data/reference-2026.json `presets.realReturn` and `pace`: Pessimistic 6%, Likely 7%, Optimistic 8%, all real, for a whole mixed portfolio. The registry source is "Your Oct 28 answers" (js/registry/assumptions.js:148). Planners use about 4 to 5% real for a balanced mix. MATH.md itself rates "7% real everywhere" as high. The Plan page offers nothing under 6% (fiStress has 3/5/7, but only on its own card).
- **Fix**: add a 4% or 5% real pace and cite a source (for example the Vanguard or JPM long-term capital market assumptions, or the SBBI history).

### M2. FI numbers can come out negative, zero or "∞"
- fi.js:27 and :42. Spending $0 gives FI number $0, so the FI date is "0 months" and every marker shows Reached with $0 invested (t3 "zeroSpend": `fi:0R coast:0R fat:0R`). A withdrawal rate of 0 gives "$∞". Barista FI with part-time pay above spending gives **-$500,000** (t2). Negative spending gives -$25,000.
- **Fix**: `fiNumber` needs spending > 0 and rate > 0. Clamp Barista at 0 and say "part-time pay covers it".

### M3. "Invest or pay debt" heat map compares a real return with a nominal APR
- js/solo/invest.js:114 passes `X.realReturn` (7% after inflation) into `ivHeat`. js/math/invest.js `ivHeatCell` sets it against a nominal APR, compounds the debt monthly and the investment yearly. At an 8% APR the grid says "pay the debt". In like terms (about 9% nominal) investing is about even or ahead.
- **Fix**: pass real + inflation (or compare against APR - inflation), and compound both monthly.

### M4. The FIRE sheet puts FI a calendar year earlier than M53
- js/math/firesheet.js:33-36. Row k = 0 is labelled the current year and gets a full year of growth and saving, even in December. Young household: the sheet crosses FI in the row "2040, age 38". M53 says Nov 2041 (t11.mjs).
- **Fix**: label row k as the 12 months from today, or start the first row with a part-year.

### M5. Whole-life tax: fixed Social Security thresholds in real dollars, no Rule of 55
- lifetime.js:18: the provisional-income thresholds ($25k/$34k, $32k/$44k) are fixed in nominal law, but the engine works in today's dollars and keeps them constant. Real thresholds fall about 2% a year, so taxed Social Security is understated, more so the later the year.
- lifetime.js:52/131: `PENALTY_AGE = 60` with no Rule of 55. The late household stopping at 58 pays a $1,949 penalty at 59 (t6.mjs). portfolio.js `accessRule` tells the same user that a 401(k) opens at 55 after leaving the job.
- **Fix**: deflate the Social Security thresholds by inflation each year. Waive the penalty on 401(k)/403(b) money when the stop age is 55 or later.

### M6. Whole life counts $0 health cover before 65 by default
- js/lifetime/inputs.js:17 `DEFAULTS.health: 0`, shown as the chip "Not counted". For the late household stopping at 58, that is 7 years with no premiums, likely $8k to $15k a year. It is a visible choice, but the default makes every early stop look cheaper.
- **Fix**: default to a typical benchmark premium for the age (the data has `healthAfter65`; add one for before 65) and keep the ACA credit on.

### M7. The projection engine (M9P) disagrees with M53 once a FI age comes before the M53 date
- projection.js:173 stops work at `fiAge`. Young with FI age 35: work stops at 35 with $367k against a $521k FI number, and FI is reported at **54** (t9.mjs). Plan's M53 says Nov 2041 (38.9). No flag says work stops below the FI number. It is not on a screen yet (imported only by js/registry/math.js), so this is latent.
- **Fix**: add a "stops before FI" flag, and when the projection reaches screens show both dates with the reason.

### M8. Aliyah leaves out the mandatory Israeli pension deduction from monthly cash
- aliyah.js: `pension = pay * 0.06` is shown as info only ("not taken off the month"). It is a compulsory payroll deduction, so the Israel "left" is overstated by 6% of pay on the salaried scenarios.
- **Fix**: take it off "left" and show it as saving, as a 401(k) would be.

### M9. The Coast FI marker date uses today's Coast number as a fixed target
- ladder.js:96 calls `monthsTo(m, coastTarget)`. The Coast number falls each month as the stop age gets closer, so the projected Coast date is later than it should be (small for most, larger for people far from it).
- **Fix**: search the first month k where balance(k) >= FI / (1+r)^((retireAge-age) - k/12). js/math/recalc.js `rcCoast` already does this.

---

## Low (polish)

- **L1.** Progress shares are not capped. fi.js:129 `pctToFi` reads "fi 200.0%". firesheet `pctToFi` reaches 44.8 (4,480%) late in life. portfolio.js `hsaProgress.share` goes over 1 when someone over-contributes. Clamp for bars and say "past it" in words.
- **L2.** The RMD table stops at 100 (withdraw.js UNIFORM, lifetime.js:38 `Math.min(100, age)`). Age 101+ uses 6.4, while IRS Pub 590-B runs to 120 (down to 2.0).
- **L3.** projection.js:263 sets age markers at 73 for everyone. For people born 1960+ RMDs start at 75 (lifetime gets this right via `rmdAge`).
- **L4.** `baristaGap` (fi.js:225) says "$500,000 you do not have to save" while `baristaFiNumber` adds health cover: two Barista answers for the same inputs.
- **L5.** portfolio.js `rothLog` uses this year's IRA limit ($7,500) for last year's still-open tax year ($7,000 for 2025).
- **L6.** `daysCovered` (firedrill.js) gives NaN when `cash` is undefined (`Math.max(0, NaN)`).
- **L7.** In lifetime, Roth balances held today are all treated as growth locked until 59½ (stated in notes). This is conservative, but a long-held Roth IRA's contributions are reachable.

---

## Checked and correct

- `fiDate` monthly compounding (1+r)^(1/12), grow-then-add, matches an independent closed form exactly. It is monotone: more saving or a higher return never moves the date later (return sweep -5% to 15%; take-home sweep $2,000 to $6,000 in $25 steps with a 24% card and big e). A $1 change moves it at most 1 month, and `fine` gives days.
- All FI-date functions agree on the same input: M53, `project()` plan and today, ladder FI marker, bigDeals baseline, fiStress cell, fiRangeOf base, the plan.js milestone `monthsTo`.
- Edge inputs give "Not on this path within 70 years", not NaN or Infinity: $0 saved with $0 surplus, negative surplus, a -100% return. A null age gives "needs age" for Coast, and FI dates still compute.
- Annual engines (lifetime.js `through`, firesheet.js `fireThrough`) give the same year-end total as the monthly M53 path.
- Coast FI = FI / (1+r)^years (annual, the same effective rate as M53).
- The withdrawal rules match their sources: 4% Bengen/Trinity, Guyton-Klinger style guardrails (20% bands, 10% steps), floor and ceiling, endowment %, CAPE rule 1.75% + 0.5/CAPE (Big ERN), RMD method with the 2022 Uniform Lifetime Table 73 to 100 (values verified).
- Lifetime tax pieces: the 2026 long-term gain bands (Rev. Proc. 2025-32) and their stacking on ordinary income; the provisional-income formula; 2026 ACA applicable percentages 2.10% to 9.96% with the 400% cliff; the 2025 poverty guideline $15,650 + $5,500; IRMAA two-year lookback; RMD at 73 or 75 by birth year (SECURE 2.0); 5-year Roth conversion seasoning; withdrawal order taxable, Roth basis, pretax (penalty), Roth growth before 59½.
- Stress tests: real stock and bond pairs kept together, seeded shuffle, replay over every 1871+ window. Cycles that need a CAPE skip pre-CAPE years.
- Contribution limits 2026 (401(k) $24,500 plus $8,000 or $11,250 at ages 60 to 63, IRA $7,500 plus $1,100, HSA $4,400 or $8,750 plus $1,000, 415(c) $72,000). The catch-up by age at year end is right.
- Account access rules (Roth 5-year/59½, Rule of 55 for 401(k)/403(b)/TSP, 457 at separation, HSA at 65) are stated correctly in portfolio.js.
- Vanguard-style glide path in invest.js `ivGuide` (90% stocks until 25 years out, then 50% at retirement, then 30% seven years after).
- Estate: federal exclusion $15M (2026, P.L. 119-21), marital deduction on federal, the 10-year rule with eligible-beneficiary exceptions (spouse, not more than 10 years younger, disabled, minor child to 21), and no year-10 lump when RMDs had started.
- Aliyah: the olim credit-point schedule (1/3/2/1 over 12/18/12/12 months; yearly averages 1, 3, 2.5, 1.5, 0.5 verified), 2026 bands with the widened 20%/31% bands, the national insurance reduced and full bands, and a 10-year foreign income exemption flagged as an accountant question for work done in Israel.
- enough.js: `enEnough` is linear in spending, the Pareto cut and creep growth are on monthly averages, and empty is not zero throughout.
- MATH.md section 6 formulas (M50, M53, M54, M70, the safer 3.5% line under 45) match the code. Its "five flags" are accurate but understate C1 (Hopeful) and H1 (no reconciliation with Whole life).
