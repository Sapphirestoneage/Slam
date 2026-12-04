// SPDX-License-Identifier: AGPL-3.0-only
// Tap lists for the debt and account pages: which banks fit each kind, and the nicknames people use for each bank's
// cards. Plain data; edit freely. "Other" is always there as a typed box.

const BANKS = ['Chase', 'Bank of America', 'Wells Fargo', 'Capital One', 'Citi', 'US Bank', 'PNC', 'TD Bank'];
const ONLINE = ['Ally', 'Marcus', 'SoFi', 'Discover', 'American Express', 'Capital One', 'Wealthfront', 'Chime'];
const BROKERS = ['Fidelity', 'Vanguard', 'Schwab', 'Robinhood', 'E*Trade', 'M1'];

export const INST_BY_KIND = {
  card: [
    'Chase',
    'Amex',
    'Capital One',
    'Citi',
    'Discover',
    'Bank of America',
    'Wells Fargo',
    'US Bank',
    'Barclays',
    'Synchrony',
    'Apple Card',
  ],
  student: [
    'Federal (studentaid.gov)',
    'Nelnet',
    'MOHELA',
    'Aidvantage',
    'EdFinancial',
    'Sallie Mae',
    'SoFi',
    'Earnest',
  ],
  car: ['Ally', 'Capital One', 'Chase', 'Toyota Financial', 'Honda Financial', 'Ford Credit', 'A credit union'],
  mortgage: ['Rocket Mortgage', 'Chase', 'Wells Fargo', 'Bank of America', 'Mr. Cooper', 'A credit union'],
  personal: ['SoFi', 'LightStream', 'Upstart', 'Discover', 'Marcus', 'Best Egg', 'A credit union'],
  payday: ['A store', 'An app (Dave, Brigit, EarnIn)'],
  medical: ['A hospital', 'A doctor', 'CareCredit'],
  bnpl: ['Affirm', 'Klarna', 'Afterpay', 'PayPal Pay in 4', 'Zip'],
  family: [],
  other: [],
  checking: BANKS,
  savings: BANKS,
  hysa: ONLINE,
  cashhome: [],
  k401: ['Fidelity', 'Vanguard', 'Empower', 'Schwab', 'Principal', 'Voya', 'TIAA', 'ADP'],
  ira: BROKERS,
  roth: BROKERS,
  hsa: ['HealthEquity', 'Fidelity', 'HSA Bank', 'Optum', 'Lively'],
  brokerage: BROKERS,
  crypto: ['Coinbase', 'Kraken', 'Robinhood', 'Cash App', 'A wallet'],
  home: [],
  otheracct: [],
};

// Card nicknames by issuer: the short name people actually say.
export const CARD_NAMES = {
  Chase: ['Sapphire', 'Freedom', 'Ink', 'Amazon', 'United', 'Southwest', 'Marriott'],
  Amex: ['Gold', 'Platinum', 'Blue Cash', 'Green', 'Delta', 'Hilton'],
  'Capital One': ['Venture', 'Quicksilver', 'Savor', 'Platinum'],
  Citi: ['Double Cash', 'Custom Cash', 'Premier', 'AAdvantage', 'Costco'],
  Discover: ['Discover it'],
  'Bank of America': ['Customized Cash', 'Travel Rewards', 'Unlimited Cash'],
  'Wells Fargo': ['Active Cash', 'Autograph', 'Reflect'],
  'US Bank': ['Altitude', 'Cash+'],
  Barclays: ['AAdvantage', 'JetBlue'],
  Synchrony: ['Store card', 'PayPal', 'Amazon Store'],
  'Apple Card': ['Apple Card'],
};

// Months until a 0% promo ends, as taps.
export const PROMO_MONTHS = [3, 6, 9, 12, 15, 18, 21];

// Rate chips that fit each kind of debt (federal student loans run about 4% to 8%; cards 20% and up).
export const RATE_CHIPS = {
  card: [0.2, 0.22, 0.25, 0.27, 0.29],
  student: [0.03, 0.04, 0.05, 0.06, 0.07, 0.08],
  car: [0.04, 0.06, 0.08, 0.1, 0.14],
  mortgage: [0.03, 0.04, 0.05, 0.06, 0.07],
  personal: [0.08, 0.12, 0.16, 0.2, 0.25],
  medical: [0, 0.05, 0.1],
  bnpl: [0, 0.1, 0.2, 0.3],
  family: [0, 0.02, 0.05],
};
export const RATE_DEFAULT = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3];

// Interest a savings account pays (APY), as taps. Regular savings often pays close to nothing.
export const APY_CHIPS = [0.0001, 0.005, 0.02, 0.035, 0.04, 0.045];
