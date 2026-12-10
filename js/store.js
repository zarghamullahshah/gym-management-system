/* IronWorks Fitness Club — shared data layer
   Used by the landing page and the gym app dashboard: one store, so a
   member who joins in the app shows up in the member count, the
   check-in list and this month's revenue at once.

   Storage: localStorage on this device (key ironworks-v1).
   Membership logic is pure and unit tested (test/logic.test.js). */

'use strict';

/* ================= Plans ================= */

var PLANS = [
  { id: 'monthly', name: 'Monthly', price: 3000, months: 1, blurb: 'Pay as you go, cancel any time.' },
  { id: 'quarterly', name: 'Quarterly', price: 8000, months: 3, blurb: 'Three months, a steady routine.' },
  { id: 'annual', name: 'Annual', price: 25000, months: 12, blurb: 'The full year, the best monthly rate.' }
];

function planById(id) {
  return PLANS.find(function (p) { return p.id === id; }) || null;
}

/* ================= Trainers ================= */

var TRAINERS = [
  { id: 't-ahmed', name: 'Ahmed Raza', speciality: 'Strength & powerlifting', years: 8, photo: 'assets/trainer-ahmed.jpg' },
  { id: 't-fatima', name: 'Fatima Noor', speciality: 'HIIT & conditioning', years: 6, photo: 'assets/trainer-fatima.jpg' },
  { id: 't-bilal', name: 'Bilal Hussain', speciality: 'Bodybuilding & nutrition', years: 7, photo: 'assets/trainer-bilal.jpg' }
];

function trainerById(id) {
  return TRAINERS.find(function (t) { return t.id === id; }) || null;
}

/* ================= Classes ================= */

var CLASSES = [
  { id: 'c-strength', name: 'Strength Foundations', trainerId: 't-ahmed', days: 'Mon / Wed / Fri', time: '07:00', cap: 16, photo: 'assets/class-strength.jpg', desc: 'Barbell basics, taught properly: squat, bench, deadlift.' },
  { id: 'c-cardio', name: 'Cardio Burn', trainerId: 't-fatima', days: 'Tue / Thu', time: '07:00', cap: 20, photo: 'assets/class-cardio.jpg', desc: 'Forty-five minutes of steady work that leaves you buzzing.' },
  { id: 'c-hiit', name: 'HIIT Blast', trainerId: 't-fatima', days: 'Mon / Wed / Fri', time: '18:00', cap: 14, photo: 'assets/class-hiit.jpg', desc: 'Short, sharp intervals. Hard while it lasts, done in 30 minutes.' },
  { id: 'c-ladies', name: 'Ladies Morning Batch', trainerId: 't-fatima', days: 'Mon–Sat', time: '09:00', cap: 18, photo: 'assets/class-ladies.jpg', desc: 'A women-only morning batch, coached by Fatima.' },
  { id: 'c-power', name: 'Powerlifting Club', trainerId: 't-ahmed', days: 'Saturday', time: '17:00', cap: 12, photo: 'assets/class-power.jpg', desc: 'For lifters chasing a bigger total, under Ahmed\'s eye.' },
  { id: 'c-yoga', name: 'Yoga & Mobility', trainerId: 't-bilal', days: 'Sunday', time: '08:00', cap: 20, photo: 'assets/class-yoga.jpg', desc: 'Stretch, breathe and move well — the session your joints want.' }
];

/* ================= Week timetable ================= */

var WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
var DAY_ABBR = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/* Parse a class's days string — 'Mon / Wed / Fri', 'Mon–Sat',
   'Saturday' — into weekday numbers (0 = Monday). */
function classDays(cls) {
  var days = [];
  String(cls.days || '').split('/').forEach(function (part) {
    part = part.trim();
    if (!part) return;
    var range = part.split(/[-–]/).map(function (x) { return x.trim(); });
    function idx(name) {
      var abbr = name.slice(0, 3);
      if (abbr in DAY_ABBR) return DAY_ABBR[abbr];
      var full = WEEKDAYS.find(function (d) { return d.toLowerCase() === name.toLowerCase(); });
      return full ? WEEKDAYS.indexOf(full) : -1;
    }
    var a = idx(range[0]);
    if (a < 0) return;
    if (range.length === 1) { days.push(a); return; }
    var b = idx(range[1]);
    if (b < 0) return;
    for (var d = a; d <= b; d++) days.push(d);
  });
  return days;
}

/* Classes running on one weekday (0 = Monday), earliest first. */
function classesOnDay(classes, dayIdx) {
  return classes.filter(function (cls) { return classDays(cls).indexOf(dayIdx) !== -1; })
    .slice().sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; });
}

/* The whole week: [{ day, classes: [{ cls, trainer, spots }] }]. */
function weekTimetable(state) {
  var bookings = state.bookings || [];
  return WEEKDAYS.map(function (day, i) {
    return {
      day: day,
      classes: classesOnDay(CLASSES, i).map(function (cls) {
        return { cls: cls, trainer: trainerById(cls.trainerId), spots: spotsLeft(cls, bookings) };
      })
    };
  });
}

function classById(id) {
  return CLASSES.find(function (c) { return c.id === id; }) || null;
}

/* ================= Dates ================= */

function parseDate(s) { return new Date(s + 'T00:00:00'); }

function fmtDate(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function todayStr() {
  return fmtDate(new Date());
}

function addDaysStr(dateStr, n) {
  var d = parseDate(dateStr);
  d.setDate(d.getDate() + n);
  return fmtDate(d);
}

/* Add whole calendar months, clamping to the last day of the target
   month (31 Jan + 1 month = 28 Feb, not 3 Mar). */
function addMonthsStr(dateStr, months) {
  var d = parseDate(dateStr);
  var day = d.getDate();
  var targetMonth = d.getMonth() + months;
  var targetYear = d.getFullYear() + Math.floor(targetMonth / 12);
  targetMonth = ((targetMonth % 12) + 12) % 12;
  var lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  return fmtDate(new Date(targetYear, targetMonth, Math.min(day, lastDay)));
}

/* Whole days from a to b (negative when b is before a). */
function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

function timeNowStr() {
  var d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function formatRs(n) { return 'Rs ' + Number(n).toLocaleString('en-PK'); }

/* Pakistani mobile numbers, one shape in, one shape out: 03XX-XXXXXXX.
   Accepts the usual typing variants — +92 321…, 321…, 0321… — and
   rejects everything else (landlines, short numbers, letters) with null.
   Same rule the café order form uses, so a mistyped number is caught
   at the desk instead of living in the member list. */
function normalizePhone(raw) {
  var digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.slice(0, 2) === '92') digits = '0' + digits.slice(2);
  if (digits.length === 10 && digits.charAt(0) === '3') digits = '0' + digits;
  if (digits.length !== 11 || digits.slice(0, 2) !== '03') return null;
  return digits.slice(0, 4) + '-' + digits.slice(4);
}

function isValidPhone(raw) { return normalizePhone(raw) !== null; }

/* ================= Pure logic (unit-tested) ================= */

/* Days left on a membership. Negative means expired. */
function daysLeft(m, today) {
  return daysBetween(today || todayStr(), m.endDate);
}

/* 'active' | 'expiring' (7 or fewer days left) | 'expired'. */
function memberStatus(m, today) {
  var left = daysLeft(m, today);
  if (left < 0) return 'expired';
  if (left <= 7) return 'expiring';
  return 'active';
}

function memberById(members, id) {
  return members.find(function (m) { return m.id === id; }) || null;
}

function nextMemberId(members) {
  var max = 1000;
  members.forEach(function (m) {
    var n = parseInt(String(m.id).replace('IW-', ''), 10);
    if (isFinite(n) && n > max) max = n;
  });
  return 'IW-' + (max + 1);
}

/* Add a member. Join date is today; end date is join + plan months.
   With input.trial the first session is free: the member gets 7 days
   to use it, no payment is due, and the trial flag marks them until
   they convert. Returns { members, member } — the original array is
   untouched. */
function addMember(members, input, today) {
  var day = today || todayStr();
  var plan = planById(input.planId);
  if (!plan) return { members: members.slice(), member: null };
  var member = {
    id: nextMemberId(members),
    name: String(input.name || '').trim(),
    phone: normalizePhone(input.phone) || String(input.phone || '').trim(),
    planId: plan.id,
    joinDate: day,
    endDate: input.trial ? addDaysStr(day, 7) : addMonthsStr(day, plan.months)
  };
  if (input.trial) member.trial = true;
  return { members: members.concat([member]), member: member };
}

/* Turn a free trial into a paid membership: the paid plan starts
   today and the trial flag comes off. The caller records the payment. */
function convertTrial(members, id, today) {
  var day = today || todayStr();
  return members.map(function (m) {
    if (m.id !== id || !m.trial) return m;
    var plan = planById(m.planId);
    if (!plan) return m;
    var out = Object.assign({}, m, { endDate: addMonthsStr(day, plan.months) });
    delete out.trial;
    return out;
  });
}

/* Renew a membership by its plan length. An active member extends
   from their current end date; an expired one restarts from today. */
function renewMember(members, id, today) {
  var day = today || todayStr();
  return members.map(function (m) {
    if (m.id !== id) return m;
    var plan = planById(m.planId);
    if (!plan) return m;
    var base = memberStatus(m, day) === 'expired' ? day : m.endDate;
    return Object.assign({}, m, { endDate: addMonthsStr(base, plan.months) });
  });
}

function removeMember(members, id) {
  return members.filter(function (m) { return m.id !== id; });
}

/* Member counts by status, from one computation — the landing hero,
   the app KPIs and the reports all read these, so the numbers can
   never disagree. */
function memberCounts(members, today) {
  var counts = { active: 0, expiring: 0, expired: 0, total: members.length };
  members.forEach(function (m) {
    counts[memberStatus(m, today)]++;
  });
  return counts;
}

/* ---- Check-ins ---- */

function hasCheckedIn(checkIns, memberId, date) {
  return checkIns.some(function (c) { return c.memberId === memberId && c.date === date; });
}

/* One check-in per member per day. Returns { checkIns, ok }. */
function checkIn(checkIns, memberId, date, time) {
  if (hasCheckedIn(checkIns, memberId, date)) return { checkIns: checkIns.slice(), ok: false };
  var next = checkIns.concat([{
    id: 'ci-' + memberId + '-' + date,
    memberId: memberId, date: date, time: time || '08:00'
  }]);
  return { checkIns: next, ok: true };
}

function checkInsForDate(checkIns, date) {
  return checkIns.filter(function (c) { return c.date === date; });
}

function todayCheckIns(checkIns, today) {
  return checkInsForDate(checkIns, today || todayStr()).length;
}

/* Check-ins over the last 7 days including today. */
function weekCheckIns(checkIns, today) {
  var day = today || todayStr();
  var count = 0;
  for (var d = 0; d < 7; d++) {
    count += checkInsForDate(checkIns, addDaysStr(day, -d)).length;
  }
  return count;
}

/* ---- Payments ---- */

/* Payments in a calendar month ('YYYY-MM'). */
function monthRevenue(payments, ym) {
  return payments
    .filter(function (p) { return String(p.date).slice(0, 7) === ym; })
    .reduce(function (s, p) { return s + (p.amount || 0); }, 0);
}

function monthPayments(payments, ym) {
  return payments.filter(function (p) { return String(p.date).slice(0, 7) === ym; });
}

/* Revenue split by plan for a calendar month ('YYYY-MM'):
   [{ planId, name, count, revenue }] in plan order, including
   plans with no payments that month (count 0, revenue 0). A payment
   is attributed to the plan whose price it matches — the desk takes
   plan prices at joining and renewal, so seed payments line up
   exactly. Amounts that match no plan price fall outside the split
   (they still count in monthRevenue). */
function revenueByPlan(payments, plans, ym) {
  var list = plans || PLANS;
  var month = monthPayments(payments, ym);
  return list.map(function (plan) {
    var rows = month.filter(function (p) { return p.amount === plan.price; });
    return {
      planId: plan.id,
      name: plan.name,
      count: rows.length,
      revenue: rows.reduce(function (s, p) { return s + (p.amount || 0); }, 0)
    };
  });
}

/* Members whose plan ends within 7 days (0–7 days left), soonest
   first. Expired members are not included. */
function expiringMembers(members, today) {
  var day = today || todayStr();
  return members.filter(function (m) {
    var left = daysLeft(m, day);
    return left >= 0 && left <= 7;
  }).slice().sort(function (a, b) { return daysLeft(a, day) - daysLeft(b, day); });
}

function recordPayment(payments, p) {
  var next = payments.slice();
  next.push({
    id: 'py-' + Date.now().toString(36) + '-' + next.length,
    memberId: p.memberId, date: p.date, amount: Math.max(0, Math.round(Number(p.amount) || 0)),
    method: p.method || 'cash'
  });
  return next;
}

/* ---- Class bookings ---- */

function classBookings(bookings, classId) {
  return bookings.filter(function (b) { return b.classId === classId; });
}

function spotsLeft(cls, bookings) {
  return Math.max(0, cls.cap - classBookings(bookings, cls.id).length);
}

/* Book a member into a class. Capacity is enforced and a member
   cannot book the same class twice. Returns { bookings, ok, reason }. */
function bookClass(bookings, cls, memberId) {
  if (!cls) return { bookings: bookings.slice(), ok: false, reason: 'no-class' };
  if (bookings.some(function (b) { return b.classId === cls.id && b.memberId === memberId; })) {
    return { bookings: bookings.slice(), ok: false, reason: 'already-booked' };
  }
  if (classBookings(bookings, cls.id).length >= cls.cap) {
    return { bookings: bookings.slice(), ok: false, reason: 'full' };
  }
  var next = bookings.concat([{ id: 'bk-' + cls.id + '-' + memberId, classId: cls.id, memberId: memberId }]);
  return { bookings: next, ok: true, reason: null };
}

function cancelBooking(bookings, bookingId) {
  return bookings.filter(function (b) { return b.id !== bookingId; });
}

/* ================= State ================= */

var STORE_KEY = 'ironworks-v1';

/* 36 members, realistic Sahiwal names. [name, phone, planId, days since joining]
   Join dates are spread over the last 12 months so the list shows all
   three statuses: 26 active, 3 expiring soon, 7 expired. */
var SEED_MEMBERS = [
  ['Ahmed Khan', '0321-4567890', 'monthly', 12],
  ['Fatima Zahra', '0333-2345678', 'quarterly', 20],
  ['Bilal Ahmed', '0300-9876543', 'annual', 45],
  ['Ayesha Siddiqui', '0345-1122334', 'monthly', 26],
  ['Usman Tariq', '0322-7654321', 'quarterly', 40],
  ['Hassan Raza', '0331-9988776', 'annual', 90],
  ['Maryam Nawaz', '0301-2233445', 'monthly', 55],
  ['Zain Malik', '0323-6677889', 'quarterly', 70],
  ['Sana Iqbal', '0344-5544332', 'annual', 120],
  ['Ali Nawaz', '0312-3456789', 'monthly', 8],
  ['Hira Shah', '0335-6789012', 'quarterly', 15],
  ['Danish Iqbal', '0302-4567891', 'annual', 200],
  ['Noor Fatima', '0324-7890123', 'monthly', 33],
  ['Hamza Yousuf', '0336-8901234', 'quarterly', 85],
  ['Rabia Anwar', '0313-5678901', 'annual', 300],
  ['Fahad Mirza', '0346-1234567', 'monthly', 5],
  ['Iqra Batool', '0325-2345678', 'quarterly', 60],
  ['Umar Farooq', '0304-3456789', 'annual', 150],
  ['Amina Khalid', '0332-4567890', 'monthly', 48],
  ['Shahid Mehmood', '0314-6789012', 'quarterly', 100],
  ['Nimra Saleem', '0347-7890123', 'annual', 240],
  ['Waqar Younis', '0326-8901234', 'monthly', 18],
  ['Sajal Hussain', '0334-9012345', 'quarterly', 30],
  ['Imran Sheikh', '0305-0123456', 'annual', 350],
  ['Mahnoor Asif', '0327-1234567', 'monthly', 65],
  ['Talha Javed', '0337-2345678', 'quarterly', 50],
  ['Zainab Qureshi', '0315-3456789', 'annual', 180],
  ['Arslan Butt', '0348-4567890', 'monthly', 22],
  ['Kiran Akhtar', '0328-5678901', 'quarterly', 88],
  ['Saad Rafique', '0338-6789012', 'annual', 270],
  ['Farah Naz', '0306-7890123', 'monthly', 3],
  ['Bilal Aslam', '0329-8901234', 'quarterly', 110],
  ['Hina Tariq', '0339-9012345', 'annual', 320],
  ['Awais Raza', '0316-0123456', 'monthly', 38],
  ['Laiba Khan', '0349-1234567', 'quarterly', 12],
  ['Naveed Akhtar', '0307-2345678', 'annual', 75]
];

var PAYMENT_METHODS = ['cash', 'JazzCash', 'bank transfer'];

function seedState() {
  var today = todayStr();

  var members = SEED_MEMBERS.map(function (row, i) {
    var plan = planById(row[2]);
    var joinDate = addDaysStr(today, -row[3]);
    return {
      id: 'IW-' + (1001 + i),
      name: row[0], phone: row[1], planId: plan.id,
      joinDate: joinDate, endDate: addMonthsStr(joinDate, plan.months)
    };
  });

  /* A payment every time a member's plan comes due: at joining, then
     on each renewal since. One payment per member left December at
     Rs 6,000 for a 36-member gym; with renewals the month reads like
     a real one. */
  var payments = [];
  members.forEach(function (m, i) {
    var plan = planById(m.planId);
    var k = 0;
    var date = m.joinDate;
    while (date <= today) {
      payments.push({
        id: 'py-seed-' + m.id + '-' + k,
        memberId: m.id, date: date,
        amount: plan.price,
        method: PAYMENT_METHODS[(i + k) % PAYMENT_METHODS.length]
      });
      k++;
      date = addMonthsStr(m.joinDate, plan.months * k);
    }
  });

  /* Check-ins for the past 7 days, only on days the member's plan
     was live — an expired member never appears as checked in. A
     member shows up about 4 days in 7, at a different time each day:
     mornings 06:00–11:00 for most, evenings 17:00–20:00 for the
     after-work crowd. The (i, d) hash keeps the seed deterministic,
     so the same members show up on every load. */
  var checkIns = [];
  for (var d = 6; d >= 0; d--) {
    var date = addDaysStr(today, -d);
    members.forEach(function (m, i) {
      if (memberStatus(m, date) === 'expired') return;
      if ((i * 7 + d * 11) % 10 >= 4) return;
      var evening = (i + d) % 5 === 0;
      var hour = evening ? 17 + ((i * 3 + d) % 3) : 6 + ((i * 5 + d * 2) % 5);
      var min = (i * 17 + d * 13) % 60;
      checkIns.push({
        id: 'ci-' + m.id + '-' + date, memberId: m.id, date: date,
        time: String(hour).padStart(2, '0') + ':' + String(min).padStart(2, '0')
      });
    });
  }

  /* Standing bookings: a different number in each class, only for
     members whose plan is live today — an expired member never holds
     a booking. Spread deterministically through the active list. */
  var BOOKINGS_PER_CLASS = {
    'c-strength': 3, 'c-cardio': 1, 'c-hiit': 4,
    'c-ladies': 2, 'c-power': 2, 'c-yoga': 3
  };
  var bookings = [];
  var eligible = members.filter(function (m) { return memberStatus(m, today) !== 'expired'; });
  CLASSES.forEach(function (cls, j) {
    var n = BOOKINGS_PER_CLASS[cls.id] || 0;
    for (var k = 0; k < n; k++) {
      var m = eligible[(j * 3 + k * 5) % eligible.length];
      bookings.push({ id: 'bk-' + cls.id + '-' + m.id, classId: cls.id, memberId: m.id });
    }
  });

  return {
    members: members,
    payments: payments,
    checkIns: checkIns,
    bookings: bookings,
    settings: {
      name: 'IronWorks Fitness Club', city: 'Sahiwal', area: 'Jail Road, Sahiwal',
      phone: '0321-5550140', open: '06:00', close: '22:00'
    }
  };
}

function loadState() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      var s = JSON.parse(raw);
      if (s && Array.isArray(s.members) && Array.isArray(s.payments) &&
          Array.isArray(s.checkIns) && Array.isArray(s.bookings)) {
        if (!s.settings) s.settings = seedState().settings;
        return s;
      }
    }
  } catch (e) { /* fall through to seed */ }
  return seedState();
}

function saveState(state) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
}

/* Node export for the logic tests; harmless in the browser. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PLANS: PLANS, TRAINERS: TRAINERS, CLASSES: CLASSES,
    PAYMENT_METHODS: PAYMENT_METHODS, STORE_KEY: STORE_KEY,
    planById: planById, trainerById: trainerById, classById: classById,
    parseDate: parseDate, fmtDate: fmtDate, todayStr: todayStr,
    addDaysStr: addDaysStr, addMonthsStr: addMonthsStr, daysBetween: daysBetween,
    timeNowStr: timeNowStr, formatRs: formatRs, normalizePhone: normalizePhone, isValidPhone: isValidPhone,
    daysLeft: daysLeft, memberStatus: memberStatus, memberCounts: memberCounts,
    memberById: memberById, nextMemberId: nextMemberId,
    addMember: addMember, renewMember: renewMember, convertTrial: convertTrial, removeMember: removeMember,
    hasCheckedIn: hasCheckedIn, checkIn: checkIn,
    checkInsForDate: checkInsForDate, todayCheckIns: todayCheckIns, weekCheckIns: weekCheckIns,
    monthRevenue: monthRevenue, monthPayments: monthPayments, recordPayment: recordPayment,
    revenueByPlan: revenueByPlan, expiringMembers: expiringMembers,
    classBookings: classBookings, spotsLeft: spotsLeft,
    WEEKDAYS: WEEKDAYS, classDays: classDays, classesOnDay: classesOnDay, weekTimetable: weekTimetable,
    bookClass: bookClass, cancelBooking: cancelBooking,
    seedState: seedState, loadState: loadState, saveState: saveState
  };
}
