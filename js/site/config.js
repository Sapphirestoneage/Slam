// SPDX-License-Identifier: AGPL-3.0-only
// The settings of the public site, in one place. Eli changes a value here and every page follows
// (the written pages after `node tools/site_pages.mjs`). No secret goes in this file: a key for email or sign-in
// lives in the database's own secrets, never in code.
export const SITE = {
  NAME: 'Stress Less About Money',
  SHORT: 'SLAM',
  // The one public address (SLAM-INVITE-4). Only what is printed or meant to last uses it: QR codes, the print page,
  // link previews, the sitemap, emails. Every link, share and text on a screen uses the address the page is open at.
  PUBLIC_URL: 'https://play.stresslessaboutmoney.com',
  // Coaching
  CALENDLY_URL: 'https://calendly.com/stresslessaboutmoney/free-money-fit-call', // the free 45-minute call
  COACH_EMAIL: 'stresslessaboutmoney@gmail.com', // the contact address on every page, and where a booking brief goes
  PROGRAM_NAME: 'The 90-Day Stress-Less Money Plan', // a placeholder Eli may rename
  FOUNDING_SPOTS_TOTAL: 10, // "X of 10 founding spots left". X is read from the database (set on the admin page)
  ELI_PHOTO: 'img/eli.jpg', // Eli's picture on the home page: a file in img/ (say 'img/eli.jpg', square, 224 wide or more). Empty shows a marked place for it.
  // Sign-in. false until Google sign-in is switched on in the database's settings (Eli's setup); the button shows when true.
  GOOGLE_READY: false,
  // Legal pages: true while their text is a placeholder for Eli to replace. Each page then says so at its top.
  LEGAL_PLACEHOLDER: true,
  LEGAL_UPDATED: 'December 19, 2026',
};
