# Architecture — IronWorks Fitness Club

## Data model (localStorage key `ironworks-v1`)

```js
{
  members: [{
    id /* IW-1001… */, name, phone,
    planId /* monthly | quarterly | annual */,
    joinDate /* YYYY-MM-DD */, endDate /* YYYY-MM-DD */
  }],
  payments: [{
    id, memberId, date /* YYYY-MM-DD */, amount /* Rs */,
    method /* cash | JazzCash | bank transfer */
  }],
  checkIns: [{ id, memberId, date /* YYYY-MM-DD */, time /* HH:MM */ }],
  bookings: [{ id, classId, memberId }],
  settings: { name, city, area, phone, open, close }
}
```

Plans: Monthly Rs 3,000 / 1 month, Quarterly Rs 8,000 / 3 months,
Annual Rs 25,000 / 12 months. Trainers (3) and classes (6) are fixed
reference data in `js/store.js`, not stored state.

Member `status` is derived, never stored: `expired` when the end
date is before today, `expiring` when 7 or fewer days are left,
otherwise `active`.

## Rules

- A member joins on a plan: join date is today, end date is join +
  plan months (calendar months, clamped to the last day of the
  target month — 31 Jan + 1 month is 28 Feb). Joining takes the plan
  price at once and records a payment.
- Renewal extends an active membership from its current end date,
  and restarts an expired one from today, by the member's plan
  length. A renewal records a cash payment at the desk.
- Deleting a member removes their bookings and check-ins; their
  payments stay on the books as a financial record.
- Check-in: one per member per day. The desk list shows active
  members only.
- Class booking: a class has a fixed capacity; a booking is refused
  when the class is full, and a member cannot book the same class
  twice. Cancelling frees the spot.
- Month revenue = sum of payments dated in that calendar month.
  Week check-ins = check-ins over the last 7 days including today.
- Seed data (36 members over the last 12 months, one payment each
  at joining, check-ins for the past 7 days on the rule
  `(memberIndex + daysAgo) % 3 === 0`, two standing bookings per
  class) is generated relative to the day the page first loads, so
  the landing numbers — 36 members, 6 classes, 3 trainers, 84
  check-ins a week, 12 today — are computed from the seed, never
  typed. Tests pin them.

## Flows

- **Visitor** (index): photo hero, class timetable, trainer cards,
  plan cards, story, how it works, finale. Everything on the page
  is in the HTML; JavaScript only animates the counters and fills
  the live "checked in today" line.
- **Front desk** (app): four tabs. Members — search, status pills,
  add (name, phone, plan, payment method), renew, delete.
  Check-in — find a member, one-tap check-in, today's list.
  Classes — the six-class week with spots left, book a member in,
  cancel a booking. Payments — record a payment, this month's list
  and total. KPIs on top: active members, today's check-ins, this
  month's revenue, expiring soon.
- All pages read and write the same store, so a join in the app
  moves the member count, the revenue and the check-in list at once.

## Conventions

- Zero dependencies, no build step. Pages at root, `css/`, `js/`,
  `assets/`, `test/`, `docs/` — same shape as the restaurant,
  barber and café systems.
- Pure logic lives in `js/store.js` and is exported for Node tests;
  page scripts only wire the DOM to that logic.
- `localStorage` is the store; if it is unavailable the seed data is
  used in memory for the session.
- Photos live in `assets/` as local files (Pexels free stock, see
  `assets/CREDITS.md`); nothing is hotlinked. The connector's
  snapshot push accepts text only, so photos are uploaded through
  the GitHub web UI, in the same commit series as the landing work.
- Prices in Pakistani rupees, times in 24-hour format, dates
  `YYYY-MM-DD`.
- Commit messages read like a human developer wrote them.
