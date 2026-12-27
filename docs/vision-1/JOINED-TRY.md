# The joined app, tried once before the launch (Dec 27 2026)

A tester who built none of it used three made-up households and a coach's screens. What stopped the launch, and what was done:

- **Tax on money that is not pay.** Social Security, a pension and unemployment were worked back as if they were wages, so a
  retired couple read $12,392 of tax a year on the one-page plan and $0 on Tax view. Fixed in `app/js/math/moneyin.js`: each
  source is taxed by its own kind, on every page. By hand: $0 a year, and $3,778 a month safe to spend.
- **A coach with no plan of their own had no way to the client list.** The front door is the client list now.
- Fixed with them: goals after work stops count as goals on the one-page plan; "How much in a whole year?" on a yearly saving;
  no contribution advice for someone with no pay from work; a broken sentence on rising prices.

Left for later: a longer look at "The same amount each year" in Random markets (it carries health cover past 65); "Count none
of it" in After work stops starts from a number that already took Social Security off; the order in Rank your goals is lost if
you leave before Done; a Comfortable goal names the usual price as "the full price"; the rate on the next dollar for a retired
person leaves out the extra Social Security it makes taxable.
