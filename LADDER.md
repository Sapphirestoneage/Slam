# The ladder (Dec 18 2026): Stress Less About Money goes public

Decided with Eli on Dec 18 2026. Work happens on the `beta` branch; `main` (the live site) changes once, at launch.
This file is the checklist a later session picks up from. Tick an item only when it meets the definition of done.

## The idea

The website is the library, the account is one path through it. You arrive with a question, find a tool, get an
answer, then get invited to save it. Three tiers: free questions, quizzes and tools (no account), a free account,
coaching (a free 45-minute Money Fit Call, then a paid program). Benchmark: Personal Finance Club, but 10x; a sleeker
ChooseFI. Never lock a calculation behind an account.

## Definition of done

Phone first (360 wide), all taps; no bugs, no jargon without an "i"; one product look; every result ends with one next
step; every number has "Show the math"; Eli could send it to Jonathan Mendonsa without saying "it's still rough".

## Decisions

- Name: Stress Less About Money, SLAM for short. Library and app stay at play.stresslessaboutmoney.com; the GoHighLevel
  site at stresslessaboutmoney.com points in. /game/ is retired at launch.
- Hosting moves to Cloudflare Pages (free) so the repository can go private. The app is public, the repository is not.
  Open source (AGPL) is shelved for now.
- All 18+ content comes out of the app (kept on a private archive branch). Add-on content stays out of deployed files.
- Accounts: Google or an email link, no passwords, 18 and up. Plain dashboard first, game mode as a switch. Account nav:
  Home, My path, My numbers, Me, plus one Library link.
- No prices on the site. "Book a call": tap-only qualifying questions, then the Money Fit Call
  (https://calendly.com/stresslessaboutmoney/free-money-fit-call), a brief to stresslessaboutmoney@gmail.com.
- Guarantees: Money Setup Day "find at least my fee in bonuses or savings, or you don't pay" (fee rolls over toward the
  program within 30 days); program "do the homework, and if you don't feel clearer by session 3, full refund".
  Founding cohort of 10, "X of 10 spots left" set from admin.
- No personal note from Eli on tools; credits to the source of each idea in small text.
- Email through Resend; magic links, "email me my result", a 5-email follow-up, booking brief and reminders.
- Partner links (?ref=), funnel counter on the admin page, proof capture (testimonials, consent-based progress card).
- Legal pages are placeholders Eli replaces. No LLC until $10k earned.

## Checklist

### Front door
- [x] `ask.html`: "What's your money question?" with 20 questions (data/front-questions.json), topic chips, search,
      and three doors (quiz, library, Work with Eli). Not yet the site's index; it becomes the home at launch.
- [ ] Question pages with their own search titles; link previews on every page.

### Tier 1
- [ ] Every tool: plain answer first, one chart, Show the math, credits, share link with the same inputs, next tool.
- [ ] Quiz engine; money personality (five elements, Money Mirror deeper), what kind of FIRE (FI Address, Quantum
      Collapse follow-up), money compatibility (any pair, Blend style); hook titles; a problem coaching fixes on each result.
- [ ] Quick games (Higher or Lower, What matters most, Zombie apocalypse); checkups (find your era, biggest lever,
      money score); New Yorker city template.
- [ ] Guest mode everywhere; guest data moves into the account at sign-up.
- [ ] Tools missing for the drafted questions: 401(k) match, Roth or traditional, advisor fees, raise or bonus,
      combining money with a partner.

### Tier 2
- [ ] Google sign-in (Eli sets up the Google client in Supabase), 18+ tap.
- [ ] Plain dashboard, game switch, goal chain, ratios that unlock, Wrapped, life plan, week-one quick win.

### Tier 3
- [x] Offer values filled in game/data/offer.js (booking link, guarantees, founding cohort). No price.
- [ ] Rebuild coaching/ as "Work with Eli": value equation layout, no price, spots left, qualifying taps, booking brief.

### Public-ready
- [ ] Remove 18+ content (archive branch first); verify add-on content is not in deployed files.
- [ ] Privacy, terms, guarantee pages (placeholders); delete my account, download my data; security pass.
- [ ] Report a problem, FAQ, contact; 404; favicon.
- [ ] Resend email, 5-email follow-up, partner links, funnel counter, proof capture.
- [ ] Krug think-aloud with seven personas; a script for 2 or 3 real friends.
- [ ] Launch: Cloudflare Pages, repository private, merge beta to main.

## Eli's setup (outside the code)

Calendly old 20-minute event back on (hidden); Cloudflare Pages; Supabase site URL and Google sign-in; Resend domain
and key (in Supabase secrets, never in code).
