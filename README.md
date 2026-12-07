# IronWorks Fitness Club — gym management system

A working gym management system: members, plans, check-ins, classes
with capacity, and payments, as a self-contained web app. No build
step, no dependencies — open it and run the front desk.

**Live demo:** https://zarghamullahshah.github.io/gym-management-system/

## What works

- **Landing page** (`index.html`) — full-bleed photo hero, a class
  marquee, three photo class cards with spots left, three trainer
  photo cards, three plan cards (Annual highlighted as best value),
  a story split, a full-bleed equipment band, how it works and a
  giant-type finale. Every number on the page comes from the seed
  data (26 active members of 36 total, 6 class types · 16 sessions a
  week, 3 trainers, 85 check-ins this week, 11 checked in today) and
  is pinned by tests.
- **Gym app** (`app.html`) — KPIs on top (active members, today's
  check-ins, this month's revenue, expiring soon) and four tabs:
  - **Members** — search, table with status pills (active /
    expiring / expired), add-member form (name, phone, plan, payment
    method — joining takes the plan price at once), renew (extends
    the membership and records the payment) and delete.
  - **Check-in** — find an active member, one-tap check-in (one per
    member per day), today's check-in list with times.
  - **Classes** — the six-class week with spots left, book a member
    in (capacity enforced, no double booking), cancel a booking.
    The public week timetable (`timetable.html`) shows all 16 sessions
    across 7 days with live spots left and today highlighted.
  - **Payments** — record a payment (member, amount, method), this
    month's list and total.
- **Reports** (`reports.html`, linked from every page's nav) —
  renewals & revenue: this month's revenue split by plan, members
  whose plan ends within 7 days (soonest first), the last 7 days of
  check-ins as a bar list, and bookings vs capacity per class. Every
  number comes from the same store as the gym app, so a renewal made
  in the app shows up in the report at once.
- **Persistence** — everything saves to `localStorage` on the device
  (key `ironworks-v1`), so members survive a refresh.

## Run it

Open `index.html` in any browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Test it

```sh
node --test test/logic.test.js
```

17 tests cover plan prices, status boundaries (active / expiring at
7 days / expired), expiry math and month-end clamping, member IDs,
renewal from the end date vs from today, check-in dedupe, week and
day check-in counts, month revenue filtering, class capacity and
double booking, booking cancellation and `formatRs`. Two more pin
the seed (36 members — 26 active, 85 check-ins a week, 11 today, varied bookings
per class) and the landing page's numbers to that seed, so the stats
can never drift from the real data. Eight more cover the reports
page: the revenue split by plan (totals, counts, zero rows, empty
months, amounts that match no plan price) and the renewals list
(today / 7 days / 8 days / expired boundaries, soonest-first order,
and the seed's three members due within 7 days). Four more pin the
audit fixes: member counts add up (26 active, 3 expiring, 7 expired),
no expired member is ever checked in or booked, and the seed
check-ins vary by day and time. Three more pin the nav (every page
reaches Timetable and Reports), the per-day check-in counts
(13, 12, 11, 13, 13, 12, 11 across the week) and the class-card
title row (wraps, "N spots left" never splits). 38 tests in total.

## Structure

```
gym-management-system/
├── index.html          landing page (photo hero, class marquee,
│                       photo class + trainer cards, plan cards,
│                       story, equipment band, finale)
├── app.html            gym app: members, check-in, classes, payments
├── reports.html        renewals & revenue report (revenue by plan,
│                       renewals due, check-in trend, class utilisation)
├── timetable.html      public week timetable, live spots left
├── assets/             local photos (Pexels free stock) + CREDITS.md
├── css/
│   └── main.css        tokens, layout, motion (IntersectionObserver reveals,
│                       counters, sticky nav, prefers-reduced-motion)
├── js/
│   ├── store.js        data layer + pure membership logic (unit tested)
│   ├── common.js       reveals, counters, nav, toast
│   ├── landing.js      landing page wiring (live check-in line)
│   ├── app.js          gym app dashboard wiring
│   └── reports.js      renewals & revenue report wiring
├── test/
│   └── logic.test.js   node --test suite
└── docs/
    └── ARCHITECTURE.md data model, rules, flows, conventions
```

## Design

Warm off-white background, dark charcoal ink, one volt-lime accent,
bold grotesque display type — a gym floor, not a template. Motion
follows the playbook in `~/workspace/github-daily/DESIGN_PLAYBOOK.md`:
24px one-shot reveals, easeOutCubic counters, 160–200ms hover lifts,
transform/opacity only. The hero is a real photograph of lifters
(local file in `assets/`, never hotlinked), the class and trainer
cards carry real photos, and every stat on the page is a real number
from the seed data.

## Business

IronWorks Fitness Club, Jail Road, Sahiwal, Punjab. Open Mon–Sat
06:00–22:00, Sun 08:00–12:00. Plans: Monthly Rs 3,000, Quarterly
Rs 8,000, Annual Rs 25,000. Cash, JazzCash and bank transfer at the
desk. First session free.
