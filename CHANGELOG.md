# Changelog

## Unreleased

- Phone numbers are validated at the desk (2026-12-09): add-member
  took any non-empty phone, so a mistyped number lived in the member
  list. Numbers now normalise to 03XX-XXXXXXX (the café's rule — it
  accepts +92, bare and spaced variants) and anything that is not a
  Pakistani mobile is rejected with a message.
- Revenue counts renewals now, and "First session free" is a real
  trial (2026-12-09): the seed recorded one payment per member at
  joining, so December showed Rs 6,000 for a 36-member gym. Every
  member's payments now run from joining through each renewal, so
  the Reports page reads like a real month. The landing's free
  session is no longer just a promise: the add-member form has a
  trial box — 7 days, no payment today — and the desk converts a
  trial to the paid plan from the members table.
- Timetable booking link survives phones, and every class has its
  own photo (2026-12-07): the ≤720px rule hid the "Book in the app
  →" link exactly where a member would tap through — it now drops
  to its own full-width line. The app Classes tab was text-only and
  three classes shared another class's photo (Ladies → Cardio,
  Powerlifting → Strength, Yoga → HIIT); each class card now shows
  its photo, with three new Pexels photos (ladies group class
  3775566, deadlift 841130, yoga class 18087454) uploaded to
  `assets/` and credited. Tests 41/41.
- Phone nav no longer dead-ends (2026-12-07): the ≤860px rule hides
  every nav link that is not a button, so the app and reports pages
  showed only the brand on a phone. Timetable is now a pill on the
  app page and Gym app is a pill on the reports page, so every page
  keeps one tappable destination beside the brand. Pinned by a test
  that reads every page's nav.
- Hero honesty (2026-12-07): the landing claimed "36 members training
  here" while 7 of the 36 are expired — the hero stat now shows the
  live-member count (26 active, the same number the app's KPI shows)
  and the no-JS fallback reads 26 too. Class counts now say one thing
  everywhere: "6 class types · 16 sessions a week" on the landing,
  timetable and app, instead of "6 classes a week" here and "16
  coached sessions a week" there.
- Nav completeness (2026-12-05): the audit asked for Timetable and
  Reports to be reachable from every page — the landing, app and
  timetable navs already had both, but the reports page had no
  Reports link of its own. It now links to itself with
  `aria-current="page"`, matching the timetable's self-link. Pinned
  by a static test that reads every page's `<nav>` block.
- Seed check-ins pinned per day (2026-12-05): the varied seed
  (13, 12, 11, 13, 13, 12, 11 check-ins across the last 7 days,
  85 a week, 11 today, 79 distinct times, bookings 3, 1, 4, 2, 2, 3
  per class) is now pinned day by day in a test, so a future seed
  change that keeps the 85 total but flattens the days still fails.
  The class-card title row is pinned too: it wraps, and "N spots
  left" never splits across lines. 38 tests passing.
- Live-check fixes (2026-12-05): the "Open the gym app" pill rendered as
  an empty black pill — the `.nav-links a` colour rule outranked
  `.btn-dark`, the same specificity bug as the barber pill; nav-specific
  `.nav-links a.btn-dark` / `.btn-accent` rules now give the pill its own
  label colour. Trainer portraits are portrait photos, so the shared 4/3
  landscape crop cut Ahmed's eyes and forehead off; trainer cards now crop
  3/4 portrait, favouring the top of the frame. Both pinned by tests
  (35 passing).
- Audit fix (2026-12-04): the seed data told lies and the pages
  repeated them. Fixed: expired members no longer appear as checked
  in or booked (check-ins now only happen on days the member's plan
  was live; bookings only go to members whose plan is live today);
  check-ins vary by day and time instead of all 07:30, 12 a day
  (11–13 a day, 85 a week, mornings and evenings); bookings vary
  per class (3, 1, 4, 2, 2, 3) instead of a flat 2. Member counts
  come from one helper, `memberCounts` (26 active, 3 expiring,
  7 expired, 36 total), and the "active members" KPI now counts
  strictly active members instead of active + expiring. The hero's
  "check-ins this week" and the featured class cards' spots left are
  now live from the store instead of hard-coded, so a check-in or
  booking in the app moves them. Real logo (`assets/logo.svg`,
  dumbbell mark) replaces the clipped "IW" tile on all four pages;
  inline SVG icon set on nav, hero stats, class/trainer cards, plan
  lists, steps, app tabs/KPIs and footers; every page is reachable
  from every other page (Timetable + Reports added to the landing
  nav, Timetable to the app and reports navs). Trainer photos
  replaced with verified single-trainer portraits (the old ones
  showed two people sitting, two women, and a man doing push-ups);
  timetable, app and reports pages each gain a photo banner. 4 new
  tests pin the audit rules; 33 tests in total.
- 2026-12-01 — Renewals & revenue report (`reports.html`, linked from the gym app nav): this month's revenue split by plan, renewals due within 7 days, the last 7 days of check-ins and bookings vs capacity per class, all from the same store as the gym app. New pure helpers in the store (`revenueByPlan`, `expiringMembers`), covered by 8 new tests.
- Week timetable (`timetable.html`): the full week — 16 sessions across 7 days, each with its time, coach and spots left, live from the gym app, with today highlighted. The landing now links to it instead of sending everyone into the app. New pure functions in the store (`classDays`, `classesOnDay`, `weekTimetable`), covered by 4 new tests.


## 1.0.0 — 2026-11-30

- Landing page: full-bleed photo hero, class-name marquee, three
  photo class cards with spots left, three trainer photo cards,
  three plan cards (Annual highlighted as best value), story split
  with interior photo, full-bleed equipment band, how it works and
  a giant-type finale. All images local in `assets/`, none
  hotlinked; nav stays dark-on-light at all times.
- Gym app: KPIs (active members, today's check-ins, this month's
  revenue, expiring soon) and four tabs — Members (search, status
  pills, add, renew, delete), Check-in (one per member per day,
  today's list), Classes (six-class week, capacity + double-booking
  enforced, cancel), Payments (record a payment, this month's list
  and total). Everything persists to localStorage.
- Seed data: 36 members across all three plans over the last 12
  months (26 active, 3 expiring soon, 7 expired), one payment each
  at joining, 84 check-ins over the past week (12 today), two
  standing bookings per class.
- 17 unit tests for the membership logic, all passing.
