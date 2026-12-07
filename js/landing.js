/* IronWorks Fitness Club — landing page wiring.
   The class cards, trainer cards, prices and stats are in the HTML
   itself; this file only wires the live numbers: today's check-in
   line, the week's check-in total, the live-member count, and the
   spots left on the three featured classes — all read from the
   store, so a check-in or a booking in the app moves them at once. */
'use strict';

(function () {
  var state = loadState();
  var today = todayStr();

  /* How many members have checked in today, live from the store. */
  var line = document.getElementById('today-line');
  if (line) {
    var n = todayCheckIns(state.checkIns, today);
    line.textContent = n === 0
      ? 'Nobody has checked in yet today — the floor is yours.'
      : n + (n === 1 ? ' member has' : ' members have') + ' checked in today so far.';
  }

  /* Check-ins this week — computed, never hard-coded, so it moves
     when a member checks in. data-count is set before the counter
     animation in common.js reads it (it animates on first view). */
  var week = document.getElementById('week-checkins');
  if (week) {
    var total = weekCheckIns(state.checkIns, today);
    week.setAttribute('data-count', String(total));
    week.textContent = String(total);
  }

  /* Members training here — the live-member count, the same number
     the app's KPI shows: strictly active members, expired ones
     excluded. data-count is set before the counter animation in
     common.js reads it (it animates on first view). */
  var live = document.getElementById('live-members');
  if (live) {
    var active = memberCounts(state.members, today).active;
    live.setAttribute('data-count', String(active));
    live.textContent = String(active);
  }

  /* Spots left on the three featured class cards, live from the
     store's bookings — the same numbers as the timetable and the app. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-spots-for]'), function (el) {
    var cls = classById(el.getAttribute('data-spots-for'));
    if (!cls) return;
    var left = spotsLeft(cls, state.bookings);
    el.textContent = left === 0 ? 'Full' : left + (left === 1 ? ' spot left' : ' spots left');
  });
})();
