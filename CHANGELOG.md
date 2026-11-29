# Changelog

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
