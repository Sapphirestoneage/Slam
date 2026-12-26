# Math audit, December 2026

A full read of the math in `js/math` (about 100 files), the screens that show it, and the `app/` math, done Dec 15 2026 by six reviewers working in parallel. Every finding was reproduced by running the real modules on synthetic households (no client data). Nothing in the code was changed by this audit.

The detailed reports, each with file:line, the reproduction, why it matters and a one-line fix:

| Report | Area | Critical | High | Medium | Low |
|---|---|---|---|---|---|
| [1-income-tax.md](1-income-tax.md) | pay, tax, gig, cliff, Social Security, career | 4 | 7 | 11 | 8 |
| [2-spending-cash.md](2-spending-cash.md) | spending, cash flow, households, home, giving | 3 | 5 | 10 | 10 |
| [3-debt.md](3-debt.md) | debt, cards, student loans, ratios, scorecard | 2 | 8 | 11 | 8 |
| [4-fi-invest.md](4-fi-invest.md) | FI, projection, whole life, estate, aliyah | 1 | 7 | 9 | several |
| [5-plan-layer.md](5-plan-layer.md) | the FOO, moves, Proposed, progress, ladder | 3 | 11 | 11 | 7 |
| [6-consistency.md](6-consistency.md) | the same number on different screens | 6 | 8 | 7 | several |

## The short version

The core engines are sound. Payoff months match the amortization formula to the cent; the FI date compounds correctly and never gets later when someone saves more; the 2026 brackets, limits, bend points and RAP rules check out. The problems are in what is fed to those engines, in duplicate engines that disagree, and in edge cases that reach the screen as Infinity or nonsense.

## 1. What would make a financial planner say "what is going on here"

Advice that is wrong or would cost the client money if followed.

1. **Roth over-contribution advice.** A monthly Roth contribution is read as the year's total (`flow.js:27`), and a "move" labels the whole surplus as a Roth deposit (`moves.js:325`). Someone already at $625 a month is told to put in $2,375 a month more. Following it means a 6% excise tax every year. (5: C1, C3)
2. **401(k) and HSA never capped.** 30% of $200k becomes $60,000 pre-tax; the limit is $24,500 (`income.js:446`). Tax, take-home and savings rate all wrong. (1: C1)
3. **"Hopeful 12%" is nominal, treated as after inflation.** FI dates 2 to 4 years too early on that preset. (4: C1)
4. **0% promo cards charged full APR** on the screens people read (`debtFirstPlan`, `cardMinimum`). A $5,000 0% card shows $3,608 of interest instead of $0. (3: C1)
5. **"If only the minimum is paid" holds the minimum flat.** $6,000 at 29% shows 52 months; with the real falling minimum it is about 22 years and $13,286 of interest. (3: C2)
6. **"Extra to debt" money appears from nowhere** in Current vs Proposed: debt is paid faster without investing going down. (5: C2)
7. **Couples' tax rates on combined gross**, so the Social Security wage base is applied once for two people: 25% shown, 33% real. Feeds the Scorecard and Profile. (1: C2)
8. **No state tax outside New York, no senior deduction in the web app, FICA charged on health premiums, no QBI for the self-employed, gig "next dollar" rate without SE tax (12% shown, about 25% real).** (1: C3, C4, H1, H6, H7)
9. **Rental mortgage counted twice**: once inside "net of its loan" rental income, again as a payment and as housing. Surplus $3,700 instead of $5,550; $555k added to one FI number. (2: C2)
10. **Order of operations slips**: with a 27% card the app says idle cash "could be invested"; with no age typed the emergency fund is skipped and money goes to the Roth; the cost of skipping the match is twice the real match. (5: H1, H3, H4)
11. **Tuition saving asks for $20,669 a month** for two kids because it pre-funds every school year before the first. (2: C3)
12. **Planner-level gaps**: the FI number ignores Social Security and tax on pre-tax money, so Plan says "FI at 63.8" while Whole life says "stop now at 58"; Whole life drops Social Security entirely when only age is typed; the NY estate cliff ignores the marital deduction; student loans on an income-driven plan run through the card engine. (4: H1, H2, H6; 3: H8)

## 2. What would make an average person say "hmm, this does not make sense"

Things anyone can see are wrong without knowing finance.

- **Infinity and impossible numbers on screen**: savings rate "-Infinity%", "Food Infinity%", interest-to-principal "5,101,733,952,880,639x", "$∞" FI number, runway of -0.23 months, "-20 months (Apr 2025)". (2: H4; 3: H2, M8; 4: M2; 5: H11)
- **Done before starting**: an empty file shows step 1 at 75% with steps 2 and 3 Done; "Quiet Quitting FI: reached" with $0 invested; $0 spending shows "FI now" and "Make work optional: Done". (4: H3; 5: H8, H11)
- **Dates that cannot be right**: "paid off in 1,488 months (Dec 2150)" for a payment that never pays it off; "FI at 103" for an 80-year-old; "Nov 2026 to Oct 2026"; "Invest $490,931 a month"; "$0 for 0 years" for Social Security. (3: H1; 4: H4, H5; 2: H2; 1: M5)
- **"Free to spend $2,370"** on Home right beside "Monthly surplus $1,200". (6: C4)
- **The calculator that cannot multiply**: $100 a month for 30 years shown as "$30,000 kept / $90,000 invested"; the real figures are $36,000 and $116,945. (2: H5)
- **Splits that do not add up**: 60% + 60% of a bill; a roommate's half counted as parental support. (2: H3, M3)
- **"30.0% used, over the 30.0% line"**, and $1 more flips Credit from Strong to Hole. (3: M3)
- **A card paid in full every month called heavy debt** on the Scorecard, with "$360 a year" of interest nobody pays. (3: H3)

## 3. The recalculations that make people stop trusting it

The moments a client changes something, or opens another screen, and the numbers jump.

1. **Three debt-free dates for one household**: Home and Plan say Jun 2031, debt.html says Jul 2030, start.html says Apr 2027. (6: C1)
2. **One checkbox moves the FI number by $120,000.** "My gut number includes debt payments" on or off, same money: FI number $521k vs $401k, FI 164 vs 135 months, emergency target $49,400 vs $17,100 for another household. Debt payments also stay in retirement spending forever, after the debt is gone. (2: C1; 6: C6)
3. **Good news makes things worse**: paying off a card delays the emergency fund by a month and the Roth by three, because the freed payment vanishes; a loan at 7.99% gives an FI date 13 months later than the same loan at 8.00%. (5: H5, H6)
4. **"Freed payments roll into the next debt" is printed, but the date leaves it out.** (6: C2; 3: M1)
5. **Two Coast FI dates a year or two apart on the same page** (Sep 2031 vs Dec 2033). (6: C3; 5: H7)
6. **Two net worths on start.html** ($71,745 and $51,745), the car left out but the car loan kept. (6: C5)
7. **Plan's own chart crosses FI at a different month than Plan's text**; years.html and runway.html read only the gut number; "Design your life" always uses 4%; the `app/` and the coach app give the same household FI at 41 and 38. (6: H)
8. **Entry order changes results**: a couple's two gut numbers in the other order give a different surplus and FI 25 months apart; two identical $150k jobs show $15,340 or $34,128 of tax depending on which is first. (2: H1; 1: M3)
9. **"Make Proposed the plan" drops the extra-to-debt** and the debt-free date jumps back. (5: H2)
10. **A one-tap 10% raise raises a platform row by 7.3%.** (1: H3)
11. **Two DTIs** (30.9% on the Debt screen, 5.9% on the Scorecard) and **two savings rates** (57.3% on Home, 51.3% on Plan › Timeline, 36% in the glance calculator). (3: H5; 2: M1; 6: H7)

## Where to start

Five root causes account for most of the Critical and High items:

1. **Spending with and without debt payments** (`metrics.js:286, 310, 334, 358`). One rule: emergency math on spending plus all minimums; retirement spending counts only debts still owed at FI. Fixes 2: C1, 6: C6, and part of 5: H5.
2. **One payoff engine.** Make `debtFirstPlan` honour promos, roll every freed payment, and use it in `solo.js`, `journey.js` and the Avalanche tile. Fixes 3: C1, M1, H7, 6: C1, C2.
3. **One tax-rate function.** Every caller uses `householdRates`; cap 401(k)/HSA; exempt Section 125 from FICA; add SE tax to the gig marginal rate. Fixes 1: C1, C2, H1, H2, H6.
4. **Contribution periods.** Read `contributionPer` properly (`flow.js:27`, `money-lists.js:778`) and cap any "put $X into a Roth" at the room left. Fixes 5: C1, C3, 6: High.
5. **Guards at the math boundary.** Zero income, zero spending, payment equal to interest (compare with a tolerance), FI age already passed, past life expectancy: return null with a reason instead of Infinity or a date. Fixes most of section 2 above.

Then the single-line data fixes: make "Hopeful" 1.12 / (1 + inflation) - 1 or drop it; the marital deduction in the NY estate test; the 65+ deductions in the web app.

Not covered: chart pixels (the chart library was stubbed), the `app/` screens rendered (checked through their functions only), the game. Dollar figures for state tax outside NY are medium confidence. The RAP principal-match reading (3: M2) should be checked against the statute before changing it.
