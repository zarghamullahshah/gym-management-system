/* IronWorks Fitness Club — unit tests for the membership logic (node --test).
   All dates are fixed (2026-11-30 is "today" in the fixtures) so the
   suite never depends on the day it runs. */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../js/store.js');

const TODAY = '2026-11-30';

function member(id, planId, endDate) {
  return { id, name: 'Test Member', phone: '0321-0000000', planId, joinDate: '2026-11-01', endDate };
}

test('planById returns the three plans with the right prices', () => {
  assert.equal(S.planById('monthly').price, 3000);
  assert.equal(S.planById('monthly').months, 1);
  assert.equal(S.planById('quarterly').price, 8000);
  assert.equal(S.planById('quarterly').months, 3);
  assert.equal(S.planById('annual').price, 25000);
  assert.equal(S.planById('annual').months, 12);
  assert.equal(S.planById('bogus'), null);
});

test('member status: active, expiring at 7 days, expiring today, expired yesterday', () => {
  assert.equal(S.memberStatus(member('IW-1', 'monthly', '2026-12-20'), TODAY), 'active');
  assert.equal(S.memberStatus(member('IW-1', 'monthly', '2026-12-07'), TODAY), 'expiring'); // exactly 7 days left
  assert.equal(S.memberStatus(member('IW-1', 'monthly', '2026-12-01'), TODAY), 'expiring'); // 1 day left
  assert.equal(S.memberStatus(member('IW-1', 'monthly', '2026-11-30'), TODAY), 'expiring'); // last day, 0 left
  assert.equal(S.memberStatus(member('IW-1', 'monthly', '2026-11-29'), TODAY), 'expired'); // 1 day past
  assert.equal(S.memberStatus(member('IW-1', 'monthly', '2026-10-01'), TODAY), 'expired');
});

test('daysLeft counts whole days and goes negative after expiry', () => {
  assert.equal(S.daysLeft(member('IW-1', 'monthly', '2026-12-07'), TODAY), 7);
  assert.equal(S.daysLeft(member('IW-1', 'monthly', '2026-11-30'), TODAY), 0);
  assert.equal(S.daysLeft(member('IW-1', 'monthly', '2026-11-29'), TODAY), -1);
  assert.equal(S.daysLeft(member('IW-1', 'monthly', '2026-12-31'), TODAY), 31);
});

test('addMonthsStr rolls over month end and year end', () => {
  assert.equal(S.addMonthsStr('2026-01-31', 1), '2026-02-28'); // clamped, not 3 Mar
  assert.equal(S.addMonthsStr('2026-11-30', 1), '2026-12-30');
  assert.equal(S.addMonthsStr('2026-11-30', 3), '2027-02-28');
  assert.equal(S.addMonthsStr('2026-12-15', 1), '2027-01-15');
  assert.equal(S.addMonthsStr('2026-02-28', 12), '2027-02-28');
});

test('addDaysStr rolls over month end', () => {
  assert.equal(S.addDaysStr('2026-11-30', 1), '2026-12-01');
  assert.equal(S.addDaysStr('2026-11-30', -30), '2026-10-31');
});

test('addMember assigns the next IW id and the right end date', () => {
  const members = [member('IW-1001', 'monthly', '2026-12-30')];
  const res = S.addMember(members, { name: 'New Joiner', phone: '0321-1111111', planId: 'quarterly' }, TODAY);
  assert.equal(res.member.id, 'IW-1002');
  assert.equal(res.member.joinDate, TODAY);
  assert.equal(res.member.endDate, '2027-02-28'); // today + 3 months
  assert.equal(res.members.length, 2);
  assert.equal(members.length, 1); // original untouched
  const annual = S.addMember(res.members, { name: 'Yearly', phone: '0321-2222222', planId: 'annual' }, TODAY);
  assert.equal(annual.member.id, 'IW-1003');
  assert.equal(annual.member.endDate, '2027-11-30');
  assert.equal(S.addMember(members, { name: 'X', phone: '1', planId: 'bogus' }, TODAY).member, null);
});

test('member ids stay unique across the seed and new joins', () => {
  const st = S.seedState();
  const ids = new Set(st.members.map((m) => m.id));
  assert.equal(ids.size, st.members.length);
  ids.forEach((id) => assert.match(id, /^IW-\d+$/));
  const res = S.addMember(st.members, { name: 'Extra', phone: '0321-3333333', planId: 'monthly' }, TODAY);
  assert.ok(!ids.has(res.member.id));
  assert.equal(res.member.id, 'IW-1037');
});

test('renewal extends an active member from the end date, an expired one from today', () => {
  const members = [
    member('IW-1001', 'monthly', '2026-12-15'), // active: 15 days left
    member('IW-1002', 'quarterly', '2026-11-20'), // expired
  ];
  const renewed = S.renewMember(members, 'IW-1001', TODAY);
  assert.equal(renewed.find((m) => m.id === 'IW-1001').endDate, '2027-01-15'); // Dec 15 + 1 month
  assert.equal(renewed.find((m) => m.id === 'IW-1002').endDate, '2026-11-20'); // untouched
  const restarted = S.renewMember(members, 'IW-1002', TODAY);
  assert.equal(restarted.find((m) => m.id === 'IW-1002').endDate, '2027-02-28'); // today + 3 months
  assert.equal(members[0].endDate, '2026-12-15'); // original untouched
});

test('check-in allows one per member per day, and again the next day', () => {
  let checkIns = [];
  let res = S.checkIn(checkIns, 'IW-1001', '2026-11-30', '07:30');
  assert.equal(res.ok, true);
  assert.equal(res.checkIns.length, 1);
  checkIns = res.checkIns;
  res = S.checkIn(checkIns, 'IW-1001', '2026-11-30', '18:00');
  assert.equal(res.ok, false); // same member, same day: refused
  assert.equal(res.checkIns.length, 1);
  res = S.checkIn(checkIns, 'IW-1002', '2026-11-30', '07:45');
  assert.equal(res.ok, true); // a different member is fine
  res = S.checkIn(res.checkIns, 'IW-1001', '2026-12-01', '07:30');
  assert.equal(res.ok, true); // next day is fine
  assert.equal(S.hasCheckedIn(res.checkIns, 'IW-1001', '2026-11-30'), true);
  assert.equal(S.hasCheckedIn(res.checkIns, 'IW-1001', '2026-12-02'), false);
});

test('today and week check-in counts cover exactly the right days', () => {
  const checkIns = [
    { memberId: 'IW-1001', date: '2026-11-30' },
    { memberId: 'IW-1002', date: '2026-11-30' },
    { memberId: 'IW-1001', date: '2026-11-29' },
    { memberId: 'IW-1003', date: '2026-11-24' }, // 6 days back: inside the week
    { memberId: 'IW-1004', date: '2026-11-23' }, // 7 days back: outside the week
  ];
  assert.equal(S.todayCheckIns(checkIns, TODAY), 2);
  assert.equal(S.weekCheckIns(checkIns, TODAY), 4);
  assert.equal(S.todayCheckIns(checkIns, '2026-11-29'), 1);
});

test('month revenue sums only payments from that calendar month', () => {
  const payments = [
    { memberId: 'IW-1001', date: '2026-11-05', amount: 3000, method: 'cash' },
    { memberId: 'IW-1002', date: '2026-11-20', amount: 8000, method: 'JazzCash' },
    { memberId: 'IW-1003', date: '2026-10-31', amount: 25000, method: 'bank transfer' },
    { memberId: 'IW-1004', date: '2026-12-01', amount: 3000, method: 'cash' },
  ];
  assert.equal(S.monthRevenue(payments, '2026-11'), 11000);
  assert.equal(S.monthRevenue(payments, '2026-10'), 25000);
  assert.equal(S.monthRevenue(payments, '2026-12'), 3000);
  assert.equal(S.monthRevenue([], '2026-11'), 0);
  assert.equal(S.monthPayments(payments, '2026-11').length, 2);
});

test('class booking enforces capacity', () => {
  const cls = S.classById('c-hiit'); // cap 14
  let bookings = [];
  for (let i = 0; i < 14; i++) {
    const res = S.bookClass(bookings, cls, 'IW-' + (2000 + i));
    assert.equal(res.ok, true);
    bookings = res.bookings;
  }
  assert.equal(S.spotsLeft(cls, bookings), 0);
  const full = S.bookClass(bookings, cls, 'IW-2999');
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'full');
  assert.equal(full.bookings.length, 14);
});

test('a member cannot book the same class twice, but can book another', () => {
  const hiit = S.classById('c-hiit');
  const cardio = S.classById('c-cardio');
  let bookings = [];
  let res = S.bookClass(bookings, hiit, 'IW-1001');
  assert.equal(res.ok, true);
  bookings = res.bookings;
  res = S.bookClass(bookings, hiit, 'IW-1001');
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'already-booked');
  assert.equal(res.bookings.length, 1);
  res = S.bookClass(bookings, cardio, 'IW-1001');
  assert.equal(res.ok, true);
  assert.equal(S.spotsLeft(hiit, res.bookings), 13);
});

test('cancelling a booking frees the spot', () => {
  const cls = S.classById('c-strength');
  let bookings = [];
  const res = S.bookClass(bookings, cls, 'IW-1001');
  bookings = res.bookings;
  assert.equal(S.spotsLeft(cls, bookings), 15);
  bookings = S.cancelBooking(bookings, 'bk-c-strength-IW-1001');
  assert.equal(bookings.length, 0);
  assert.equal(S.spotsLeft(cls, bookings), 16);
  assert.equal(S.cancelBooking(bookings, 'bk-nope').length, 0);
});

test('formatRs uses Pakistani grouping', () => {
  assert.equal(S.formatRs(3000), 'Rs 3,000');
  assert.equal(S.formatRs(25000), 'Rs 25,000');
  assert.equal(S.formatRs(0), 'Rs 0');
});

test('seed state is consistent: members, plans, payments, check-ins, bookings', () => {
  const st = S.seedState();
  /* The seed is generated relative to the day it loads, so "today"
     for these assertions is the machine date, not a fixture date. */
  const today = S.todayStr();
  assert.equal(st.members.length, 36);
  assert.ok(st.members.every((m) => m.planId && S.planById(m.planId)));
  assert.ok(st.members.every((m) => m.endDate > m.joinDate));
  assert.ok(st.payments.length > 36, 'renewal payments missing: ' + st.payments.length);
  assert.ok(st.payments.every((p) => p.amount === S.planById(S.memberById(st.members, p.memberId).planId).price));
  /* Every payment falls on a billing date of its member (joining, then
     each renewal), and no billing date up to today is missing one. */
  st.members.forEach((m) => {
    const plan = S.planById(m.planId);
    const expected = [];
    let k = 0;
    let date = m.joinDate;
    while (date <= today) { expected.push(date); k++; date = addMonths(m.joinDate, plan.months * k); }
    const actual = st.payments.filter((p) => p.memberId === m.id).map((p) => p.date).sort();
    assert.deepEqual(actual, expected, 'payments for ' + m.id + ' are not the billing dates');
  });
  /* Statuses vary: some active, some expiring, some expired. */
  const statuses = st.members.map((m) => S.memberStatus(m, today));
  assert.ok(statuses.includes('active'));
  assert.ok(statuses.includes('expiring'));
  assert.ok(statuses.includes('expired'));
  /* Check-in seed rule: a member shows up about 4 days in 7, only
     on days their plan was live, at a different time each day. */
  assert.equal(S.weekCheckIns(st.checkIns, today), 85);
  assert.equal(S.todayCheckIns(st.checkIns, today), 11);
  /* Standing bookings differ per class — no longer a flat 2 each. */
  assert.deepEqual(S.CLASSES.map((c) => S.classBookings(st.bookings, c.id).length),
    [3, 1, 4, 2, 2, 3]);
});

/* The landing page shows these numbers as stats, so they are pinned
   here: if the seed changes, the page must change with it. */
test('landing stats come from the seed data, not thin air', () => {
  const st = S.seedState();
  const today = S.todayStr(); // seed-relative, see the test above
  assert.equal(st.members.length, 36);
  assert.equal(S.CLASSES.length, 6);
  assert.equal(S.TRAINERS.length, 3);
  assert.equal(S.weekCheckIns(st.checkIns, today), 85);
  assert.deepEqual(S.PLANS.map((p) => p.price), [3000, 8000, 25000]);
  assert.equal(S.spotsLeft(S.classById('c-strength'), st.bookings), 13);
  assert.equal(S.spotsLeft(S.classById('c-cardio'), st.bookings), 19);
  assert.equal(S.spotsLeft(S.classById('c-hiit'), st.bookings), 10);
});

test('classDays parses every days format the timetable uses', () => {
  assert.deepEqual(S.classDays({ days: 'Mon / Wed / Fri' }), [0, 2, 4]);
  assert.deepEqual(S.classDays({ days: 'Tue / Thu' }), [1, 3]);
  assert.deepEqual(S.classDays({ days: 'Mon–Sat' }), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(S.classDays({ days: 'Saturday' }), [5]);
  assert.deepEqual(S.classDays({ days: 'Sunday' }), [6]);
});

test('classesOnDay lists the day in time order', () => {
  const mon = S.classesOnDay(S.CLASSES, 0).map((c) => c.name);
  assert.deepEqual(mon, ['Strength Foundations', 'Ladies Morning Batch', 'HIIT Blast']);
  assert.deepEqual(S.classesOnDay(S.CLASSES, 6).map((c) => c.name), ['Yoga & Mobility']);
});

test('weekTimetable covers seven days with real spots left', () => {
  const st = S.seedState();
  const week = S.weekTimetable(st);
  assert.equal(week.length, 7);
  assert.equal(week.reduce((n, d) => n + d.classes.length, 0), 16);
  assert.equal(week[0].day, 'Monday');
  const strength = week[0].classes[0];
  assert.equal(strength.cls.name, 'Strength Foundations');
  assert.equal(strength.trainer.name, 'Ahmed Raza');
  assert.equal(strength.spots, 13);
  assert.deepEqual(week[5].classes.map((c) => c.cls.name), ['Ladies Morning Batch', 'Powerlifting Club']);
  assert.deepEqual(week[6].classes.map((c) => c.cls.name), ['Yoga & Mobility']);
});

test('a booking made in the app shows up on the timetable', () => {
  const st = S.seedState();
  const before = S.weekTimetable(st)[0].classes[0].spots;
  const booked = S.bookClass(st.bookings, S.classById('c-strength'), 'm-013');
  assert.equal(booked.ok, true);
  st.bookings = booked.bookings;
  assert.equal(S.weekTimetable(st)[0].classes[0].spots, before - 1);
});

test('revenueByPlan splits a month by plan price, with counts and totals', () => {
  const payments = [
    { memberId: 'IW-1001', date: '2026-11-05', amount: 3000, method: 'cash' },
    { memberId: 'IW-1002', date: '2026-11-06', amount: 3000, method: 'JazzCash' },
    { memberId: 'IW-1003', date: '2026-11-20', amount: 8000, method: 'cash' },
    { memberId: 'IW-1004', date: '2026-11-21', amount: 25000, method: 'bank transfer' },
    { memberId: 'IW-1005', date: '2026-10-31', amount: 3000, method: 'cash' }, // other month: ignored
    { memberId: 'IW-1006', date: '2026-12-01', amount: 8000, method: 'cash' }, // other month: ignored
  ];
  assert.deepEqual(S.revenueByPlan(payments, S.PLANS, '2026-11'), [
    { planId: 'monthly', name: 'Monthly', count: 2, revenue: 6000 },
    { planId: 'quarterly', name: 'Quarterly', count: 1, revenue: 8000 },
    { planId: 'annual', name: 'Annual', count: 1, revenue: 25000 },
  ]);
  assert.equal(S.monthRevenue(payments, '2026-11'), 39000);
});

test('revenueByPlan keeps zero rows for plans with no payments that month', () => {
  const payments = [
    { memberId: 'IW-1001', date: '2026-11-05', amount: 8000, method: 'cash' },
  ];
  assert.deepEqual(S.revenueByPlan(payments, S.PLANS, '2026-11'), [
    { planId: 'monthly', name: 'Monthly', count: 0, revenue: 0 },
    { planId: 'quarterly', name: 'Quarterly', count: 1, revenue: 8000 },
    { planId: 'annual', name: 'Annual', count: 0, revenue: 0 },
  ]);
});

test('revenueByPlan returns all zeros for an empty month', () => {
  assert.deepEqual(S.revenueByPlan([], S.PLANS, '2026-11'), [
    { planId: 'monthly', name: 'Monthly', count: 0, revenue: 0 },
    { planId: 'quarterly', name: 'Quarterly', count: 0, revenue: 0 },
    { planId: 'annual', name: 'Annual', count: 0, revenue: 0 },
  ]);
});

test('revenueByPlan leaves amounts that match no plan price out of the split', () => {
  const payments = [
    { memberId: 'IW-1001', date: '2026-11-05', amount: 3000, method: 'cash' },
    { memberId: 'IW-1002', date: '2026-11-06', amount: 5000, method: 'cash' }, // not a plan price
  ];
  const split = S.revenueByPlan(payments, S.PLANS, '2026-11');
  assert.equal(split[0].count, 1);
  assert.equal(split[0].revenue, 3000);
  assert.equal(split[1].revenue, 0);
  assert.equal(split[2].revenue, 0);
  assert.equal(S.monthRevenue(payments, '2026-11'), 8000); // the odd payment still counts in the total
});

test('expiringMembers includes today through 7 days out', () => {
  const members = [
    member('IW-1001', 'monthly', '2026-11-30'), // expires today: 0 days left
    member('IW-1002', 'monthly', '2026-12-01'), // 1 day left
    member('IW-1003', 'monthly', '2026-12-07'), // exactly 7 days left
  ];
  assert.deepEqual(S.expiringMembers(members, TODAY).map((m) => m.id),
    ['IW-1001', 'IW-1002', 'IW-1003']);
});

test('expiringMembers excludes 8 days out and already expired', () => {
  const members = [
    member('IW-1001', 'monthly', '2026-12-08'), // 8 days out: too far
    member('IW-1002', 'monthly', '2026-12-20'), // comfortably active
    member('IW-1003', 'monthly', '2026-11-29'), // expired yesterday
    member('IW-1004', 'monthly', '2026-10-01'), // long expired
  ];
  assert.deepEqual(S.expiringMembers(members, TODAY), []);
});

test('expiringMembers sorts soonest first and leaves the input untouched', () => {
  const members = [
    member('IW-1001', 'monthly', '2026-12-07'),
    member('IW-1002', 'monthly', '2026-11-30'),
    member('IW-1003', 'monthly', '2026-12-03'),
  ];
  assert.deepEqual(S.expiringMembers(members, TODAY).map((m) => m.id),
    ['IW-1002', 'IW-1003', 'IW-1001']);
  assert.equal(members[0].id, 'IW-1001'); // original order untouched
});

test('seed has exactly three members expiring within 7 days', () => {
  const st = S.seedState();
  const today = S.todayStr(); // seed-relative, see the seed test above
  const due = S.expiringMembers(st.members, today);
  assert.equal(due.length, 3);
  assert.deepEqual(due.map((m) => m.name),
    ['Kiran Akhtar', 'Ayesha Siddiqui', 'Hamza Yousuf']); // 3, 4 and 6 days left
});

/* Audit fixes, pinned: the member counts, check-ins and bookings in
   the seed must be true on every surface that shows them. */
test('memberCounts adds up: 26 active, 3 expiring, 7 expired, 36 total', () => {
  const st = S.seedState();
  const today = S.todayStr();
  const c = S.memberCounts(st.members, today);
  assert.deepEqual(c, { active: 26, expiring: 3, expired: 7, total: 36 });
  assert.equal(c.active + c.expiring + c.expired, c.total);
  /* The "active members" KPI counts strictly active members, not
     expiring ones — expiring has its own KPI. */
  assert.equal(st.members.filter((m) => S.memberStatus(m, today) === 'active').length, 26);
});

test('no expired member is ever checked in, on any day', () => {
  const st = S.seedState();
  const bad = st.checkIns.filter((c) =>
    S.memberStatus(S.memberById(st.members, c.memberId), c.date) === 'expired');
  assert.equal(bad.length, 0);
  /* The five the audit caught by name are all expired today. */
  ['Maryam Nawaz', 'Noor Fatima', 'Amina Khalid', 'Mahnoor Asif', 'Awais Raza'].forEach((name) => {
    const m = st.members.find((x) => x.name === name);
    assert.equal(S.memberStatus(m, S.todayStr()), 'expired');
    assert.equal(S.checkInsForDate(st.checkIns, S.todayStr())
      .some((c) => c.memberId === m.id), false);
  });
});

test('no expired member holds a class booking', () => {
  const st = S.seedState();
  const today = S.todayStr();
  const bad = st.bookings.filter((b) =>
    S.memberStatus(S.memberById(st.members, b.memberId), today) === 'expired');
  assert.equal(bad.length, 0);
  const maryam = st.members.find((m) => m.name === 'Maryam Nawaz');
  assert.equal(st.bookings.some((b) => b.memberId === maryam.id), false);
});

test('seed check-ins vary by day and by time, none of them flat', () => {
  const st = S.seedState();
  const today = S.todayStr();
  const counts = [];
  for (let d = 6; d >= 0; d--) counts.push(S.checkInsForDate(st.checkIns, S.addDaysStr(today, -d)).length);
  assert.ok(Math.min(...counts) >= 8 && Math.max(...counts) <= 16);
  assert.ok(new Set(counts).size > 1); // not a flat 12 a day
  const times = new Set(st.checkIns.map((c) => c.time));
  assert.ok(times.size > 20); // not all 07:30
  assert.ok(!st.checkIns.every((c) => c.time === '07:30'));
  const hours = st.checkIns.map((c) => Number(c.time.slice(0, 2)));
  assert.ok(hours.some((h) => h < 11)); // morning crowd
  assert.ok(hours.some((h) => h >= 17)); // after-work crowd
  assert.ok(hours.every((h) => (h >= 6 && h <= 10) || (h >= 17 && h <= 19)));
});

/* The "Open the gym app" pill rendered as an empty black pill live: the
   .nav-links a colour rule outranked .btn-dark, so the label took the page
   text colour instead of the pill's. The nav-specific rules must exist and
   must come after the plain .nav-links a rule. */
test('nav pill keeps its label colour', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  assert.ok(css.includes('.nav-links a.btn-dark { color: var(--dark-ink); }'),
    'nav dark pill label must be light on the dark pill');
  assert.ok(css.includes('.nav-links a.btn-accent { color: var(--accent-ink); }'),
    'nav accent pill label must be light on the accent pill');
  const pillPos = css.indexOf('.nav-links a.btn-dark {');
  const linksPos = css.indexOf('.nav-links a {');
  assert.ok(pillPos > linksPos, 'pill rule must come after the plain nav-link rule');
});

/* Audit fix: every page's nav must reach Timetable and Reports — the
   landing nav once had neither, the app nav had no Timetable, and the
   reports nav had no Reports link (its own page). A page links to
   itself with aria-current="page", like the timetable does. */
test('every page nav links to Timetable and Reports', () => {
  const fs = require('node:fs');
  ['index.html', 'app.html', 'timetable.html', 'reports.html'].forEach((page) => {
    const html = fs.readFileSync(__dirname + '/../' + page, 'utf8');
    const nav = html.slice(html.indexOf('<nav'), html.indexOf('</nav>'));
    assert.ok(nav.includes('href="timetable.html"'), page + ' nav must link to Timetable');
    assert.ok(nav.includes('href="reports.html"'), page + ' nav must link to Reports');
  });
  /* Self-links carry aria-current, so the current page reads as such. */
  const tt = fs.readFileSync(__dirname + '/../timetable.html', 'utf8');
  assert.ok(tt.includes('<a href="timetable.html" aria-current="page">'));
  const rp = fs.readFileSync(__dirname + '/../reports.html', 'utf8');
  assert.ok(rp.includes('<a href="reports.html" aria-current="page">'));
});

/* The ≤860px rule hides every .nav-links a that is not a .btn, so a
   page whose nav has no pill is brand-only on a phone — no way to
   reach another page without going back. Every page nav must carry
   at least one pill link. */
test('every page nav keeps one pill link visible on phones', () => {
  const fs = require('node:fs');
  ['index.html', 'app.html', 'timetable.html', 'reports.html'].forEach((page) => {
    const html = fs.readFileSync(__dirname + '/../' + page, 'utf8');
    const nav = html.slice(html.indexOf('<nav'), html.indexOf('</nav>'));
    assert.ok(/class="[^"]*\bbtn\b/.test(nav), page + ' nav has no pill link for phones');
  });
});

/* The live check confirms these numbers on the landing page and in
   Reports: the per-day counts are pinned, not just the week total,
   so a seed change that keeps 85 but flattens the days still fails. */
test('seed check-ins per day are pinned: 13, 12, 11, 13, 13, 12, 11', () => {
  const st = S.seedState();
  const today = S.todayStr();
  const counts = [];
  for (let d = 6; d >= 0; d--) counts.push(S.checkInsForDate(st.checkIns, S.addDaysStr(today, -d)).length);
  assert.deepEqual(counts, [13, 12, 11, 13, 13, 12, 11]); // oldest day first
  assert.equal(counts.reduce((a, b) => a + b, 0), 85);
  assert.equal(counts[6], 11); // today
});

/* Audit minor: the class-card title and "spots left" wrapped awkwardly
   on one line. The row now wraps and "N spots left" never splits. */
test('class-card title row wraps and spots-left stays on one line', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  assert.ok(css.includes('.photo-body .row { display: flex;'),
    'class-card title row must be a flex row');
  assert.ok(css.includes('flex-wrap: wrap;'), 'title row must wrap instead of squeezing');
  assert.ok(css.includes('.photo-body .row .price { white-space: nowrap; }'),
    '"N spots left" must stay on one line');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  ['c-strength', 'c-cardio', 'c-hiit'].forEach((id) => {
    assert.ok(html.includes('data-spots-for="' + id + '"'), id + ' card must carry its spots-left slot');
  });
});
test('trainer cards crop portrait with heads in frame', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  assert.ok(css.includes('.trainer-card img { aspect-ratio: 3 / 4;'),
    'trainer photos must crop portrait, not 4/3 landscape');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  ['trainer-ahmed.jpg', 'trainer-fatima.jpg', 'trainer-bilal.jpg'].forEach((photo) => {
    const imgPos = html.indexOf(photo);
    const articlePos = html.lastIndexOf('<article', imgPos);
    assert.ok(html.slice(articlePos, imgPos).includes('trainer-card'),
      photo + ' must sit in a trainer-card article');
  });
});

/* Timetable rows hid their "Book in the app →" link below 720px —
   exactly where a member would tap through. The link now drops to
   its own full-width line on phones; only the trainer name hides. */
test('timetable booking link stays visible on phones', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  const m = css.match(/@media \(max-width: 720px\) \{[\s\S]*?\n\}/);
  assert.ok(m, '720px timetable rule missing');
  assert.ok(m[0].includes('.tt-trainer { display: none; }'),
    'trainer name should still hide on phones');
  assert.ok(!m[0].includes('.tt-row a { display: none; }'),
    'booking link must not be hidden on phones');
  assert.ok(m[0].includes('.tt-row a { grid-column: 1 / -1;'),
    'booking link should drop to its own full-width line');
  const tt = fs.readFileSync(__dirname + '/../timetable.html', 'utf8');
  assert.ok(tt.includes('Book in the app →'), 'timetable has no booking link');
});

/* Three classes shared another class's photo (Ladies → Cardio,
   Powerlifting → Strength, Yoga → HIIT — wrong on its face). Every
   class now has its own photo, and the app Classes tab shows it. */
test('every class has its own photo, and the app shows it', () => {
  const fs = require('node:fs');
  const photos = S.CLASSES.map((c) => c.photo);
  assert.equal(S.CLASSES.length, 6);
  assert.equal(new Set(photos).size, 6, 'two classes share a photo: ' + photos.join(', '));
  ['class-ladies.jpg', 'class-power.jpg', 'class-yoga.jpg'].forEach((f) => {
    assert.ok(photos.includes('assets/' + f), 'no class uses ' + f);
  });
  const app = fs.readFileSync(__dirname + '/../js/app.js', 'utf8');
  assert.ok(app.includes('class="card photo-card class-card"'),
    'app class cards do not use the photo-card layout');
  assert.ok(app.includes("'<img src=\"' + esc(cls.photo) + '\""),
    'app class cards do not render the class photo');
});

/* The seed recorded one payment per member, at joining — so December
   showed Rs 6,000 for a 36-member gym. Payments now run from joining
   through every renewal since, so the month reads like a real one. */
test('seed payments include every renewal, not just joining', () => {
  const st = S.seedState();
  assert.ok(st.payments.length > 36, 'no renewal payments seeded: ' + st.payments.length);
  // Mahnoor Asif: monthly, joined 65 days ago — joining + 2 renewals.
  const mahnoor = st.members.find((m) => m.name === 'Mahnoor Asif');
  const hers = st.payments.filter((p) => p.memberId === mahnoor.id);
  assert.equal(hers.length, 3, 'Mahnoor should have 3 payments, has ' + hers.length);
  assert.ok(hers.every((p) => p.amount === 3000), 'renewal amounts are not the plan price');
  // Imran Sheikh: annual, joined 350 days ago — no renewal due yet.
  const imran = st.members.find((m) => m.name === 'Imran Sheikh');
  assert.equal(st.payments.filter((p) => p.memberId === imran.id).length, 1);
  // Every payment is dated on a billing date of its member.
  st.payments.forEach((p) => {
    const m = st.members.find((x) => x.id === p.memberId);
    assert.ok(p.date >= m.joinDate && p.date <= S.todayStr(), 'payment outside member lifetime: ' + p.date);
  });
});

/* "First session free" was a promise with no path: joining charged
   the plan price at once. A trial member pays nothing for 7 days and
   converts to the paid plan from the desk. */
test('a free trial costs nothing and converts to the paid plan', () => {
  const st = S.seedState();
  const today = S.todayStr();
  const res = S.addMember(st.members, { name: 'Trial Person', phone: '0300-0000000', planId: 'monthly', trial: true }, today);
  assert.ok(res.member.trial, 'trial flag missing');
  assert.equal(res.member.endDate, '2026-12-16'.slice(0, 0) + addDays(today, 7), 'trial should end 7 days after joining');
  const converted = S.convertTrial(res.members, res.member.id, today);
  const m = converted.find((x) => x.id === res.member.id);
  assert.ok(!m.trial, 'trial flag still set after converting');
  assert.equal(m.endDate, addMonths(today, 1), 'paid plan should run a month from conversion');
  // Converting a non-trial member changes nothing.
  const untouched = S.convertTrial(st.members, st.members[0].id, today);
  assert.deepEqual(untouched, st.members);
});

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function addMonths(dateStr, months) {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d.toISOString().slice(0, 10);
}

/* Add-member took any non-empty phone, so a mistyped number lived in
   the member list. Numbers are now normalised to 03XX-XXXXXXX at the
   desk, and anything that is not a Pakistani mobile is rejected. */
test('phone numbers normalise to 03XX-XXXXXXX, mistyped ones are rejected', () => {
  assert.equal(S.normalizePhone('0321-4567890'), '0321-4567890');
  assert.equal(S.normalizePhone('03214567890'), '0321-4567890');
  assert.equal(S.normalizePhone('3214567890'), '0321-4567890');
  assert.equal(S.normalizePhone('+92 321 4567890'), '0321-4567890');
  assert.equal(S.normalizePhone('923214567890'), '0321-4567890');
  assert.equal(S.normalizePhone('0321 456 7890'), '0321-4567890');
  assert.equal(S.normalizePhone(''), null);
  assert.equal(S.normalizePhone('123'), null);
  assert.equal(S.normalizePhone('042-1234567'), null);
  assert.equal(S.normalizePhone('0321-456789'), null);
  assert.ok(S.isValidPhone('0321-4567890'));
  assert.ok(!S.isValidPhone('call me'));
  const res = S.addMember([], { name: 'Normalised', phone: '3214567890', planId: 'monthly' }, '2026-12-09');
  assert.equal(res.member.phone, '0321-4567890');
});
