/* ============================================================================
   SLAM the Game: data/worries.js
   PURPOSE     Data only. The worries of "Start from one worry": the groups, and for each worry its
               words, its first steps, and for some the reasons (why).
   INPUT       None.
   OUTPUT      Constants: WEB_WORRY_GROUPS ([id, name]) and WEB_WORRIES ({ id, group, label, steps, why }).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is js/worries.js of the main SLAM app. To change
               a word or a step, change the source, then run: node tools/game_worries_build.mjs. The tests
               fail when this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
const WEB_WORRY_GROUPS = [["work","Work"],["people","People"],["money","Money"]];
const WEB_WORRIES = [
 {
  "id": "lostJob",
  "group": "work",
  "label": "I lost my job",
  "steps": [
   "File for unemployment this week. It does not start until you file.",
   "Look at health cover: losing a job opens a window to sign up for a Marketplace plan.",
   "List the bills you could pause or lower, and call the biggest one first.",
   "Leave retirement accounts alone for now. Cash and benefits go first."
  ]
 },
 {
  "id": "mightLose",
  "group": "work",
  "label": "I might lose my job",
  "steps": [
   "Count how many months your cash covers at what you spend now.",
   "Pick the three costs you would cut first, so the choice is already made.",
   "Save a copy of your pay stubs, benefits and contacts somewhere outside work.",
   "Send the next extra dollar to cash until the gap feels covered."
  ]
 },
 {
  "id": "quit",
  "group": "work",
  "label": "I want to quit or change careers",
  "steps": [
   "Name the monthly amount you need to cover. That is the number a new path has to reach.",
   "Add a block of time off or part-time work to your lifetime plan and see what moves.",
   "Check what you would lose by leaving: match, health cover, unvested money.",
   "Set a cash target for the switch and a date to decide."
  ]
 },
 {
  "id": "raise",
  "group": "work",
  "label": "I got a raise or a new offer",
  "steps": [
   "Decide the split before the first bigger paycheck lands: how much to invest, how much to enjoy.",
   "Raise your automatic transfers the same day.",
   "Check the new match and benefits, and update your pay here."
  ]
 },
 {
  "id": "uneven",
  "group": "work",
  "label": "My pay is uneven",
  "steps": [
   "Use your lowest usual month as your pay here. Anything above it is extra.",
   "Hold one month of spending in checking as a buffer.",
   "In a high month, fill the buffer first, then follow your next step."
  ]
 },
 {
  "id": "movingIn",
  "group": "people",
  "label": "We are moving in together",
  "steps": [
   "Each of you list what you earn, owe and own. No fixing yet, only seeing.",
   "Pick how you split shared costs: even, or by share of income.",
   "Decide which bills are shared and which stay yours.",
   "Agree on an amount each of you can spend without checking in."
  ]
 },
 {
  "id": "marrying",
  "group": "people",
  "label": "I am getting married",
  "steps": [
   "Set the wedding budget from cash you have or will save by the date.",
   "Share your full pictures with each other: debts, credit, accounts.",
   "Update who gets each account and policy if something happens to you.",
   "Talk through one shared goal and one goal each of you keeps."
  ]
 },
 {
  "id": "fights",
  "group": "people",
  "label": "We fight about money",
  "steps": [
   "Pick a calm time, 20 minutes, with the numbers in front of both of you.",
   "Each name one thing money is for, before talking about any purchase.",
   "Agree on a no-questions amount each of you spends freely each month.",
   "Choose one next step together and put the next talk on the calendar."
  ]
 },
 {
  "id": "split",
  "group": "people",
  "label": "A breakup or divorce",
  "steps": [
   "Enter your own income and your own costs here, as one household.",
   "List every shared account, card and bill, and who can use each.",
   "Open an account in your name alone if you do not have one.",
   "For dividing property or support, a lawyer or mediator in your state is the right help."
  ]
 },
 {
  "id": "baby",
  "group": "people",
  "label": "A baby is on the way",
  "steps": [
   "Add a child to your lifetime plan to see the years it touches.",
   "Check your leave: how many weeks, and how much of your pay.",
   "Call your health plan about what the birth will cost you.",
   "If someone will rely on your income, look at term life cover."
  ]
 },
 {
  "id": "parent",
  "group": "people",
  "label": "I support a parent or family",
  "steps": [
   "Put the support in your spending as its own line, so the plan counts it.",
   "Decide an amount you can give every month without touching your cushion.",
   "Ask what they have: income, benefits, debts. A clear picture helps both of you."
  ]
 },
 {
  "id": "theirDebt",
  "group": "people",
  "label": "Someone close to me has debt",
  "steps": [
   "Check whether your name is on any of it. If it is not, it is not yours to owe.",
   "Before you co-sign or lend, run the amount here as if it were your own bill.",
   "Offer time and a plan before money. This app works for them too."
  ]
 },
 {
  "id": "loss",
  "group": "people",
  "label": "Someone close to me died",
  "steps": [
   "There is no rush on big choices. Most can wait months.",
   "Gather the basics: death certificates, accounts, policies, bills in their name.",
   "Keep any money that arrives in savings until you are ready to decide.",
   "An estate lawyer or a fee-only planner can carry the paperwork with you."
  ]
 },
 {
  "id": "advisor",
  "group": "money",
  "label": "I want out of my advisor",
  "steps": [
   "List every account they hold for you: type, balance, and what you pay in fees.",
   "Open the same account types at the firm you are moving to.",
   "Ask the new firm to pull the accounts over. A direct transfer of a retirement account is not a taxable event.",
   "Ask the old firm what it charges to close or transfer each account.",
   "Insurance policies are separate. If one is whole life, pick \"I was sold whole life insurance\" for its own steps."
  ]
 },
 {
  "id": "wholeLife",
  "group": "money",
  "label": "I was sold whole life insurance",
  "steps": [
   "Bought it in the last few weeks? Look for the free look window, often 10 to 30 days by state. Cancel inside it and the premium comes back.",
   "Still need cover? Get a term policy approved and in force first. Keep paying the old one until then.",
   "Ask the insurer in writing for four numbers: cash value today, the surrender charge, total premiums paid, and any loan balance.",
   "Compare the ways out: take the cash and end it, stop paying and keep a smaller paid-up policy, or move the cash value into another policy or annuity (a 1035 exchange) so no tax is due now.",
   "Taking the cash: anything above what you paid in is taxed as income. Getting back less than you paid in means no tax.",
   "Turn off the automatic payment only after the change is confirmed in writing."
  ],
  "why": [
   "It costs many times what term life costs for the same payout.",
   "In the first years much of what you pay goes to commissions and fees, so the cash value can sit below what you paid in for a long time.",
   "The cash value grows at a low rate next to what a low-fee index fund has earned over long stretches.",
   "Borrowing from it charges you interest on your own money and shrinks the payout.",
   "Stop early and a surrender charge can take part of the cash value.",
   "Most people need cover only while someone relies on their income. Term covers those years for far less.",
   "The payout on death is not money you own today. Only the cash value is, so only that counts in your net worth.",
   "Where it can fit: someone will rely on you for life, or an estate plan built with a lawyer calls for it."
  ]
 },
 {
  "id": "home",
  "group": "money",
  "label": "I want to buy a home",
  "steps": [
   "Price a home here: the payment, its share of your pay, and what it does to your date.",
   "Keep the down payment in cash if you plan to buy within five years.",
   "Pull your credit reports and fix anything that is not yours.",
   "Ask two lenders for a quote in the same week and compare the full payment."
  ]
 },
 {
  "id": "debt",
  "group": "money",
  "label": "My debt feels out of control",
  "steps": [
   "List every debt: balance, rate, payment. Seeing it all is the first win.",
   "Stop adding to the cards while you pay them down.",
   "Pay the minimums on all, and send everything extra to one.",
   "Call the highest-rate lender and ask for a lower rate. It takes ten minutes."
  ]
 },
 {
  "id": "paycheck",
  "group": "money",
  "label": "Nothing is left at the end of the month",
  "steps": [
   "Add up last month from your statements, not from memory.",
   "Find the three biggest lines. Small cuts there beat big cuts anywhere else.",
   "Move your first $100 to savings the day after payday."
  ]
 },
 {
  "id": "windfall",
  "group": "money",
  "label": "I came into some money",
  "steps": [
   "Park it in savings first. Nothing has to happen this month.",
   "Add it to your cash here and see which steps it finishes.",
   "Set aside any tax that may be due on it before you spend.",
   "Pick a small share to enjoy, on purpose."
  ]
 },
 {
  "id": "onTrack",
  "group": "money",
  "label": "I just want to know if I am OK",
  "steps": [
   "Answer the five questions. That is enough for a real picture.",
   "Look at the wins you already have.",
   "Do the one next step. One is plenty for this month."
  ]
 },
 {
  "id": "early",
  "group": "money",
  "label": "I want to stop working early",
  "steps": [
   "Find the age your money holds from, in your lifetime plan.",
   "Sharpen your spending. It moves the date more than anything else.",
   "Try the history stress test at that age.",
   "Plan health cover for the years before 65."
  ]
 },
 {
  "id": "behind",
  "group": "money",
  "label": "I want to catch up on retirement",
  "steps": [
   "See the date on your real numbers before judging it.",
   "Take every dollar of match at work.",
   "Raise what you put away by 1% of pay now, and again each year.",
   "Look at what Social Security adds in your lifetime plan."
  ]
 },
 {
  "id": "bigBill",
  "group": "money",
  "label": "A big bill is coming",
  "steps": [
   "Get the amount and the due date in writing.",
   "Ask for a payment plan or a lower amount before you pay. Many billers say yes.",
   "Split the amount by the months you have, and move that much each payday."
  ]
 },
 {
  "id": "moving",
  "group": "money",
  "label": "I am moving out or moving cities",
  "steps": [
   "Change where you live here, so the typical costs match.",
   "Price the new month: rent, getting around, food, bills.",
   "Save the upfront costs in cash: deposit, first month, movers."
  ]
 },
 {
  "id": "school",
  "group": "money",
  "label": "School or student loans",
  "steps": [
   "List each loan: federal or private, balance, rate.",
   "For federal loans, look at the payment plans tied to income.",
   "Compare the loan rate with what investing may earn before paying extra."
  ]
 },
 {
  "id": "invest",
  "group": "money",
  "label": "I do not know how to start investing",
  "steps": [
   "Start with the account your next step names.",
   "Inside it, buy a fund that holds the whole market at a low fee. Money in an account is not invested until you buy something.",
   "Make the deposit automatic, the day after payday."
  ]
 }
];
