# What Appsmith's free plan can do on our Supabase

Research for issue #11. Checked 11 December 2026 against Appsmith's and Supabase's own pages.
Nothing here was tested hands-on. Items marked "Not confirmed" are gaps in the docs, not guesses.

## Short answer

Appsmith's free cloud plan can sit on SLAM's Supabase project and edit the onboarding rows.
Three catches: no built-in drag to reorder, no change history on the free plan, and the
connection must go through Supabase's shared pooler, not the direct database address.

## 1. Connecting to Supabase

- Supabase's own Appsmith page says to use Appsmith's PostgreSQL datasource. It gives no host or
  port values, only "note down the database connection information".
  https://supabase.com/partners/catalog/appsmith
- Appsmith's Postgres datasource asks for: host, port (5432 if blank), database name, username,
  password, SSL mode (default Prefer; Require is available), and Read Only or Read/Write mode.
  https://docs.appsmith.com/connect-data/reference/querying-postgres
- IPv4 problem: Supabase's direct address (db.[ref].supabase.co) is IPv6 unless the project has
  the IPv4 add-on. The add-on is $4 a month and the docs say it is for Pro and above, so not us.
  https://supabase.com/docs/guides/database/connecting-to-postgres
  https://supabase.com/docs/guides/platform/manage-your-usage/ipv4
- Fix: use the shared pooler, which is IPv4 on every plan. Host looks like
  aws-[n]-[region].pooler.supabase.com (copy it from the Connect dialog), username is
  postgres.[project-ref], password is the database password. (same Supabase page as above)
- Use session mode (port 5432), not transaction mode (port 6543). Transaction mode does not
  support prepared statements, and Appsmith turns prepared statements on by default.
  https://docs.appsmith.com/connect-data/reference/query-settings
- Not confirmed: whether Appsmith Cloud can reach IPv6 hosts at all. Its two published outbound
  addresses are both IPv4 (18.223.74.85 and 3.131.104.27), so assume it cannot.
- IP allowlist: Appsmith says cloud users must allow those two addresses on the database.
  Supabase network restrictions are off by default (all IPs can connect), so nothing to do unless
  we turn them on. If we do, they cover the pooler too, so add both addresses. Supabase's docs
  page does not say which plans get network restrictions (not confirmed for free).
  https://supabase.com/docs/guides/platform/network-restrictions
- REST option: Appsmith's REST API datasource can call Supabase's REST API with a key in the
  `apikey` header. A secret key skips all row level security, and Supabase rejects secret keys
  sent from a browser. Appsmith says its server adds credentials and they never reach the
  browser, so this should work, but it is not confirmed by either vendor and not tested.
  https://supabase.com/docs/guides/getting-started/api-keys
  https://docs.appsmith.com/product/security
- Credentials are stored with AES-256, and Appsmith says it acts only as a proxy and does not
  store query results. https://docs.appsmith.com/product/security
- Pick: Postgres through the session pooler. It is the path both vendors document, and the
  table widget's save examples are written in SQL.
- Not confirmed: how row level security treats the `postgres` user over this connection. Treat
  the Appsmith login as full access to the data until checked.

## 2. Reordering rows

- Drag and drop of rows: not in the Table widget docs and not in the List widget docs. Table
  only lets the builder rearrange columns and lets users sort by clicking headers.
  https://docs.appsmith.com/reference/widgets/table
  https://docs.appsmith.com/reference/widgets/list
- Nearest things that work, simplest first:
  1. Up and down buttons. Table has Button and Icon Button column types. The click runs a query
     and `triggeredRow` gives the row that was clicked, so each click can swap two order numbers.
     https://docs.appsmith.com/reference/widgets/table/column-settings
  2. Editable order number. Tick Editable on a Number column; double click a cell to change it,
     then Save runs an UPDATE using `Table1.updatedRow`. This means typing numbers.
     https://docs.appsmith.com/reference/widgets/table/inline-editing
  3. Real drag and drop with a Custom widget. It takes our own HTML and JavaScript, can load a
     library from jsDelivr or UNPKG, and reports back with `appsmith.updateModel` and
     `appsmith.triggerEvent`. https://docs.appsmith.com/reference/widgets/custom
     An Appsmith staff guide builds exactly this with SortableJS. It stops at handing the new
     order to the app; writing it to the database is our own query. Note this guide is on
     Appsmith's community site, not the docs.
     https://community.appsmith.com/content/guide/building-custom-list-widget-drag-and-drop-reordering
- Not confirmed: the docs do not say whether the Custom widget is on the free plan. The pricing
  page does not list it as paid either.
- Any of the three needs an order column (a number) on the table in Supabase.

## 3. One admin sign-in

- Free cloud allows up to 5 users and "3 standard roles". https://www.appsmith.com/pricing
- An app is private until someone turns on "Make application public" under App Settings, Share
  and Embed. Public means anyone can open it with no login.
  https://docs.appsmith.com/advanced-concepts/embed-appsmith-into-existing-application
- So: one Appsmith account, invite nobody, never turn on the public toggle.
- This login is Appsmith's own. It is separate from SLAM's Supabase sign-in. The app talks to
  the database with one saved credential, so anyone who can open the app has that power.
- The pricing page is inconsistent on login methods for free: one spot says "Google SSO",
  the table says "Google and GitHub OAuth". Custom roles are Business only.
- Not confirmed: the docs do not spell out what an uninvited visitor sees at a private app's
  link, and I found no free-plan docs page on the invite flow (the roles pages carry a
  Business badge). Worth a two minute check in a private browser window after setup.

## 4. History of data changes

- No. Audit logs are a Business plan feature ($15 per user per month). The free column has no
  audit log entry. https://www.appsmith.com/pricing
- Even on Business they log Appsmith events (query ran, app edited, login), not which rows
  changed. `query.executed` records the query parameters, not before and after values.
  https://docs.appsmith.com/advanced-concepts/audit-logs
- Supabase free does not fill the gap: no automatic backups and 1 day of log retention.
  https://supabase.com/pricing
- So history must be a table of our own in Supabase. My suggestion (not from the docs): fill it
  with a database trigger so every change is recorded no matter which tool made it.

## 5. Free plan limits that matter

Appsmith free cloud (https://www.appsmith.com/pricing):
- Up to 5 users, 5 workspaces, unlimited apps, 3 Git repos, community support only.
- Sleeping: the pricing page states no sleep, inactivity, or usage-hour limit. Not confirmed
  beyond that; absence on the page is not a promise.
- Row counts: no row limit stated. Queries time out at 10 seconds by default, 60 at most.
  https://docs.appsmith.com/connect-data/reference/query-settings

Supabase free (https://supabase.com/pricing):
- "Free projects are paused after 1 week of inactivity." This is the one that sleeps. If SLAM
  goes quiet for a week, Appsmith will fail to connect until the project is restored.
  Not confirmed: whether Appsmith queries alone count as activity.
- 500 MB database per project, 2 active projects, no automatic backups.

## Could not confirm

- Appsmith Cloud reaching IPv6 addresses (assume no, use the pooler).
- Custom widget availability on the free plan.
- What an uninvited visitor sees at a private app link, and the free-plan invite steps.
- Supabase network restrictions on the free plan.
- Row level security behaviour for the pooler connection as `postgres`.
- Any Appsmith free cloud sleep or usage cap not shown on the pricing page.
