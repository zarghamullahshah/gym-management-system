# Changelog

## Unreleased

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
