// SPDX-License-Identifier: AGPL-3.0-only
// The math registry: every Math tab formula (M00 to M72) and every function in js/math, declared once. The workbook's
// Math tab has one row per entry: its ID, its name in plain words, the live formula (or "From the app" with the
// reason), the app's value and a Check. Formulas that work row by row (a debt's payoff months) are columns on that
// Inputs tab, and the Math row adds them up. test/coverage.test.js fails when a js/math export or a spec M number is
// missing here.
//
// An entry: { id, name, inputs, fns, unit, sheet | fromApp, app, parts, cols }.
//   sheet: the formula, written with named ranges (Debt_balance, RealReturn, Math_M12). No cell addresses.
//   fromApp: why the sheet shows the app's number instead of a formula.
//   app(c): the app's own value, from the same functions the screens use (c: js/sheet/context.js).
//   parts: more rows under the entry, each { key, name, unit, sheet | fromApp, app }; named Math_<id>_<key>.
//   cols: formula columns on an Inputs tab, each { area, key, label, unit, f, app }. In f, {field} is that row's cell,
//     {@key} another formula column on the row, {Kind} {Type} {Status} {InMath} the row's own columns, and
//     {app:name} the app's value for that row (from app[name](rec, c)). f can be a function (rec, c) => template.
//   fns: the js/math exports this entry is made of ('file.export').
import { LISTS } from './assumptions.js';
import { bracket, nyTax, nycTax } from './brackets.js';
import { MODES } from './couples.js';
import { DRAFTT, CATEGORIES, myShare, irregularSetAside, estimateVsActual } from '../math/spending.js';
import { takeHomeFromGross, variableSafeBudget, realHourlyWage, monthlyFrom, defaultFilingStatus, quarterlySetAside } from '../math/income.js';
import { payoffPlan, feeApr, utilization, debtToIncome, promoPayment } from '../math/debt.js';
import { moneyAsTime, fiDate } from '../math/fi.js';
import { monthsUntil } from '../math/portfolio.js';
import { holidaysOf } from '../math/holidays.js';
import { simpleMath } from '../math/simple.js';
import { pictureOf, paceOf, unlockOf, confidenceOf, nextSmallThings, levelOf } from '../math/picture.js';
import { sessionNo } from '../program.js';
import { scorecardOf } from '../math/scorecard.js';
import { ladderOf } from '../math/ladder.js';
import { saferFi } from '../math/fi.js';
import { baristaHealthOf } from '../plan.js';
import { compareOf, netWorthIn, shortfallOf } from '../math/proposed.js';
import { closeStreak, byCategory, monthView, ymOf, addMonths } from '../month.js';
import { affordOf } from '../math/afford.js';
import { trueCostOf, loanOffers } from '../math/truecost.js';
import { studentLoanPlans } from '../math/studentloan.js';
import { foo } from '../math/foo.js';
import { gapOf } from '../math/gap.js';
import { nextMoves } from '../math/moves.js';
import { transitionOf } from '../math/transitions.js';
import { fireDrillOf } from '../math/firedrill.js';
import { project } from '../math/projection.js';
import { cardsPicture, creditMove } from '../math/cards.js';
import { cardLibrary } from '../cardlib.js';
import { skillLibrary } from '../library.js';
import { libraryOf } from '../math/library.js';
import { priorsData } from '../priorslib.js';
import { typicalChecks, typicalBoxes, typicalOf, priorsOpts } from '../math/priors.js';
import { agePlanOf, ageOnlyRangesOf, priorOf, answeredOf } from '../math/agestart.js';
// Batch 63 (M9Q in the sheet): the key outputs the meter weighs, as [Key, label, weight, Ranges tab key, a date].
const CERT_KEYS = [['Fi', 'FI date', 'CertaintyWeightFi', 'fi', true], ['DebtFree', 'Debt-free date', 'CertaintyWeightDebtFree', 'df', true], ['EfMonths', 'Emergency fund months', 'CertaintyWeightEf', 'ef', false], ['Surplus', 'Monthly surplus', 'CertaintyWeightSurplus', 'sur', false], ['NetWorth', 'Net worth', 'CertaintyWeightNetWorth', 'nw', false]];
const CERT_W = `(${CERT_KEYS.map(([k, , w]) => `IF(Math_M9Q_cert${k}="",0,${w})`).join('+')})`;
const ASK = new WeakMap();
// Batch 63 (M9N in the sheet): the tabs whose rows have an Owner, and their prefixes.
const M9N_PREFIX = { income: 'Income', debt: 'Debt', assets: 'Assets', protection: 'Protection', spending: 'Spend', goals: 'Goals' }; // calendar entries have no Owner column
const M9N_AREAS = Object.keys(M9N_PREFIX);
const askOf = c => { if (!ASK.has(c)) { let A = null; try { A = askNextOf(c.doc, c.ref, { now: c.now, m: c.m, R: c.ranges(), F: c.fooRange(), zero: zeroOf(c) }); } catch { A = null; } ASK.set(c, A); } return ASK.get(c); };
// Batch 46 (QUESTIONS 371): the certainty meter's 0% is the plan from the age alone, as on screen.
const zeroOf = c => { const d = priorsData(); return d ? ageOnlyRangesOf(c.doc, c.ref, d, { now: c.now }) : null; };
import { creditHealth } from '../math/debt.js';
import { identityOf } from '../math/identity.js';
import { lenderOf } from '../math/lender.js';
import { askNextOf, spanOf } from '../math/nextbest.js';
import { cliffOf } from '../math/cliff.js';
import { rowShare, amongOf } from '../math/household.js';
import { householdOf, MAX_ADULTS } from './couples.js';
import { setCatSum, rawChanges, STATUS_LEVEL, WIDTH } from '../sheet/ranges.js';
import { TYPICAL as TYP, FILL, ANSWERED, farCount } from '../sheet/typical.js';
import { shiftPnlsOf } from '../math/shiftpnl.js';
import { lineTagsOf } from '../tags.js';
import { TG_WHOSE, TG_MATTERS_TOP } from '../math/tags.js';

const sum = (list, f = x => x) => list.reduce((s, x) => s + (f(x) ?? 0), 0);
const PAYS = { week: 52, '2 weeks': 26, 'twice a month': 24, month: 12 };
const INCOME = '{Kind}="Income"';
const SKIP = '{InMath}="No"';
// M53 in the sheet (batch 11): months from a start balance S at P a month to the FI number, with the same "Never" past
// the longest path; then the debt-first months (Math_M53_debtMonths at Math_M53_before) run first.
const nper = (S, P, cap = 'MaxMonths') => `IF(Math_M53_growth=0,IF(${P}>0,IF(ROUNDUP((Math_M50-${S})/${P}-0.000000001,0)>${cap},"Never",ROUNDUP((Math_M50-${S})/${P}-0.000000001,0)),"Never"),IF(${S}+${P}/Math_M53_growth<=0,"Never",IF(ROUNDUP(LN((Math_M50+${P}/Math_M53_growth)/(${S}+${P}/Math_M53_growth))/LN(1+Math_M53_growth)-0.000000001,0)>${cap},"Never",ROUNDUP(LN((Math_M50+${P}/Math_M53_growth)/(${S}+${P}/Math_M53_growth))/LN(1+Math_M53_growth)-0.000000001,0))))`;
// Batch 15: known changes ahead (Math_M53_at1 to at4, Math_M53_ch1 to ch4: from month at on, what goes in moves by
// ch). After the debt-first months the path runs in segments, each at its own amount a month; the FI date falls in the
// first segment whose end balance reaches the FI number. With no changes this is the two-phase formula from batch 11.
export const CHANGE_SLOTS = 4;
function m53Sheet() {
  const H = 'N(Math_M53_debtMonths)', inv = 'Math_M41_invested', B = 'Math_M53_before';
  const after = `FV(Math_M53_growth,${H},-${B},-${inv})`;
  const phase1 = nper(inv, B);
  const P = j => `(Math_M53_invest${Array.from({ length: j }, (_, k) => `+N(Math_M53_ch${k + 1})`).join('')})`;
  const S = j => (j === 0 ? after : `Math_M53_seg${j}`);
  const T = j => (j === 0 ? H : `Math_M53_at${j}`);
  const tail = j => `IF(ISNUMBER(${nper(S(j), P(j), `MaxMonths-${T(j)}`)}),${T(j)}+${nper(S(j), P(j), `MaxMonths-${T(j)}`)},"Never")`;
  const seg = j => (j === CHANGE_SLOTS ? tail(j)
    : `IF(Math_M53_at${j + 1}="",${tail(j)},IF(Math_M53_seg${j + 1}>=Math_M50,IF(ISNUMBER(${nper(S(j), P(j), `MaxMonths-${T(j)}`)}),${T(j)}+${nper(S(j), P(j), `MaxMonths-${T(j)}`)},"Never"),${seg(j + 1)}))`);
  return `IF(OR(${inv}="",Math_M27="",Math_M50=""),"",IF(${inv}>=Math_M50,0,IF(AND(${H}>0,${after}>=Math_M50),${phase1},${seg(0)})))`;
}
// The change points the sheet uses: each change at the month it takes effect on the path (never inside the debt-first
// months), merged by month, in order.
export function changeSlots(m) {
  const H = m.investing?.before?.months ?? 0, by = new Map();
  for (const c of m.investing?.changes || []) { const at = Math.max(c.at, H); by.set(at, (by.get(at) ?? 0) + c.monthly); }
  return [...by].sort((a, b) => a[0] - b[0]).map(([at, monthly]) => ({ at, monthly }));
}

const MONTH_FACTOR = per => `IFERROR(INDEX(Per_month,MATCH(${per},Per_name,0)),1)`;
const PAYS_A_YEAR = 'IFERROR(INDEX(Per_year,MATCH({payFrequency},Per_name,0)),26)';

// The income row the metrics worked out for a record (take-home, gross, pretax, Roth), or null.
const inc = (rec, c) => c.x.income.find(i => i.r.id === rec.id) ?? null;
const debtOf = (rec, c) => c.x.debts.find(d => d.id === rec.id) ?? null;

// Batch 5 (E): is a shared group on in the sheet? Its About you box when answered, else (with roommates) the config default.
// A group is on when ticked; with no box touched at all (every shared cell blank) the roommate defaults apply, as sharedBillsOf does.
const SHARED_TOUCHED = `OR(${Object.keys(LISTS.sharedGroups).map(k => `Profile_shared_${k}<>""`).join(',')})`;
const SHARED_ON = (k, g) => `IF(${SHARED_TOUCHED},Profile_shared_${k}="Yes",${g.defaultOn ? 'N(Profile_roommates)>0' : 'FALSE'})`;

// Batch 7 (A): a category's amount in the sheet. Its typed row (Kind Category, Type the category key, a month) or its
// lines' shares when they add up to more; Debt adds the payments From Debt. Other is every line with no DRAFTT letter.
// Batch 10: a line counts by its level. Levels 1 and 2 (blank is 2) add up as they are; the level 3 lines (Everything
// else) count when any has a number, else the one rough amount on the category row (elseAmount). A faded starter
// line has no amount, so it adds nothing. Bills (Bills and subscriptions) has its own row; Other is every line whose
// letter is none of the named ones (blank, Wants).
const NAMED = ['Debt', 'Retirement', 'Accommodation', 'Food', 'Transportation', 'Taxes', 'Therapy', 'Bills'];
const LETTER = k => (k === 'Other' ? NAMED.map(n => `Spend_draftt,"<>${n}"`).join(',') : `Spend_draftt,"${k}"`);
const LINES_AT = (k, lv) => `SUMIFS(Spend_M21,Spend_InMath,"Yes",Spend_Kind,"Budget line",${LETTER(k)},Spend_level,"${lv}")`;
const CAT_LINES = k => `(${LINES_AT(k, '<>3')}+IF(COUNTIFS(Spend_InMath,"Yes",Spend_Kind,"Budget line",${LETTER(k)},Spend_level,"3",Spend_amount,"<>")>0,${LINES_AT(k, '3')},SUMIFS(Spend_elseAmount,Spend_InMath,"<>No",Spend_Kind,"Gut number or category",Spend_Type,"${k}",Spend_Status,"<>Not for me"))${k === 'Debt' ? '+SUM(Debt_auto)' : ''})`;
const CAT_TYPED = k => `SUMIFS(Spend_amount,Spend_InMath,"<>No",Spend_Kind,"Gut number or category",Spend_Type,"${k}",Spend_Status,"<>Not for me")`; // a category row is a month
const CAT_SUM = keep => CATEGORIES.filter(keep).map(k => `MAX(${CAT_TYPED(k)},${CAT_LINES(k)})`).join('+');
// Batch 63 (M9R): the spending total on the lines path with every line at one end of its range (Spend_M21lo, amtLo).
setCatSum(s => CAT_SUM(k => k !== 'Retirement').replace(/\bSpend_M21\b/g, `Spend_M21${s.toLowerCase()}`).replace(/\bSpend_amount\b/g, `Spend_amt${s}`));

// Tags on Budget lines (M8B): the lines a tag can go on, at your share a month. A payment to a debt or to saving is not
// a line to tag, so it is left out; debt payments join the needs as one amount (Math_M8B_debt), as on the screen. Blank while no such line has an amount.
const TAGGED = crit => { const c = `${crit ? `${crit},` : ''}Spend_InMath,"Yes",Spend_Kind,"Budget line",Spend_draftt,"<>Debt",Spend_draftt,"<>Retirement"`; return `IF(COUNTIFS(${c},Spend_amount,"<>")=0,"",SUMIFS(Spend_M21,${c}))`; };
const PRIORITY = n => `TRIM(MID(SUBSTITUTE(Profile_whatMatters,",",REPT(" ",100)),${(n - 1) * 100 + 1},100))`; // the nth word of the list, which is one cell
const TAGS = new WeakMap();
const tagsOf = c => { if (!TAGS.has(c)) TAGS.set(c, lineTagsOf(c.doc, c.m)); return TAGS.get(c); };
const tagAmt = (c, q, id) => tagsOf(c)[q].rows.find(r => r.id === id)?.amt ?? null;

export const MATH = [
  { id: 'M00', name: 'Units', inputs: 'none', fns: [], unit: 'text',
    fromApp: 'a convention, not a number: money is a month in today\'s dollars, rates are yearly decimals (7% = 0.07)', app: () => null },

  // ---------- Income and taxes ----------
  { id: 'M01', name: 'Monthly from any period', inputs: 'amount, period, pay frequency', unit: 'money', cents: true, fns: ['income.monthlyFrom'],
    cols: [{ area: 'income', key: 'M01', label: 'A month (M01)', unit: 'money',
      f: `IF(OR(${SKIP},{Kind}<>"Income",{amount}=""),"",{amount}*${MONTH_FACTOR('IF({per}="paycheck",{payFrequency},{per})')})` }],
    sheet: 'SUM(Income_M01)', label: 'Income rows, each as a month, added up',
    app: c => (c.x.income.length ? sum(c.x.income, i => monthlyFrom(i.r.amount, i.r.per, i.r.values.payFrequency).value) : null) },
  { id: 'M02', name: 'Real return', inputs: 'return preset', unit: 'pct', fns: ['fi.realReturn', 'fi.futureDollars'], sheet: 'RealReturn', app: c => c.x.realReturn },
  { id: 'M13', name: 'Gross from take-home', inputs: 'take-home, deductions', unit: 'money', fns: ['income.grossFromTakeHome'],
    cols: [
      { area: 'income', key: 'taxType', label: 'Taxed as', unit: 'text',
        f: `IF(${INCOME},IF({incomeType}<>"",{incomeType},IF(OR({Type}="Job",{Type}="Partner job"),"W-2",IF(OR({Type}="Side hustle",{Type}="Self-employed",{Type}="Platform"),"1099",IF({Type}="Unemployment","Unemployment","")))),"")` },
      { area: 'income', key: 'M13', label: 'Gross a year (M13)', unit: 'money',
        f: `IF(OR(${SKIP},{Kind}<>"Income",{@taxType}="Unemployment"),"",IF({@workMode}="Shifts",{@workGross},IF({Type}="Platform",IF({@platNet}="","",{@platNet}*12),IF({basis}="Gross",IF({@M01}="","",{@M01}*12),IF({gross}<>"",{gross},{app:solved})))))`, // batch 35: a shift job's gross is its shifts; a platform's is its payouts
        app: { solved: (rec, c) => (inc(rec, c)?.computed === 'gross' ? Math.round(inc(rec, c).gross) : '') } },
      // Batch 15, item 13: unemployment is taxed on the weeks paid this tax year (26 back from the end date when no start is typed).
      { area: 'income', key: 'uiYear', label: 'Unemployment taxed this year', unit: 'money',
        f: (rec, c) => { const y = c.now.getFullYear(), end = `IF({benefitEnd}="",DATE(${y},12,31),{benefitEnd})`;
          return `IF(OR(${SKIP},{@taxType}<>"Unemployment",{@M01}=""),"",{@M01}*12/52*IF(AND({benefitStart}="",{benefitEnd}=""),52,ROUND(MAX(0,MIN(${end},DATE(${y},12,31))-MAX(IF({benefitStart}="",${end}-UI_NY_weeks*7,{benefitStart}),DATE(${y},1,1)))/7,0)))`; } },
      { area: 'income', key: 'taxedGross', label: 'Taxed a year (gross, or unemployment this year)', unit: 'money', f: 'IF({@taxType}="","",IF({@taxType}="Unemployment",{@uiYear},{@M13}))' },
    ],
    sheet: 'IF(COUNT(Income_M13)=0,"",SUM(Income_M13))', label: 'Gross pay a year, all jobs (a gross worked back from take-home is the app\'s, found by trial: Excel has no reverse tax)',
    app: c => c.x.grossAnnual },
  // Batch 15, item 1: income tax once per return (Married jointly: one; else one per person), FICA per person with the
  // Social Security wage base per person. Rows stack in order (jobs, then 1099, then unemployment; then row order):
  // each row's tax is the return's tax with it minus the tax without it, so the rows add up to the return.
  { id: 'M10', name: 'Federal income tax', inputs: 'gross, before-tax deductions, filing status', unit: 'money', fns: ['income.federalTax', 'income.defaultFilingStatus', 'income.householdTax', 'income.STACK', 'income.noFica', 'income.tipsDeductionOf', 'earnings.reportedTipsYear', 'income.stateTaxLine',
    'income.filingKey', 'income.kidsOf', 'income.ctcKidsOf', 'income.childTaxCredit', 'income.ctcLineOf', 'income.itemizedLineOf', 'taxcore.byBrackets', 'taxcore.childTaxCredit', 'taxcore.takenBack'], // batch 35: the tips deduction; the state line on Taxes; batch 53: head of household, the children, the Child Tax Credit
    cols: [
      { area: 'taxes', key: 'filing', label: 'Filing status used', unit: 'text', f: 'IF({filingStatus}<>"",{filingStatus},IF(OR(LEFT(Profile_mode,7)="Married",AND(Profile_mode="",Profile_household="Couple")),"Married jointly",IF(OR(N(Profile_dependents)>0,Profile_kidAges<>""),"Head of household","Single")))' }, // batch 53: a dependent and no marriage: Head of household
      { area: 'taxes', key: 'joint', label: 'Files jointly', unit: 'text', f: 'IF({@filing}="Married jointly","Yes","No")' },
      { area: 'income', key: 'pct', label: '401(k) % used', unit: 'pct', f: `IF(${INCOME},IF({contributionPct}<>"",{contributionPct},{app:linkPct}),"")`,
        app: { linkPct: (rec, c) => (c.x.link.job?.id === rec.id && rec.values.contributionPct == null ? c.x.link.incomePct ?? '' : '') } },
      { area: 'income', key: 'pretax', label: 'Before-tax a year', unit: 'money',
        f: (rec, c) => {
          const premium = c.x.health ? `${c.x.health.jobId === rec.id ? c.x.health.perPaycheck : 0}` : 'N({premium})';
          const perPay = c.x.link.job?.id === rec.id && rec.values.contributionPct == null ? c.x.link.incomePerPaycheck ?? 0 : 0;
          return `IF(OR(${SKIP},{Kind}<>"Income"),"",IF({@taxType}="Unemployment",0,(${premium}+N({hsaFsa})+N({otherPretax}))*${PAYS_A_YEAR}+N({@M13})*N({@pct})+IF({contributionPct}="",${perPay},0)*${PAYS_A_YEAR}-N({app:roth})))`;
        },
        app: { roth: (rec, c) => inc(rec, c)?.roth ?? 0 } },
      { area: 'income', key: 'taxPerson', label: 'Whose tax', unit: 'text', f: 'IF({@taxType}="","",IF(OR({owner}="P3",{owner}="P4",{owner}="P5",{owner}="P6",{owner}="P7"),{owner},IF(OR({owner}="Partner",AND({owner}="",{Type}="Partner job")),"Partner","Me")))' }, // batch 49: an adult past the couple files their own return
      { area: 'income', key: 'taxUnit', label: 'Tax return', unit: 'text', f: 'IF({@taxType}="","",IF(AND(Taxes_joint="Yes",OR({@taxPerson}="Me",{@taxPerson}="Partner")),"Household",{@taxPerson}))' },
      { area: 'income', key: 'stack', label: 'Order on the return (jobs, then 1099, then unemployment)', unit: 'number',
        f: 'IF(OR({@taxType}="",{@taxedGross}=""),"",IF({@taxType}="1099",1,IF({@taxType}="Unemployment",2,0))*100000+ROW())' },
      { area: 'income', key: 'ficaBase', label: 'FICA base a year', unit: 'money', f: 'IF({@stack}="","",IF({@taxType}="Unemployment",0,IF({@taxType}="1099",{@taxedGross}*SE_base,{@taxedGross})))' },
      { area: 'income', key: 'ssPart', label: 'Social Security a year (per person, to the wage base)', unit: 'money',
        f: 'IF({@stack}="","",(MIN(SUMIFS(Income_ficaBase,Income_taxPerson,{@taxPerson},Income_stack,"<="&{@stack}),SS_wageBase)-MIN(SUMIFS(Income_ficaBase,Income_taxPerson,{@taxPerson},Income_stack,"<="&{@stack})-{@ficaBase},SS_wageBase))*SS_rate*IF({@taxType}="1099",2,1))' },
      { area: 'income', key: 'medPart', label: 'Medicare a year', unit: 'money', f: 'IF({@stack}="","",{@ficaBase}*Medicare_rate*IF({@taxType}="1099",2,1))' },
      { area: 'income', key: 'own', label: 'Adds to taxable income (federal)', unit: 'money',
        f: 'IF({@stack}="","",MAX(0,{@taxedGross}-N({@pretax})-IF({@taxType}="1099",({@ssPart}+{@medPart})/2,0)))' },
      // Batch 58: each return by its own unit: the couple's joint return (Household), else the filing status, and an adult
      // past the couple (P3 to P7) on a Single return of their own (QUESTIONS 412), as the app's householdTax does.
      { area: 'income', key: 'taxable', label: 'Taxable a year (federal), the return through this row', unit: 'money',
        f: 'IF({@stack}="","",MAX(0,SUMIFS(Income_own,Income_taxUnit,{@taxUnit},Income_stack,"<="&{@stack})-IF({@taxUnit}="Household",StdDed_joint,IF(AND(Taxes_filing="Head of household",NOT(OR({@taxUnit}="P3",{@taxUnit}="P4",{@taxUnit}="P5",{@taxUnit}="P6",{@taxUnit}="P7"))),StdDed_head,StdDed_single))))' },
      // Batch 35 (QUESTIONS 300): the federal tips deduction, once per return: the reported tips kept (tipsQ, never past the
      // row's taxed gross), up to Tips_cap, less Tips_phaseStep for each $1,000 of income over the line; none married
      // filing separately or outside its years. Each tipped row takes its share of what the return saves, by its tips.
      { area: 'income', key: 'tipsQ', label: 'Reported tips kept a year (tips deduction)', unit: 'money',
        f: 'IF(OR({@workMode}="",{@stack}=""),"",MIN(MAX(0,{@taxedGross}),IF({@workMode}="Shifts",MAX(0,{@tipsTaxedMo}-{@outTaxedMo}),N({@cardMo})+IF({cashReported}="Yes",MAX(0,N({@cashMo})-{@tipOutMo}),0))*12))' },
      { area: 'income', key: 'tipsDed', label: 'Tips deduction on this return a year', unit: 'money',
        f: (rec, c) => `IF(OR({@stack}="",N({@tipsQ})=0),"",IF(OR(Taxes_filing="Married separately",${c.now.getFullYear()}<Tips_firstYear,${c.now.getFullYear()}>Tips_lastYear),0,MAX(0,MIN(Tips_cap,SUMIFS(Income_tipsQ,Income_taxUnit,{@taxUnit}))-MAX(0,SUMIFS(Income_own,Income_taxUnit,{@taxUnit})-IF({@taxUnit}="Household",Tips_phaseJoint,Tips_phaseSingle))*Tips_phaseStep/1000)))` },
      { area: 'income', key: 'tipsSaved', label: 'Federal tax the tips deduction saves a year (this row\'s share)', unit: 'money',
        f: () => {
          const T = 'MAX(0,SUMIFS(Income_own,Income_taxUnit,{@taxUnit})-IF({@taxUnit}="Household",StdDed_joint,IF(AND(Taxes_filing="Head of household",NOT(OR({@taxUnit}="P3",{@taxUnit}="P4",{@taxUnit}="P5",{@taxUnit}="P6",{@taxUnit}="P7"))),StdDed_head,StdDed_single)))', L = `MAX(0,${T}-{@tipsDed})`;
          return `IF({@tipsDed}="","",IF({@taxUnit}="Household",${bracket(T, 'Fed_joint')}-${bracket(L, 'Fed_joint')},IF(AND(Taxes_filing="Head of household",NOT(OR({@taxUnit}="P3",{@taxUnit}="P4",{@taxUnit}="P5",{@taxUnit}="P6",{@taxUnit}="P7"))),${bracket(T, 'Fed_head')}-${bracket(L, 'Fed_head')},${bracket(T, 'Fed_single')}-${bracket(L, 'Fed_single')}))*{@tipsQ}/SUMIFS(Income_tipsQ,Income_taxUnit,{@taxUnit}))`;
        } },
      { area: 'income', key: 'M10', label: 'Federal tax a year (M10)', unit: 'money',
        f: () => {
          const by = (std, t) => `${bracket('{@taxable}', t)}-${bracket(`MAX(0,SUMIFS(Income_own,Income_taxUnit,{@taxUnit},Income_stack,"<"&{@stack})-${std})`, t)}`;
          return `IF({@taxable}="","",-N({@tipsSaved})+IF({@taxUnit}="Household",${by('StdDed_joint', 'Fed_joint')},IF(AND(Taxes_filing="Head of household",NOT(OR({@taxUnit}="P3",{@taxUnit}="P4",{@taxUnit}="P5",{@taxUnit}="P6",{@taxUnit}="P7"))),${by('StdDed_head', 'Fed_head')},${by('StdDed_single', 'Fed_single')})))`; // batch 53: head of household
        } },
    ],
    sheet: 'IF(COUNT(Income_M10)=0,"",SUM(Income_M10))', label: 'Federal tax a year, the household\'s return (or each person\'s)',
    parts: [{ key: 'tips', name: 'Tips deduction: federal income tax it saves a year (reported tips only; batch 35)', unit: 'money', sheet: 'IF(COUNT(Income_tipsSaved)=0,"",SUM(Income_tipsSaved))', app: c => (c.x.householdTax?.tips ? c.x.householdTax.total.tipsSaved : null) },
      { key: 'ctc', name: 'Child Tax Credit a year: off the federal tax, then the rest as a refund (batch 53; not in take-home, it lands when the return is filed)', unit: 'money',
        sheet: 'Cliff_ctc0', // batch 62: worked out on the Benefits cliff tab (the tax on the raise)
        app: c => c.x.householdTax?.ctc?.total ?? null }],
    app: c => (Object.keys(c.x.householdTax?.rows || {}).length ? c.x.householdTax.total.federal : null) },
  { id: 'M11', name: 'FICA', inputs: 'gross, year', unit: 'money', fns: ['income.fica'],
    cols: [{ area: 'income', key: 'M11', label: 'FICA a year (M11)', unit: 'money',
      f: '(IF({@stack}="","",{@ssPart}+{@medPart}+(MAX(0,SUMIFS(Income_ficaBase,Income_taxUnit,{@taxUnit},Income_stack,"<="&{@stack})-IF({@taxUnit}="Household",Medicare_over_joint,Medicare_over_single))-MAX(0,SUMIFS(Income_ficaBase,Income_taxUnit,{@taxUnit},Income_stack,"<"&{@stack})-IF({@taxUnit}="Household",Medicare_over_joint,Medicare_over_single)))*Medicare_addl))' }],
    sheet: 'IF(COUNT(Income_M11)=0,"",SUM(Income_M11))', label: 'Social Security and Medicare a year (per person, to the wage base), all income',
    app: c => (Object.keys(c.x.householdTax?.rows || {}).length ? c.x.householdTax.total.fica : null) },
  { id: 'M12', name: 'Take-home from gross', inputs: 'M10, M11, state and city tax', unit: 'money', fns: ['income.takeHomeFromGross', 'raise.raiseOf', 'income.stateTax', 'income.incomeRow', 'income.taxTypeOf', 'income.isBenefitRow', 'income.benefitRow', 'income.benefitWeeksThisYear',
    // Batch 27: income by type (tips, shifts, platform payouts), folded into each row's take-home.
    'earnings.SHIFTS_PER_MONTH', 'earnings.MONTHS3', 'earnings.TIP_OUT_BY', 'earnings.WORK_KEYS', 'earnings.hasWork', 'earnings.workOf', 'earnings.workCash', 'earnings.perShift', 'earnings.workText', 'earnings.tipsTaxNote',
    'earnings.workLine', 'earnings.seasonShifts', 'earnings.hasSeasons', 'earnings.shiftMonthsOf', 'earnings.PLATFORMS', 'earnings.platformOf', 'earnings.heldDates',
    // Batch 60 (QUESTIONS 422): kinds of night on one row, added up into the row (the row's boxes hold the roll-up).
    'earnings.NIGHT_KEYS', 'earnings.NIGHT_NAMES', 'earnings.hasNights', 'earnings.nightValues', 'earnings.nightsRollUp', 'earnings.nightFromRow', 'earnings.addNight', 'earnings.copyNight', 'earnings.removeNight', 'earnings.setNight', 'earnings.nightsStale',
    'earnings.unreportedTaxRate'],
    cols: [
      { area: 'income', key: 'state', label: 'State and city tax a year', unit: 'money',
        f: () => {
          // What this row adds: the tax on the return's income up to it, less the tax on the income before it.
          const adds = (tax, k) => `${tax('{@stateCum}', k)}-${tax('({@stateCum}-{@stateOwn})', k)}`;
          // Batch 58: an adult past the couple (P3 to P7) files a return of their own as Single (QUESTIONS 412), as the app does.
          const own = 'OR({@taxUnit}="P3",{@taxUnit}="P4",{@taxUnit}="P5",{@taxUnit}="P6",{@taxUnit}="P7")';
          const by = tax => `IF(${own},${adds(tax, 'single')},IF(Taxes_filing="Married jointly",${adds(tax, 'joint')},IF(Taxes_filing="Head of household",${adds(tax, 'head')},${adds(tax, 'single')})))`;
          return `IF({@stack}="","",IF(Profile_state<>"NY",0,${by(nyTax)}+IF(Profile_nyc="Yes",${by(nycTax)},0)))`;
        } },
      // New York starts from federal adjusted gross income, so half of the self-employment tax is off here too.
      { area: 'income', key: 'stateOwn', label: 'Adds to state taxable income', unit: 'money', f: 'IF({@stack}="","",{@own})' },
      { area: 'income', key: 'stateCum', label: 'State taxable income on the return, up to this row', unit: 'money', f: 'IF({@stack}="","",SUMIFS(Income_stateOwn,Income_taxUnit,{@taxUnit},Income_stack,"<="&{@stack}))' },
      // Batch 35 (QUESTIONS 305): tips, shifts and house fees (js/math/earnings.js workOf and workCash), so the workbook
      // matches the app. A shift a week is 52 / 12 a month. Paycheck: the Amount is typed, the cash tips ride on top less
      // the tip-out and fees. Shifts: no Amount, the gross is the shifts' pay plus reported tips less the tip-out on them
      // (and the house fee on a 1099 row); cash that is not reported rides on top.
      { area: 'income', key: 'shiftsMo', label: 'Shifts a month', unit: 'number', f: `IF(OR(${SKIP},{Kind}<>"Income",{shiftsWeek}=""),"",{shiftsWeek}*52/12)` },
      { area: 'income', key: 'payMo', label: 'Pay from shifts a month', unit: 'money', f: 'IF(OR({@shiftsMo}="",AND({payShift}="",OR({hourly}="",{hoursShift}=""))),"",IF({payShift}<>"",{payShift},{hourly}*{hoursShift})*{@shiftsMo})' },
      { area: 'income', key: 'cardMo', label: 'Card tips a month', unit: 'money', f: 'IF({cardTips}="","",IF({cardTipsPer}="month",{cardTips},IF({@shiftsMo}="","",{cardTips}*{@shiftsMo})))' },
      { area: 'income', key: 'cashMo', label: 'Cash tips a month', unit: 'money', f: 'IF({cashTips}="","",IF({cashTipsPer}="month",{cashTips},IF({@shiftsMo}="","",{cashTips}*{@shiftsMo})))' },
      { area: 'income', key: 'tipOutMo', label: 'Tip-out a month', unit: 'money',
        f: 'IF({tipOutBy}="% of sales",IF(OR({tipOutPct}="",{salesShift}="",{@shiftsMo}=""),0,{tipOutPct}*{salesShift}*{@shiftsMo}),IF({tipOutBy}="% of tips",IF({tipOutPct}="",0,{tipOutPct}*(N({@cardMo})+N({@cashMo}))),IF(AND({tipOutBy}="$ a shift",{tipOutAmount}<>"",{@shiftsMo}<>""),{tipOutAmount}*{@shiftsMo},0)))' },
      { area: 'income', key: 'feeMo', label: 'House or stage fees a month', unit: 'money', f: 'IF(AND({houseFee}<>"",{@shiftsMo}<>""),{houseFee}*{@shiftsMo},0)' },
      { area: 'income', key: 'workMode', label: 'Tips and shifts worked out from', unit: 'text',
        f: `IF(OR(${SKIP},{Kind}<>"Income",{Type}="Platform",{@taxType}="Unemployment",AND({shiftsWeek}="",{payShift}="",{hourly}="",{hoursShift}="",{houseFee}="",{cardTips}="",{cashTips}="",{tipOutBy}="",{tipOutPct}="",{tipOutAmount}="",{salesShift}="")),"",IF(OR({amount}<>"",{@payMo}=""),"Paycheck","Shifts"))` },
      { area: 'income', key: 'tipsTaxedMo', label: 'Reported tips a month (card, and cash when reported)', unit: 'money', f: 'IF({@workMode}="","",N({@cardMo})+IF({cashReported}="Yes",N({@cashMo}),0))' },
      { area: 'income', key: 'outTaxedMo', label: 'Tip-out off the taxed tips a month', unit: 'money', f: 'IF({@workMode}<>"Shifts",0,IF({@taxType}="1099",{@tipOutMo},MIN({@tipOutMo},{@tipsTaxedMo})))' },
      { area: 'income', key: 'workGross', label: 'Gross from the shifts a year', unit: 'money', f: 'IF({@workMode}<>"Shifts","",MAX(0,{@payMo}+{@tipsTaxedMo}-{@outTaxedMo}-IF({@taxType}="1099",{@feeMo},0))*12)' },
      { area: 'income', key: 'workExtra', label: 'Cash on top a month (tips after the tip-out and fees)', unit: 'money',
        f: 'IF({@workMode}="","",IF({@workMode}="Paycheck",N({@cashMo})-{@tipOutMo}-{@feeMo},N({@cashMo})-IF({cashReported}="Yes",N({@cashMo}),0)-({@tipOutMo}-{@outTaxedMo})-IF({@taxType}="1099",0,{@feeMo})))' },
      { area: 'income', key: 'grossExtraMo', label: 'Cash tips kept a month, not in the gross (the tip-out off)', unit: 'money', f: 'IF({@workMode}="","",{@workExtra}+IF(OR({@workMode}="Paycheck",{@taxType}<>"1099"),{@feeMo},0))' },
      // Platform rows (earnings.platformOf): the Amount is the gross a month; the fee is typed or the Platforms table's.
      { area: 'income', key: 'platFee', label: 'Platform fee used', unit: 'pct',
        f: `IF(OR(${SKIP},{Type}<>"Platform"),"",IF({feePct}<>"",{feePct},IFERROR(INDEX(Platforms_fee,MATCH(IF({platform}="","Other",{platform}),Platforms_platform,0)),IFERROR(INDEX(Platforms_fee,MATCH("Other",Platforms_platform,0)),0))))` },
      { area: 'income', key: 'platNet', label: 'Paid out a month (platform)', unit: 'money', f: 'IF(OR({@platFee}="",{@M01}=""),"",MAX(0,{@M01}*(1-{@platFee})-N({chargebacks})))' },
      { area: 'income', key: 'paid', label: 'Paycheck or payout part a month', unit: 'money',
        f: `IF(OR(${SKIP},{Kind}<>"Income"),"",IF({@taxType}="Unemployment",IF({@M01}="","",{@M01}*(1-IF({withhold}="Yes",UI_withhold,0))),IF(AND({@taxType}<>"",{@M13}<>"",OR({basis}="Gross",{amount}="",{@workMode}="Shifts",{Type}="Platform")),({@M13}-{@M10}-{@M11}-{@state}-{@pretax}-N({app:roth}))/12,IF({Type}="Platform",{@platNet},{@M01}))))`,
        app: { roth: (rec, c) => (inc(rec, c)?.roth ?? 0) + (inc(rec, c)?.afterTax ?? 0) } },
      { area: 'income', key: 'M12', label: 'Take-home a month (M12)', unit: 'money', f: 'IF({@paid}="","",{@paid}+N({@workExtra}))' },
    ],
    sheet: 'IF(COUNTIFS(Income_Kind,"Income",Income_InMath,"<>No")=0,"",SUM(Income_M12))', label: 'Take-home a month, all income',
    parts: [{ key: 'extra', name: 'Cash tips on top of paychecks a month, after the tip-out and fees (batch 35)', unit: 'money', sheet: 'IF(COUNT(Income_workExtra)=0,"",SUM(Income_workExtra))', app: c => (c.x.income.some(i => i.work?.any) ? sum(c.x.income, i => i.extra ?? 0) : null) },
      { key: 'platform', name: 'Paid out by platforms a month, after their fees and chargebacks (batch 35)', unit: 'money', sheet: 'IF(COUNT(Income_platNet)=0,"",SUM(Income_platNet))', app: c => (c.x.income.some(i => i.platform) ? sum(c.x.income, i => i.platform?.net ?? 0) : null) }],
    app: c => c.x.takeHome },
  { id: 'M14', name: 'Effective and marginal tax rate', inputs: 'M10, M11', unit: 'pct', fns: ['income.taxRates', 'income.householdRates'],
    sheet: 'IF(N(SUM(Income_taxedGross))=0,"",(N(Math_M10)+N(Math_M11)+SUM(Income_state))/SUM(Income_taxedGross))', label: 'Effective rate: all income tax over everything taxed',
    app: c => { const t = c.x.householdTax?.total; return t && t.gross ? t.all / t.gross : null; },
    parts: [{ key: 'marginal', name: 'Marginal rate (the last dollar)', unit: 'pct', fromApp: 'the bracket of the last dollar plus FICA; on the Taxes tab of SLAM', app: c => (c.x.grossAnnual ? c.taxRates()?.marginal ?? null : null) }] },
  { id: 'M15', name: 'Employer match ($/yr)', inputs: '401(k) %, match formula, gross', unit: 'money', fns: ['income.employerMatch'],
    cols: [{ area: 'income', key: 'M15', label: 'Employer match a year (M15)', unit: 'money',
      f: `IF(OR({@M13}="",{matchPct}="",{matchCapPct}=""),"",MIN(N({@pct}),{matchCapPct})*{matchPct}*{@M13})` }],
    sheet: 'SUM(Income_M15)', label: 'Employer match a year (tiers set on the 401(k) under Assets stay in the app)',
    app: c => (c.m.savingsRate.match ?? 0) * 12 },
  { id: 'M16', name: 'Variable income safe budget', inputs: 'lowest month, set-aside', unit: 'money', fns: ['income.variableSafeBudget', 'income.quarterlySetAside', 'income.irregularPlan'],
    // Batch 15, item 3: a blank set-aside uses the client's own rate on self-employment income (Math_M16_rate), else TaxSetAside.
    parts: [{ key: 'rate', name: 'Your rate on self-employment income (income tax and SE tax, on top of the rest)', unit: 'pct', fromApp: 'the tax the 1099 rows add to the household\'s return over their gross (M10 to M12, stacked)', app: c => quarterlySetAside(c.x.householdTax, c.ref)?.rate ?? null }],
    sheet: 'IF(Var_lowest<>"",Var_lowest*(1-IF(Var_setAside="",IF(Math_M16_rate<>"",Math_M16_rate,TaxSetAside),Var_setAside)),IF(Var_typical<>"",Var_typical*VarGuess*(1-IF(Var_setAside="",IF(Math_M16_rate<>"",Math_M16_rate,TaxSetAside),Var_setAside)),""))',
    app: c => { const v = c.doc.profile.variable || {}; return variableSafeBudget({ lowestMonth: v.lowest ?? null, typicalMonth: v.typical ?? null, setAside: v.setAside ?? quarterlySetAside(c.x.householdTax, c.ref)?.rate ?? null }, c.ref).value; } },
  { id: 'M17', name: 'Real hourly wage', inputs: 'take-home, work costs, hours', unit: 'money', cents: true, fns: ['income.realHourlyWage', 'time.hourlyRate', 'time.materialityOf', 'time.outsourceCheck'],
    sheet: 'IF(OR(Math_M12="",N(Hours_paid)=0),"",(Math_M12-N(Hours_costs))/(Hours_paid+N(Hours_commute)+N(Hours_prep)))',
    app: c => realHourlyWage({ takeHome: c.x.takeHome, ...c.x.hours }).value },

  // ---------- Spending ----------
  { id: 'M20', name: 'Line monthly amount', inputs: 'line amount, period, covers', unit: 'money', fns: ['spending.lineMonthly'],
    cols: [{ area: 'spending', key: 'M20', label: 'A month (M20)', unit: 'money',
      f: rec => `IF(OR(${SKIP},{Kind}<>"Budget line",{amount}=""),"",IF({Status}="Not for me",0,${rec.covers?.months ? `{amount}/${rec.covers.months}` : `{amount}*${MONTH_FACTOR('{per}')}`}))` }],
    sheet: 'SUMIFS(Spend_M20,Spend_InMath,"Yes")', label: 'Budget lines, each as a month, added up',
    app: c => sum(c.x.typedLines.filter(l => !c.x.dupOf[l.id]), l => (l.amount == null ? 0 : l.covers?.months ? l.amount / l.covers.months : monthlyFrom(l.amount, l.per).value)) },
  { id: 'M21', name: 'My share', inputs: 'amount, who pays, covered, split', unit: 'money', fns: ['spending.myShare', 'spending.categoryTotals', 'spending.CATEGORIES', 'spending.CORE_CATEGORIES', 'spending.categoryName', 'spending.categoryKeyOf', 'spending.isCategoryRecord', 'spending.isFaded', 'spending.typicalOf', 'spending.typicalTotal', 'spending.gutSplitOf', 'spending.groupTypicalOf', 'spending.categoryTypicalOf', 'spending.typicalScaleOf', 'spending.LEVEL_ELSE', 'spending.levelOf', 'spending.everythingElse', 'spending.BILLS_CATEGORIES', 'spending.inFat', 'spending.shareBeforeRefund', 'spending.reimbursedMonthly', 'spending.splitOf', 'spending.amountIsMine', 'spending.wholeBill', 'spending.withHome', 'spending.partnerSplits', 'spending.sharedBillsOf', 'spending.splitWaysOf', 'spending.splitDisagreeOf', 'metrics.coupleBills'],
    cols: [
      // Batch 5 (E): a shared group is on when its About you box says Yes, or, with nothing answered and roommates, by its config default.
      { area: 'spending', key: 'whoUsed', label: 'Who pays used', unit: 'text',
        f: `IF({whoPays}<>"",{whoPays},IF(OR(${Object.entries(LISTS.sharedGroups).map(([k, g]) => `AND(${SHARED_ON(k, g)},OR(${g.categories.map(c => `{category}="${c}"`).join(',')}))`).join(',')}),"Split",""))` },
      { area: 'spending', key: 'givenUsed', label: 'Amount given as (per bill)', unit: 'text',
        f: `IF({amountIs}<>"",{amountIs},IF({@whoUsed}="Split",${Object.entries(LISTS.sharedGroups).reduceRight((rest, [k, g]) => `IF(AND(OR(${g.categories.map(c => `{category}="${c}"`).join(',')}),${SHARED_ON(k, g)}),IF(Profile_sharedAs_${k}<>"",Profile_sharedAs_${k},"${g.defaultAs}"),${rest})`, '""')},""))` }, // the default applies only while the group is on, as the app does
      { area: 'spending', key: 'sharePct', label: 'Couple share used', unit: 'pct', f: 'IF(AND({@whoUsed}="Split",{splitBy}="",Profile_household="Couple",Profile_splitMine<>"",Profile_splitWays=""),Profile_splitMine,"")' },
      { area: 'spending', key: 'splitUsed', label: 'Split N ways used (you included)', unit: 'number', f: `IF({splitBy}<>"",{splitBy},IF({@whoUsed}="Split",IF(Profile_splitWays<>"",Profile_splitWays,N(Profile_roommates)+1+IF(AND(Profile_household="Couple",OR(Profile_moneyStyle="Separate",Profile_moneyStyle="Mix",AND(Profile_moneyStyle="",OR(${Object.entries(MODES).filter(([, m]) => m.split).map(([k]) => `Profile_mode="${k}"`).join(',')})))),1,0)),1))` },
      { area: 'spending', key: 'covered', label: 'Share someone else covers', unit: 'pct',
        f: 'IF(AND({@whoUsed}="Covered by someone",OR({takeover}="",TEXT({takeover},"yyyy-mm")>TEXT(TODAY(),"yyyy-mm"))),IF(AND({coveredAmount}<>"",N({amount})<>0),MIN(1,MAX(0,{coveredAmount}/{amount})),1),0)' },
      { area: 'spending', key: 'shareBase', label: 'My share before reimbursement', unit: 'money',
        f: `IF(OR(${SKIP},{Kind}<>"Budget line"),"",IF({myShare}<>"",{myShare},IF({Status}="Not for me",0,IF(OR({@whoUsed}="Included in rent",{@whoUsed}="N/A",AND({startsIn}<>"",TEXT({startsIn},"yyyy-mm")>TEXT(TODAY(),"yyyy-mm"))),0,IF({@M20}="","",{@M20}*(1-{@covered})*IF({@givenUsed}="Your share",1,IF({@sharePct}<>"",{@sharePct},1/{@splitUsed})))))))` },
      // Batch 38: a couple who split bills (Living together, Engaged, Married separate) is seen here as one household, as
      // the app's household view sees it (metrics.coupleBills): a bill split between the two counts at the couple's
      // part (both shares), a payment to the partner moves money between them and counts at 0.
      { area: 'spending', key: 'coupleX', label: 'Household part of my share (a couple who split bills)', unit: 'number',
        f: `IF(OR(${Object.entries(MODES).filter(([, m]) => m.couple && m.split).map(([k]) => `Profile_mode="${k}"`).join(',')}),IF({toPartner}="Yes",0,IF(AND({@whoUsed}="Split",Profile_household="Couple",OR(Profile_moneyStyle="Separate",Profile_moneyStyle="Mix",Profile_moneyStyle="")),IF({@sharePct}<>"",IF({@sharePct}>0,1/{@sharePct},1),2),1)),1)` },
      { area: 'spending', key: 'M21', label: 'My share a month (M21)', unit: 'money',
        f: `IF({@shareBase}="","",{@coupleX}*IF(OR({Status}="Not for me",{@whoUsed}="Included in rent",{@whoUsed}="N/A"),{@shareBase},MAX(0,{@shareBase}-IF({reimbursed}="",0,{reimbursed}*${MONTH_FACTOR('{per}')}))))` },
      { area: 'spending', key: 'whole', label: 'Whole bill a month', unit: 'money', f: 'IF({@M20}="","",IF({@givenUsed}="Your share",IF({@sharePct}<>"",{@M20}/{@sharePct},{@M20}*{@splitUsed}),{@M20}))' }],
    sheet: 'SUMIFS(Spend_M21,Spend_InMath,"Yes")', label: 'My share of every Budget line, a month',
    app: c => sum(c.x.typedLines.filter(l => !c.x.dupOf[l.id]), l => myShare(l, { roommates: c.x.roommates }).value) },
  { id: 'M22', name: 'Support received', inputs: 'M21 across lines', unit: 'money', fns: ['spending.supportReceived'],
    cols: [{ area: 'spending', key: 'M22', label: 'Covered by others a month (M22)', unit: 'money', f: 'IF(AND({@covered}>0,{@M20}<>"",{@shareBase}<>""),{@M20}-{@shareBase},"")' }],
    sheet: 'SUMIFS(Spend_M22,Spend_InMath,"Yes")', app: c => c.m.supportReceived.value },
  { id: 'M23', name: 'Fixed floor', inputs: 'M21', unit: 'money', fns: ['spending.fixedFloor'],
    sheet: 'IF(COUNTIFS(Spend_Kind,"Budget line",Spend_InMath,"<>No")+COUNT(Debt_auto)=0,"",SUMIFS(Spend_M21,Spend_amountType,"Fixed",Spend_InMath,"Yes")+SUM(Debt_auto))',
    label: 'Your share of the Fixed lines (debt payments included), a month',
    app: c => (c.x.lines.length ? sum(c.x.lines.filter(l => l.amountType === 'Fixed'), l => myShare(l, { roommates: c.x.roommates }).value) : null) },
  { id: 'M24', name: 'Irregular set-aside', inputs: 'yearly cost', unit: 'money', fns: ['spending.irregularSetAside'],
    sheet: 'SUMIFS(Spend_M20,Spend_irregular,"Yes",Spend_InMath,"Yes")', label: 'Once-a-year and few-times-a-year costs, set aside a month',
    app: c => sum(c.x.typedLines.filter(l => l.irregular && !c.x.dupOf[l.id] && l.amount != null), l => irregularSetAside(monthlyFrom(l.amount, l.per).value * 12).value) },
  { id: 'M25', name: 'Estimate vs actual', inputs: 'estimate, actual', unit: 'money', fns: ['spending.estimateVsActual'],
    cols: [{ area: 'months', key: 'M25', label: 'Actual minus plan (M25)', unit: 'money', f: 'IF(OR({estimate}="",{actual}=""),"",{actual}-{estimate})' }],
    sheet: 'SUM(Months_M25)', label: 'Every month with both a plan and an actual: actual minus plan, added up',
    app: c => sum(Object.values(c.doc.spending?.months || {}).flatMap(mo => Object.values(mo.lines || {})), l => estimateVsActual({ estimate: l.estimate ?? null, actual: l.actual ?? null }).value),
    // Batch 22: the same comparison per Budget category for this month (Month end, after an import); js/month.js byCategory.
    parts: [{ key: 'byCategory', name: 'This month, actual minus plan, added up over the categories that have an actual', unit: 'money',
      fromApp: 'each Budget category is the sum of its lines for the month (plan, and actual from Month end, the calendar or an import); the Months tab has the line rows',
      app: c => { const v = byCategory(monthView(c.doc, c.ref, ymOf(c.now), { now: c.now })).filter(x => x.diff != null); return v.length ? sum(v, x => x.diff) : null; } }] },
  { id: 'M26', name: 'Gut accuracy', inputs: 'closed months', unit: 'pct', fns: ['spending.gutAccuracy', 'spending.gutVsLinesWords'],
    fromApp: 'an average across closed months of each first guess against the actual; the close history stays in SLAM', app: () => null },
  { id: 'M27', name: 'Monthly surplus', inputs: 'M12, M21, debts, sinking funds', unit: 'money', fns: ['spending.monthlySurplus'],
    // Batch 38: a dated goal saved for each month (Save for it each month) comes off the surplus until its month, as
    // the app does: what is left to save over the months to go (at least 1). A Purpose tag on a sinking fund account
    // counts that tag's dollars as saved; the account is chosen in SLAM, so that number comes from the app.
    cols: [{ area: 'goals', key: 'sinkMonthly', label: 'Set aside a month (sinking fund)', unit: 'money',
      f: (rec, c) => {
        const acct = rec.values?.sinkingFund ? c.live.find(q => q.id === rec.values.sinkingFund) : null;
        const tag = acct && rec.values?.fundTag ? (acct.values.tags || []).find(t => t.name === rec.values.fundTag) : null;
        const saved = tag ? String(+(tag.dollars ?? 0)) : 'N({saved})';
        return `IF(OR(${SKIP},{Kind}<>"Event",{sinking}<>"Yes",{amount}="",{Status}="Not for me"),0,IFERROR(MAX(0,{amount}-${saved})/MAX(1,VALUE(LEFT({month},4))*12+VALUE(MID({month},6,2))-YEAR(TODAY())*12-MONTH(TODAY())),0))`;
      } }],
    parts: [
      // Batch 7 (A): the categories carry the spending: each is the larger of its typed row (Kind Category) and its lines.
      { key: 'lines', name: 'Spending by category (each the larger of its typed amount and its lines; debt payments From Debt included; Retirement left out)', unit: 'money',
        sheet: `IF(AND(COUNT(Spend_M20)=0,COUNTIFS(Spend_Kind,"Gut number or category",Spend_InMath,"<>No",Spend_Type,"<>All in",Spend_amount,"<>")=0),"",${CAT_SUM(k => k !== 'Retirement')})`, app: c => c.x.lineTotal },
      { key: 'retire', name: 'Retirement on the Budget, a month (investing, not spending)', unit: 'money',
        sheet: `IF(OR(Math_M27_gut="",AND(Set_spendingSource="lines",Math_M27_lines<>"")),${CAT_SUM(k => k === 'Retirement')},0)`, app: c => c.x.retirementLines ?? 0 },
      { key: 'gut', name: 'The gut number', unit: 'money',
        sheet: 'IF(COUNTIFS(Spend_Kind,"Gut number or category",Spend_Type,"All in",Spend_InMath,"<>No")=0,"",IF(COUNTIFS(Spend_Kind,"Gut number or category",Spend_Type,"All in",Spend_InMath,"<>No",Spend_amount,"<>")=0,"",SUMIFS(Spend_amount,Spend_Kind,"Gut number or category",Spend_Type,"All in",Spend_InMath,"<>No",Spend_Status,"<>Not for me")))', // the All in row only; a category row has its key as Type
        app: c => c.x.gutTotal },
      { key: 'spending', name: 'Spending a month (the gut number until the Budget switches to the lines)', unit: 'money',
        sheet: 'IF(OR(Math_M27_gut="",AND(Set_spendingSource="lines",Math_M27_lines<>"")),Math_M27_lines,Math_M27_gut)',
        app: c => c.x.spending },
      { key: 'debtOut', name: 'Debt payments not already in spending', unit: 'money',
        sheet: 'IF(Math_M27_spending="","",IF(OR(Math_M27_gut="",AND(Set_spendingSource="lines",Math_M27_lines<>"")),0,IF(COUNTIFS(Spend_Kind,"Gut number or category",Spend_Type,"All in",Spend_InMath,"<>No",Spend_includesDebtPayments,"No")>0,SUM(Debt_payOut),0)))',
        app: c => c.x.debtPaymentsOutsideSpending },
      { key: 'sinking', name: 'Set aside a month for dated goals (sinking funds), until each one\'s month', unit: 'money', sheet: 'SUM(Goals_sinkMonthly)', app: c => c.x.sinkingMonthly ?? 0 },
    ],
    sheet: 'IF(OR(Math_M12="",Math_M27_spending=""),"",Math_M12-Math_M27_spending-N(Math_M27_debtOut)-N(Math_M27_sinking))', label: 'Take-home minus spending minus debt payments outside spending minus sinking funds, a month',
    app: c => c.m.surplus.value },
  { id: 'M28', name: 'Savings rate (headline)', inputs: 'M27, 401(k) and HSA from the paycheck, match', unit: 'pct', fns: ['spending.savingsRate'],
    cols: [{ area: 'income', key: 'saving', label: 'Into the 401(k) and HSA a month', unit: 'money',
      f: (rec, c) => {
        const own = c.x.link.job?.id === rec.id && rec.values.contributionPct == null ? c.x.link.incomePerPaycheck ?? 0 : 0;
        return `IF(OR(${SKIP},{Kind}<>"Income"),"",(N({@M13})*N({@pct})+(IF({contributionPct}="",${own},0)+${c.x.gates.hsa ? 'N({hsaFsa})' : '0'})*${PAYS_A_YEAR})/12)`;
      } }],
    parts: [
      { key: 'pretax', name: '401(k) and HSA money from the paycheck, a month', unit: 'money', sheet: 'SUM(Income_saving)', app: c => c.m.pretaxSaving },
      { key: 'match', name: 'Employer match, a month', unit: 'money', sheet: 'Math_M15/12', app: c => c.m.savingsRate.match ?? 0 },
      { key: 'afterTax', name: 'After-tax contributions set on accounts (a Roth IRA, a brokerage), a month', unit: 'money', fromApp: 'each account\'s contribution in its own cadence (a paycheck, a month, a year), from the Assets tab in SLAM', app: c => (c.x.afterTaxSaving ?? 0) - (c.x.goalSaving ?? 0) },
      { key: 'goal', name: 'Into a 529 or a Goal account from the surplus, a month (not FI money; question 214)', unit: 'money', fromApp: 'each 529 or Goal account\'s contribution in its own cadence, from the Assets tab in SLAM', app: c => c.x.goalSaving ?? 0 },
      { key: 'base', name: 'Second line: surplus over take-home', unit: 'pct', sheet: 'IF(OR(Math_M12="",Math_M27="",N(Math_M12)=0),"",Math_M27/Math_M12)', app: c => c.m.savingsRate.ofTakeHome ?? null },
    ],
    sheet: 'IF(OR(Math_M12="",Math_M27=""),"",IF(Math_M28_pretax+Math_M28_match>0,(Math_M27+Math_M28_pretax+Math_M28_match)/(Math_M12+Math_M28_pretax+Math_M28_match),Math_M27/Math_M12))',
    label: '(Surplus + 401(k) and HSA from the paycheck + match) over (take-home + the same)', app: c => c.m.savingsRate.value },
  { id: 'M29', name: 'DRAFTT shares', inputs: 'lines tagged by letter', unit: 'pct', fns: ['spending.drafttShares', 'spending.DRAFTT'],
    fromApp: 'seven shares, one per letter; each is a row below', app: () => null,
    parts: DRAFTT.map(k => ({ key: k, name: `${k} share of take-home`, unit: 'pct',
      sheet: `IF(OR(Math_M12="",N(Math_M12)=0),"",(SUMIFS(Spend_M21,Spend_draftt,"${k}",Spend_InMath,"Yes")${k === 'Debt' ? '+SUM(Debt_auto)' : ''})/Math_M12)`,
      app: c => (c.x.takeHome ? sum(c.x.lines.filter(l => l.draftt === k), l => myShare(l, { roommates: c.x.roommates }).value) / c.x.takeHome : null) })) },
  { id: 'M2A', name: 'Housing %', inputs: 'rent or mortgage, utilities', unit: 'pct', fns: ['spending.housingPct'],
    cols: [{ area: 'spending', key: 'housing', label: 'Housing share a month (M2A)', unit: 'money', f: 'IF(OR(COUNTIF(Housing_category,{category})=0,{InMath}<>"Yes"),"",{@M21})' }],
    sheet: 'IF(Math_M12="","",IF(COUNTIFS(Spend_category,"Rent or mortgage",Spend_amount,"<>",Spend_InMath,"Yes")>0,SUM(Spend_housing)/Math_M12,IF(SUMIFS(Debt_payUsed,Debt_Type,"Mortgage")>0,(SUM(Spend_housing)+SUMIFS(Debt_payUsed,Debt_Type,"Mortgage"))/Math_M12,"")))',
    label: 'Your share of rent (or the mortgage payment) and utilities over take-home (the reference line is Housing_line)', app: c => c.m.housingPct.value },
  { id: 'M2B', name: 'Accrual spread and prepaid balance', inputs: 'amount, date paid, months covered', unit: 'money', fns: ['spending.prepaidLeft'],
    fromApp: 'needs the date each prepayment was made, kept on the Budget line in SLAM', app: () => null },
  // Spec F100, F102, F103 (Dec 27 2026): three tags on a Budget line, all optional. They sort the month; they change none of it.
  { id: 'M8B', name: 'Tags on Budget lines: needs and wants a month, whose value it is, and what each of your priorities gets', inputs: 'M21 each line\'s month (your share), its tags (Need or want, Whose value is this, What it serves), What matters most to you in order, the payment on each debt, M12 take-home; the 50/30/20 lines SplitNeedShare and SplitWantShare', unit: 'money',
    fns: ['tags.tgOf', 'tags.tgTotals', 'tags.tgDebts', 'tags.tgOfPay', 'tags.tgLeft', 'tags.tgMatters', 'tags.tgTap', 'tags.tgWord', 'tags.tgSame', 'tags.TG_NEED', 'tags.TG_WHOSE', 'tags.TG_MATTERS', 'tags.TG_MATTERS_TOP', 'tags.TG_WORD_MAX', 'tags.TG_QUESTIONS'],
    parts: [
      { key: 'tagged', name: 'The lines tagged Need, a month', unit: 'money', sheet: TAGGED('Spend_need,"Need"'), app: c => tagsOf(c).need.rows[0].lines },
      { key: 'debt', name: 'Payments to debts, a month: the home payment and the payment on every other debt, which are needs', unit: 'money', sheet: `IF(MAX(${CAT_TYPED('Debt')},${CAT_LINES('Debt')})-N(Math_M8B_twice)>0,MAX(${CAT_TYPED('Debt')},${CAT_LINES('Debt')})-N(Math_M8B_twice),"")`, app: c => tagsOf(c).debts },
      { key: 'twice', name: 'A debt payment that is a Budget line too, a month (taken out, so it counts once)', unit: 'money', fromApp: 'a line that looks like a debt payment is matched by its name (js/math/linked.js), or as the home payment of someone who owns', app: c => tagsOf(c).owed.twice },
      { key: 'want', name: 'Wants a month (the lines tagged Want)', unit: 'money', sheet: TAGGED('Spend_need,"Want"'), app: c => tagAmt(c, 'need', 'Want') },
      { key: 'lines', name: 'Every line a tag can go on, a month (debt payments and saving left out)', unit: 'money', sheet: TAGGED(''), app: c => { const T = tagsOf(c); return T.of > T.blank ? T.total - T.loose - (T.debts ?? 0) : null; } },
      { key: 'none', name: 'Not tagged need or want, a month', unit: 'money', sheet: 'IF(Math_M8B_lines="","",Math_M8B_lines-N(Math_M8B_tagged)-N(Math_M8B_want))', app: c => { const T = tagsOf(c); return T.of > T.blank ? T.need.none.amt ?? 0 : null; } },
      { key: 'loose', name: 'Typed on a Budget group with no line under it, a month (no tag can reach it)', unit: 'money', fromApp: 'the part of a group\'s typed amount that its lines do not cover, group by group (js/enough.js looseSpendOf)', app: c => tagsOf(c).loose },
      { key: 'needPay', name: 'Needs over take-home', unit: 'pct', sheet: 'IF(OR(N(Math_M12)=0,Math_M8B="",AND(Math_M8B_tagged="",Math_M8B_want="")),"",Math_M8B/Math_M12)', app: c => tagsOf(c).pay.need ?? null },
      { key: 'wantPay', name: 'Wants over take-home', unit: 'pct', sheet: 'IF(OR(N(Math_M12)=0,Math_M8B_want=""),"",Math_M8B_want/Math_M12)', app: c => tagsOf(c).pay.want ?? null },
      ...TG_WHOSE.map(w => ({ key: w.toLowerCase(), name: `Whose value: ${w.toLowerCase()}, a month`, unit: 'money', sheet: TAGGED(`Spend_whose,"${w}"`), app: c => tagAmt(c, 'whose', w) })),
      ...Array.from({ length: TG_MATTERS_TOP }, (_, i) => ({ key: `p${i + 1}`, name: `Serves number ${i + 1} on What matters most, a month`, unit: 'money', sheet: `IF(${PRIORITY(i + 1)}="","",${TAGGED(`Spend_serves,${PRIORITY(i + 1)}`)})`, app: c => { const T = tagsOf(c); return T.matters[i] == null ? null : tagAmt(c, 'serves', T.matters[i]); } })),
    ],
    sheet: 'IF(AND(Math_M8B_tagged="",Math_M8B_debt=""),"",N(Math_M8B_tagged)+N(Math_M8B_debt))', label: 'Needs a month (the lines tagged Need and the payments to debts)', app: c => tagAmt(c, 'need', 'Need') },

  // ---------- Debt ----------
  { id: 'M30', name: 'Credit card minimum payment', inputs: 'balance, APR', unit: 'money', fns: ['debt.cardMinimum'],
    cols: [
      { area: 'debt', key: 'balUsed', label: 'Balance used', unit: 'money', f: `IF(${SKIP},"",IF({Status}="Not for me",0,{balance}))` },
      { area: 'debt', key: 'aprUsed', label: 'APR used', unit: 'pct', f: `IF(${SKIP},"",IF({Status}="Not for me",0,IF({apr}<>"",{apr},{app:guess})))`,
        app: { guess: (rec, c) => (debtOf(rec, c)?.aprGuess ? debtOf(rec, c).apr : '') } },
      { area: 'debt', key: 'payUsed', label: 'Payment used a month (M30)', unit: 'money',
        f: `IF(${SKIP},"",IF({Status}="Not for me",0,IF({Type}="Credit card",IF({payChoice}="In full",{@balUsed},IF(OR({payChoice}="Minimum",{payment}=""),IF(OR({@balUsed}="",{@aprUsed}=""),"",MIN({@balUsed},MAX(CardMin_floor,{@balUsed}*CardMin_pct+{@balUsed}*{@aprUsed}/12))),{payment})),{payment})))` },
      { area: 'debt', key: 'isMin', label: 'On the card minimum', unit: 'number', f: 'IF(AND({Type}="Credit card",{payChoice}<>"In full",OR({payChoice}="Minimum",{payment}=""),ISNUMBER({@payUsed})),1,0)' },
      { area: 'debt', key: 'payOut', label: 'Payment counted a month', unit: 'money', f: 'IF(OR({@payUsed}="",{payChoice}="In full"),"",{@payUsed})' },
      { area: 'debt', key: 'auto', label: 'Budget line From Debt', unit: 'money', f: 'IF(AND(N({@payUsed})>0,{payChoice}<>"In full",N({@balUsed})<>0),{@payUsed},"")' },
    ],
    sheet: 'IF(COUNTIFS(Debt_isMin,1)=0,"",SUMIFS(Debt_payUsed,Debt_isMin,1))', label: 'Card minimums a month (cards on the minimum, or with no payment typed)',
    app: c => { const l = c.x.debts.filter(d => d.paymentIsMinimum); return l.length ? sum(l, d => d.payment) : null; } },
  { id: 'M31', name: 'Payoff months', inputs: 'balance, APR, payment', unit: 'months', fns: ['debt.payoffMonths', 'debt.paymentNeeded'],
    cols: [{ area: 'debt', key: 'M31', label: 'Payoff months (M31)', unit: 'months',
      f: `IF(OR(${SKIP},{@balUsed}="",{@aprUsed}="",{@payUsed}=""),"",IF({payChoice}="In full",1,IF({@balUsed}<=0,0,IF({@payUsed}<={@aprUsed}/12*{@balUsed},"Never",ROUNDUP(NPER({@aprUsed}/12,-{@payUsed},{@balUsed})-0.000000001,0)))))` }],
    sheet: 'IF(COUNT(Debt_M31)=0,"",MAX(Debt_M31))', label: 'Longest payoff at today\'s payments, months',
    app: c => { const v = c.m.debts.map(d => d.payoff?.value).filter(x => x != null); return v.length ? Math.max(...v) : null; } },
  { id: 'M32', name: 'Total interest', inputs: 'M31', unit: 'money', fns: ['debt.totalInterest'],
    cols: [{ area: 'debt', key: 'M32', label: 'Interest left (M32)', unit: 'money',
      f: `IF(OR({@M31}="",{@M31}="Never"),"",IF({payChoice}="In full",0,IF({@balUsed}<=0,-{@balUsed},({@M31}-1)*{@payUsed}+IF({@aprUsed}=0,{@balUsed}-{@payUsed}*({@M31}-1),{@balUsed}*(1+{@aprUsed}/12)^({@M31}-1)-{@payUsed}*((1+{@aprUsed}/12)^({@M31}-1)-1)/({@aprUsed}/12))*(1+{@aprUsed}/12)-{@balUsed})))` }],
    sheet: 'IF(COUNT(Debt_M32)=0,"",SUM(Debt_M32))', label: 'Interest left on every debt at today\'s payments',
    app: c => { const v = c.m.debts.map(d => d.interest?.value).filter(x => x != null); return v.length ? sum(v) : null; } },
  { id: 'M33', name: 'Payday or fee APR', inputs: 'fee, amount, period', unit: 'pct', fns: ['debt.feeApr'],
    cols: [{ area: 'debt', key: 'M33', label: 'Fee as an APR (M33)', unit: 'pct', f: 'IF(OR({fee}="",N({balance})=0,{periods}=""),"",{fee}/{balance}*{periods})' }],
    sheet: 'IF(COUNT(Debt_M33)=0,"",MAX(Debt_M33))', label: 'Highest fee APR',
    app: c => { const v = c.live.filter(r => r.kind === 'debt').map(r => feeApr({ fee: r.values.fee ?? null, amount: r.values.balance || null, periodsPerYear: r.values.periods ?? null }).value).filter(x => x != null); return v.length ? Math.max(...v) : null; } },
  { id: 'M34', name: 'Payoff order with extra payment', inputs: 'debts, extra, order, the surplus while heavy debt is carried (the debt rule)', unit: 'months', fns: ['debt.payoffPlan', 'debt.simulateDebt', 'debt.hasslePerDollar', 'debt.customOrder', 'debt.orderCost', 'debt.debtFirstPlan', 'debt.isHeavyDebt', 'debt.promoSoonIds', 'metrics.debtRuleOf', 'debt.debtFreeCard', 'debt.HERO_EXTRAS', 'debt.heroExtras', 'debt.SHORT_PLAN_SHARES', 'metrics.debtRangeOf', 'picture.debtWordsOf'],
    fromApp: 'a month-by-month simulation: every debt gets its payment, the surplus goes to heavy debt first in the payoff order (batch 11, the debt rule), and each cleared payment rolls forward (up to 1,200 rows)',
    parts: [{ key: 'heavy', name: 'Months until the heavy debt is gone, on the same plan', unit: 'months', fromApp: 'the same simulation', app: c => (c.m.debtPlan?.debts.some(d => d.heavy) ? c.m.debtPlan.heavyMonths : null) },
      { key: 'minimum', name: 'Months until every debt is gone at each debt\'s own payment only', unit: 'months', fromApp: 'the same simulation with no surplus and no extra', app: c => c.m.debtPlanMinimum?.months ?? null },
      // Batch 24 (QUESTIONS 244): the range when an APR is a guess, a balance is rough or spending is a gut number.
      // Batch 41: from the one ranges method (M9R), so the sheet and every screen give the same range.
      { key: 'rangeLow', name: 'Debt free, soonest likely (months): each input at its low and high by its level, swings combined (M9R)', unit: 'months', fromApp: 'the same simulation run again with each input moved by its level (M9R), the swings combined as the root of the sum of their squares', app: c => (c.ranges()?.debtFree ? c.ranges().debtFree.low : null) },
      { key: 'rangeHigh', name: 'Debt free, latest likely (months; blank when an end never pays off)', unit: 'months', fromApp: 'the same simulation run again with each input moved by its level (M9R)', app: c => c.ranges()?.debtFree?.high ?? null }],
    app: c => (c.m.debtPlan?.debts.length ? c.m.debtPlan.months : null) },
  { id: 'M35', name: 'Utilization', inputs: 'cards', unit: 'pct', fns: ['debt.utilization', 'debt.creditHealth', 'debt.BUREAUS', 'debt.yearsText'],
    sheet: 'IF(SUMIFS(Debt_limit,Debt_Type,"Credit card",Debt_limit,">0")=0,"",SUMIFS(Debt_balance,Debt_Type,"Credit card",Debt_limit,">0")/SUMIFS(Debt_limit,Debt_Type,"Credit card",Debt_limit,">0"))',
    app: c => utilization(c.doc.records.filter(r => r.kind === 'debt' && r.type === 'Credit card').map(r => ({ balance: r.values.balance, limit: r.values.limit }))).value },
  { id: 'M36', name: 'Debt-to-income', inputs: 'debts, gross', unit: 'pct', fns: ['debt.debtToIncome'],
    sheet: 'IF(OR(Math_M13="",N(Math_M13)=0,COUNTIFS(Debt_balUsed,">0")=0),"",SUM(Debt_payUsed)/(Math_M13/12))',
    app: c => debtToIncome({ monthlyDebtPayments: c.x.debts.some(d => d.balance > 0) ? sum(c.x.debts, d => d.payment) : null, grossMonthly: c.x.grossAnnual == null ? null : c.x.grossAnnual / 12 }).value },
  { id: 'M37', name: 'Promo solver', inputs: 'balance, promo end', unit: 'money', fns: ['debt.promoPayment', 'debt.promoPayoffOf', 'debt.promoMonthsOf'],
    cols: [{ area: 'debt', key: 'M37', label: 'Payment to clear by the promo end (M37)', unit: 'money',
      f: (rec, c) => `IF(OR({promoEnd}="",{@balUsed}=""),"",IF((YEAR({promoEnd})-${c.now.getFullYear()})*12+MONTH({promoEnd})-${c.now.getMonth() + 1}<=0,"",{@balUsed}/((YEAR({promoEnd})-${c.now.getFullYear()})*12+MONTH({promoEnd})-${c.now.getMonth() + 1})))`}],
    sheet: 'IF(COUNT(Debt_M37)=0,"",SUM(Debt_M37))', label: 'Payments a month to clear every promo balance in time (months counted from the day this file was made)',
    app: c => { const v = c.live.filter(r => r.kind === 'debt' && r.values.promoEnd).map(r => promoPayment({ balance: r.values.balance ?? null, monthsLeft: monthsUntil(r.values.promoEnd, c.now) }).value).filter(x => x != null); return v.length ? sum(v) : null; } },

  // ---------- Assets and net worth ----------
  { id: 'M40', name: 'Total net worth', inputs: 'all accounts', unit: 'money', fns: ['assets.netWorth'],
    cols: [
      { area: 'assets', key: 'val', label: 'Value used', unit: 'money', f: `IF(${SKIP},"",IF({Status}="Not for me",0,IF({Kind}="Account",{balance},{value})))` },
      { area: 'assets', key: 'M40', label: 'Counts in net worth (M40)', unit: 'money', f: 'IF({@val}="","",{@val}-N({unvested}))' },
    ],
    // Batch 63: a row counts once it is a real row (it has a SLAM id) or has a number; the 20 blank rows say In the math
    // Yes too, so a brand-new client read $0 here where SLAM has no net worth yet.
    sheet: 'IF(COUNTIFS(Assets_InMath,"<>No",Assets_Id,"<>")+COUNTIFS(Assets_InMath,"<>No",Assets_Id,"",Assets_balance,"<>")+COUNTIFS(Assets_InMath,"<>No",Assets_Id,"",Assets_value,"<>")+COUNTIFS(Debt_InMath,"<>No",Debt_Id,"<>")+COUNTIFS(Debt_InMath,"<>No",Debt_Id,"",Debt_balance,"<>")=0,IF(Profile_noneOfThese="Yes",0,""),SUM(Assets_M40)-SUM(Debt_balUsed))', label: 'Assets (vested only) minus debts',
    app: c => c.m.netWorth.value },
  { id: 'M41', name: 'Liquid net worth', inputs: 'accounts, debts', unit: 'money', fns: ['assets.liquidNetWorth'],
    cols: [{ area: 'debt', key: 'consumer', label: 'Consumer debt', unit: 'number', f: 'IF(COUNTIF(Consumer_type,{Type})>0,1,0)' }],
    parts: [
      { key: 'cash', name: 'Cash (checking, savings and other cash; money set aside for taxes left out, batch 27)', unit: 'money', sheet: 'IF(COUNTIFS(Assets_group,"cash",Assets_InMath,"<>No")=0,IF(OR(Profile_noneOfThese="Yes",Profile_areas_cash="No"),0,""),SUMIFS(Assets_val,Assets_group,"cash",Assets_purpose,"<>Taxes"))', app: c => c.x.cash },
      { key: 'invested', name: 'Invested toward FI (every investment account but a 529 or a Goal account; question 214)', unit: 'money', sheet: 'IF(COUNTIFS(Assets_group,"investment",Assets_InMath,"<>No")=0,IF(OR(Profile_noneOfThese="Yes",Profile_areas_investments="No"),0,""),SUMIFS(Assets_val,Assets_group,"investment")-SUMIFS(Assets_val,Assets_group,"investment",Assets_Type,"529")-SUMIFS(Assets_val,Assets_group,"investment",Assets_Type,"<>529",Assets_purpose,"Goal"))', app: c => c.x.invested },
    ],
    sheet: 'IF(Math_M41_cash="","",Math_M41_cash+SUMIFS(Assets_val,Assets_Type,"Brokerage")-SUMIFS(Debt_balUsed,Debt_consumer,1))', label: 'Cash plus brokerage minus consumer debt',
    app: c => c.m.liquidNetWorth.value },
  { id: 'M42', name: 'Runway months', inputs: 'cash, spending', unit: 'months', fns: ['assets.runway'],
    sheet: 'IF(OR(Math_M41_cash="",Math_M27_spending=""),"",IF(Math_M27_spending<=0,"",Math_M41_cash/Math_M27_spending))', app: c => c.m.runwayMonths.value },
  { id: 'M43', name: 'Rule of 5', inputs: 'age, spending, cash', unit: 'money', fns: ['assets.ruleOf5'],
    cols: [{ area: 'profile', key: 'ageUsed', label: 'Age (worked out)', unit: 'number',
      f: (rec, c) => `IF({age}<>"",{age},IF({birthYear}="","",${c.now.getFullYear()}-{birthYear}-IF(${c.now.getMonth() + 1}<N({birthMonth}),1,0)))` }],
    parts: [
      { key: 'months', name: 'Target months (the Rule of 5: age divided by 5, one definition with big e)', unit: 'months', sheet: 'IF(Profile_ageUsed="","",Profile_ageUsed/5*IF(Profile_bigEMultiplier<>"",Profile_bigEMultiplier,IF(Profile_incomeStability="Varies",1.25,IF(Profile_incomeStability="Unpredictable",1.5,1))))', app: c => c.m.ruleOf5.months ?? null }, // answer 172
      { key: 'keepPace', name: 'Keep pace: add a month', unit: 'money', sheet: 'IF(Math_M27_spending="","",Math_M27_spending/KeepPace)', app: c => c.m.ruleOf5.keepPace ?? null },
      { key: 'gap', name: 'Gap: target minus cash', unit: 'money', sheet: 'IF(OR(Math_M43="",Math_M41_cash=""),"",Math_M43-Math_M41_cash)', app: c => c.m.ruleOf5.gap ?? null },
    ],
    sheet: 'IF(OR(Math_M43_months="",Math_M27_spending=""),"",Math_M43_months*Math_M27_spending)', label: 'Rule of 5 target: target months times spending',
    app: c => c.m.ruleOf5.value },
  { id: 'M44', name: 'Contribution limit used', inputs: 'contributions, Reference data', unit: 'pct', fns: ['assets.limitUsed'],
    fromApp: 'each account\'s contributions this year come from its paychecks, its 401(k) link and employer HSA money; shown inside each account in SLAM', app: () => null },

  // ---------- Goals and projection ----------
  { id: 'M50', name: 'FI number', inputs: 'spending, withdrawal rate', unit: 'money', fns: ['fi.fiNumber'],
    // Batch 15, item 6: a line that is not yours yet (Becomes mine in) or starts later (Starts in) is left out of
    // today's spending and put into spending in retirement (RetirementSpending's blank falls back to both).
    cols: [{ area: 'spending', key: 'later', label: 'Added later, a month (becomes yours or starts)', unit: 'money',
      f: `IF(OR(${SKIP},{Kind}<>"Budget line",{@M20}="",{Status}="Not for me",{myShare}<>""),"",IF(OR(AND({@whoUsed}="Covered by someone",{takeover}<>"",TEXT({takeover},"yyyy-mm")>TEXT(TODAY(),"yyyy-mm")),AND({startsIn}<>"",TEXT({startsIn},"yyyy-mm")>TEXT(TODAY(),"yyyy-mm"))),MAX(0,{@M20}*IF({@givenUsed}="Your share",1,IF({@sharePct}<>"",{@sharePct},1/{@splitUsed}))-IF({reimbursed}="",0,{reimbursed}*${MONTH_FACTOR('{per}')}))-N({@M21}),0))` }],
    parts: [{ key: 'later', name: 'Known costs ahead, a month (in spending in retirement)', unit: 'money', sheet: 'SUMIFS(Spend_later,Spend_InMath,"Yes")', app: c => c.x.laterSpending ?? 0 }],
    sheet: 'IF(OR(RetirementSpending="",WithdrawalRate=""),"",RetirementSpending*12/WithdrawalRate)', label: 'Spending in retirement a year over the withdrawal rate', app: c => c.m.fiNumber.value },
  { id: 'M51', name: 'Lean FI number', inputs: 'Food, Accommodation, Transportation lines', unit: 'money', fns: ['fi.leanFiNumber'],
    cols: [{ area: 'spending', key: 'fat', label: 'Food, housing or transportation', unit: 'number', f: 'IF(OR({draftt}="Food",{draftt}="Accommodation",{draftt}="Transportation",{category}="Phone"),1,0)' }],
    sheet: 'IF(SUMIFS(Spend_M21,Spend_fat,1,Spend_InMath,"Yes")=0,"",SUMIFS(Spend_M21,Spend_fat,1,Spend_InMath,"Yes")*12/WithdrawalRate)', app: c => c.targets()['Lean FI'].value },
  { id: 'M52', name: 'Barista FI number', inputs: 'part-time income, and what health insurance costs a month once the full-time job is gone (0 when a tap says the part-time job covers it)', unit: 'money', fns: ['fi.baristaFiNumber'],
    parts: [{ key: 'health', name: 'Health insurance a month, added to the Barista number (0 when the part-time job covers it)', unit: 'money', fromApp: 'tapped on the Barista view of Plan › Goals: the same pick as the Lifetime plan\'s health cover, and a tap that the job covers it; both stay in the app', app: c => baristaHealthOf(c.doc) ?? 0 }],
    sheet: 'IF(OR(Profile_keepJobAfterLaunch="No",RetirementSpending="",PartTimeIncome=""),"",(RetirementSpending+N(Math_M52_health)-PartTimeIncome)*12/WithdrawalRate)', app: c => c.targets()['Barista FI'].value ?? null },
  { id: 'M9G', name: 'The FI destinations: Fat (with your own list of extras), Chubby, and what part-time pay closes', inputs: 'M50 the Regular FI number, RetirementSpending, the extras tapped on the Fat list (program.destinations.fat), FatFactor while none is tapped, PartTimeIncome, health insurance a month (assumptions.lifeHealth), WithdrawalRate; each date is M53 on the plan\'s own path', unit: 'money',
    fns: ['fi.fatFiNumber', 'fi.chubbyFiNumber', 'fi.baristaGap', 'destinations.destinationsOf', 'destinations.baristaSooner', 'destinations.coastReachedOf', 'destinations.apartOf', 'destinations.fireBoardOf', 'destinations.statusesOf', 'destinations.statusSeenPatch', 'destinations.statusBelowPatch', 'destinations.fooWithStatuses',
      'statuses.ST_KEYS', 'statuses.ST_WORDS', 'statuses.ST_LEVELS', 'statuses.ST_STAY', 'statuses.ST_HEADING', 'statuses.stYmAdd', 'statuses.stYmName', 'statuses.stList', 'statuses.stMarkers', 'statuses.stWeave', 'statuses.stCard', 'statuses.stBelow', 'statuses.stLine'],
    fromApp: 'the Fat list is a set of taps kept on the plan (not a sheet column), and each view carries its date on the plan\'s path (M53, a loop); the second engine (tools/audit) works the three numbers out again', app: c => c.targets()['Fat FI'].value },
  { id: 'M8R', name: 'The auto session summary: the top takeaways of one session and the client\'s next steps', inputs: 'the key numbers (M40, M30, M27, M28, M34, M53) in the last snapshot before the session and now, the change log since the session started (the shared view: a private row counts, its name never shows), the next moves (M82) and the client\'s to-dos', unit: 'count',
    fns: ['recap.recapChanges', 'recap.recapNumbers', 'recap.sessionRecap', 'recap.recapText'],
    fromApp: 'words, not a number: the differences of two snapshots of key numbers and a count of the changes, drafted on Report › One-pager and edited there before Send summary; the second engine (tools/audit) works the differences out again', app: () => null },
  { id: 'M9O', name: 'Home buying and renting: the bank\'s payment, the true cost of owning and of renting, the year owning comes out ahead', inputs: 'the price, the down payment, the mortgage rate and years; property tax, home insurance, PMI under 20% down, HOA, maintenance and big repairs (each the person\'s own tap); rent, renter\'s insurance and rent growth; home growth, closing and selling costs, the investment return; kept with the page\'s answers (settings.start)', unit: 'money',
    fns: ['homebuy.hbPayment', 'homebuy.hbRun', 'homebuy.hbBreakeven', 'homebuy.hbPriceToRent', 'homebuy.hbFivePercent', 'homebuy.hbLevel', 'homebuy.hbMath', 'homebuy.hbCompareMath', 'homebuy.hbBreakevenWords'],
    fromApp: 'a what-if on home.html and in the game\'s simulator Rent or buy, run month by month (a loop) on answers kept with the page, not on the household\'s rows; the second engine (tools/audit) works the payment, the first month, the yearly positions and the breakeven year out again in closed form', app: () => null },
  { id: 'M9Z', name: 'Career and education: what a course or degree costs and pays back, a credential stack, the match that stays with the job, the launch window in days', inputs: 'the person\'s own taps on career.html or on the game\'s screen Career and education: what it costs, help from a job, how long it takes, the pay kept while learning, the pay before and after, the tax rate on a raise, a loan, the age and the age worked until; the stack (dates, cost, raise); the match in the account, the years of service, the vesting schedule (RULES CareerVest*); the raise of a job hop, Roth or traditional (the amount, the rate now and later), a house hack (rent, costs, years); kept with the page\'s answers (settings.start)', unit: 'money',
    fns: ['career.crRoi', 'career.crRoiWords', 'career.crRoiMath', 'career.crLevel', 'career.crCompare', 'career.crStack', 'career.crStackWords', 'career.crVested', 'career.crVestLeft', 'career.crVestWords', 'career.crVestMath', 'career.crVestLevel', 'career.crHop', 'career.crRothTrad', 'career.crHack', 'career.crDays', 'career.crDayWords', 'career.crLaunchMath', 'career.crLoanPayment', 'fi.fiMoveOf'],
    fromApp: 'a what-if on career.html and in the game, on answers kept with the page, not on the household\'s rows; the FI date change runs M53 (a month-by-month loop) again with the move in; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8Q', name: 'The quick calculators: a HYSA switch, lump sum or a little each month, a warranty, cost per use, Return on Hassle, worth it, personal inflation, starting earlier, cut it or invest it (the round $30k / $90k rule), debt consolidation, unemployment and runway, leaving a job, kids, a pet, a first apartment, roommates, the W-4 check, the month at a glance', inputs: 'the person\'s own taps on each small calculator (kept with the page\'s answers, settings.start); take-home, spending and invested from the plan where asked; the plan\'s return and inflation (presets); the NY unemployment rules (limits.unemployment.NY); the tax engine (M10 to M13) and the child tax credit for the W-4 check; payoff months and interest (M31, M32) for consolidation; the household split (M9N rowShare) for roommates; M27 and M28 for the month at a glance', unit: 'money',
    fns: ['quick.qcGrow', 'quick.qcMonthlyOf', 'quick.qcNominal', 'quick.qcHysa', 'quick.qcDca', 'quick.qcWarranty', 'quick.qcPerUse', 'quick.qcHassle', 'quick.qcWorth', 'quick.qcInflation', 'quick.qcStart', 'quick.qcInvested', 'quick.QC_CUT_RULE', 'quick.QC_CUT_SOURCE', 'quick.qcRound', 'quick.qcCutInvest', 'quick.QC_KID_STAGES', 'quick.qcKids', 'quick.qcPet', 'quick.qcApartment', 'quick.qcUiNy', 'quick.qcBenefitRunway', 'quickplan.qcConsolidate', 'quickplan.qcLeave', 'quickplan.QC_SPLIT', 'quickplan.qcRoommates', 'quickplan.qcW4', 'quickplan.qcGlance', 'quickplan.qcCutFi'],
    fromApp: 'what-ifs on the small calculators, on answers kept with each page, not on the household\'s rows (a loop for lump sum or a little each month); the second engine (tools/audit) works each one out again', app: () => null },
  { id: 'M9M', name: 'The front page\'s questions: rent against the housing line and the landlord\'s rule, pay off debt or invest, card payoff with a little more, the emergency fund by the Rule of 5, on track to retire, the FIRE number, guilt-free spending, the 401(k) match left on the table, Roth or traditional, what a monthly amount grows to, combining money as a couple, an advisor\'s yearly fee, a steady paycheck from uneven income, the months a job loss is covered, a raise or a bonus', inputs: 'the person\'s own taps on each question\'s page (kept with the page\'s answers, settings.start); take-home, spending and invested from the profile where asked (js/profile.js); the plan\'s return, inflation and withdrawal rate (presets); the housing line, the heavy debt line, little e, the Rule of 5 and the lean season months (RULES); the federal brackets and standard deduction (tax); payoff by month (M34 simulateDebt); the fee comparison (coachfee.coFlatVsAum); the benefit runway (M8Q qcBenefitRunway)', unit: 'money',
    fns: ['ask.askRent', 'ask.askDebtInvest', 'ask.askPayoff', 'ask.askFund', 'ask.askRetire', 'ask.askFire', 'ask.askFreeSpend', 'ask.askMatch', 'ask.askRoth', 'ask.askGrow', 'ask.ASK_COMBINE', 'ask.askCombine', 'ask.askFee', 'ask.askUneven', 'ask.askJobLoss', 'ask.ASK_STEPS', 'ask.askWindfall',
      'ask.ASK_MATTERS', 'ask.askMatters', 'ask.askZombie', 'ask.askScore', 'ask.ASK_LEVERS', 'ask.askLever', 'ask.askHiLo', 'ask.askTwins', // the last eight: the quick games and checkups of Run 5
      // Run 6: the account's view over the same engines (the numbers on file, the ratios and what each needs, the goal path, Wrapped, the life plan, the payday check-in)
      'account.ASKS', 'account.NUMBER_NAMES', 'account.numbersOf', 'account.RATIOS', 'account.ratiosOf', 'account.lockLine', 'account.newlyOpen', 'account.PATH', 'account.GOAL_STEP', 'account.pathOf', 'account.inviteOf', 'account.nextStepOf', 'account.quickWinOf', 'account.snapshotOf', 'account.changesOf', 'account.wrappedOf', 'account.BUCKET', 'account.CHAPTER_YEARS', 'account.costInDays', 'account.lifePlanOf', 'account.moveOf', 'account.PAYDAY', 'account.paydayOf', 'account.moneyDateIcs', 'account.whoOf',
      // Run 7: the Work with Eli page (the estimate of what coaching could be worth, the brief for the coach, the founding spots line, the progress card)
      'statement.rowsOfCsv', 'statement.outAsMinus', 'statement.rowsOfPdf', 'statement.splitFromRows', 'statement.splitFromCsv', // a statement file read into the spending map's three numbers
      'coaching.spotsLine', 'coaching.worthOf', 'coaching.briefOf', 'coaching.progressCardOf',
      // Run 8: the admin's funnel view (counts from the database, the drop-off between steps worked out here)
      'funnel.ROADS', 'funnel.STEP_WORDS', 'funnel.funnelOf', 'funnel.biggestDrop', 'funnel.tipCounts',
      // NEXTQ-1: the effects contract (what a tool's answer does to money over time), so any tool can be set beside any other
      'ripple.ripplePace', 'ripple.investedDifference', 'ripple.costVsRetirement', 'ripple.delayToGoal', 'ripple.hoursOfWork', 'ripple.costGrowthOf', // the shared next questions
      'ripple.fiChange', 'nextq.NQ_YEARS', 'nextq.NQ_FLIPS', 'nextq.nqRentBuy', 'nextq.nqPayoff', 'nextq.nqCar', 'nextq.nqFund', 'nextq.nqDebtInvest', 'nextq.nqWindfall', 'stack.STACK_SLOTS', 'stack.STACK_YEARS', 'stack.stackRun', 'stack.stackTotals', 'stack.stackConflicts', 'stack.pairsWell', 'stack.stackMove', 'stack.stackBar', 'stack.stackWhen', // stacking: several answers on one timeline
      'effects.EFFECT_KINDS', 'effects.effect', 'effects.effectsOf', 'effects.effectAt', 'effects.timelineOf', 'effects.upFrontOf', 'effects.setAsideOf',
      // SLAM-TOOLS-1, Part B: the guided retirement calculator (the fill around one starting tap, the three solves, the gap split into causes that add back to the whole gap, the levers by size, the two-choice cards)
      'retireplan.RP_RULES', 'retireplan.RP_SOURCE', 'retireplan.RP_STARTS', 'retireplan.RP_SPEND_RANGES', 'retireplan.rpSpendOf', 'retireplan.RP_CAUSES', 'retireplan.rpLimits', 'retireplan.rpPace', 'retireplan.rpStartMonthly', 'retireplan.rpTypicalInvested', 'retireplan.rpRoth', 'retireplan.rpSaving', 'retireplan.rpSpending', 'retireplan.rpAge', 'retireplan.rpRun', 'retireplan.rpFill', 'retireplan.rpChange', 'retireplan.rpBase', 'retireplan.RP_FILINGS', 'retireplan.rpLeak', 'retireplan.rpLevers', 'retireplan.rpChoice'],
    fromApp: 'what-ifs on the public question pages, on answers kept with each page and not on the household\'s rows; each is a few lines over formulas that have their own sheet rows (M31, M34, M43, M15, M53)', app: () => null },
  { id: 'M8U', name: 'Safety nets: medical leave, a move, a breakup and a new baby on the ladder (how long the money lasts, the lowest point, tripwires, Plan B), the months at each level of spending, the zombie days, the rules with an end date the plan counts on', inputs: 'the person\'s own taps for each change (ladder.html, kept with the page\'s answers, settings.start; the game: c.x.nets); spending, cash, take-home and the ladder\'s rungs from the plan (M90); the DRAFTT, FAT and food and housing levels (M68); NY state disability and NY Paid Family Leave 2026 (limits.leave.NY); the tips deduction years (tax.tips) and the day PAYE and ICR close (studentLoans.legacyCloses); the Rule of 5 (M43) beside the levels', unit: 'months',
    fns: ['safetynet.NT_KINDS', 'safetynet.NT_TAPS', 'safetynet.NT_WEEK', 'safetynet.ntPicks', 'safetynet.ntLeaveWeekly', 'safetynet.ntEvent', 'safetynet.ntFlowAt', 'safetynet.ntRun', 'safetynet.ntTrips', 'safetynet.ntPlanB', 'safetynet.ntDegrade', 'safetynet.NT_DAYS_A_MONTH', 'safetynet.ntDays', 'safetynet.ntRuleEnds', 'safetyplan.ntRulesOf', 'safetyplan.ntTemplateOf', 'safetyplan.lifeEventOf', 'safetyplan.ruleEndsOf'],
    fromApp: 'a month-by-month run of the cash with flows that start and end inside a month (the web app runs them on the ladder, M90 dipOf); what-ifs on the person\'s taps, not on the household\'s rows; the second engine (tools/audit) works each one out again', app: () => null },
  { id: 'M8T', name: 'Travel: a trip line by line, points (cash or redeem), a group trip split by share or by item, and the FIRE journey map', inputs: 'the person\'s own taps on trip.html or on the game\'s screen Trips and the journey: flights, lodging a night, the days away (and the nights), food a day, the card\'s foreign transaction fee as a percent and the lines it applies to, visa fees, travel insurance, everything else; a cash price, the points asked, the fees, their own value of a point; the people, their shares, the people in on each line, one currency; for the journey, the plan\'s cash, consumer debt, invested, M54 the Coast number, M50 the FI number, what goes in a month and the ladder\'s months (M75), with the FI date run again with the trip in (M9Z fiMoveOf); kept with the page\'s answers (settings.start)', unit: 'money',
    fns: ['trip.tpMoney', 'trip.tpCost', 'trip.tpCostWords', 'trip.tpCostMath', 'trip.tpLevel', 'trip.tpPoints', 'trip.tpPointsWords', 'trip.tpPointsMath', 'trip.tpSplit', 'trip.tpSplitWords', 'trip.tpSplitMath', 'trip.tpJourney', 'trip.tpDays', 'trip.tpDayWords', 'trip.tpJourneyWords', 'trip.tpJourneyMath', 'ladder.journeyInputs', 'ladder.journeyStatusRows'],
    fromApp: 'a what-if on trip.html and in the game, on answers kept with the page, not on the household\'s rows; the split runs the household split engine (M9N rowShare) on the trip\'s lines; the FI date change runs M53 (a month-by-month loop) again with the trip in; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8F', name: 'Family money: money to parents and kids at once (the sandwich years), living at home, kids and tuition (childcare, school or yeshiva tuition, a 529 and the New York rules)', inputs: 'the person\'s own taps on sandwich, boomerang and tuition (.html; kept with the page\'s answers, settings.start) and on the game\'s Family money: what goes to parents and kids a month and for how long, already in the spending or on top; take-home and spending from the plan; the rent of a place of one\'s own, what is paid at home, the share saved, the months, the goal, saved already; the kind of cost, the yearly cost (or the NY childcare row, childcare.NY), the children, the years, when it starts, the share put away, how fast it rises, the plan\'s return (presets.realReturn); the NY 529 limits (limits.ny529) and the person\'s NY rate; the FI date with the flows in (M53 through M9Z fiMoveOf; the game\'s goalSim); the community presets (data/community-tuition.json)', unit: 'money',
    fns: ['family.FM_SOURCES', 'family.fmSandwich', 'family.fmBoomerang', 'family.FM_KINDS', 'family.fmCareRow', 'family.fmTuition', 'family.fm529', 'family.fmSchool', 'family.fmPresetRows'],
    fromApp: 'what-ifs on the small pages and in the game, on answers kept with each page, not on the household\'s rows; the FI date change runs M53 (a month-by-month loop) again with the flows in; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8Z', name: 'The game, first half (Quest mode): the character sheet (health, armor, six stats), capacity, how this plan fails and the three moves, hidden costs, where you rank, opponents that test your values, the judge, ask the game, path packs, graduating and your story', inputs: 'the game\'s own numbers (derive: cash, net worth, the FI and Coast numbers, the cushion target, the protections; hiDebt; the debts at debtRate; the investment fees of Investment mix and fees; the creep of Lifestyle creep and enough with EN_CPI; the admin hours of Your unpaid jobs at the value of an hour; the journey stages of tpJourney; the snapshots c.hist; the money read and its push-backs, snJudgeLog and snGradStory) and the player\'s own taps on the game\'s Quest mode (plate, the rank guess, the prices and choices of the opponents, the challenges, the finish line, Show my read); the SCF 2025 net worth rows of data/priors-2026.json', unit: 'money',
    fns: ['quest.QS_RULES', 'quest.QS_SOURCES', 'quest.qsMonth', 'quest.qsScore', 'quest.qsStats', 'quest.qsCapacity', 'quest.qsFails', 'quest.qsInterest', 'quest.qsCashDrag', 'quest.qsTimeCost', 'quest.qsHidden', 'quest.QS_RANK_GUESS', 'quest.qsRank', 'quest.QS_OPPONENTS', 'quest.QS_CHOICES', 'quest.qsCost', 'quest.qsDuel', 'quest.qsJudge', 'quest.qsJudgeAdd', 'quest.qsFromPush', 'quest.QS_ASK', 'quest.qsAsk', 'quest.QS_TOPICS', 'quest.qsLearn', 'quest.QS_PACKS', 'quest.qsPack', 'quest.qsPackFit', 'quest.QS_FINISH', 'quest.qsGraduate', 'quest.qsStory'],
    fromApp: 'game screens on the game\'s own numbers, not on the household\'s rows of the web app; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8K', name: 'Households together: the same question for everyone and its talk points, FI together (each person\'s FI number and date and the gap), a shared home (contributions and each person\'s part of the equity), the federal tax gap when only two of the people can marry, and the email draft of Share by email', inputs: 'the people by their own names (the game: Sharing costs fairly or the made-up household; the web: the adults of the plan); each person\'s own taps on the game\'s Households together (the answers, the FI number and date or the game\'s own derive().fi and freeAt, the home\'s worth and loan, what each put in and pays, pay before tax); the married or not comparison of M8E (esCompare, Married or partners?) with the federal tax of each app (the game: esTaxOf on the 2026 tables of the retirement engine; the web and the second engine: M10 federalTax); the items of the one-pager summary from the shared view (js/privacy.js)', unit: 'money',
    fns: ['hhold.HH_QUESTIONS', 'hhold.hhQuestion', 'hhold.hhAnswerOk', 'hhold.hhCompare', 'hhold.HH_CODE_TAG', 'hhold.hhCode', 'hhold.hhReadCode', 'hhold.hhMonthsBetween', 'hhold.hhFiTogether', 'hhold.hhEquity', 'hhold.hhMarryGap', 'hhold.hhCanLeave', 'hhold.hhDraft'],
    fromApp: 'game screens on the game\'s own numbers and the person\'s taps, and the email draft of the one-pager, not on the household\'s rows; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8N', name: 'Comparing with peers: net worth next to the middle household of your age, your savings rate next to the country\'s, your household\'s pay next to the middle household\'s, people like you lines, the next milestone', inputs: 'the plan\'s own numbers (web: metrics netWorth M40 and savingsRate M28, the journey of tpJourney on journeyInputs; game: derive nw and rate, tpgJourney), the age (profile.birthYear or the game\'s age, else a tap), the person\'s own tap of the household\'s pay a year before taxes (settings.hard.peers, kept only with Keep this; game c.x.pe), and the dated rows of data/priors-2026.json (SCF 2025 net worth by age and percentiles, SHED 2025 shares by age, SCF 2025 holders\' shares and middles, Census P60-289 median income, BEA personal saving rate Sept 2026); data/income-by-age-2023.json (IRS Publication 1304, Table 1.6: tax returns by age and size of income, 2023)', unit: 'money',
    fns: ['peers.PE_RULES', 'peers.PE_WORDS', 'peers.PE_QUARTERS', 'peers.PE_NOT_YET', 'peers.peRow', 'peers.peSource', 'peers.peWhere', 'peers.peNetWorth', 'peers.peSaving', 'peers.peIncome', 'peers.PE_RETURNS', 'peers.PE_RETURNS_NOTE', 'peers.peIncomeAge', 'peers.pePatterns', 'peers.peNext'],
    fromApp: 'a private page and a game sheet that place the plan\'s own numbers next to published ones; no new money number (a ratio to a published middle); Quest mode\'s rank (M8Z qsRank) calls peNetWorth; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8I', name: 'Investing: the household mix of every account (the stock share next to a target or the age guide, the three-fund check, employer stock and any one company), every fund and fee in dollars (the fee and product X-ray), invest or pay debt as one grid of rate x return, Roth or traditional account by account', inputs: 'each investment account\'s balance and what is inside it (web: allocationOf on values.allocation or values.positions, holdingValue, values.fees, values.accountFee, yearlyContribution; game: the taps of Investment mix and fees, c.x.mix), the page\'s own taps (a target stock share, what each holding is, a sales charge, an advisor fee, the income and place in retirement: settings.start.iv; game c.x.mix, c.x.ivr), the debts\' APRs and the plan\'s return (M27 realReturn; game pathsAssume), the age and stop age (the age guide), and the marginal rates of the tax engine (web: householdRates M14 now, federalTax M10 and stateTax for the estimate in retirement; game: taxvCalc and retireTax)', unit: 'money',
    fns: ['invest.IV_RULES', 'invest.IV_SOURCES', 'invest.IV_GUIDE_SOURCE', 'invest.ivGuide', 'invest.IV_CLASSES', 'invest.ivMix', 'invest.ivFees', 'invest.ivHeatCell', 'invest.ivHeat', 'invest.ivTaxKind', 'invest.ivRoth'],
    fromApp: 'a page and three game sheets that add up what each account already holds; the money numbers are sums of each account x its share or fee, the grid is $1,000 grown at two rates, and the Roth rule is crRothTrad of the launch window (M8 career); the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8V', name: 'Giving: the giving rate on the base you pick, the target a share comes to (maaser), one gift in hours, days on the FI date and what it would have grown to, bunching two or three years of giving into one, envelopes inside one account, and the maaser credit for giving ahead', inputs: 'the plan\'s own numbers (web: metrics takeHome, grossAnnual, hours.workCosts, the Budget lines that are giving, hourly M58, the FI date M53 through fiMoveOf, realReturn, withdrawalRate, filingStatus; game: c.take, knNet gross, the give key number, timeLedger, freeAt), the person\'s own taps on giving.html (settings.start, gv_ keys) and the game\'s Giving (c.x.give), the community maaser setting (session.maaser), and the 2026 federal rows (tax.standardDeduction, tax.brackets, tax.charity)', unit: 'money',
    fns: ['giving.GV_RULES', 'giving.GV_BASES', 'giving.gvIsGiving', 'giving.gvBase', 'giving.gvRate', 'giving.gvTarget', 'giving.gvGift', 'giving.gvStepped', 'giving.gvYear', 'giving.gvBunch', 'giving.gvEnvelopes', 'giving.gvCredit', 'volunteer.gvVolunteer'],
    fromApp: 'a page and a game sheet on the person\'s own taps and the plan\'s numbers, not on the household\'s rows; the FI days come from each app\'s own FI date (M53, the game\'s freeAt); the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8J', name: 'Game feel: start at the finish line (work back from what you need once work is optional to a month to put in today), the race against your past self, the bottleneck finder (eight kinds, Is this really it?), and the made-up composite stories', inputs: 'the person\'s own taps on end.html (settings.start.goal) and on the game\'s Start at the finish line (c.x.gfend) and What\'s in the way (c.x.gf); the plan\'s invested, take-home and spending (web: the plan\'s answers through journey.js; game: c.inv, c.take, c.spend); the plan\'s withdrawal rate and return after inflation (presets.withdrawalRate, presets.realReturn); the game\'s saved snapshots (c.hist) and net worth (derive); left over a month (the game\'s goalSim); the credit score band (c.caught.score)', unit: 'money',
    fns: ['feel.GF_RULES', 'feel.GF_NEED_MONTH', 'feel.GF_WHEN_YEARS', 'feel.gfBackwards', 'feel.gfPastSelf', 'feel.GF_KINDS', 'feel.GF_CHECKS', 'feel.GF_REAL', 'feel.GF_TAPS', 'feel.gfBottleneck', 'feel.GF_STORY_LABEL', 'feel.GF_STORIES', 'feel.gfStories'],
    fromApp: 'a small page and game sheets on the person\'s own taps and the plan\'s numbers, not on the household\'s rows; the finish line is a savings annuity at the plan\'s return, the past-self race is a change in net worth over days, the bottleneck is a count of points; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8X', name: 'The canon rows finished: the F-You money meter, where you are on the Money Guy\'s nine, the hand-off check of the hourly value of your time, the noodle budget, pay yourself first, Shockingly Simple Math\'s loop and curve (M72), Your Money or Your Life steps 1b and 3', inputs: 'web: the plan\'s own numbers (M72 and Pay yourself first through js/math/simple.js, the outsource check through js/math/time.js, the FOO step); game: cash, investments and debts as derive() counts them, c.spend, c.take, c.payFreq, c.spends, the wired goals, the money log (c.moves), the real hourly wage (timeLedger) or the time price of chores, and the player\'s own taps (c.x.mt)',
    fns: ['canonmath.CM_FYOU_MARKS', 'canonmath.cmFyou', 'canonmath.CM_NINE', 'canonmath.CM_NINE_OF', 'canonmath.cmFooNine', 'canonmath.cmHandOff', 'canonmath.CM_NOODLE_WORDS', 'canonmath.cmNoodleKeep', 'canonmath.cmNoodle', 'canonmath.cmPayFirst', 'canonmath.cmYearsAtRate', 'canonmath.cmSimpleCurve', 'canonmath.cmBalanceSheet', 'canonmath.cmTabulate'],
    fromApp: 'game sheets and web functions on the person\'s own taps and the plan\'s numbers, not on one row of the household; M72 keeps its own sheet formula, this is the shared loop under it; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8G', name: 'Gig and self-employed: the price floor, the tax set-aside, retirement for the self-employed and which account first, invoices and late payments, apps and tips added up, a Profit First split', inputs: 'the person\'s own taps on freelance, setaside, gigretire, gigapps, profitfirst and invoices (.html; kept with the page\'s answers, settings.start) and on the game\'s Working for yourself; spending from the plan for the floor; the tax engine (M11 for half the self-employment tax, M13 to gross up the floor, householdTax and quarterlySetAside for the set-aside); the 2026 retirement limits (limits.401k, limits.ira, limits.total415c, limits.compCap401a17, limits.oneParticipant5500); the Form 1040-ES dates (tax.quarterlyDue); since run 1 Part 14 the safe harbor rules (tax.safeHarbor: the Tax Command Center), the platforms\' own payout timing (platforms.*.own, dated) or the person\'s taps (the platform P&L), and a gig\'s pay an hour next to the floor (Pricing your power); since Dec 27 2026 the profit engine of the game (Working for yourself, Profit): people who ask in a month, the share who say yes, the room, the price, the cost of one and of the month, all the person\'s own answers', unit: 'money',
    fns: ['gig.gigNeedOf', 'gig.gigHoursOf', 'gig.gigFloorFrom', 'gig.gigProfitFlat', 'gig.gigSoFarFrom', 'gig.GIG_OWNER_RATE', 'gig.gigLimitsOf', 'gig.gigRetireOf', 'gig.GIG_TERMS', 'gig.GIG_AGES', 'gig.gigInvoiceOf', 'gig.gigInvoicesOf', 'gig.GIG_NUDGES', 'gig.gigNudgeOf', 'gig.gigAppsOf', 'gig.GIG_CYCLE_DAYS', 'gig.gigPayoutsOf', 'gig.gigSafeHarborOf', 'gig.gigVsFloorOf', 'gig.GIG_PF_KEYS', 'gig.GIG_PF_SAMPLE', 'gig.gigProfitFirstOf', 'profit.PROFIT_KEYS', 'profit.profitOf', 'profit.profitMore', 'profit.profitSlack', 'profit.profitUnitsFor', 'gigplan.GIG_PLACES', 'gigplan.gigRate', 'gigplan.gigSetAside', 'gigplan.gigRetire', 'gigplan.gigTaxCenter', 'gigplan.gigPricing'],
    fromApp: 'what-ifs and a list on the small pages, on answers kept with each page, not on the household\'s rows (the floor grosses up by bisection, M13); the second engine (tools/audit) works each one out again', app: () => null },
  { id: 'M8P', name: 'Your own path: transition care on the plan\'s share, ID papers (New York first), two sides in your own numbers, the whole package of two jobs, a runway without family money, a longer job search, the plan check, family building with the adoption credit, care later in life', inputs: 'the person\'s own taps on carecost, idpapers, twosides, package, ownway, searchfund, plancheck, family and agecare (.html; private pages, kept with the page\'s answers only when the person taps Keep), spending from the plan, the dated fees ref.idChangeNY and the adoption credit ref.adoptionCredit', unit: 'money',
    fns: ['ownpath.opSaveOf', 'ownpath.opCareShareOf', 'ownpath.opTransitionOf', 'ownpath.OP_COURTS', 'ownpath.OP_BORN', 'ownpath.OP_IDS', 'ownpath.OP_PASSPORT', 'ownpath.opPapersOf', 'ownpath.opTwoSidesOf', 'ownpath.OP_PARTS', 'ownpath.opPackageOf', 'ownpath.OP_PLAN_B', 'ownpath.opOwnWayOf', 'ownpath.opSearchFundOf', 'ownpath.OP_CHECKS', 'ownpath.opPlanCheckOf', 'ownpath.opAdoptionCreditOf', 'ownpath.opFamilyOf', 'ownpath.opAgeCareOf'],
    fromApp: 'what-ifs on private pages, on answers kept in the open page (or with the page when the person keeps them), never on the household\'s rows; the runway runs runwayOf and the fund target runs M43; the second engine (tools/audit) works each one out again', app: () => null },
  { id: 'M8H', name: 'Hard moments: a roommate moving out, untangling after a breakup or a divorce, a checklist by when, words to copy with the person\'s numbers, money that waits', inputs: 'the person\'s own taps on untangle, roomexit, grief, widowed, medicalbills, sayno, crisis and safety (.html) and on the game\'s Hard moments, kept only when the person turns on Keep this (settings.hard; the game: c.x.hard); spending from the plan for money that waits; the household split (M9N rowShare) for the rent; the dated steps, scripts and help lines of data/sources/hard-2026.json', unit: 'money',
    fns: ['hard.HM_SPLIT', 'hard.splitSharesOf', 'hard.hmRoommateExit', 'hard.HM_PLANS', 'hard.hmUntangle', 'hard.hmChecklist', 'hard.hmFill', 'hard.hmParkMonths', 'hardplan.roommateExit'],
    fromApp: 'what-ifs and lists on private small pages, kept only when the person chooses, never on the household\'s rows; the second engine (tools/audit) works each one out again', app: () => null },
  // Run "Finish everything partly built", Part 11 (Nov 26 2026): estate and marriage.
  { id: 'M8E', name: 'Estate and marriage: who gets what you leave, the step-up in basis, the 10 years of an inherited account, the federal and New York estate lines, married or partners', inputs: 'the person\'s own taps on heirs.html and married.html and on the game\'s Estate and marriage, kept only when the person turns on Keep this (settings.hard; the game keeps nothing); the federal tax engine (M10 federalTax; the game: retireTax); the spousal top-up of M9J (spousalExcess); the rules ref.estate and the dated words of data/sources/estate-2026.json', unit: 'money',
    fns: ['estate.ES_KINDS', 'estate.ES_BASIS', 'estate.ES_FORM', 'estate.ES_HEIRS', 'estate.ES_RULE_OF', 'estate.esHeirs', 'estate.ES_WAYS', 'estate.esTenYear', 'estate.esCompare', 'socialsecurity.spousalExcess'],
    fromApp: 'what-ifs on private small pages, kept only when the person chooses, never on the household\'s rows; the second engine (tools/audit) works each one out again', app: () => null },
  // Run "Finish everything partly built", Part 17 (Nov 26 2026): asking fewer questions.
  { id: 'M8Y', name: 'Asking fewer questions: the cost of not knowing in dollars, one ranking of the open questions, and the stopping rule', inputs: 'each open blank (a Guess or a Close number) at the low and the high end of its range (the game: lkRowRange, the range chips of setup, else half to one and a half times the typical amount); the engine at both ends (the game: derive; the web app: the ranges of M9R through Ask me next, M9Q); the 2% near tie of M9Q and AskStopShare (80%) on the Assumptions tab', unit: 'money',
    fns: ['askrank.AR_RULES', 'askrank.AR_SOURCE', 'askrank.arYearOn', 'askrank.arSwing', 'askrank.arScore', 'askrank.arRank', 'askrank.arStop'],
    fromApp: 'a ranking and a stopping rule over runs of the whole engine at both ends of each blank, which a cell formula cannot repeat; the second engine (tools/audit) works the swing, the order and the stop out again', app: () => null },
  // Run A (Nov 27 2026): What it is / What it could be, the front door of the game, and the layer chart.
  { id: 'M91', name: 'What it is / What it could be: the standard FI number and its age, the same after what is counted, and the layer chart year by year', inputs: 'age, spending a year, the share of it that is needs (food, accommodation, transportation), take-home pay from work, what is invested a year, the four kinds of account, one growth rate a year for the whole chart (the game: R, 7%; the choice of the owner, 2026-11-27) and the withdrawal rate that sizes the two numbers (the game: SWR, 4%, which is 25 times; it is what is taken out, not a growth rate), Social Security (the game: ssEst) and its claim age, other steady income, health insurance a year before 65 (the game: a tap, else the KFF benchmark plan of cliff.aca), the tax of a year on the way out, on traditional money, on the gains in what is sold and on the taxed part of Social Security (outTax of js/math/lifetime.js; the game: on the tables of retireTax), what was paid for the taxable account (basis; the game: a tap, else its own guess), the spending shape (lyShapeBands: the go-go, slow-go and no-go shares of retirementPhases, in full or at half), the share of Social Security that is counted (the game: all, SS_trustPayable, three quarters or none), a home that is sold at an age (homesale.js: its value, the cost to sell, the loan that is left then, the next home or the rent after; the game: taps), and what the player counted or switched off. lyLifetime is the lifetime spending total: today\'s spending a year for each year from today to 95, times the spending shape when there is one. lyTaxPlan (Batch B, phase 2a) is the plan for the tax on the way out: each year after work, traditional money first up to a fill line (the standard deduction, or the deduction plus the top of a bracket: StdDed_single, Fed_single and the rows of the other filing statuses; the game: retireTax), the rest of the line moved to Roth, and the line with the lowest target is the plan; the target with a tax counted comes from the same year-by-year run, with the accounts in the shares of lyShares. Batch B, phases 2b and 2c: a counted flexible way to take money out (lyFlex) sizes What it could be at its own starting rate when that is above the standard rate (the game finds the rate from the real start years of market history with the guardrails rule of withdraw.js), and a counted payment that ends (lyEndsAt: a home loan that is paid off) lowers each year\'s spending from the age it ends, the needs first', unit: 'money',
    fns: ['homesale.hsLoanRate', 'homesale.hsLoanLeft', 'homesale.hsGainTax', 'homesale.hsSale', 'paylayers.lyOnceAt', 'paylayers.lyMoreAt', 'paylayers.lyPiles', 'paylayers.LY_END', 'paylayers.LY_MEDICARE', 'paylayers.LY_LAYERS', 'paylayers.LY_ACCOUNTS', 'paylayers.LY_SPENDING', 'paylayers.lyShapeAt', 'paylayers.lyShapeBands', 'paylayers.lySteadyAt', 'paylayers.lyHealthAt', 'paylayers.lyYears', 'paylayers.lyBars', 'paylayers.lyNeedsAge', 'paylayers.lyLayerSum', 'paylayers.lyCoverage', 'paylayers.lyTarget', 'paylayers.lyPile', 'paylayers.lyCounted', 'paylayers.lyNumbers', 'paylayers.lyReceipt', 'paylayers.lyLifetime', 'paylayers.lyShares', 'paylayers.lyTaxPlan', 'paylayers.lyEndsAt', 'paylayers.lyFlex', 'paylayers.lyPaidShare'],
    fromApp: 'a year-by-year run from today to 95 with a tax that is settled inside each year, and a search for the first age the investments reach a target that itself depends on the age; a cell formula cannot repeat it. The game shows it (game/features/couldbe.js); the second engine (tools/audit) works every year and both numbers out again', app: () => null },
  // Run "Finish everything partly built", Part 5 (Nov 25 2026): student loans, the refinance and the stepladder.
  { id: 'M8S', name: 'Student loans: a private refinance next to the federal plans', inputs: 'M9S the federal plans on the household\'s federal loans (the balance, the plan that pays least in all with its tax, the income-driven payments, what each forgives, PSLF); the private rate and the years the person taps on student.html or in the game (no default rate, no lender), kept with the page\'s answers (settings.start)', unit: 'money',
    fns: ['studentloan.REFI_RATES', 'studentloan.REFI_YEARS', 'studentloan.refiOf'],
    fromApp: 'a what-if on the person\'s own rate, kept with the page, not on the household\'s rows; the federal side is M9S (a month-by-month walk); the second engine (tools/audit) works the level payment and the total out again in closed form', app: () => null },
  { id: 'M8L', name: 'Student loans: the stepladder, each school year\'s loan at its own rate', inputs: 'each school year\'s loan the person taps (the school year, undergraduate, graduate or PLUS, the amount, subsidized or not, their own rate when the year is not in SL_rates), when payments start (SL_grace months after the last year, or right away, or a year); SL_rates, SL_gradAdd, SL_plusAdd, Standard_years; kept with the page\'s answers (settings.start)', unit: 'money',
    fns: ['studentloan.LADDER_LEVELS', 'studentloan.LADDER_GAPS', 'studentloan.ladderRate', 'studentloan.stepladderOf'],
    fromApp: 'a what-if on loans the person lists by school year, kept with the page, not on the household\'s rows; each rung is paid back month by month (M9S repay) with its waiting interest paid first; the second engine (tools/audit) works the interest before payments start and the payments out again', app: () => null },
  { id: 'M8W', name: 'Eli\'s frameworks and the canon: the SWAN number, the Trust read, the Baby Steps, the wealth stages, time buckets and the designed week, the net worth peak, 0% tax in early retirement, the steps of Your Money or Your Life, the next dollar, the quick wins', inputs: 'the person\'s own taps on swan.html, trust.html, peak.html, zerotax.html, earned.html and in the game; the plan\'s spending (M27), cash, debts and invested; the FOO (js/math/foo.js) for the next dollar and the Baby Steps; the standard deduction (data/reference-2026.json) and the 0% band for long-term gains (js/math/lifetime.js, IRS Rev. Proc. 2025-32); the $100k stage of the journey (TP_RULES.k100); the spend-down payment of Compare the ways (spendDownPayment); kept with the page\'s answers (settings.start) or the game\'s c.x.fw', unit: 'money',
    fns: ['frameworks.fwSwan', 'frameworks.fwTicks', 'frameworks.fwTrust', 'frameworks.fwTrustWords', 'frameworks.fwTranslate', 'frameworks.fwBabySteps', 'frameworks.fwWealthStage', 'frameworks.fwBuckets', 'frameworks.fwWeek', 'frameworks.fwPeak', 'frameworks.fwZeroTax', 'frameworks.fwYmoylPath', 'frameworks.fwLifetime', 'frameworks.fwThreeQ', 'frameworks.fwWall', 'frameworks.fwLowerKind', 'frameworks.fwFreed', 'frameworks.fwRaise', 'frameworks.fwStep9', 'frameworks.fwNextDollar', 'frameworks.fwWins', 'frameworks.fwLead', 'frameworks.fwDtiMonths', 'frameworks.fwMonthEnd', 'frameworks-plan.fwFooNext', 'frameworks-plan.fwBabyInputs', 'frameworks-plan.fwZeroLines'],
    fromApp: 'small what-ifs on taps kept with the page, not rows of the household: SWAN = months x spending + the worry; the peak is the first age the spend-down payment to the last age covers a year of spending (a year-by-year loop); 0% tax = ordinary income up to the standard deduction plus gains up to the top of the 0% band; the second engine (tools/audit) works each case out again', app: () => null },
  { id: 'M8A', name: 'The life simulator: life events (a home, a car, a child, a job change, time off, a move, a wedding, a side hustle, an inheritance), in order, and what each moves the age work can be optional by', inputs: 'the person\'s own taps on Plan › Goals (settings.lifeSim: a kind, years from now, a one-time amount, a change a month, for how long); M9U the lifetime plan, which takes each event as its own scenario blocks (a start age, an end age, what goes out or comes in a year, money once)', unit: 'number',
    fns: ['lifesim.LS_YEARS', 'lifesim.LS_MAX', 'lifesim.LS_KINDS', 'lifesim.LS_DIR_WORDS', 'lifesim.lsKind', 'lifesim.lsDir', 'lifesim.lsNeeds', 'lifesim.lsWhole', 'lifesim.lsOrdered', 'lifesim.lsMove', 'lifesim.lsStep', 'lifesim.lsBlocks', 'lifesim.lsRun', 'lifesim.lsWords'],
    fromApp: 'a what-if on the person\'s own taps, kept apart from the household\'s rows; it runs M9U (a year-by-year walk to the last year of the plan, once for each stopping age) with no event and once more for each event added in order, which a sheet cannot do with named ranges', app: () => null },
  { id: 'M8C', name: 'Fund first and remove first: your needs, priorities and dated goals in order, and your wants in order', inputs: 'M8B the tags on the Budget lines and What matters most to you; the goals with a date (a milestone\'s amount, date and purpose tag; an event\'s sinking fund); M27 what is left in the month; the order you moved them into (settings.ranked)', unit: 'money',
    fns: ['ranked.RK_SLOT', 'ranked.rkFund', 'ranked.rkRemove', 'ranked.rkMove', 'ranked.rkKeep', 'ranked.rkCover', 'ranked.rkCoverWords', 'ranked.rkFacts'],
    fromApp: 'two lists in an order moved by hand on Plan › Goals, which a sheet has no place for; what is in them is on the sheet already (each line\'s month and tags on Money out, M8B by priority, a goal\'s amount and date on Goals and events)', app: () => null },
  { id: 'M8D', name: 'The best case: what a life with its own cost a month asks of the plan', inputs: 'the person\'s own words and rough cost a month (profile.dreamLife); M9U the lifetime plan on their file (M02 retirement spending is the month it is put next to)', unit: 'number',
    fns: ['lifechange.lcDream', 'lifechange.lcDreamPicks', 'lifechange.lcDreamWords'],
    fromApp: 'a what-if: it runs M9U (a year-by-year walk to the last year of the plan, once for each stopping age) on the plan\'s month and on the best case\'s, then looks for the least saving a month that keeps the same age, which a sheet cannot do with named ranges', app: () => null },
  { id: 'M9X', name: 'The FI date stress test: the date at each withdrawal rate and return', inputs: 'M53 the FI date on the plan\'s own path (the debt-first months, the known changes ahead), RetirementSpending, the grid in the reference data (fiStress: withdrawal rates 3.25%, 3.5%, 4%, 4.5%; returns 3%, 5%, 7% after inflation)', unit: 'months',
    fns: ['fi.fiStress', 'destinations.stressOf'],
    fromApp: 'runs the FI date (M53, a month-by-month loop) twelve times, once for each box of the table; the second engine (tools/audit) runs every box again', app: () => null },
  { id: 'M9Y', name: 'The pod FI number: one number for people who pool costs', inputs: 'M9N the household of any size (each shared row counted once, each adult\'s part of it), M27 spending in the Everyone view and in each adult\'s view, M50, M53, WithdrawalRate', unit: 'money',
    fns: ['destinations.podFiOf'],
    fromApp: 'reads the whole household through each adult\'s view (M9N), which the sheet keeps on one tab for the household only; test/destinations.test.js checks it against the three-adult household', app: () => null },
  { id: 'M53', name: 'FI date', inputs: 'invested, M28 before-tax saving and match, M27 if invested, M02, M50', unit: 'months', fns: ['fi.fiDate', 'fi.fiRangeOf', 'fi.saferFi', 'fi.changeAt', 'changes.datedChanges', 'changes.endYm', 'changes.changeWords', 'changes.surplusIn'],
    parts: [{ key: 'growth', name: 'Growth a month at the return', unit: 'pct', sheet: '(1+RealReturn)^(1/12)-1', app: c => (1 + c.x.realReturn) ** (1 / 12) - 1 },
      { key: 'safer', name: 'Safer line: months to FI at the safer withdrawal rate when FI would come before the safer-under age', unit: 'months', fromApp: 'the same path run to spending x 12 / SaferWithdrawal; shown as a second, smaller line (batch 5 C)', app: c => saferFi(c.m, { from: c.now })?.months ?? null },
      // Answers 123 to 125: what goes in each month. The surplus is invested unless InvestSurplus is 0; then only the
      // after-tax contributions and Retirement lines (paid out of the surplus) go in.
      // Batch 11, the debt rule: while heavy debt is carried the surplus goes to it first, so for those months only what
      // the paycheck and the accounts already put in is invested; after them the surplus and the freed heavy payments.
      { key: 'debtMonths', name: 'Months before the surplus is invested: it pays heavy debt first, then fills big e (0 when both rules are off or there is nothing to do)', unit: 'months', fromApp: 'the month-by-month debt-first plan (M34), then the freed-money flow (M79): big e left over the surplus and freed payments', app: c => c.m.investing?.before?.months ?? 0 },
      { key: 'freed', name: 'Heavy debt payments freed once it is paid, a month', unit: 'money', fromApp: 'the payments on the heavy debts in the debt-first plan (M34)', app: c => c.m.investing?.freed ?? 0 },
      { key: 'before', name: 'Invested a month while the surplus pays heavy debt or fills big e: 401(k), HSA, match, after-tax contributions and Retirement lines', unit: 'money',
        sheet: 'IF(Math_M27="","",Math_M28_pretax+Math_M28_match+N(Math_M28_afterTax)+N(Math_M27_retire))', app: c => (c.m.investing?.before ? c.m.investing.before.monthly : c.m.surplus.value == null ? null : (c.m.investing?.alreadyIn ?? 0) + (c.m.investing?.contributions ?? 0)) },
      { key: 'invest', name: 'Invested a month: 401(k), HSA, match, plus the surplus and any freed heavy payments (or, with Invest my surplus off, the after-tax contributions and Retirement lines)', unit: 'money',
        sheet: 'IF(Math_M27="","",Math_M28_pretax+Math_M28_match+IF(N(InvestSurplus)=0,N(Math_M28_afterTax)+N(Math_M27_retire),Math_M27-N(Math_M28_goal)+N(Math_M53_freed)))', app: c => c.m.investing?.monthly ?? null },
      ...Array.from({ length: CHANGE_SLOTS }, (_, k) => [
        { key: `at${k + 1}`, name: `Known change ${k + 1} ahead: the month it starts on the path (months from now)`, unit: 'months', fromApp: 'the month from the dates on the Budget and Income rows (Becomes mine in, Starts in, benefits end), after the debt-first months', app: c => changeSlots(c.m)[k]?.at ?? null },
        { key: `ch${k + 1}`, name: `Known change ${k + 1} ahead: what goes in moves by this a month`, unit: 'money', fromApp: 'the change to the surplus from those rows (a bill that becomes yours, benefits that end)', app: c => changeSlots(c.m)[k]?.monthly ?? null },
        { key: `seg${k + 1}`, name: `Invested at known change ${k + 1}`, unit: 'money', sheet: `IF(Math_M53_at${k + 1}="","",FV(Math_M53_growth,Math_M53_at${k + 1}-${k ? `Math_M53_at${k}` : 'N(Math_M53_debtMonths)'},-(Math_M53_invest${Array.from({ length: k }, (_, j) => `+N(Math_M53_ch${j + 1})`).join('')}),-${k ? `Math_M53_seg${k}` : 'FV(Math_M53_growth,N(Math_M53_debtMonths),-Math_M53_before,-Math_M41_invested)'}))`,
          app: c => { const sl = changeSlots(c.m)[k]; if (!sl || c.x.invested == null || c.m.investing?.monthly == null) return null; const pts = fiDate({ invested: c.x.invested, monthlyInvesting: c.m.investing.monthly, realReturn: c.x.realReturn, target: Number.MAX_VALUE }, { from: c.now, path: true, before: c.m.investing.before ?? null, changes: c.m.investing.changes ?? null }).points; return pts?.[sl.at] ?? null; } }]).flat(),
      // Batch 63 (M9R): each known change as dated, before the debt-first months move it, so each end of a range
      // (Ranges tab) can start it after its own debt-first months.
      ...Array.from({ length: CHANGE_SLOTS }, (_, k) => [
        { key: `from${k + 1}`, name: `Known change ${k + 1} as dated: the month it starts (months from now, before any debt-first months)`, unit: 'months', fromApp: 'the month from the dates on the Budget and Income rows (Becomes mine in, Starts in, benefits end)', app: c => rawChanges(c.m)[k]?.at ?? null },
        { key: `by${k + 1}`, name: `Known change ${k + 1} as dated: what goes in moves by this a month`, unit: 'money', fromApp: 'the change to the surplus from that row', app: c => rawChanges(c.m)[k]?.monthly ?? null }]).flat()],
    sheet: m53Sheet(),
    label: 'Months until investments reach the FI number, at what goes in each month', app: c => c.m.monthsToFi.value, never: c => !!c.m.monthsToFi.never },
  { id: 'M54', name: 'Coast FI', inputs: 'M50, M02, ages', unit: 'money', fns: ['fi.coastFi', 'foo.coastFiNumber'],
    sheet: 'IF(OR(Math_M50="",Profile_ageUsed="",FiAge=""),"",Math_M50/(1+RealReturn)^MAX(0,FiAge-Profile_ageUsed))', label: 'The FI number brought back to today at the return', app: c => c.m.coastFi.value },
  { id: 'M55', name: '% to each FI', inputs: 'M50 to M54', unit: 'pct', fns: ['fi.pctToFi'],
    sheet: 'IF(OR(Math_M41_invested="",Math_M50="",N(Math_M50)=0),"",Math_M41_invested/Math_M50)', label: 'Invested over the FI number', app: c => (c.x.invested == null || !c.m.fiNumber.value ? null : c.x.invested / c.m.fiNumber.value) },
  { id: 'M56', name: 'These are big deals', inputs: 'M53', unit: 'text', fns: ['fi.bigDeals'],
    fromApp: 'runs the FI date once for every preset and picks the one that moves it most', app: c => c.m.bigDeals.value },
  { id: 'M57', name: 'Solvers', inputs: 'M53', unit: 'money', fns: ['fi.solveMonthlySaving', 'fi.solveSpending'],
    fromApp: 'a search (bisection) on the FI date; on Plan › Goals in SLAM', app: () => null },
  { id: 'M58', name: 'Money as time', inputs: 'M17, spending', unit: 'number', fns: ['fi.moneyAsTime', 'time.inView', 'time.timeChip'],
    parts: [{ key: 'hours', name: 'Hours of work for $100', unit: 'number', sheet: 'IF(AND(Math_M17="",Math_M12=""),"",100/IF(Math_M17<>"",Math_M17,Math_M12/HoursPerMonth))', app: c => moneyAsTime({ amount: 100, hourlyWage: c.m.hourly.value, annualSpending: c.m.annualSpending }).value.hours }],
    sheet: 'IF(Math_M27_spending="","",100/(Math_M27_spending*12/365))', label: 'FI days for $100 (days of spending it pays for)',
    app: c => moneyAsTime({ amount: 100, hourlyWage: c.m.hourly.value, annualSpending: c.m.annualSpending }).value.fiDays },

  // ---------- Calendar ----------
  { id: 'M60', name: 'Running balance', inputs: 'calendar entries', unit: 'money', fns: ['calendar.runningBalance', 'markers.calendarMarkers', 'calendar.gutSpread'],
    fromApp: 'a day-by-day walk through the calendar with each paid, moved and maybe mark; on Cash flow › Calendar', app: () => null },
  { id: 'M61', name: 'Bonus paycheck months', inputs: 'pay dates', unit: 'text', fns: ['calendar.bonusMonths'],
    fromApp: 'counts the paydays in each month from the next payday; on Cash flow › Calendar', app: () => null },

  // ---------- Close the books ----------
  { id: 'M62', name: 'Net worth statement', inputs: 'accounts, assets, debts', unit: 'money', fns: ['statements.netWorthStatement', 'statements.ASSET_ORDER', 'statements.DEBT_ORDER', 'statements.valueAt', 'statements.assetGroup', 'statements.debtGroup', 'statements.fileBegan'],
    sheet: 'Statements_netWorth', label: 'Net worth on the Statements tab (same total as M40)', app: c => c.nwStatement().netWorth },
  { id: 'M63', name: 'Income and spending statement (accrual)', inputs: 'income, lines, match', unit: 'money', fns: ['statements.incomeMonth', 'statements.statements', 'statements.statementRows', 'statements.periodMonths', 'statements.previous', 'statements.periodOf', 'metrics.flowOf'],
    sheet: 'Statements_surplus', label: 'Surplus on the Statements tab (a usual month on the plan)', app: c => c.m.surplus.value },
  { id: 'M64', name: 'Cash flow statement (cash basis)', inputs: 'calendar marks, contributions, debts', unit: 'money', fns: ['statements.cashMonth', 'statements.BUCKETS', 'statements.defaultBucket'],
    fromApp: 'built from each calendar item marked paid this month; the marks stay in SLAM', app: c => c.statements()?.cash.end ?? null },
  { id: 'M65', name: 'Cash tie-out', inputs: 'M62, M64', unit: 'money', fns: ['statements.tieOut'],
    sheet: 'Statements_unexplained', label: 'Cash in the accounts minus cash on the cash flow statement', app: c => c.statements()?.tie.unexplainedCash ?? null },
  { id: 'M66', name: 'Net worth bridge', inputs: 'two snapshots, M63', unit: 'money', fns: [],
    fromApp: 'needs net worth at the start of the month, from the dated history in SLAM', app: c => c.statements()?.tie.bridge.change ?? null },
  { id: 'M67', name: 'Accrual vs cash surplus', inputs: 'M63, M64', unit: 'money', fns: [],
    fromApp: 'compares the month\'s plan with what was paid, line by line, from the calendar', app: c => c.statements()?.tie.accrualVsCash.difference ?? null },
  { id: 'M68', name: 'Cash layers', inputs: 'cash, deductibles, gaps, lines', unit: 'money', fns: ['layers.LITTLE_E', 'layers.STABILITY', 'layers.littleE', 'layers.gapStep', 'layers.cashLayers', 'layers.backupRunway', 'layers.layersOf', 'layers.DIP_ORDER', 'layers.dipFrom', 'layers.recordDip', 'layers.layerSnapshot', 'layers.layerHistory', 'layers.sleepPicks'],
    cols: [{ area: 'protection', key: 'dedMax', label: 'Highest deductible', unit: 'money', f: `IF(${SKIP},"",MAX(N({deductible}),N({deductibleOut})))` }],
    parts: [{ key: 'littleE', name: 'little e: the highest deductible, at most LittleE', unit: 'money',
      sheet: 'IF(N(MAX(Protection_dedMax))<=0,LittleE,MIN(LittleE,MAX(Protection_dedMax)))',
      app: c => c.layers().littleE.target }],
    fromApp: 'fills little e, income gaps, big e (FAT, DRAFTT and full) and sinking funds in order from cash; on Net worth › Assets', app: c => sum(c.layers().layers, l => l.target) },
  { id: 'M69', name: 'FOO placement', inputs: 'every number', unit: 'text', fns: ['foo.foo', 'foo.forgiveness', 'foo.ORIGINAL'],
    sheet: 'FOO_here', label: 'The step you are on (FOO tab)', app: c => c.foo().here },
  { id: 'M70', name: 'Quiet Quitting FI', inputs: 'FI number, r, age, FI age, Roth limit', unit: 'money', fns: ['foo.quietQuittingFi'],
    parts: [{ key: 'minimum', name: 'Yearly minimum (the Roth IRA limit, plus the match if a job is kept)', unit: 'money', sheet: 'Limit_IRA+IF(Profile_keepJobAfterLaunch="Yes",Math_M15,0)', app: c => c.foo().yearlyMinimum }],
    sheet: 'IF(OR(Math_M50="",Profile_ageUsed="",FiAge=""),"",MAX(0,(Math_M50-IF(RealReturn=0,Math_M70_minimum*MAX(0,FiAge-Profile_ageUsed),Math_M70_minimum*((1+RealReturn)^MAX(0,FiAge-Profile_ageUsed)-1)/RealReturn))/(1+RealReturn)^MAX(0,FiAge-Profile_ageUsed)))',
    app: c => c.foo().qq.value },
  { id: 'M71', name: 'Efficiency flags', inputs: 'M69', unit: 'number', fns: [],
    fromApp: 'tests in data/flags.json on facts the FOO works out', app: c => c.foo().flags.length },
  { id: 'M72', name: 'Shockingly Simple Math', inputs: 'M28, return, WR', unit: 'years', fns: ['simple.simpleMath', 'simple.yearsAtRate', 'simple.MMM', 'simple.simpleTable', 'simple.simpleWaterfall'], // batch 23: the table and the assumption waterfall on Report › Overview
    sheet: 'IF(OR(Math_M28="",N(Math_M28)<=0),"",IF(Math_M28>=1,0,ROUNDUP(LN(1+(1-Math_M28)*12/WithdrawalRate*Math_M53_growth/Math_M28)/LN(1+Math_M53_growth)-0.000000001,0)/12))',
    label: 'Years to FI from $0 at your savings rate', app: c => simpleMath({ savingsRate: c.m.savingsRate.value == null ? null : Math.max(0, c.m.savingsRate.value), realReturn: c.x.realReturn, withdrawalRate: c.x.withdrawalRate }).value },
  // ---------- The program (Phase 3) ----------
  { id: 'M73', name: 'Picture %', inputs: "every number's level and weight (Assumptions: Levels, Weights, Pace)", unit: 'pct',
    fns: ['picture.levelOf', 'picture.pictureOf', 'picture.nextSmallThings', 'picture.stepOf', 'picture.paceOf', 'picture.paceMeasureOf', 'picture.answeredSolidOf', 'picture.barKeyOf', 'picture.unlockOf', 'picture.confidenceOf', 'picture.fiWordsOf'],
    fromApp: 'a weighted average of each number\'s level (Gut 25, Rough 50, Estimate 75, Actual 100; the Program tab lists them)', app: c => pictureOf(c.doc, c.ref, { now: c.now }).pct,
    parts: [
      // Batch 57: the blend splits into quantity and quality; the pace reads Answered in session 1, Solid after.
      { key: 'answered', name: 'Answered (how much is in)', unit: 'pct', fromApp: 'each box\'s weight counted when it has any answer (Gut or better; Will get it and Not now are not answers), over every box\'s weight', app: c => pictureOf(c.doc, c.ref, { now: c.now }).answered },
      { key: 'solid', name: 'Solid (how much of it is sure)', unit: 'pct', fromApp: 'of the answered weight, the share at Estimate (a statement or app total, worked out) or Actual (Know it, a statement balance, locked)', app: c => pictureOf(c.doc, c.ref, { now: c.now }).solid },
      { key: 'expected', name: 'Expected by the end of this session (pace)', unit: 'pct', fromApp: 'the Pace table against the session being run', app: c => paceOf(pictureOf(c.doc, c.ref, { now: c.now }), sessionNo(c.doc)).target / 100 },
      { key: 'pace', name: 'Pace: Ahead, On track or Catch up', unit: 'text', fromApp: 'Answered (session 1) or Solid (session 2 on) against the pace expected by now', app: c => paceOf(pictureOf(c.doc, c.ref, { now: c.now }), sessionNo(c.doc)).word },
      { key: 'fi', name: 'FI date unlocked', unit: 'text', fromApp: 'income and spending at Estimate and an invested balance', app: c => { const pic = pictureOf(c.doc, c.ref, { now: c.now }); const u = unlockOf('fi', pic); return u.unlocked ? `Yes (${confidenceOf('fi', pic, { now: c.now })?.label ?? ''})` : u.reason; } },
      { key: 'next', name: 'Next small thing', unit: 'text', fromApp: 'the item that raises the Picture % most', app: c => { const n = nextSmallThings(pictureOf(c.doc, c.ref, { now: c.now }), 1)[0]; return n ? `${n.label}: +${Math.round(n.gain * 100)}%` : 'Nothing left'; } },
    ] },
  { id: 'M74', name: 'Scorecard', inputs: 'every number, the FOO step, the coach\'s ratings (Assumptions: Scorecard thresholds)', unit: 'count',
    fns: ['scorecard.scorecardOf', 'scorecard.factsOf', 'scorecard.goalsOf', 'scorecard.ratingOf'],
    fromApp: 'eleven areas rated Strong, OK or Hole by the rules in js/registry/scorecard.js or by the coach; the count here is the areas Strong or OK (the Scorecard tab has every area)',
    app: c => scorecardOf(c.doc, c.ref, { now: c.now, flags: c.flags }).okCount,
    parts: [
      { key: 'holes', name: 'Holes', unit: 'count', fromApp: 'the areas rated Hole', app: c => scorecardOf(c.doc, c.ref, { now: c.now, flags: c.flags }).holes.length },
      { key: 'top', name: 'Top hole (before your FOO step first, then payoff over effort)', unit: 'text', fromApp: 'the ranking on the Scorecard', app: c => { const h = scorecardOf(c.doc, c.ref, { now: c.now, flags: c.flags }).holes[0]; return h ? `${h.name}${h.payoff ? `: ${Math.round(h.payoff.value)} a year over ${h.effort} hours` : ''}` : 'None'; } },
    ] },
  { id: 'M75', name: 'Ladder', inputs: 'the cash layers, the match, the heavy debt since Day 0, net worth, invested, the FI targets', unit: 'count',
    fns: ['ladder.ladderOf'],
    fromApp: 'steps in FOO order (little e, the match, heavy debt by quarters, big e) with how far along and a projected month; markers (net worth positive, consumer debt free, $100k, Quiet Quitting FI, Coast FI, Lean FI, FI, Fat FI) reached or projected; the count here is the wins so far',
    app: c => ladderOf(c.doc, c.ref, { now: c.now, flags: c.flags }).wins,
    parts: [
      { key: 'next', name: 'Next step', unit: 'text', fromApp: 'the first step not done, with how far along and when', app: c => { const l = ladderOf(c.doc, c.ref, { now: c.now, flags: c.flags }); return l.next ? `${l.next.name}: ${Math.round(l.next.pct * 100)}% there${l.next.date ? `, about ${l.next.date}` : ''}` : 'Every step done'; } },
      { key: 'marker', name: 'Next marker', unit: 'text', fromApp: 'the first marker not reached, with its projected month', app: c => { const l = ladderOf(c.doc, c.ref, { now: c.now, flags: c.flags }); return l.nextMarker ? `${l.nextMarker.name}${l.nextMarker.date ? `, about ${l.nextMarker.date}` : ''}` : 'Every marker reached'; } },
    ] },
  { id: 'M76', name: 'Current vs Proposed', inputs: 'the file, and the Proposed choices (spending, debt order, retire-by age, surplus invested, extra to debt)', unit: 'money',
    fns: ['proposed.extraIncomeRecord', 'proposed.PROPOSED_KEYS', 'proposed.proposedOf', 'proposed.hasProposal', 'proposed.proposedDoc', 'proposed.netWorthIn', 'proposed.shortfallOf', 'proposed.shortfallOwed', 'proposed.shortfallPath', 'proposed.typicalCardLimit', 'proposed.compareOf', 'proposed.setProposed', 'proposed.clearProposed', 'proposed.makeProposedThePlan'],
    fromApp: 'two runs of the same math on the real file and on a copy with the choices applied: the FI date, the savings rate, net worth in 5 and 10 years (invested grown at the real return with what goes in, the rest of net worth, plus debt paid down on the payoff plan, minus a monthly shortfall borrowed on the card at the highest card APR, else the typical card APR, until the room on the cards runs out (the limits typed, else the typical limit at the age of the client; past it no number is given)), the next step and marker; the Proposed tab shows each side with the steps',
    app: c => compareOf(c.doc, c.ref, { now: c.now, flags: c.flags }).rows.find(r => r.key === 'nw10')?.diff ?? null,
    parts: [{ key: 'nw5', name: 'Net worth in 5 years (current)', unit: 'money', fromApp: 'invested grown at the real return plus what goes in, the rest of net worth, plus debt paid down by then, minus a monthly shortfall borrowed on the card', app: c => netWorthIn(c.m, 5, { shortfall: shortfallOf(c.m, c.ref) }).value }] },
  { id: 'M79', name: 'Freed money follows the FOO', inputs: 'M34 heavy months and freed payments, M27, M43 big e less the cash in the layers (M68), the Roth IRA and HSA room', unit: 'months',
    fns: ['flow.freedFlow', 'flow.taxFreeRoom', 'flow.flowWords', 'fi.waitWords', 'layers.layerOptions'],
    fromApp: 'a month-by-month flow, not one cell: after the heavy debt the surplus and the freed payments fill big e, then Tax-Free Growth, then are invested (RULES.freedFollowsFoo, QUESTIONS 196); each phase ends at the first whole month its dollars are in. The value is the month big e is full; the FI date (M53) reads the same months',
    app: c => c.m.fooFlow?.bigEEnd ?? null,
    parts: [{ key: 'taxFree', name: 'Month Tax-Free Growth is full for the year', unit: 'months', fromApp: 'the same flow', app: c => c.m.fooFlow?.taxFreeEnd ?? null }] },
  { id: 'M80', name: 'Next best opportunity', inputs: 'M79, the match left on the table, every debt\'s APR and promo end, the return', unit: 'money',
    fns: ['flow.nextBest', 'flow.matchRoom'],
    fromApp: 'compares every alternative for the same dollars step by step, so it is worked out in SLAM: on each FOO step the money goes to (heavy debt, big e, Tax-Free Growth, investing), the yearly value of the step against the best alternative on the same dollars; shown as one line on the step when it beats it by RULES.nextBestMin or more. The value is the largest gap a year across the steps',
    app: c => { const v = foo(c.doc, c.ref, { now: c.now, flags: c.flags }).steps.map(s => s.worthALook?.by).filter(x => x != null); return v.length ? Math.max(...v) : null; } },
  { id: 'M81', name: 'The gap', inputs: 'M27 (below zero), the spending lines and their levels, Bills and subscriptions, the gut number, the income option', unit: 'money',
    fns: ['gap.gapOf', 'gap.gapProposal', 'gap.gapIncomeOf'],
    // Batch 38: what the month is short is a formula now; the levers pick lines by level and kind, so they stay in the app.
    sheet: 'IF(Math_M27="","",IF(Math_M27>=-0.5,"",-Math_M27))', label: 'What the month is short: the surplus below zero, turned around',
    app: c => gapOf(c.doc, c.m, { anyway: true })?.short ?? null,
    parts: [{ key: 'closes', name: 'What the three levers close together, a month', unit: 'money',
      fromApp: 'the levers pick one Budget line by its level and kind, so they are chosen in SLAM: a quarter of the largest Level 1 or 2 line that can move (or a tenth of the gut number with no lines), the largest subscription that can be cut, and the income the coach fills in; Use the gap proposes the spending cut and the income for the rest on Current vs Proposed',
      app: c => gapOf(c.doc, c.m, { anyway: true })?.closes ?? null }] },
  { id: 'M82', name: 'Your next 3 moves', inputs: 'M69 the FOO step (and M79, M81), M74 the holes before it, the homework', unit: 'count',
    fns: ['moves.nextMoves'],
    fromApp: 'sentences picked from the FOO, the Scorecard and the homework, not a number: the FOO step you are on (or the gap), a Scorecard hole before your step with a payoff, a homework item, then the FOO steps the money goes to next; each one sentence with dollars and a month, linked to its screen. Top of Report › One-pager',
    app: c => nextMoves(c.doc, c.ref, { now: c.now, flags: c.flags }).length },
  { id: 'M90', name: 'Life Transitions runway', inputs: 'M27 spending and the DRAFTT and FAT levels (M68), income that keeps coming, unemployment until its end date, cash in the layers, family help, card room and APR, retirement balances with the early penalty and tax (M10)', unit: 'months',
    fns: ['transitions.RUNGS', 'transitions.LEVELS', 'transitions.phase4On', 'transitions.cardCost', 'transitions.withdrawalCost', 'transitions.burnLevels', 'transitions.transitionPlan', 'transitions.ladderOf', 'transitions.dipOf', 'transitions.tripwiresOf', 'transitions.plansOf', 'transitions.monthsText', 'transitions.transitionOf', 'transitions.setTransition'],
    fromApp: 'a month-by-month run from today drawn from the rungs in ladder order (cash, family, investments, the 0% card, the regular card with its APR each month, retirement money after the 10% penalty and tax); it reads the cash layers (M68), still the app\'s, so it waits for them to be formulas, then a month table (batch 62); the value is the months until the last rung runs out (Plan › Transitions)',
    app: c => transitionOf(c.doc, c.ref, { now: c.now }).runway,
    parts: [{ key: 'full', name: 'Months at full spending', unit: 'months', fromApp: 'the same run with the burn held at full spending', app: c => transitionOf(c.doc, c.ref, { now: c.now }).levels[0].runway },
      { key: 'food', name: 'Months at food and housing only', unit: 'months', fromApp: 'the same run with the burn held at food and housing', app: c => transitionOf(c.doc, c.ref, { now: c.now }).levels[3].runway }] },
  // ---------- Can I afford it? (batch 23) ----------
  { id: 'M83', name: 'Can I afford it?', inputs: 'a cost (one-time, a month, or a big goal), its amount and month; M60 the calendar and its low-balance line, M69 the FOO step and its date, M53 the FI date, M68 the cash layers, the free money a month', unit: 'months',
    fns: ['afford.AFFORD_KINDS', 'afford.defaultYears', 'afford.askOf', 'afford.affordDoc', 'afford.affordOf'],
    fromApp: 'two whole-plan runs, on the file and on a copy with the cost in (a sinking fund until its month, or spending from its month): the calendar\'s tightest day (M60), the FOO step date and the FI date, which read the month-by-month debt-first plan (M34, M79), still the app\'s (batch 62); the row here is a $1,000 one-time cost next month',
    label: 'FI date moves (months) with a $1,000 one-time cost next month', app: c => affordOf(c.doc, c.ref, { kind: 'once', amount: 1000, ym: addMonths(ymOf(c.now), 1) }, { now: c.now }).fi?.moved ?? null },
  // ---------- Batch 30: the card library (Net worth › Credit cards) ----------
  { id: 'M9C', name: 'Is the card worth its fee', inputs: 'the card picked from the library (fee, rewards by category, credits), the Use it and Don\'t taps, the Budget lines by category, M17 the real hourly wage and the client\'s materiality (MaterialHours, MaterialFloor)', unit: 'money',
    fns: ['cards.searchCards', 'cards.cardById', 'cards.issuerName', 'cards.categorySpend', 'cards.cardRewards', 'cards.feeCheck', 'cards.DOUBLE_WORDS', 'cards.doubledUp', 'cards.cardsPicture'],
    fromApp: 'reads the card library (data/library/cards.json: 67 cards, each with its own category rates, caps and credits) against the Budget\'s lines by category, and the Use it taps are kept with each card in SLAM; no household here holds a library card, so a port could not be checked yet (batch 62). Under the materiality amount it reads about even. The value adds up every held card with a fee',
    app: c => { const P = cardsPicture({ cardRows: c.live.filter(r => r.kind === 'debt' && r.type === 'Credit card'), lines: c.x.lines, coverage: c.live.filter(r => r.kind === 'coverage'), library: cardLibrary(), rate: c.m.hourly, assumptions: c.doc.assumptions, freq: c.x.payFrequency });
      const nets = (P?.held || []).map(h => h.check.value).filter(v => v != null); return nets.length ? nets.reduce((s, v) => s + v, 0) : null; },
    parts: [{ key: 'doubled', name: 'Card benefits a paid line may be doubling up', unit: 'count', fromApp: 'card benefits (cell phone protection, rental car coverage, extended warranty) against Budget lines and Protection rows whose names say the same thing',
      app: c => cardsPicture({ cardRows: c.live.filter(r => r.kind === 'debt' && r.type === 'Credit card'), lines: c.x.lines, coverage: c.live.filter(r => r.kind === 'coverage'), library: cardLibrary(), freq: c.x.payFrequency })?.doubled.length ?? null }] },
  { id: 'M9D', name: 'What would move the credit score most', inputs: 'the score, M35 utilization overall and each card\'s balance and limit, late payments, autopay on each card, hard inquiries, the oldest card\'s age', unit: 'text',
    fns: ['cards.creditMove'],
    sheet: 'Credit_move', // batch 62: the steps are on the Credit score tab
    app: c => { const cards = c.live.filter(r => r.kind === 'debt' && r.type === 'Credit card'); const cr = c.doc.profile?.credit || {}; const H = creditHealth(cards.map(r => ({ id: r.id, balance: r.values.balance, limit: r.values.limit, opened: r.values.opened })), { now: c.now });
      return creditMove({ score: cr.score ?? null, overall: H.overall, cards: cards.map(r => ({ balance: r.values.balance ?? 0, limit: r.values.limit ?? 0 })), latePayments: cr.latePayments ?? null, autopayOff: cards.filter(r => r.values.autopay === 'Off').length, inquiries: cr.inquiries ?? null, oldestMonths: H.oldestMonths }).key; } },
  { id: 'M95', name: 'Who they are with money', inputs: 'the work situation, what is invested, cash and runway (M27), heavy debt, Why now and the goal chips, equity pay, Confidence (F4), the FI Address taps, the 12 letters taps per person, the 6 weather taps per person and session', unit: 'text',
    fns: ['identity.identityOn', 'identity.isCouple', 'identity.peopleOf', 'identity.inTransition', 'identity.addressFacts', 'identity.familiarityOf', 'identity.stateOf', 'identity.routeOf', 'identity.feelOf', 'identity.stateChar', 'identity.ceilingChar', 'identity.addressOf', 'identity.axisScores', 'identity.tieBreaks', 'identity.lettersOf', 'identity.weatherScore', 'identity.weatherHistory', 'identity.weatherOf', 'identity.tiltOf', 'identity.treeName', 'identity.leadOf', 'identity.asksOf', 'identity.identityOf', 'identity.onePagerLine', 'identity.setAddress', 'identity.toggleModifier', 'identity.setLetter', 'identity.setWeather', 'identity.setLater'],
    fromApp: 'tap scoring, not a dollar formula (batch 25, Phase 4): the FI Address (familiarity, route and target, state and feeling, the ceiling, a motion flag, modifiers), the four letters (each axis -3 to 3 from Agree 1, Neutral 0, Disagree -1; a tie leans on what SLAM knows) with the 3 skill trees each type points to, the weather (six answers 0 to 2, two turned around, scaled to 12: Clear to 2, Fair to 5, Overcast to 8, Storm above), a couple\'s one ask each, and the tilt (25 tree ids ranked). The value is the client\'s four letters (Coach tools › Discovery)',
    app: c => identityOf(c.doc, c.ref, { now: c.now, m: c.m }).people[0].letters.type,
    parts: [{ key: 'address', name: 'FI Address', unit: 'text', fromApp: 'tap scoring kept in SLAM (the taps are not on a tab): the four characters, the motion flag and the modifiers, read mostly from the household plus up to four taps', app: c => identityOf(c.doc, c.ref, { now: c.now, m: c.m }).address.full },
      { key: 'weather', name: 'Money weather (latest)', unit: 'text', fromApp: 'the latest session\'s six taps, scaled to 12 (the taps are kept with the session in SLAM, not on a tab)', app: c => identityOf(c.doc, c.ref, { now: c.now, m: c.m }).people[0].weather.latest }] },
  // ---------- The true cost of debt and the student loan decision (batch 29) ----------
  { id: 'M9T', name: 'The true cost of each debt', inputs: 'M34 the one debt plan (each debt\'s interest, also in today\'s dollars at the inflation assumption), M53 the FI date, M14 the marginal rates, the debt type and what it is linked to', unit: 'money',
    fns: ['truecost.trueCostOf', 'truecost.withoutDebt', 'truecost.afterTaxOf'],
    fromApp: 'the debt plan run once per debt on a copy with that debt gone today (its payment kept), with each month\'s interest in today\'s dollars: it needs the month-by-month payoff plan (M34) as a sheet table first (batch 61 is porting it); the row is the interest still to pay, in today\'s dollars, across every debt',
    label: 'Interest still to pay, in today\'s dollars', app: c => trueCostOf(c.doc, c.ref, { now: c.now }).value },
  { id: 'M9L', name: 'A new loan, or a different one', inputs: 'what it is for, the amount, up to three offers (rate, years, fees), paying cash; M34, M53, M68 big e, the free money a month; for school or business the extra pay a year and when it starts', unit: 'months',
    fns: ['truecost.LOAN_KINDS', 'truecost.MAX_OFFERS', 'truecost.loanPayment', 'truecost.loanSchedule', 'truecost.withLoan', 'truecost.withCash', 'truecost.loanAskOf', 'truecost.loanOffers', 'truecost.boughtOf'],
    fromApp: 'each offer is added to a copy of the file and the whole plan runs again (the payment, the total, the FI date, the debt-free month, big e when paid in cash), and the plan\'s debt-first months are a month-by-month simulation (M34), still the app\'s (batch 62); the row is a $20,000 car loan at 7% over 5 years',
    label: 'FI date moves (months) with a $20,000 car loan at 7% over 5 years', app: c => loanOffers(c.doc, c.ref, { kind: 'car', amount: 20000, offers: [{ rate: 0.07, years: 5 }] }, { now: c.now }).offers[0]?.fi?.moved ?? null },
  { id: 'M9S', name: 'Student loan decision', inputs: 'every federal student loan as one (balance, APR, payment), PSLF and the payments left, first borrowed, gross pay less before-tax saving and the interest deduction (AGI), filing status, dependents; the 2026 plan rules (studentLoans in the reference data)', unit: 'money',
    fns: ['studentloan.FIRST_BORROWED', 'studentloan.PAYMENTS_MADE', 'studentloan.povertyLine', 'studentloan.levelPayment', 'studentloan.ibrPayment', 'studentloan.rapRate', 'studentloan.rapPayment', 'studentloan.repay', 'studentloan.interestDeduction', 'studentloan.studentLoanOf', 'studentloan.studentLoanPlans', 'studentloan.familyOf', 'studentloan.FAMILY_SIZES', 'studentloan.pslfOf', 'studentloan.pslfLeftFor', 'studentloan.SL_FROM', 'studentloan.slLevel', 'studentloan.SL_SOURCES'],
    fromApp: 'a month-by-month walk of each plan for up to 30 years (simple interest on federal loans, the RAP interest waiver and $50 principal match change the balance each month) to forgiveness or payoff, then the federal tax on what IBR or RAP forgives in today\'s dollars; a month table per plan is a later batch (batch 62); the row is the lowest total paid plus tax across the plans',
    label: 'Lowest total paid plus tax across the plans', app: c => studentLoanPlans(c.doc, c.ref, { now: c.now }).value },
  { id: 'M9K', name: 'Learn and unlearn at each FOO step', inputs: 'M69 the FOO step you are on, the skill files (data/library/skills.json, app-skills.json, unlearn.json, slam-rules.json), the tilt (profile.identity.tilt, M95), the household facts the app skills\' proofs name (income, the match, debts and APRs, little e, filing status, the Budget lines, health and life coverage, the FI age, a target allocation, the sleep-at-night number, Keep or Try to cut on the Bills list), the skills marked done (profile.library), LearnShown, Phase 4 previews (settings.phase4)', unit: 'text',
    fns: ['library.proofField', 'library.libraryFacts', 'library.mappedFields', 'library.appliesTo', 'library.tiltTree', 'library.mergeTwins', 'library.doneOf', 'library.orderSkills', 'library.unlearnFor', 'library.slamRuleOf', 'library.learnFor', 'library.libraryOn', 'library.libraryOf', 'library.setSkillDone'],
    fromApp: 'a reading order, not a dollar formula (batch 26, Phase 4): the skills tagged to each FOO step, ordered by the tilt (the tree\'s place in it, one per tree first) when there is one, then the band, the leverage tier and the level; LearnShown of them not done; an app skill whose proof names a household fact ticks itself when the fact shows; the first unlearn entry for the step, Not yet or From an earlier step against the order. The value is the first skill to learn at the step you are on (Home\'s Learn next)',
    app: c => { const lib = skillLibrary(); return lib ? libraryOf(c.doc, c.ref, lib, { now: c.now, m: c.m })?.next?.skill.name ?? null : null; },
    parts: [{ key: 'ticked', name: 'Skills the data ticks', unit: 'count', fromApp: 'the app skills whose proof field the household shows (FOO step 2, little e, the coverage rows and the rest)', app: c => { const lib = skillLibrary(); if (!lib) return null; const L = libraryOf(c.doc, c.ref, lib, { now: c.now, m: c.m }); if (!L) return null; return Object.values(L.steps).reduce((n, b) => n + b.done.filter(x => x.by === 'data').length, 0); } }] },
  // ---------- Batch 31: typical at your age (Phase 4, Track 1 groundwork) ----------
  { id: 'M9E', name: 'Typical at your age', inputs: 'age (About you: birth year and month), state, solo or couple, housing, roommates and how rent is given, the cash accounts\' balances, card balances, student loan balances, the gut spending number, the rent line; data/priors-2026.json (the Primary rows only); TypicalLow, TypicalHigh', unit: 'count',
    fns: ['priors.TYPICAL', 'priors.CE_CATEGORIES', 'priors.NO_ROW', 'priors.rowFor', 'priors.sourceWords', 'priors.ageRatioOf', 'priors.shapeOf', 'priors.NYC_AREA', 'priors.inNycArea', 'priors.placeOf', 'priors.typicalOf', 'priors.farFrom', 'priors.typicalCheck', 'priors.typicalChecks', 'priors.shareOf', 'priors.shortRange', 'priors.typicalBoxes', 'priors.priorsOpts', 'priors.isRentLine'],
    // Was from the app until batch 63 (which totals to test depends on the boxes the household has filled); the boxes are
    // read here from the input tabs: cash accounts, card balances, student loans, the gut number and a renter's rent line(s).
    // Batch 63: a lookup on the priors tables of the Assumptions tab (js/sheet/typical.js), no longer from the app.
    sheet: farCount(), label: 'Totals far outside typical at your age (cash, cards, student loans, spending a month, rent)',
    app: c => { const d = priorsData(); if (!d) return null; const o = priorsOpts(c.doc?.profile); return typicalChecks(d, { age: c.x?.age ?? null, ...o, boxes: typicalBoxes(c.live, o) }).length; },
    parts: [
      ...[['cash', 'Typical cash at this age (checking and savings, all accounts; among those with any)', 'money'], ['card', 'Typical card balances (among those carrying one)', 'money'], ['studentLoans', 'Typical student loans (among those with any)', 'money'], ['spending', 'Typical spending a month, all in, at this age and place', 'money'], ['rent', 'Typical rent a month (your share where it is split)', 'money']].map(([k, name, unit]) => ({ key: k, name, unit,
        sheet: `IF(ISERROR(${TYP[k]}),"",${TYP[k]})`, app: c => { const d = priorsData(); if (!d) return null; const o = priorsOpts(c.doc?.profile); return typicalOf(d, k, { age: c.x?.age ?? null, ...o })?.likely ?? null; } })),
      { key: 'netWorth', name: 'Typical net worth at this age (the SCF median)', unit: 'money', // batch 38: a lookup on the Assumptions tab, no longer from the app
      sheet: 'IF(Profile_ageUsed="","",IFERROR(INDEX(Priors_netWorth_typical,MATCH(Profile_ageUsed,Priors_netWorth_from,1)),""))',
      app: c => { const d = priorsData(); return d ? typicalOf(d, 'netWorth', { age: c.x?.age ?? null })?.likely ?? null : null; } }] },
  // ---------- Batch 46: the plan from an age (Phase 4, Track 1, the age-only start) ----------
  { id: 'M9A', name: 'The plan from an age: typical for the age until answered', inputs: 'age (About you: birth year and month), state, solo or couple; which of take-home, spending, cash, invested and card balances are answered (a typed number, or a no on About you); data/priors-2026.json through M9E; PriorSpendShare, TypicalLow, TypicalHigh; the ranges method (M9R)', unit: 'count',
    fns: ['agestart.CORE', 'agestart.PLAN_OUTPUTS', 'agestart.priorFill', 'agestart.answeredOf', 'agestart.planLabel', 'agestart.priorOf', 'agestart.filledOf', 'agestart.agePlanOf', 'agestart.ageOnlyRangesOf', 'agestart.widthsOf', 'agestart.planWordsOf'],
    // Batch 63: the count and each typical fill-in are lookups (js/sheet/typical.js); the plan run on them stays in the app.
    sheet: `IF(Profile_ageUsed="","",${Object.keys(ANSWERED).map(k => `IF(${ANSWERED[k]},0,1)`).join('+')})`, label: 'Core inputs still typical for the age (0 once take-home, spending, cash, invested and cards are all answered)',
    app: c => { const d = priorsData(); return d ? agePlanOf(c.doc, c.ref, d, { now: c.now })?.typical ?? null : null; },
    parts: [
      ...[['income', 'Typical pay for the age, gross a year (all pay together)'], ['spending', 'Typical spending for the age, a month'], ['cash', 'Typical checking and savings for the age (those with none count as $0)'], ['invested', 'Typical invested for the age (those with none count as $0)'], ['card', 'Typical card balances for the age (those with none count as $0)']].flatMap(([k, name]) => [
        { key: `typical_${k}`, name: `${name}: the fill-in while it is blank, never counted as the client's`, unit: 'money', sheet: `IF(Profile_ageUsed="","",IF(ISERROR(${FILL[k]}),"",${FILL[k]}))`,
          app: c => { const d = priorsData(); if (!d) return null; const age = c.x?.age ?? null; if (age == null) return null; const o = priorsOpts(c.doc?.profile); return priorOf(d, k, { age, place: o.place, household: o.household })?.likely ?? null; } },
        { key: `answered_${k}`, name: `${name.replace(/^Typical /, '').replace(/ for the age.*$/, '')}: answered (Yes), or still typical (No)`, unit: 'text', sheet: `IF(${ANSWERED[k]},"Yes","No")`,
          app: c => (answeredOf(c.doc, c.ref)[k] ? 'Yes' : 'No') }]),
      ...[['fi', 'FI date', 'months'], ['debtFree', 'Debt free', 'months'], ['efMonths', 'Emergency fund, months of spending held', 'number'], ['surplus', 'Monthly surplus', 'money']].flatMap(([k, label, unit]) => [
      { key: `${k}Low`, name: `${label}, typical for the age where not answered: low`, unit, fromApp: 'M9A: the plan run again with each typical amount at its low (M9R)', app: c => { const d = priorsData(); const r = d ? agePlanOf(c.doc, c.ref, d, { now: c.now })?.ranges?.[k] : null; return r?.low ?? null; } },
      { key: `${k}High`, name: `${label}, typical for the age where not answered: high (blank when it never comes at that end)`, unit, fromApp: 'M9A: the plan run again with each typical amount at its high (M9R)', app: c => { const d = priorsData(); const r = d ? agePlanOf(c.doc, c.ref, d, { now: c.now })?.ranges?.[k] : null; return r?.high == null || r.high === Infinity ? null : r.high; } }])] },
  // ---------- Ranges (Phase 4, Track 1; docs/engines/ranges.md) ----------
  { id: 'M9R', name: 'Ranges on the key outputs: low, likely and high', inputs: 'every input\'s level (M73: Know it, Roughly, Not sure, the gut number, a statements total) and its kind, the widths on the Assumptions tab (RangeBalance*, RangeSpend*, RangeIncome*, RangeVariable*, RangeApr*, AprGuessSwing, RoughBalanceShare, TypicalLow, TypicalHigh), the materiality (MaterialHours, MaterialFloor, RangeMinMonths, RangeMinEfMonths)', unit: 'count',
    fns: ['ranges.widthOf', 'ranges.knobsOf', 'ranges.OUTPUTS', 'ranges.combine', 'ranges.rangesOf', 'ranges.fooRangeOf', 'ranges.materialOf', 'ranges.rangeWordsOf', 'ranges.driverWords', 'ranges.fooWordsOf'],
    // Batch 63: the corner method in the sheet (js/sheet/ranges.js, the Ranges tab). Each input that can widen a range
    // is a row of What widens it; these columns are what the spending lines and the tax on a gross need per row.
    cols: [
      { area: 'spending', key: 'rgCand', label: 'Ranges: a line that moves with spending (1) (M9R)', unit: 'number',
        f: 'IF(AND({InMath}<>"No",{amount}<>"",N({amount})<>0,{Status}<>"Not for me",OR({Kind}="Budget line",AND({Kind}="Gut number or category",{Type}<>"All in"))),1,0)' },
      { area: 'spending', key: 'rgLevel', label: 'Ranges: how sure the line is (Know it 100, Roughly 50, Guess 25)', unit: 'number',
        f: (rec, c) => { const L = rec?.id ? levelOf(rec, 'amount', { months: c.doc.spending?.months || {} }) : null; const st = { 'Not sure': 25, 'Will email': 25, 'Not now': 25, Roughly: 50, Computed: 75 }[rec?.status] ?? 100; return `IF({@rgCand}=0,"",${L != null && L !== st && rec?.id ? L : STATUS_LEVEL('{Status}')})`; } },
      { area: 'spending', key: 'rgLo', label: 'Ranges: the line at its low, times its amount', unit: 'number',
        f: rec => `IF({@rgCand}=0,"",${rec?.values?.preset === true ? 'IF({Status}="Guess",TypicalLow,' : '('}1-${WIDTH('spending', '{@rgLevel}')}))` },
      { area: 'spending', key: 'rgHi', label: 'Ranges: the line at its high, times its amount', unit: 'number',
        f: rec => `IF({@rgCand}=0,"",${rec?.values?.preset === true ? 'IF({Status}="Guess",TypicalHigh,' : '('}1+${WIDTH('spending', '{@rgLevel}')}))` },
      ...['lo', 'hi'].flatMap(s => { const F = s === 'lo' ? '{@rgLo}' : '{@rgHi}', SB = `IF({myShare}<>"",{@shareBase},{@shareBase}*${F})`; return [
        { area: 'spending', key: `M21${s}`, label: `Ranges: my share a month with the line at its ${s === 'lo' ? 'low' : 'high'}`, unit: 'money',
          f: `IF(OR(${F}="",{Kind}<>"Budget line",{@shareBase}=""),{@M21},{@coupleX}*IF(OR({Status}="Not for me",{@whoUsed}="Included in rent",{@whoUsed}="N/A"),${SB},MAX(0,${SB}-IF({reimbursed}="",0,{reimbursed}*${MONTH_FACTOR('{per}')}))))` },
        { area: 'spending', key: `amt${s === 'lo' ? 'Lo' : 'Hi'}`, label: `Ranges: the amount with the line at its ${s === 'lo' ? 'low' : 'high'}`, unit: 'money', f: `IF({amount}="","",{amount}*IF(${F}="",1,${F}))` }]; }),
      { area: 'income', key: 'rgStack', label: 'Ranges: order on the return as a number (-1: not taxed)', unit: 'number', f: 'IF({@stack}="",-1,{@stack})' },
      { area: 'income', key: 'rgM', label: 'Ranges: Social Security counts twice (self-employed)', unit: 'number', f: 'IF({@taxType}="1099",2,1)' },
      { area: 'income', key: 'rgFb', label: 'Ranges: FICA base a year as a number', unit: 'money', f: 'N({@ficaBase})' },
      { area: 'income', key: 'rgCum', label: 'Ranges: FICA base a year for this person through this row', unit: 'money', f: 'IF({@stack}="",0,SUMIFS(Income_ficaBase,Income_taxPerson,{@taxPerson},Income_stack,"<="&{@stack}))' },
    ],
    sheet: '(Rg_fiWide="Yes")+(Rg_dfWide="Yes")+(Rg_efWide="Yes")+(Rg_surWide="Yes")+(Rg_nwWide="Yes")', label: 'Key outputs wide enough to show a range (the Ranges tab)',
    app: c => { const r = c.ranges(); return r ? ['fi', 'debtFree', 'efMonths', 'surplus', 'netWorth'].filter(k => r[k]?.material).length : null; },
    parts: [
      ...[['fi', 'FI date', 'months', 'fi'], ['debtFree', 'Debt-free date', 'months', 'df'], ['efMonths', 'Emergency fund, months of spending held', 'number', 'ef'], ['surplus', 'Monthly surplus', 'money', 'sur'], ['netWorth', 'Net worth', 'money', 'nw']].flatMap(([k, label, unit, o]) => [
        { key: `${k}Low`, name: `${label}: low (inputs at their low and high, swings combined; the Ranges tab)`, unit, sheet: `Rg_${o}Low`, app: c => c.ranges()?.[k]?.low ?? null },
        { key: `${k}Likely`, name: `${label}: likely (the number every screen shows)`, unit, sheet: `Rg_${o}Likely`, app: c => c.ranges()?.[k]?.likely ?? null },
        { key: `${k}High`, name: `${label}: high (blank when a date never comes at that end)`, unit, sheet: `Rg_${o}High`, app: c => c.ranges()?.[k]?.high ?? null }]),
      { key: 'fooLow', name: 'FOO step: the earliest step any one input reaches at its low or high', unit: 'text', fromApp: 'M9R: the FOO (M69) walked again with each input moved by its level', app: c => c.fooRange()?.low ?? null },
      { key: 'fooHigh', name: 'FOO step: the latest step any one input reaches at its low or high', unit: 'text', fromApp: 'M9R: the FOO (M69) walked again with each input moved by its level', app: c => c.fooRange()?.high ?? null },
    ] },
  // ---------- Batch 49: households of any size (Phase 4, Track 2) ----------
  { id: 'M9N', name: 'Households of any size: one adult\'s part of a shared row', inputs: 'the adults in the plan (this client, the partner in a couple mode, People P3 to P7), each row\'s Owner (Joint: everyone on this row), Shared among, Split how and the percents, Shared bills split on About you, each adult\'s take-home a month (By income), the roommates count',
    fns: ['household.SPLIT_HOWS', 'household.SPLIT_HOW_WORDS', 'household.amongList', 'household.splitTyped', 'household.generalRow', 'household.amongOf', 'household.howOf', 'household.rowShare', 'household.splitWords'],
    // Batch 63: a column on every tab with an Owner (This client's part, M9N), from Shared among, Split how and the
    // About you split; each adult's take-home (By income) and the percents typed on the Owner chip are the app's.
    cols: M9N_AREAS.flatMap(area => [{ area, key: 'part9N', label: 'This client\'s part of a shared row (M9N)', unit: 'pct',
      f: (rec, c) => {
        const H = rec?.id ? householdOf(c.doc, { weights: c.m?.inputs?.household?.weights ?? {} }) : null;
        const ADULTS = `MIN(${MAX_ADULTS},1+IF(IF(Profile_mode<>"",Profile_mode<>"Solo",Profile_household="Couple"),1,0)+COUNTIFS(People_kind,"<>Dependent",People_Id,"P?"))`;
        const among = 'IF({splitAmong}="",' + ADULTS + ',LEN({splitAmong})-LEN(SUBSTITUTE({splitAmong},",",""))+1)';
        const pct = rec?.values?.sharePct ?? rec?.values?.splitPcts?.Me ?? '';
        const typed = H ? amongOf(rec, H).filter(id => id !== 'Me' && typeof { ...(rec.values?.sharePct != null ? { Me: rec.values.sharePct } : {}), ...(rec.values?.splitPcts || {}) }[id] === 'number') : [];
        const others = typed.reduce((t, id) => t + rec.values.splitPcts[id], 0);
        const w = H ? amongOf(rec, H).reduce((t, id) => t + Math.max(0, H.weights[id] ?? 0), 0) : 0, wMe = H ? Math.max(0, H.weights.Me ?? 0) : 0;
        const how = `IF(OR({splitHow}="Equal",{splitHow}="Percent",{splitHow}="By income"),{splitHow},IF(AND(${pct === '' ? 'FALSE' : 'TRUE'},${ADULTS}>2),"Percent",IF(Profile_splitMethod="By income","By income","Equal")))`;
        const percent = pct !== '' ? `MAX(0,${pct})` : `IF(${among}>${typed.length},MAX(0,1-${others})/(${among}-${typed.length}),0)`;
        return `IF({owner}<>"Joint","",IF(AND({splitAmong}<>"",ISERROR(SEARCH("Me",{splitAmong}))),0,IF(${how}="Percent",${percent},IF(AND(${how}="By income",${w}>0),${wMe}/${w},1/${among}))))`;
      } },
      // Where the row stands in the file, so the Math row reads the first shared row as SLAM does (from the app: the file's order).
      { area, key: 'joint9N', label: 'Shared row: its place in the file (M9N)', unit: 'number', f: rec => (rec?.id ? `IF({owner}="Joint",{app:place},"")` : '""'), app: { place: (rec, c) => c.doc.records.findIndex(r => r.id === rec.id) + 1 } }]),
    sheet: `IF(COUNT(${M9N_AREAS.map(a => `${M9N_PREFIX[a]}_joint9N`).join(',')})=0,"",${M9N_AREAS.map(a => `SUMIFS(${M9N_PREFIX[a]}_part9N,${M9N_PREFIX[a]}_joint9N,MIN(${M9N_AREAS.map(b => `${M9N_PREFIX[b]}_joint9N`).join(',')}))`).join('+')})`,
    unit: 'pct', label: 'This client\'s part of the first shared row', app: c => { const r = (c.doc.records || []).find(x => x.owner === 'Joint'); if (!r) return null; return rowShare(r, 'Me', householdOf(c.doc, { weights: c.m?.inputs?.household?.weights ?? {} })); } },
  // ---------- Batch 42: the lender's-eye view (Phase 4, Track 2) ----------
  { id: 'M9W', name: 'What a lender sees: a mortgage lender, a landlord and a card issuer', inputs: 'each income row (its gross, cash tips and whether they are reported, the returns filed with self-employment: Tax returns filed, Net profit on the last return and the one before), benefits and their end dates, the debts\' payments (a card at its minimum), the home loan, the rent line, card balances, limits and statement days; LenderFront, LenderBack, LenderBackStrong, LenderBackDu, LenderFhaFront, LenderFhaBack, LenderRentTimes, LenderRentYearNyc, LenderDropLook, LenderBenefitYears, LenderLeaseMonths, LenderStudentPct, LenderMortgageRate (or the client\'s own), LenderMortgageYears, LenderTaxInsShare (or the client\'s own), UtilHigh, UtilBest', unit: 'pct',
    fns: ['lender.RETURNS_FILED', 'lender.lenderOn', 'lender.lastReturnYear', 'lender.lenderKind', 'lender.returnsOf', 'lender.lenderRows', 'lender.lenderDebts', 'lender.loanFromPayment', 'lender.maxHomePayment', 'lender.dtiPlace', 'lender.lenderOf', 'lender.LENDER_RATES', 'lender.LENDER_SHARES', 'lender.lenderTermsOf', 'lender.rateWords'],
    sheet: 'Lender_dti', // batch 62: the steps are on the Lender tab
    label: 'Total debt-to-income on the income a mortgage lender can count', app: c => lenderOf(c.doc, c.ref, { now: c.now, m: c.m }).mortgage.dti,
    parts: [
      { key: 'counted', name: 'Income a mortgage lender can count, a month', unit: 'money', sheet: 'Lender_counted', app: c => lenderOf(c.doc, c.ref, { now: c.now, m: c.m }).mortgageIncome },
      { key: 'earned', name: 'Income earned, a month before tax (gifts left out)', unit: 'money', sheet: 'Lender_earned', app: c => lenderOf(c.doc, c.ref, { now: c.now, m: c.m }).earned },
      { key: 'gap', name: 'The gap: earned less what a mortgage lender can count, a month', unit: 'money', sheet: 'Lender_gap', app: c => lenderOf(c.doc, c.ref, { now: c.now, m: c.m }).gap.month },
      { key: 'landlord', name: 'Income a landlord can count, a month', unit: 'money', sheet: 'Lender_landlord', app: c => lenderOf(c.doc, c.ref, { now: c.now, m: c.m }).landlordIncome },
      { key: 'loan', name: 'Home loan the usual lines clear on the income a lender can count', unit: 'money', sheet: 'Lender_loan', app: c => lenderOf(c.doc, c.ref, { now: c.now, m: c.m }).mortgage.loan },
    ] },
  // ---------- Batch 44: the bank fire drill and stranded money (Phase 4 Track 2) ----------
  { id: 'M9F', name: 'Bank fire drill: days the reachable money covers the must-pay bills', inputs: 'the bank accounts (balance, bank on Institutions, owner, Purpose: Taxes), Lands in on each paycheck, Paid with on a bill, cash at home, each card\'s limit and balance and bank, M60 the calendar\'s next FireDrillDays days, the must-pay Budget lines (housing, utilities and phone, food, getting to work, health and childcare) or the gut number, M30 the minimum on each debt, Bill_order, platform holds (M12)', unit: 'days',
    fns: ['firedrill.BANK_TYPES', 'firedrill.WORKPLACE', 'firedrill.fireDrillState', 'firedrill.setFireDrill', 'firedrill.bankAccounts', 'firedrill.mainAccount', 'firedrill.landsInOf', 'firedrill.drawsFromOf', 'firedrill.sameBankOf', 'firedrill.sameBankAcct', 'firedrill.onlineWordsOf', 'firedrill.likelyOtherOf', 'firedrill.tierOf', 'firedrill.minimumOf', 'firedrill.mustPayOf', 'firedrill.daysCovered', 'firedrill.payOrder', 'firedrill.fireDrillOf', 'firedrill.platformHeld', 'firedrill.closureRiskOf', 'firedrill.backupPlanOf'],
    sheet: 'Drill_days', // batch 62: the steps are on the Fire drill tab
    app: c => fireDrillOf(c.doc, c.ref, { now: c.now }).result?.value ?? null,
    parts: [{ key: 'withCard', name: 'Days covered with the backup card\'s room (a card cannot pay rent or another debt)', unit: 'days', sheet: 'Drill_withCard', app: c => fireDrillOf(c.doc, c.ref, { now: c.now }).cover?.withCard ?? null },
      { key: 'outOfReach', name: 'Out of reach if it froze today: its balance, the same bank\'s accounts, and the paychecks that land there in the window', unit: 'money', sheet: 'Drill_outOfReach', app: c => fireDrillOf(c.doc, c.ref, { now: c.now }).unreachable?.total ?? null },
      { key: 'mustPay', name: 'Must-pay bills a month (the DRAFTT needs and the minimums)', unit: 'money', sheet: 'Drill_mustPay', app: c => fireDrillOf(c.doc, c.ref, { now: c.now }).must?.monthly ?? null }] },
  // ---------- Batch 51: Shift P&L (Phase 5, real lives wave 2) ----------
  { id: 'M9H', name: 'Shift P&L: what a shift really pays an hour', inputs: 'each shift row (M12: shifts a week, pay a shift or the paycheck, card and cash tips, the house fee, the tip-out, its take-home), Getting to a shift (a ride or fare each way and the ways, or the miles at MileageRate), childcare hours and the sitter\'s rate, outfits and gear over the shifts they last, the hours a shift (getting ready, travel, the shift, winding down), M17 the hourly value; batch 60: each kind of night on a row (its own shifts, pay, hours, tips, fee and tip-out, with its share of the row\'s tax), and the same shift with tax set aside on unreported cash tips at the tips note\'s rate', unit: 'money',
    fns: ['shiftpnl.TRAVEL_BY', 'shiftpnl.isShiftRow', 'shiftpnl.shiftCostsOf', 'shiftpnl.shiftHoursOf', 'shiftpnl.shiftPnlOf', 'shiftpnl.shiftPnlsOf', 'shiftpnl.nightsOf', 'shiftpnl.cashTaxRateOf'],
    sheet: 'Shift_hourly', // batch 62: each step is on the Shift P&L tab (each kind of night too) and the Income tab's Shift P&L columns
    app: c => { const P = shiftPnlsOf(c.m, { ref: c.ref }); return P.rows.find(r => r.realHourly != null)?.realHourly ?? null; },
    parts: [{ key: 'real', name: 'What that shift leaves, a shift: take-home less getting there, childcare and gear', unit: 'money', sheet: 'Shift_real', app: c => { const P = shiftPnlsOf(c.m, { ref: c.ref }); const r = P.rows.find(x => x.realHourly != null) ?? P.rows[0]; return r ? r.real : null; } }] },
  { id: 'M9Q', name: 'Ask me next and the certainty meter', inputs: 'the ranges (M9R) and their drivers, the Picture %\'s next small things (M73), These are big deals (M56), the FOO step\'s range, the weights and question times on the Assumptions tab (CertaintyWeight*, CertaintyOpenMonths, AskSeconds*)', unit: 'pct',
    fns: ['nextbest.KEYS', 'nextbest.WEIGHTS', 'nextbest.spanOf', 'nextbest.certaintyOf', 'nextbest.answerOf', 'nextbest.questionWords', 'nextbest.whyWords', 'nextbest.askNextOf', 'ranges.runsOf', 'ranges.rangeFromRuns', 'ranges.readOut', 'ranges.DATE'],
    // Batch 63: the meter is a formula over the ranges (M9R, the Ranges tab) and each output's width at 0%.
    sheet: `IF(${CERT_W}=0,0,(${CERT_KEYS.map(([k, , w]) => `IF(Math_M9Q_cert${k}="",0,${w}*Math_M9Q_cert${k})`).join('+')})/${CERT_W})`,
    label: 'The certainty meter: each key output\'s 1 minus its width over its width at 0%, weighted (CertaintyWeight*)',
    app: c => askOf(c)?.meter?.value ?? null,
    parts: [
      ...CERT_KEYS.map(([k, label]) => ({ key: `zero${k}`, name: `${label}: its width at 0% (the wider of the plan from the age alone and every number read as a guess)`, unit: 'number',
        fromApp: 'M9Q: the plan run again from the age alone on typical numbers (M9A) and with every input read as a guess; the wider of the two',
        app: c => { const A = askOf(c); const key = k.charAt(0).toLowerCase() + k.slice(1); return A?.guess ? spanOf(key, A.guess[key]) : null; } })),
      ...CERT_KEYS.map(([k, label, , o, date]) => ({ key: `cert${k}`, name: `How sure: ${label} (1 minus its width over its width at 0%)`, unit: 'pct',
        sheet: `IF(OR(Rg_${o}Likely="",Math_M9Q_zero${k}="",N(Math_M9Q_zero${k})<=0),"",IF(AND(Rg_${o}High="",${date ? 'FALSE' : 'TRUE'}),"",MAX(0,MIN(1,1-IF(Rg_${o}High="",CertaintyOpenMonths,Rg_${o}High-Rg_${o}Low)/Math_M9Q_zero${k}))))`,
        app: c => { const A = askOf(c); const key = k.charAt(0).toLowerCase() + k.slice(1); return A?.meter?.parts.find(p => p.key === key)?.value ?? null; } })),
      { key: 'ask', name: 'Ask me next: the question whose answer narrows the plan most per second', unit: 'text', fromApp: 'M9Q: each input read again at the level its answer reaches, the debt plan run again for each, after the Picture %\'s next small things (M73, still in the app)', app: c => askOf(c)?.top?.question ?? null },
      { key: 'then', name: 'Ask me next: the runner-up', unit: 'text', fromApp: 'M9Q: each input read again at the level its answer reaches', app: c => askOf(c)?.runnerUp?.question ?? null },
    ] },
  // ---------- Batch 47: the benefits cliff (Phase 4, Track 2) ----------
  { id: 'M9B', name: 'The benefits cliff: the lines a raise crosses and what the household keeps', inputs: 'the household size (Solo or couple, Dependents, Kids ages), State and NYC, Health coverage, every income row (earned or not, gross, pre-tax money, half the SE tax), the Rent or mortgage and Electric, gas, water lines, Filing status, the status taps (Getting it, Might qualify, Not on it), SNAP a month and Child care paid out of pocket; Poverty_base, Poverty_perPerson, the SNAP_limits, ACA_applicable, ACA_benchmark, EITC_2026, NY_chpBands, CCAP_line and CCAP_rates tables and the SNAP_*, Medicaid_*, NY_*, ACA_*, EITC_*, CCAP_* and CTC_* values; Child care help (CCAP) and Child care at full price (batch 53)', unit: 'money',
    fns: ['taxcore.eitcOf', 'cliff.CLIFF_STATUS', 'cliff.CLIFF_PROGRAMS', 'cliff.RAISE_PICKS', 'cliff.cliffOn', 'cliff.fplOf', 'cliff.cliffHousehold', 'cliff.snapLine', 'cliff.snapBenefit', 'cliff.applicablePct', 'cliff.healthAt', 'benefitsplan.bpRules', 'benefitsplan.bpFpl', 'benefitsplan.bpApplicable', 'benefitsplan.bpBenchmark', 'benefitsplan.bpCoverage', 'cliff.kidsAt', 'cliff.eitcOf', 'cliff.programsAt', 'cliff.raiseOf', 'cliff.breakEven', 'cliff.cliffOf',
      'cliff.ccapLine', 'cliff.ccapAt', 'cliff.careTypical'], // batch 53: New York's child care help
    sheet: 'Cliff_next', // batch 62: every step is on the Benefits cliff tab; the break-even raise (a $100-step search) stays the app's there
    label: 'Distance to the next benefit line, a year', app: c => cliffOf(c.doc, c.ref, { now: c.now, m: c.m }).next?.distance ?? null,
    parts: [
      { key: 'snap', name: 'SNAP a month at today\'s income (the benefit formula)', unit: 'money', sheet: 'Cliff_snap0', app: c => cliffOf(c.doc, c.ref, { now: c.now, m: c.m }).base.snap.monthly },
      { key: 'help', name: 'Health coverage help a year at today\'s income (Medicaid, the Essential Plan or the premium credit)', unit: 'money', sheet: 'Cliff_help0', app: c => cliffOf(c.doc, c.ref, { now: c.now, m: c.m }).base.health.help },
      { key: 'eitc', name: 'EITC a year at today\'s earnings (federal and New York)', unit: 'money', sheet: 'Cliff_eitc0', app: c => cliffOf(c.doc, c.ref, { now: c.now, m: c.m }).base.eitc.total },
      { key: 'ccap', name: 'Child care help (NY CCAP): the family share a year at today\'s income (batch 53)', unit: 'money', sheet: 'Cliff_ccap0', app: c => cliffOf(c.doc, c.ref, { now: c.now, m: c.m }).base.ccap?.share ?? null },
      { key: 'raise5k', name: 'A $5,000 raise (the blue box on the Benefits cliff tab): kept after tax less the benefits it costs, plus what it changes in the Child Tax Credit, a year', unit: 'money', sheet: 'Cliff_net', app: c => cliffOf(c.doc, c.ref, { now: c.now, m: c.m, raise: 5000 }).raise.net },
    ] },
  // ---------- Batch 50: the year-by-year projection engine, the core (Phase 5; docs/engines/projection.md) ----------
  // ---------- The self-serve Lifetime plan (start.html): year by year to 90, and its stress tests ----------
  { id: 'M9U', name: 'The lifetime plan: the earliest age the money holds to 90', inputs: 'age, what is invested by tax type, what goes in each year until work stops, spending after work (with the usual drift by age when picked), Social Security at the claim age (on the answer picked on Plan › Goals: full, reduced or none), a typed pension (spec F209), the withdrawal strategy, Roth conversions, layered life events, M10 the tax function, the 10% early-withdrawal rule and the Social Security taxation rule', unit: 'number',
    fns: ['lifetime.gainsTax', 'lifetime.requiredWithdrawal', 'lifetime.premiumCredit', 'lifetime.under65', 'lifetime.taxableSocialSecurity', 'lifetime.STRATEGIES', 'lifetime.FILLS', 'lifetime.seniorDeduction', 'lifetime.yearTax', 'lifetime.yearTaxOn', 'lifetime.outTax', 'lifetime.earlyCharge', 'lifetime.roomUnderLine', 'lifetime.fillRoom', 'lifetime.medicareSurcharge', 'lifetime.bracketRoom', 'taxreturn.returnPicture', 'taxreturn.w2Picture', 'taxreturn.stubPicture', 'taxreturn.statePicture', 'taxreturn.paperGaps', 'lifetime.needAt', 'lifetime.lifetime', 'lifetime.toleranceOf', 'lifetime.worked', 'lifetime.earliestFreedom',
      'lifechange.LC_UNTIL', 'lifechange.lcUntil', 'lifechange.lcTopLine', 'retired.EARNED', 'retired.stoppedWork', 'lifechange.LC_MARKET', 'lifechange.lcEases', 'lifechange.LC_SS', 'lifechange.lcYears', 'lifechange.lcOutcome', 'lifechange.lcNeeded', 'lifechange.lcBenefit', 'lifechange.lcSocialSecurity', 'lifechange.lcPension', 'lifechange.lcBasis', 'lifechange.lcSsWords', 'lifechange.lcPensionWords', 'pension.PENSION_AGES', 'pension.pensionOn', 'pension.pensionYear', 'pension.pensionMonth', 'pension.pensionOf', 'pension.pensionBlocks', 'pension.pensionWords',
      'withdraw.UNIFORM', 'withdraw.WAYS', 'withdraw.WAY_FAMILIES', 'withdraw.WAY_TIMINGS', 'withdraw.WAY_HORIZONS', 'withdraw.wayTolerance', 'withdraw.wayCustom', 'withdraw.wayOff', 'withdraw.vpwShare', 'withdraw.spendDownPayment', 'withdraw.waySpend', 'withdraw.wayReturn', 'withdraw.wayPay'],
    fromApp: 'the plan is walked a year at a time from today to 90 in today\'s dollars (three tax buckets, a withdrawal strategy that reacts to the balance, conversions with five-year seasoning), which a sheet cannot do with named ranges; test/lifetime.test.js checks each rule by hand. The ways to take money out (js/math/withdraw.js: steady spending, guardrails, floor and ceiling, a share of the portfolio, spend by age, how the money is held, the CAPE rule, a custom way; paid at the start of the year, monthly or at the end) are the strategies this walk can be set to; test/withdraw.test.js checks each one by hand and the second engine works each one out again. It is shown on the self-serve Lifetime screen, and Plan › Goals runs it with and without one thing to say what that thing changes: each Social Security answer, a pension (js/math/lifechange.js), a life event (M8A). Both are built from one input (js/lifetime/inputs.js), not from the workbook\'s rows, so the workbook has no number for it',
    app: () => null },
  { id: 'M9V', name: 'The lifetime plan against history: the share of past stretches the money lasted', inputs: 'M9U, yearly real returns for stocks and bonds 1871 to 2022 (data/history-returns.json), the stock share', unit: 'pct',
    fns: ['stress.mixOf', 'stress.replay', 'stress.shuffle', 'stress.safeFreedom', 'stress.replayYear', 'withdraw.wayRandom', 'withdraw.wayShuffle', 'withdraw.wayCycle', 'withdraw.wayHistory', 'withdraw.wayRow'],
    fromApp: 'M9U is run once for every starting year in the record, and 1,000 more times on shuffled years, which a sheet cannot do; test/lifetime.test.js checks it against the known 4% rule result. Compare the ways (Lifetime screen) is this, once for each way of taking money out: the real start years and shuffled markets that work, the hardest start year, the deepest cut, the years with a cut, what is left, and the age work can stop. Its table downloads as its own spreadsheet file (js/lifetime/compare.js compareCsv)',
    app: () => null },
  // ---------- The FIRE sheet tab (Nov 25 2026): one row a year, every cell a live formula on the tab's own inputs ----------
  { id: 'M9I', name: 'The FIRE sheet: one row for each year (income, spending, savings rate, what goes in, the invested balance, the FI number, % to FI, withdrawals by the way to take money out)', inputs: 'the FIRE sheet tab\'s own blue inputs: age, the stop age, the last age, income, spending now and after work, what is invested, what goes in a year by account type, the return above inflation, the rate for the FI number, other income and its start age (your Social Security, a partner\'s, rent, a pension, each from its own age); the way to take money out (M9U STRATEGIES, or the game\'s list)', unit: 'money',
    fns: ['firesheet.FIRE_KINDS', 'firesheet.fireKindOf', 'firesheet.FIRE_GUARD', 'firesheet.FIRE_FLOOR', 'firesheet.fireThrough', 'firesheet.fireSheetRows'],
    fromApp: 'the formulas are on the FIRE sheet tab itself, one row a year, written against that tab\'s own input box (js/sheet/fire.js), so the Math tab has no single cell for it; test/firesheet.test.js lets LibreOffice work every cell out and compares it with fireSheetRows',
    app: () => null },
  { id: 'M9P', name: 'The year-by-year projection: months to FI on the full plan', inputs: 'M27 the surplus and the known changes ahead, M34 the one debt plan, M79 the FOO flow (big e, Tax-Free Growth room), M50 the FI number, M02 the return, each income row and its person (W-2, side work and self-employment stop at the stop age, the rest keeps going), M10 SLAM\'s tax function for a raise or a job that stops, the 401(k), HSA and IRA limits by age (limits in the reference data), each account\'s tax type, birth years, Retire by or the FI age and the partner\'s own (PartnerRetireAge), Plan to age, ProjectionRaise, ProjectionCashReturn; batch 56: M9J Social Security from each claim month (ProjectionSocialSecurity), go-go, slow-go and no-go spending (SpendingPhases, off), the FI test net of guaranteed income (ProjectionFiNet, off)', unit: 'months',
    fns: ['projection.EARNED_TYPES', 'projection.WITHDRAW_ORDER', 'projection.bucketOf', 'projection.peopleOf', 'projection.contributionLimit', 'projection.eventsFromProposed', 'projection.fiNetNeeded', 'projection.project', 'projection.NOT_IN',],
    fromApp: 'the household is walked a month at a time from today to the end of life (each person\'s age, pay that stops, contributions held to the limit for that age and calendar year, each account by tax type, withdrawals once work stops), which a sheet cannot do with named ranges; docs/engines/projection-check/ has it rebuilt by hand in plain formulas for four households. No screen reads it (test/audit.test.js): what each Social Security answer changes and what a pension changes on Plan › Goals come from the lifetime plan (M9U), and the FI card shows M53',
    app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).fiMonths,
    parts: [
      { key: 'debtFree', name: 'Debt free (months), from the one debt plan', unit: 'months', fromApp: 'M9P reads the one debt plan (M34) month by month', app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).debtFreeMonths ?? null },
      { key: 'netWorth10', name: 'Net worth at the end of year 10, today\'s dollars', unit: 'money', fromApp: 'M9P: every account, debt and thing at the end of its tenth year', app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).years[9]?.end?.netWorth ?? null },
      { key: 'netWorth30', name: 'Net worth at the end of year 30, today\'s dollars', unit: 'money', fromApp: 'M9P: every account, debt and thing at the end of its thirtieth year', app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).years[29]?.end?.netWorth ?? null },
      { key: 'lastsTo', name: 'Age the money runs out once work stops (blank: it lasts to Plan to age)', unit: 'number', fromApp: 'M9P: the first month after work stops that cash and every account cannot cover', app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).lastsToAge ?? null },
    ] },
  // ---------- Batch 56: Social Security (Phase 5; docs/engines/projection.md "Decumulation"), read by M9P ----------
  { id: 'M9J', name: 'Social Security a month once claimed, today\'s dollars', inputs: 'each person\'s birth year and month, the my Social Security statement number at full retirement age and its level (blank: an estimate from today\'s gross pay, the stop age and the PIA formula with the 2026 bend points), the claim age (blank: full retirement age), the partner\'s PIA for the spousal top-up, Plan to age for the survivor, the trust fund switch (SsTrustCut), the SS_ reference values and the SS_fra table', unit: 'money',
    fns: ['socialsecurity.SS_LEVELS', 'socialsecurity.fullRetirementMonths', 'socialsecurity.piaOf', 'socialsecurity.claimFactor', 'socialsecurity.spousalFactor', 'socialsecurity.estimateRule', 'socialsecurity.aimeFromPay', 'socialsecurity.benefitOf', 'socialsecurity.householdBenefits'],
    fromApp: 'each person\'s benefit month by month (the claim reduction or credits, the spousal top-up from the later of the two claims, a survivor keeping the larger, the trust fund cut by calendar year) is read by the projection (M9P) a month at a time, which named ranges cannot follow; the PIA formula itself is three bands of SS_bend1 and SS_bend2',
    app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).socialSecurity?.lastingMonthly ?? null,
    parts: [
      { key: 'piaMe', name: 'Your benefit at full retirement age, a month (the statement, or the estimate)', unit: 'money', fromApp: 'M9J: the statement number, else the PIA formula on the estimated AIME', app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).socialSecurity?.people?.[0]?.pia ?? null },
      { key: 'atClaimMe', name: 'Your benefit at your claim age, a month', unit: 'money', fromApp: 'M9J: the PIA times the early reduction or the delayed credits for the claim age', app: c => project(c.doc, c.ref, { now: c.now, m: c.m }).socialSecurity?.people?.[0]?.own ?? null },
      { key: 'partner', name: 'Partner\'s benefit at their claim age with any spousal top-up, a month', unit: 'money', fromApp: 'M9J: the partner\'s own benefit plus half your PIA less theirs, reduced for their age', app: c => { const p = project(c.doc, c.ref, { now: c.now, m: c.m }).socialSecurity?.people?.[1]; return p ? p.own + (p.spousal ?? 0) : null; } },
    ] },
  { id: 'M77', name: 'Month close streak', inputs: 'the closed months', unit: 'count', fns: [], // js/month.js closeStreak (outside js/math, with the other month-close math)
    fromApp: 'months closed in a row counted back from last month (this month once closed), one grace month allowed inside the run', app: c => closeStreak(c.doc, c.now).months },
  // ---------- Holidays (the calendar question on About you) ----------
  { id: 'M78', name: 'Holiday dates', inputs: 'the calendar sets ticked on About you (Jewish, Muslim, Christian, Orthodox, US) and Shabbat', unit: 'text',
    fns: ['holidays.HOLIDAY_SETS', 'holidays.holidayById', 'holidays.holidayDates', 'holidays.holidaysOf', 'holidays.nextHoliday', 'holidays.holidayYm', 'holidays.holidayInMonth',
      'holidays.shabbatDays', 'holidays.weekdayDays', 'holidays.holidaysInMonth', 'holidays.WEEKDAYS', 'holidays.SHABBAT_SPEND_DAY'],
    fromApp: 'computed from the Hebrew calendar, the tabular Islamic calendar and the Easter formulas (day-level, no table to refresh); holiday blocks re-date themselves each year',
    app: c => holidaysOf(c.doc.profile?.calendars || {}, c.now.getUTCFullYear()).map(d => `${d.name} ${d.start}`).join('; ') || null },
  // Run CC-1, items 21 and 22 (Nov 28 2026): the coaching fee math, for the coach's first call and the fee charts.
  { id: 'M8M', name: 'The coaching fee: what a first call found (fees above a low-cost line, bonuses, interest saved) added up next to the coach\'s one fee; and one portfolio over 30 years with one flat fee next to a yearly fee on the assets', inputs: 'game, for a coach only: the fee X-ray (mixCalc: the fees a year and the dollars invested), the two bonus moves of the Strategy Engine (stgRank), the debt plan with and without the extra a month (dbPlan), the fee the coach types on the sheet (kept in that browser only, never in a game and never sent; no price is in the code); the fee chart (charts/fee.html): a starting portfolio and an amount added, picked by a tap or a slide (example values), the rules coachYears, coachGrowth and coachAumRate',
    fns: ['coachfee.CO_RULES', 'coachfee.CO_SOURCES', 'coachfee.coFeesAbove', 'coachfee.coPaysForItself', 'coachfee.coFlatVsAum'],
    fromApp: 'a coach-only game sheet and a public page on example values, not on the rows of a household; a sum of parts that were found next to one fee, and a balance grown year by year with a fee taken each year; the second engine (tools/audit) works each case out again', app: () => null },
];

// js/math exports that are not an M formula of their own: how records become formula inputs, account details, and
// result plumbing. Each says why it has no row of its own.
export const SUPPORT = {
  // The chart tools (charts/*.html): pictures of a few taps, apart from the plan, so nothing of them is on the sheet.
  'charts.chGrow': 'chart tool: a start and a monthly amount, year by year (quick.qcGrow at the monthly rate), beside what was put in', 'charts.chWait': 'chart tool: two chGrow runs, one started later',
  'charts.chCards': 'chart tool: a card paid down month by month, held to ask.askPayoff by a test; and the balance when the payment does not cover the interest', 'charts.chFree': 'chart tool: months until the invested amount reaches a year of spending over the withdrawal rate',
  'charts.chFee': 'chart tool: ask.askFee at a return picked on the page', 'charts.chHours': 'chart tool: a price over what an hour really pays (held to solo.realWageOf by a test), and the same price invested', 'charts.chFlow': 'chart tool: take-home less each group of spending',
  'charts.chDeal': 'market game: a run of years in a row from data/history-returns.json', 'charts.chPlay': 'market game: the amount after each year, in or out', 'charts.chSpread': 'chart tool: all at once against equal parts a year, from every start year in history',

  'mostused.mostUsed': 'the six tools the tools page shows under Most used: counts of opens from the database, or the fixed list until there are enough (a page list, not a number of a plan)',
  // Run Not built, groups 1 to 5, Part 4 (M8W): the lists and lines of the frameworks; data, not formulas.
  'frameworks.FW_SWAN_MONTHS': 'M8W: swan months (a list or a line of the frameworks)', 'frameworks.FW_MOUSE': 'M8W: mouse (a list or a line of the frameworks)', 'frameworks.FW_TRUST': 'M8W: trust (a list or a line of the frameworks)', 'frameworks.FW_NEXT_STEP': 'M8W: next step (a list or a line of the frameworks)', 'frameworks.FW_BABY': 'M8W: baby (a list or a line of the frameworks)', 'frameworks.FW_BABY_RULES': 'M8W: baby rules (a list or a line of the frameworks)', 'frameworks.FW_BABY_SOURCE': 'M8W: baby source (a list or a line of the frameworks)', 'frameworks.FW_K25': 'M8W: k25 (a list or a line of the frameworks)', 'frameworks.FW_K25_SOURCE': 'M8W: k25 source (a list or a line of the frameworks)', 'frameworks.FW_WEALTH': 'M8W: wealth (a list or a line of the frameworks)', 'frameworks.FW_BUCKET_YEARS': 'M8W: bucket years (a list or a line of the frameworks)', 'frameworks.FW_BUCKET_KINDS': 'M8W: bucket kinds (a list or a line of the frameworks)', 'frameworks.FW_WEEK': 'M8W: week (a list or a line of the frameworks)', 'frameworks.FW_YMOYL': 'M8W: ymoyl (a list or a line of the frameworks)', 'frameworks.FW_MARKS': 'M8W: marks (a list or a line of the frameworks)', 'frameworks.FW_LOWER': 'M8W: lower (a list or a line of the frameworks)', 'frameworks.FW_RAISE_UPS': 'M8W: raise ups (a list or a line of the frameworks)', 'frameworks.FW_RAISE_IDEAS': 'M8W: raise ideas (a list or a line of the frameworks)', 'frameworks.FW_CUSHION_MONTHS': 'M8W: cushion months (a list or a line of the frameworks)', 'frameworks.FW_FOO_KIND': 'M8W: foo kind (a list or a line of the frameworks)', 'frameworks.FW_WINS': 'M8W: wins (a list or a line of the frameworks)', 'frameworks.FW_WIN_SAVES': 'M8W: win saves (a list or a line of the frameworks)',
  'frameworks-plan.FW_FILING': 'M8W: the filing statuses of zerotax.html', 'lifetime.GAIN_BANDS': 'the tops of the 0% and 15% bands for long-term gains (IRS Rev. Proc. 2025-32), read by M8W for 0% tax',
  // Compare the ways (Lifetime screen, and the game's Taking money out): the list and the words of the table, not numbers.
  'withdraw.WAY_COLUMNS': 'the columns of the Compare the ways table, and which way round each one sorts', 'withdraw.WAY_FILTERS': 'the quick picks over the table (never cuts, highest year one, highest odds)',
  'withdraw.WAY_CUSTOM_KINDS': 'the families a custom way can copy', 'withdraw.WAY_CUSTOM_DEFAULT': 'what the custom way starts as', 'withdraw.wayById': 'looks a way up by its id', 'withdraw.wayFamily': 'looks a family up by its id',
  'withdraw.waySort': 'sorts the table by one column', 'withdraw.wayFilter': 'applies a quick pick to the table', 'withdraw.wayPin': 'pins or unpins a row, three at most', 'withdraw.wayMeaning': 'the one line under the table, in words',
  'withdraw.wayMath': 'the math of one row, in words, for Show the math and the spreadsheet file',
  'withdraw.WAY_VPW': 'the growth rates and last age of the Bogleheads VPW table; the way is switched off until they are checked against the page (QUESTIONS.md), so nothing shows a number from them',
  'withdraw.WAY_CAPE': 'the base share and slope of the CAPE rule; on the assumptions list as WayCapeBase and WayCapeSlope', 'withdraw.WAY_CASH_REAL': 'what cash earns after inflation in the bucket ways; on the assumptions list as WayCashReal', 'withdraw.WAY_CUT_LINE': 'the share of the aim under which a year counts as a cut; on the assumptions list as WayCutLine',
  // The one quiz engine (Nov 25 2026; docs/QUIZ-ENGINE.md): tap scoring, not a dollar formula. Answers add points to named traits; nothing here reads a money number, and the results stay in the app (settings.start.lenses), so the workbook has no column for them.
  'quizcore.QZ_ELEMENTS': 'the five elements a quiz result can lean on', 'quizcore.QZ_LEVELS': 'the three levels in the words of a read: Early read, Close read, Confirmed by you',
  'quizcore.qzHolds': 'whether a condition (data, not code) holds for a set of answers', 'quizcore.qzAnswered': 'whether an answer is one of the question\'s own', 'quizcore.qzAsked': 'the questions a set of answers leads to',
  'quizcore.qzRule': 'the first rule of a quiz that the answers meet', 'quizcore.qzFlow': 'what is asked, what is open, the next question, and whether the answers settle it', 'quizcore.qzLast': 'the last answered question, for Back', 'quizcore.qzOpen': 'whether nothing is in front (no points, or a tie after an answer that claims nothing), so no type is named',
  'quizcore.qzOutside': 'scores from other sources of evidence, in one shape', 'quizcore.qzScore': 'the scoring: points by trait (or the average of statements), groups, ranking, ties and the top two',
  'quizcore.qzResult': 'the result of a quiz: its card key, the top two, the code of a code quiz, and the confidence level', 'quizcore.qzCard': 'the result card: a title, two or three lines, the light side, one next step',
  'quizcore.qzRoute': 'the skills, skill trees and readings a result routes to', 'quizcore.qzIds': 'every id a quiz can route to, for the test that each is real', 'quizcore.qzElements': 'a result shared out over the five elements by the skin\'s own mapping',
  'quizcore.qzFeed': 'what a result changes: the element stays, or the card asks keep or switch', 'quizcore.qzTaps': 'how many taps a quiz takes', 'quizcore.qzCheck': 'what is not right in a quiz definition, as plain lines',
  'quizcore.qzBars': 'a percent for each trait on its own: its points out of the most it could get on the path (a statement quiz: its average, 0 to 100)', 'quizcore.qzSpectrums': 'where a person sits on each preference spectrum of a skin, 0 to 100, from the percent of its trait',
  'quizcore.qzPaths': 'Quantum collapse\'s meter: the paths still possible, the product of the choices not yet made, and the share settled on a log scale',
  // The money sins read (Nov 25 2026, js/math/sins.js): tap points and evidence pieces scored by the one quiz engine, not a dollar formula. Nothing here works out money; the read stays in the app (settings.start.lenses.sins), private by default, so the workbook has no column for it.
  'sins.SN_RULES': 'the rules of the read: a half-life of 30 days, a label after about 30 days and two sources that agree, at most 3 check-ins a week, a $50 line to ask by default, a month for a defense, a retake each quarter of 91 days and a history of 12 takes (Eli, 2026-11-25; the rest SLAM\'s own, written in the file)',
  'sins.SN_CATS': 'the five categories a buy can have, the same as the game\'s spending', 'sins.SN_FIXED': 'the categories set by a contract, which never trip a check-in',
  'sins.SN_SOURCES': 'the names of the sources of evidence', 'sins.SN_TAGS': 'the seven one-tap check-in answers and the traits each points at (Eli, 2026-11-25)',
  'sins.SN_SIGNALS': 'each signal of the ledger and the app and the traits it points at', 'sins.snDays': 'whole days between two dates', 'sins.snAddDays': 'a date plus days',
  'sins.snDayWords': 'a date as words (Nov 3)', 'sins.snAgo': 'how long ago, in words', 'sins.snFade': 'how much a piece still counts: half after one half-life',
  'sins.snQuizWeight': 'the quiz as a starting guess that shares out as other evidence comes in', 'sins.snWeigh': 'each piece with its weight today', 'sins.snOutside': 'the faded points of each source, the outside scores of the engine',
  'sins.snQuizEvidence': 'the quiz taps as pieces of evidence', 'sins.snLedgerEvidence': 'the spending patterns a ledger supports: after payday, after a stressed tap, how often, over the plan',
  'sins.snTag': 'one check-in answer', 'sins.snCheckinEvidence': 'the check-ins as pieces of evidence', 'sins.snWeekCount': 'check-ins and skips of the last seven days',
  'sins.snCheckinDue': 'whether to ask "what was this?" about one buy (over the line or a pattern tripped, 3 a week at most)', 'sins.snCheckinAdd': 'keeps one check-in tap with its time', 'sins.snCheckinSkip': 'keeps one skip',
  'sins.snAppEvidence': 'reactions to the app and inaction as pieces of evidence', 'sins.snPush': 'keeps one push-back (Is this really it?)', 'sins.snPushEvidence': 'the push-backs as pieces of evidence',
  'sins.snJudgeLog': 'the record of the push-backs, for the judge that keeps a record', 'sins.snPattern': 'the points of one pattern between two dates',
  'sins.snFixStart': 'starts a month of one defense', 'sins.snFixCheck': 'the month of a defense: days left, the pattern before and during', 'sins.snFixEnd': 'ends the month and keeps its result',
  'sins.snFixEvidence': 'the result of a defense as evidence', 'sins.snEvidence': 'every piece of evidence of the four sources', 'sins.snWhy': 'the three strongest pieces, in plain words (Why we think this)',
  'sins.snFixPick': 'the defense for the month, or the next likely read when a pattern held', 'sins.snRead': 'the read: the top two of each family, the level, why, the defense, what is still gathered',
  'sins.snTopTwo': 'the top two of one family', 'sins.snGathering': 'what is still being gathered, in plain lines', 'sins.snShared': 'what of the read may leave the device (nothing unless turned on)',
  // Money sins, Part 2 (Nov 25 2026): words put together, never a money number (the read stays in the app).
  'sins.snArchetype': 'the archetype of a pull and a way of refusing change, from two parts', 'sins.snArchetypes': 'all 84 archetypes', 'sins.snVirtue': 'the virtue that answers a trait, or an add-on\'s name for it',
  'sins.snCard': 'the result card: the two tops, the light sides, the virtues, the archetype and the move of the month', 'sins.snShareCard': 'the share card, with no number', 'sins.SN_MOMENTS': 'the moments the app frames for a type: Home, a crash day, a hard month',
  'sins.snFrame': 'the one framing line for a type and a moment (no line with no read or an Early read)', 'sins.snCoupleOk': 'whether both people turned on sharing their read', 'sins.snCouple': 'how two reads collide',
  'sins.snDate': 'the money date script for a pair', 'sins.snMatePart': 'the two names of a read a partner may see', 'sins.snHistEntry': 'one take in the history of reads', 'sins.snHistAdd': 'keeps one take in the history',
  'sins.snRetake': 'a retake that keeps the old take and the rest of the read', 'sins.snRetakeDue': 'whether a quarter has passed since the last take', 'sins.snRetakeSkip': 'not this quarter',
  'sins.snGrowth': 'the sin weakening and the virtue growing over the takes', 'sins.snGradStory': 'the read\'s part of the graduation story',
  'sins.snRingWords': 'the Rings theme words, with an add-on voice over them', 'sins.snRuler': 'the ruler of one sin ring, its roast and its ward', 'sins.snRulers': 'all seven rulers', 'sins.snClimb': 'the rings climbed: a retake with the first pull quieter, or a ward month with the pattern dropping', 'sins.snRings': 'the seven rings in the person own order, the ring they are on and the steps climbed', 'sins.snBoss': 'the boss of the boss fights in the Rings theme: the ruler of the main pull and its hold',
  'metrics.debtRerunOf':'the one debt plan run again with more a month (M34 with an extra payment), for Home\'s what-ifs and Recalculating',
  // Recalculating (Nov 25 2026): the route, the triage, the refill, the safe-to-fail line and the opt-in audit. Each compares or re-orders numbers the plan already has (the debt-free month is M34, months to FI is M53), and the audit's events stay in the app (settings.recalc), so the workbook has no column for them.
  'recalc.rcYm': 'a date as a month (YYYY-MM)', 'recalc.rcAddMonths': 'a month plus a count of months', 'recalc.rcMonthsBetween': 'whole months from one month to another', 'recalc.rcMonthName': 'a month as words (Mar 2029)', 'recalc.rcSpan': 'a count of months as words (1 year and 2 months)',
  'recalc.rcRoute': 'the date the kept plan said next to the date today\'s numbers give, and the months between them', 'recalc.rcHoldExtra': 'the smallest extra a month that brings the old date back, by running the one debt plan again',
  'recalc.rcWords': 'the words of the Recalculating card (old date, new date, the next turn)', 'recalc.RC_ORDER': 'the order to pay in when bills are more than income (Eli, 2026-11-25)', 'recalc.rcClassOf': 'a Budget category to its place in that order',
  'recalc.RC_MUST': 'the must-pay tier of that order: housing, utilities, food, health insurance and medicine, childcare (Eli, 2026-11-25)', 'recalc.RC_SCRIPTS_REVIEWED': 'the one switch that keeps the phone scripts off every screen until Eli has reviewed them', 'recalc.rcScriptsFor': 'the scripts for the groups that come up short, or nothing while the switch is off',
  'recalc.rcTriage': 'income paid down the order, bill by bill, with what is left unpaid', 'recalc.RC_SCRIPTS': 'what to say on the phone to each kind of creditor', 'recalc.rcScript': 'one script with the amounts filled in',
  'homebuy.HB_RULES': 'the rules of home buying and renting (PMI until the loan is 80% of the price, the 5% rule, maintenance 1 to 2%, rent growth 3 to 4%); on the assumptions list as HomePmiUntil, HomeFivePct, HomeMaintLow, HomeMaintHigh, HomeRentGrowthLow, HomeRentGrowthHigh', 'homebuy.HB_SOURCE': 'where those rules come from', 'homebuy.HB_OPTS': 'the amounts to tap, the same in the web app and the game', 'homebuy.HB_LINES': 'the cost lines of owning and renting, and which have no typical number',
  'career.CR_VEST': 'the vesting schedules to tap (right away, a 3-year cliff, a 6-year graded schedule, the plan\'s own percent); on the assumptions list as CareerVestCliff and CareerVestGraded', 'career.CR_VEST_SOURCE': 'where the schedules come from (the IRS)', 'career.CR_RULES': 'the days in a month, to say a change of the FI date in days (CareerDaysPerMonth)',
  'career.CR_PRESETS': 'the presets: the shape of each path (how long, whether you keep working), samples, not real-world figures', 'career.CR_SAMPLE': 'the words that say a preset is a sample', 'career.CR_OPTS': 'the amounts to tap, the same in the web app and the game', 'career.CR_SOURCES': 'where the numbers are from, for Guess, Close or Exact',
  'trip.TP_RULES': 'the amounts of two stages of the journey (the first $1k, $100k) and the days in a month; on the assumptions list as TripFirstK and TripK100', 'trip.TP_RULES_SOURCE': 'where the stages come from (Eli)', 'trip.TP_LINES': 'the lines of a trip',
  'trip.TP_FX_CAN': 'the lines a card can be charged in another currency', 'trip.TP_FX_START': 'the lines that start ticked for the card fee', 'trip.TP_OPTS': 'the amounts to tap, the same in the web app and the game; taps, not prices', 'trip.TP_TAPS_NOTE': 'the words that say the taps are not prices',
  'trip.TP_CURRENCIES': 'the currencies a trip can be in (one for everyone)', 'trip.TP_SOURCES': 'where the numbers come from, for Guess, Close or Exact', 'trip.TP_STAGES': 'the six stages of the FIRE journey, each with what it is read on',
  'homebuy.HB_ASSUME': 'what the comparison assumes about the years ahead, each the person\'s own pick', 'homebuy.HB_SOURCES': 'where the numbers come from, for Guess, Close or Exact',
  'recalc.rcCoast': 'back under the Coast number: how far under, and the month what goes in closes the gap (the Coast number M54 rises each month at the same return)', 'recalc.rcCoastWords': 'the words of that quiet card (Below Coast by $X. New Coast date)',
  'recalc.rcRefill': 'the emergency fund gap divided by what goes back in a month, and the month it is whole', 'recalc.rcSafeLine': 'a fun line: what is left of its cap, and that the plan counts the cap either way',
  'recalc.rcMonthState': 'whether anything needs attention this month, and whether it is a hard month', 'recalc.rcAudit': 'the opt-in audit: each past event\'s cost then, grown at the plan\'s return, as days of saving and hours of work, with repeats', 'recalc.RC_KINDS': 'the kinds of money event the audit offers by tap',
  // The game's play math (run Not built, groups 1 to 5, Part 10b, Nov 26 2026): js/math/play.js, copied to game/core/play.js. Each works on taps of the moment (a surprise cost, the terms of a bank offer, the order of five groups); none is a stored field, so the workbook has no column for them.
  'play.PL_FICO': 'the five groups of a FICO Score and their shares (35/30/15/10/10), from myFICO, read 2026-11-26', 'play.plFicoRound': 'round 1 of the credit score game: the places whose group has the share that place holds, and the weight placed right',
  'play.PL_MOVES': 'the everyday moves of round 2 and the group each touches most', 'play.plMoveRound': 'round 2: the moves tapped to the group they touch most',
  'play.plBonus': 'a bank bonus kept: bonus - bonus x tax - (the deposit grown at the HYSA rate - at the bonus account rate, qcGrow) x (1 - tax) - fees', 'play.PL_HUNT_GOAL': 'the first $1,000 of the bonus hunt',
  'play.PL_HUNT_STATES': 'a bonus is planned, open or paid', 'play.plHunt': 'the hunt: kept = the paid bonuses, lined up = the rest, left = $1,000 - kept',
  'play.plChallenge': 'the daily challenge: a cost met from the cushion, on a card in 3 equal payments at its rate, or half and half; the cushion left in months of spending', 'play.plChallengeCost': 'a challenge\'s size: spending a month / 30 x its days, to the nearest $10',
  'play.plNextMonthly': 'the next date on a day of the month (the monthly group money date)',
  // Ratios on Key numbers (run Not built, groups 1 to 5, Part 9, Nov 26 2026): one function for each ratio, for both apps (js/math/ratios.js, copied to game/core/ratios.js). Each divides or subtracts numbers the plan already has (M40 net worth, cash, the debts, take-home, the flow's fixed and variable, M43, the match, the ledger, the Confidence rating, the scorecard); the screen choices stay in the app, so the workbook has no column for them. The second engine (tools/audit) works each out again.
  'ratios.raLevel': 'Guess, Close or Exact: the lowest level of the inputs', 'ratios.RA_LEVELS': 'the three levels, lowest first', 'ratios.RA_GROUPS': 'the seven groups of Ratios',
  'ratios.RA_LINES': 'each ratio\'s group, name, formula in words, plain sentence, and a rule of thumb with its source and date where a widely used one exists (credit mix: myFICO; LTV: CFPB)', 'ratios.RA_LATER': 'the ratios on the list whose inputs neither app has yet (tax drag)',
  'ratios.RA_REVOLVING': 'the debt types that revolve', 'ratios.raIsRevolving': 'whether a debt type revolves (cards, lines of credit)', 'ratios.raIsShort': 'whether a debt type is short-term (cards, buy now pay later, payday, medical, personal, family)',
  'ratios.RA_VOL_MONTHS': 'spending volatility: at least 3 months, Close from 6, Exact at 12 (the last 12 months count)', 'ratios.RA_CONF_NEAR': 'a confidence rating within 20 points of the numbers\' share reads as close', 'ratios.RA_CONF_WORDS': 'the kind sentence of each confidence read',
  'ratios.raCurrent': 'current ratio: cash / short-term debt', 'ratios.raHealth': 'healthcare reserve: (cash + HSA) / the health plan\'s out-of-pocket max', 'ratios.raSelfInsure': 'self-insurance threshold: cash - the emergency fund target (M43)',
  'ratios.raSolvency': 'solvency: net worth / everything owned', 'ratios.raRevolving': 'revolving balances / all debt', 'ratios.raCreditMix': 'credit mix: the kinds carried of revolving, installment and mortgage', 'ratios.raInterestPrincipal': 'this month\'s interest (balance x APR / 12) / the part of the payments that pays the balance down',
  'ratios.raHomeEquity': 'home equity: home value - mortgage, and its share of net worth', 'ratios.raLtv': 'loan to value: mortgage / home value', 'ratios.raPriceIncome': 'price to income: home value / pay before taxes a year', 'ratios.raRealEstate': 'real estate concentration: property / everything owned',
  'ratios.raDiscretionary': 'discretionary income: take-home - fixed spending, a month', 'ratios.raFixedShare': 'fixed spending / all spending', 'ratios.raVolatility': 'spending volatility: the standard deviation of the months logged / their average',
  'ratios.raSsReplace': 'Social Security replacement: the Social Security estimate a year / pay before taxes a year (run 1 Part 14)', 'ratios.raSideShare': 'side income / everything coming in', 'ratios.raTotalComp': '(base + bonus + the match) / base, a year', 'ratios.raRealWage': 'real wage growth: (1 + pay growth) / (1 + price growth) - 1', 'ratios.raReplacement': 'income replacement: spending after work a year / pay before taxes a year',
  'ratios.raInvestNw': 'invested / net worth', 'ratios.raNwIncome': 'net worth / pay before taxes a year', 'ratios.raHumanCapital': 'the pay before taxes until the stop age at the real return (an annuity) / (cash + invested)', 'ratios.raTaxShelter': 'tax efficiency: invested in tax-advantaged accounts / all invested',
  'ratios.raLongevity': 'longevity cover: (invested / spending after work a year) / (plan-to age - stop age)', 'ratios.raWindfall': 'windfall allocation: (cushion + debt + invested) / (the windfall - tax on it)', 'ratios.raConfidence': 'financial confidence: the person\'s own rating next to the share of key numbers in a good place, and which side is ahead',
  // BL.4 (Dec 27 2026, js/math/goalfund.js): which purpose tags fund which goal. The share and the monthly amount are the purpose tag engine's (M numbers of portfolio.tagsOf); this adds up the tags of a goal's name.
  'goalfund.gfFunding': 'each goal on Plan with the purpose tags of its name: dollars saved (the tags added up), the price (the goal\'s, else the tags\'), the funded share and the monthly amount still needed (portfolio.tagsOf), and the tags with no goal of their name',
  // BL.6 (Dec 27 2026, js/math/vesting.js): the same vesting rule as career.crVested (the schedules in CR_VEST), read from the dollars not yet vested and the month it is all yours.
  'vesting.vsPlan': 'the unvested amount by date: a cliff gives it all in the fully vested month, a graded schedule in equal steps a year apart ending there; each step with the month, the dollars that become yours and what is still unvested after', 'vesting.vsAt': 'the unvested dollars in a given month: the steps of vsPlan still to come',
  // BL.10 (Dec 27 2026, js/math/couplestage.js): the four stages of a couple lined up on engines that exist: the federal tax single + single against joint (the taxOf handed to estate.esCompare on married.html) and the share-of-pay split of ask.askCombine.
  'couplestage.CS_STAGES': 'the four stages: now, engaged, married, a house', 'couplestage.CS_SPLITS': 'the three splits: one pot, half each, by share of pay', 'couplestage.csStages': 'each stage: the bills shared in a month (plus the wedding over its months; the house payment in place of rent), the health cover, each one\'s part by the split, and the federal income tax of two single filers against one joint return',
  // Lenses (SLAM-APP-ALL-1, sitting 3, Dec 27 2026; js/math/lenses.js): other ways to look at numbers the plan already has (each Budget line's month M21). The taps stay in the app (settings.lenses), so the workbook has no column for them.
  'lenses.LN_PYRAMID': 'the five levels of the Life Pyramid, the base first: basics, safety, belonging, growth, purpose (the Money Pyramid quiz\'s words)', 'lenses.LN_PYRAMID_WORDS': 'one line of plain words for each level',
  'lenses.LN_PYRAMID_START': 'SLAM\'s own starting guess of the level a Budget category or group sits on, until the person taps', 'lenses.lnPyramidStart': 'the starting level of one category: its own, else its group\'s, else none',
  'lenses.lnPyramid': 'the Life Pyramid: a month of spending on each level and its share of the spending placed, the share on the basics, the month above safety, what is not placed yet',
  'lenses.LN_COMMUTE': 'the drive to work: 48 weeks of driving a year (SLAM\'s own guess, to be checked against the Bureau of Labor Statistics\' paid leave figures) and an 8-hour work day', 'lenses.lnCommute': 'the drive to work in a year: one-way trips, hours at the wheel, the miles at the IRS mileage rate (reference data, mileage.rate), the hours of work that pays for, and what one mile closer is worth (commute.html)',
  'lenses.lnPocket': 'one thing you own by cash: what it brings in a month less its loan payment and other costs, a year of that, what a net worth statement counts (value less owed), and a year of its cash over what you own of it (pocket.html)', 'lenses.LN_QUADRANT': 'the four ways to earn, with the book\'s letters: E a job, S self-employed, B a business that runs without you, I investments', 'lenses.lnQuadrant': 'a month of income by quadrant: each share, the part that comes in without your hours (B + I), and the share of a month of spending it covers (quadrant.html)',
  'lenses.LN_STAGE': 'the stock share that goes with each stage: all stocks while building, about three quarters once living on it (SLAM\'s own reading of JL Collins, "The Simple Path to Wealth", to be checked against the book)', 'lenses.lnStage': 'the stage by which way the money moves (adding less taking, a month), the stock share for it, the gap to the share held today and the dollars that gap is, and the share of the pile taken out in a year',
  'lenses.LN_DREAM': 'dreamlining: a 1.3 cushion on monthly costs, a 30-day month, a 6 or 12 month timeline (as SLAM recalls the worksheet in Tim Ferriss, "The 4-Hour Workweek"; to be checked against the book)', 'lenses.lnDreamline': 'each dream\'s cost over the timeline, plus what the dreams add to a month, plus spending times the cushion: the target monthly income, a day of it, and the gap to take-home',
  'lenses.LN_VALUE': 'the four taps of the value equation and which side each is on', 'lenses.lnValue': '(want x sure) / (wait x work) on four 1 to 5 taps, and the one tap, one step, that raises it most (Alex Hormozi, "$100M Offers")',
  'lenses.lnPopup': 'a small test of a side business: sales less costs, over the hours it took, next to an hour of the main work, and the sales the same hours would need to match it',
  'lenses.LN_ALGEBRA': 'the four parts of the sum, in order', 'lenses.lnAlgebra': 'focus + (stoicism x time x diversification) on four 1 to 5 taps, and the one step up that adds most (Scott Galloway, "The Algebra of Wealth")',
  'lenses.LN_REGRET': 'none 0, some 1, a lot 2: the same three words as the regret view of enough.js', 'lenses.lnRegret': 'a decision by the regret each way, looking back from 80: which is bigger, and by how much',
  'lenses.lnPriceFi': 'the price tag in FI days: the plan\'s own FI date (M53 through fiMoveOf, M9Z) with the price paid today out of what is invested, or put back in when looking back',
  // Lifestyle creep and enough (run Not built, groups 1 to 5, Part 3, Nov 25 2026): one engine for both apps (js/math/enough.js, copied to game/core/enough.js) and for run 1 Part 8. Each compares or scales numbers the plan already has (the Budget's Actuals by month, the FI number M50, the FI date M53); the choices stay in the app (settings.enough), so the workbook has no column for them.
  'enough.EN_RULES': 'the rules: a year counts from 3 months, Guess under 6 months, Close from 6, Exact at 12, a mutant is at least $10 a month past inflation, the 80% of the Pareto, at least 3 lines', 'enough.EN_SOURCES': 'where the ideas come from (Housel, the Pareto principle, the ledger)',
  'enough.EN_ENOUGH': 'the taps of Enough is: 80%, 90%, 100%, 110%, 120% of the spending the plan uses', 'enough.EN_ROOM': 'the taps of Room for error: 10%, 20%, 30%', 'enough.EN_INCOME_GUESS': 'the taps of the income growth guess: no raise, 2%, 3%, 5%, 10%',
  'enough.enYm': 'a date as a month (YYYY-MM)', 'enough.enYears': 'each calendar year of the ledger: months with spending, spending and income, each category, and the monthly averages', 'enough.enLevel': 'Guess, Close or Exact from the months in the shorter year',
  'enough.enCreep': 'lifestyle creep: the last two years side by side, spending growth next to income growth, each category, the lines that grew faster than inflation, the alert, the gap a month and the one next turn', 'enough.enCreepWords': 'the words of the quiet Recalculating card (what grew, the next turn)',
  'enough.enStepCreep': 'spending up 5% or more and faster than take-home between two looks (the game\'s sessions)', 'enough.enEnough': 'the enough number (the FI number x the life called enough), the room for error on top, the share you have and what is left',
  'enough.enPareto': 'the few biggest lines that together make 80% of the spending', 'enough.enRough': 'a range in place of an exact amount, by the leading digit, for the Rough numbers switch',
  // Joy and enough (run Finish everything partly built, Part 8, Nov 26 2026): the same engine. Each reads the person's own taps (the joy of a line, where a category sits on the curve, the rich-life list) next to numbers the plan already has (each line's month M21, the hourly wage, the FI date M53 through fiMoveOf); the taps stay in the app (line joyRate, settings.enough.curve, settings.richLife).
  'enough.EN_JOY': 'the joy taps, 1 to 5', 'enough.EN_CURVE': 'the four steps of the fulfillment curve: survival, comforts, luxuries, past enough', 'enough.EN_REGRET': 'the regret taps: a lot, a little, not really', 'enough.EN_KIND': 'an experience or a thing',
  'enough.enJoyOk': 'a joy tap is a whole number from 1 to 5', 'enough.enJoy': 'joy per dollar: each line\'s share of the joy, joy per $100, the hours of work it costs and its joy per hour, the joy of an average dollar, the share on what is loved',
  'enough.enCurve': 'the fulfillment curve: the spending on each step, the Enough meter (survival, comforts and luxuries / all placed), the spending past enough and the share of today\'s life the curve calls enough',
  'enough.enRich': 'the rich-life list: joy per $100 of a price, the memory dividends of an experience (its joy x the years to the plan-to age), the same 10 years later, the days a price adds to the FI date, the regret view',
  // Benefits and health (run Finish everything partly built, Part 10, Nov 26 2026): one engine for both apps (js/math/benefitsplan.js, copied to game/core/benefitsplan.js). The health chain (bpCoverage) is M9B's own (cliff.js calls it). The rest are what-ifs on the person's own taps kept on About you (profile.benefits.plan and .plans, one field with no sheet column) or in the game (c.x.ben); the limits are ref.benefits (Assumptions tab) and the employer rows data/library/employers.json.
  'benefitsplan.bpHsa': 'the HSA as a retirement account: what goes in up to the limit (less the employer\'s part) x the tax rate, plus the employer\'s dollars; invested, the future value of the yearly money at the real return; the receipts kept a year x the years', 'benefitsplan.bpDcfsa': 'the dependent care FSA: the care up to the limit x the tax rate, for the years until the youngest child turns 13, and the total',
  'benefitsplan.bpEspp': 'the ESPP sold at purchase: what goes in (at most the $25,000 of stock x (1 - the discount)) / (1 - the discount) buys the stock; the gain after the tax on pay', 'benefitsplan.bpCommuter': 'commuter: transit or parking a month up to the limit x 12 x the tax rate (the commuter nudge of About you reads it too)',
  'benefitsplan.BP_KINDS': 'the four benefits of the optimizer', 'benefitsplan.bpSum': 'the dollars a year of the parts that are worked out, added up', 'benefitsplan.bpOptimize': 'the four together: each one\'s dollars a year and the sum of the ready ones',
  'benefitsplan.BP_ON': 'the words of each step of the health chain', 'benefitsplan.bpLines': 'each health line in dollars a year for the household\'s size (M9B\'s multiples x the poverty guideline)', 'benefitsplan.bpEligible': 'the coverage the household may qualify for at its income, the lines and the distance to the next one (M9B\'s chain)',
  'benefitsplan.bpPlans': 'two or three health plans side by side: premiums a year less the credit (marketplace plans only, never past the premium), and a light (premiums), typical (plus the deductible) and heavy (plus the out-of-pocket max) year', 'benefitsplan.bpEmployers': 'the employer library as a list', 'benefitsplan.bpEmployer': 'one employer\'s row as the fields it fills, the ones left empty, the pay to put in for the whole match and the match as a share of pay',
  'benefitsplan.bpHealthCliff': 'what a raise costs in health coverage alone (M9B\'s chain at the income now and with the raise) and the smallest raise past which more pay leaves more',
  'enough.enSubs': 'every subscription as days added to the FI date: the days of all of them together, shared out by each one\'s month, and the hours of work a year', 'enough.enDays': 'months to days (x 30.4375), for the game\'s free date',
  // The Job of Existing (run JOE-1, Nov 25 2026): the six unpaid jobs, the admin hours and the four exits. Game only for now: the answers and the exits are in the game's profile (c.x.jobmins, c.x.jobs), and the game's own spreadsheet (jobBook in game/features/jobs.js) has the rows with their formulas, so the web app's workbook has no column for them.
  'jobs.JOB_IDS': 'the six unpaid jobs: CFO, Accountant, Financial Planner, Insurance Coordinator, Health Care Admin, Deals Manager', 'jobs.JOB_PRESETS': 'the taps of "About how long a month?": 0, 15 min, 1 hr, 3 hrs, 5+ hrs', 'jobs.JOB_DEFAULT': 'the minutes a month of each job until the person taps their own (a Guess; SLAM\'s own guess, QUESTIONS.md)',
  'jobs.JOB_EXITS': 'the four ways a task leaves the plate: Do it, Automate it, Hand it off, Drop it', 'jobs.JOB_OFF': 'the three exits that take a task off the plate', 'jobs.JOB_SIGNALS': 'which answers count for each job, with the plain reason',
  'jobs.jobRoles': 'the six jobs, the biggest first: 1 plus each answer that counts', 'jobs.jobTop': 'the first three of those', 'jobs.jobState': 'Guess, Close or Exact from the sureness of the answers', 'jobs.jobAdmin': 'the minutes a month of each job and the total, hours a month running your money',
  'jobs.jobTaskMonthly': 'a task\'s minutes a month: minutes each time x times a year / 12', 'jobs.jobSaveWords': 'the words saves you ~X min/month', 'jobs.jobTaskMath': 'the lines of Show the math of one task', 'jobs.jobIsOff': 'whether an exit takes a task off the plate',
  'jobs.jobLiving': 'Running it and Living it: the minutes given back by the tasks off the plate, at most each job\'s own time, and the percent better (at least 1 once a minute is back)', 'jobs.jobHoursWords': 'minutes as words (45 min, 1.5 hrs)', 'jobs.jobBetterWords': 'the line under the two bars, in 1% better words',
  // Features 4 and 5 of run JOE-1: a goal wired to an account (g.wire in the game) and the dates of the health and insurance quests (c.x.care). Game only: the game's spreadsheet has their rows (wireBook, careBook); the amount a month itself is goalExtraFor of the game's Time-Money dial.
  'jobs.JOB_WIRE_DAYS': 'the days a wired goal\'s money can move: each payday (the default), the 1st, the 15th, the 1st and 15th', 'jobs.jobWireTimes': 'the deposits a year of a day choice (a varied payday counts as 12)',
  'jobs.jobWirePer': 'each deposit: the amount a month x 12 / the deposits a year, rounded up to a dollar', 'jobs.jobAddMonths': 'an ISO date n months later, the end of a month moved to its last day',
  'jobs.jobCheckNext': 'the quarterly check-in: 3 months after the last one, and whether it is due', 'jobs.jobDateNext': 'a date the person tapped (MM-DD): the next one, the days to go, whether its reminder shows',
  // Feature 6 of run JOE-1: the household role map (c.x.roleMap in the game). Game only: the game's spreadsheet has its rows (rmBook in game/features/rolemap.js), and the labor method of Sharing costs fairly (game/features/fair.js) adds the hours.
  'jobs.jobHourValue': 'the value of an hour of admin work: the time price for chores, else the pay per hour of the time ledger, else none', 'jobs.jobCarry': 'who carries what: each job\'s time left split equally between its holders, each task handed to a person added to that person, the minutes and the value (hours x the rate) of each person and of the household',
  // Aliyah Math (aliyah.html, Run 8): a standalone comparison on data/sources/israel-2026.json; nothing of it is stored in the plan, so the workbook has no column for it.
  'aliyah.ils': 'a shekel amount as words (aliyah.html)', 'aliyah.ALIYAH_SCENARIOS': 'the five ways to earn in Israel the page offers', 'aliyah.ALIYAH_LINES': 'the expense groups, Food, Accommodation, Transportation first',
  'aliyah.aliyahGuesses': 'the faded US starting costs, added up from spendingPresets by group', 'aliyah.aliyahStart': 'what aliyah.html opens with, every one a Guess', 'aliyah.olimPointsOf': 'a new immigrant\'s extra credit points averaged over one year in Israel',
  'aliyah.ilIncomeTaxOf': 'Israeli income tax on a year of earned income: bands, the 0% ceiling, credit points, the extra tax', 'aliyah.ilNationalInsuranceOf': 'National Insurance and health tax at the salaried rates',
  'aliyah.ilUsPaidInsuranceOf': 'health tax, and after five years National Insurance, on income US Social Security is paid on', 'aliyah.usTaxAbroadOf': 'what the US still takes from a citizen living in Israel: the exclusion, then Social Security and self-employment tax',
  'aliyah.aliyahLongRun': 'the two piles by age, staying and moving, invested at the plan\'s return', 'aliyah.aliyahYears': 'taxes and what is left in each of the first six years in Israel',
  'aliyah.aliyahEstimates': 'the rough number the page fills in when a person taps I don\'t know',
  'aliyah.aliyahGoals': 'the numbers behind the goals a person taps, both countries',
  'aliyah.aliyahLookUps': 'what to look up, each with the dollars it could move the answer', 'shekel.shekelOf': 'the newest shekel rate with its one-year and ten-year averages',
  'aliyah.aliyahOf': 'US vs Israel: one month in both, row by row in D.A.I.T.E. order, with what is not priced',
  'cardplan.unlocksTransfers': 'whether a held card allows point transfers (data/library/card-offers.json)', 'cardplan.offerValue': 'dollars a welcome offer is worth, from the dated offers layer; not a sheet number yet (no screen stores it)',
  'cardplan.slotsLeft': 'issuer slots left under the 5/24 rule in card-offers.json', 'cardplan.monthsToEarn': 'months of usual card spending to earn an offer', 'cardplan.firstYearNet': 'offer value less the first-year fee after credits used',
  'cardplan.cardFit': 'fits, maybe or later for one card, with plain reasons', 'cardplan.nextMoves': 'the moves open from here, two steps deep', 'cardplan.pathNet': 'what a sequence of cards is worth together',
  'cardplan.monthWords': 'a month count as words (Mar 2027)', 'cardplan.slotsFromDates': 'exact slots from the months cards were opened, and when the next frees', 'cardplan.cardDates': 'offer deadlines, fee dates and slots coming back, soonest first',
  'cardplan.yearCheck': 'whether a card gave back its fee this year, with a way out when it did not', 'cardplan.bestSetups': 'the best 1, 2 and 3 card setups against a plain card (M9C rewards per category)',
  'cardplan.opensAndUses': 'short labels for what a card opens and uses, from the library card and its offer',
  'cardplan.isProgram': 'whether an offer pays in an airline or hotel program\'s own points',
  'cardplan.scoreBand': 'a credit score as a band, from the bands in card-offers.json', 'cardplan.cardPlan': 'the card plan from its inputs: slots, moves and the one sentence every screen shows (read from the plan by js/cardplan.js)',
  'cardplan.cardSteps': 'the six steps that sharpen the card plan, with the one that is next',
  'cardplan.offerLive': 'whether an offer with an end date is still on', 'cardplan.whyNot': 'one plain reason for each card that is not among the moves', 'cardplan.visitChanges': 'what changed in the card plan since the last visit',
  'cardplan.cardsShare': 'how much of the best cards\' yearly rewards the held cards already give', 'cardplan.offerToward': 'an offer\'s dollars against the first cushion, the Roth IRA limit and time invested',
  'cardplan.cardSpend': 'the Budget lines a card can take, a month (rent, loan payments and transfers stay out unless a line is paid with a card; the list is notOnCard in card-offers.json)',
  'cardplan.shiftToEarn': 'how much of that spending has to move onto a new card each month to earn its welcome offer inside the window; a sentence on cards.html, no screen stores it',
  'cardplan.carryCost': 'what is on each card and a year of interest on a carried balance (balance x its rate, the typical card rate when none is entered) against the biggest welcome offer; a sentence on cards.html',
  'cardplan.costAsFiNumber': 'a yearly cost divided by the withdrawal rate', 'cardplan.investedLater': 'a sum left invested at the real return',
  'result.ok': 'wraps a number with its plain-words math', 'result.needs': 'says what a number still needs', 'result.isBlank': 'a blank check',
  'result.missing': 'lists blank inputs', 'result.joinWords': 'joins words for Needs ...', 'result.fmt': 'number formats for the math text',
  'metrics.inputsOf': 'reads the records into formula inputs (the Inputs tabs)', 'metrics.metrics': 'runs every formula for the screens (the Math tab)',
  'metrics.placeOf': 'NY and NYC from the Profile (Profile tab: State, Live in New York City)', 'metrics.ageOf': 'age from birth year (Profile tab: Age worked out)',
  'metrics.keyNumbers': 'the numbers a snapshot keeps', 'metrics.debtHeroOf': 'the debt-free card on Home, from the one debt plan (M34)', 'metrics.firstDebt': 'the first debt of a type, for the demo check',
  'linked.autoId': 'ids for lines From Debt', 'linked.isAuto': 'spots a line From Debt', 'linked.debtLines': 'each debt payment as a Budget line (Debt tab: Budget line From Debt)',
  'linked.paidFromOf': 'paycheck or Budget for a premium', 'linked.premiumSources': 'premiums as spending', 'linked.duplicates': 'counts a line and its debt or premium once (In the math: Counted once)',
  'linked.afterTaxContributions': 'savings put in after tax',
  'spending.coveredShare': 'how much of a line someone else covers, until its takeover month (part of M21)',
  'spending.DRAFTT_NAME': 'what each DRAFTT letter is called on screen (T reads Health and self-care)', 'spending.drafttName': 'a DRAFTT letter\'s name on screen',
  'match.appAnswers': 'the demo check', 'match.compare': 'the demo check',
  'simple.payYourselfFirst': 'Pay yourself first, a line above the income statement (Statements tab)',
  'portfolio.ASSET_CLASSES': 'inside one account: asset classes', 'portfolio.DRIFT_POINTS': 'inside one account: allocation drift',
  'portfolio.CONCENTRATION': 'inside one account: one big holding', 'portfolio.STALE_DAYS': 'inside one account: an old balance',
  'portfolio.holdingValue': 'inside one account: holdings', 'portfolio.allocationOf': 'inside one account: allocation', 'portfolio.driftOf': 'inside one account: allocation drift',
  'portfolio.holdingsOf': 'inside one account: holdings', 'portfolio.monthsUntil': 'months to a date', 'portfolio.tagsOf': 'inside one account: purpose tags',
  'portfolio.growthOf': 'inside one account: growth', 'portfolio.taxTreatment': 'inside one account: tax treatment', 'portfolio.accessRule': 'inside one account: when the money can be used',
  'portfolio.feesOf': 'inside one account: fees', 'portfolio.staleOf': 'inside one account: an old balance', 'portfolio.uninvestedOf': 'inside one account: cash not invested',
  'portfolio.netWorthCheck': 'inside one account: share of net worth', 'portfolio.paychecksPerYear': 'paychecks a year (Assumptions: Per table)',
  'portfolio.yearlyContribution': 'inside one account: a year in', 'portfolio.contributionFromMonthly': 'inside one account: a month in',
  'portfolio.matchFromTiers': 'the match from its tiers (M15)', 'portfolio.contributionSplit': 'inside one account: pretax and Roth',
  'portfolio.asksTaxType': 'which account types are asked Pretax or Roth (batch 7, item 5)', 'portfolio.taxTypeFor': 'the tax type an account name already answers (Roth IRA, Traditional IRA)',
  'portfolio.vestedOf': 'inside one account: vested', 'portfolio.hsaFeeCompare': 'inside one account: HSA fees', 'portfolio.link401k': 'Income and the 401(k) fill each other (Income tab: 401(k) % used)',
  // Batch 55: the money-control map, private by design (js/math/control.js), so the workbook leaves it out: no number,
  // and nothing of it may leave this client's own view.
  'control.CONTROL_KEYS': 'the money-control map\'s tap fields (private by design: the workbook leaves the map out)', 'control.ROLES': 'the money-control map: the roles someone else can have on a row',
  'control.peopleOf': 'the money-control map: the household\'s adults, read through one accessor', 'control.controlState': 'the money-control map: the What to set up ticks (program.control)',
  'control.setControl': 'the money-control map: saves a tick', 'control.whoWords': 'the money-control map: the words for who (You, a partner, Someone else, The bank)',
  'control.controlRow': 'the money-control map: one row (who sees, moves and can stop it, and its one calm line); private by design, never in the workbook',
  'control.controlMap': 'the money-control map on Net worth › Money control; private by design, never in the workbook, a partner\'s view or anything shared',
  'control.checklistOf': 'the money-control map: What to set up (an account, a login, statements and a card in your own name)',
  'portfolio.paychecksLeft': 'paychecks left this year', 'portfolio.hsaProgress': 'inside one account: HSA this year', 'portfolio.rothLog': 'inside one account: the Roth IRA log',
};

export const mathById = id => MATH.find(e => e.id === id);
export const rowsOf = e => [{ ...e, key: null, name: e.label ?? e.name }, ...(e.parts || []).map(p => ({ ...p, key: p.key, entry: e.id }))];
export { defaultFilingStatus, PAYS };

// What an entry must say to be in the registry. One plain sentence per problem (the coverage test shows them).
export function mathProblems(entries = MATH) {
  const out = [];
  for (const e of entries) {
    if (!e.id || !e.name || !e.inputs || typeof e.app !== 'function') out.push(`${e.id ?? '?'}: needs an id, a plain-words name, its inputs and app().`);
    if (!!e.sheet === !!e.fromApp) out.push(`${e.id}: needs a sheet formula, or fromApp with a one-line reason (not both).`);
    if (e.fromApp && String(e.fromApp).length < 15) out.push(`${e.id}: say why it comes from the app.`);
    for (const p of e.parts || []) if (!p.key || !p.name || !!p.sheet === !!p.fromApp || typeof p.app !== 'function') out.push(`${e.id} ${p.key ?? '?'}: a part needs a key, a name, a formula or fromApp, and app().`);
    for (const c of e.cols || []) if (!c.area || !c.key || !c.label || !c.f) out.push(`${e.id}: a formula column needs area, key, label and f.`);
  }
  return out;
}
