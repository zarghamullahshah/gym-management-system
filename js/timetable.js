/* IronWorks Fitness Club — week timetable page.
   The week is in the HTML itself; this file re-renders it from the
   store so a booking made in the gym app moves the spots left. */
'use strict';

(function () {
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var state = loadState();
  var el = document.getElementById('timetable');
  if (!el) return;

  var todayIdx = (new Date().getDay() + 6) % 7; // Monday = 0

  el.innerHTML = weekTimetable(state).map(function (day, i) {
    var rows = day.classes.map(function (c) {
      var spots = c.spots === 0
        ? '<span class="tt-spots tt-full">Full</span>'
        : '<span class="tt-spots">' + c.spots + (c.spots === 1 ? ' spot left' : ' spots left') + '</span>';
      return '<div class="tt-row"><span class="tt-time">' + esc(c.cls.time) + '</span>' +
        '<span class="tt-name">' + esc(c.cls.name) + '</span>' +
        '<span class="tt-trainer">' + esc(c.trainer ? c.trainer.name : '—') + '</span>' +
        spots + '<a href="app.html">Book in the app →</a></div>';
    }).join('');
    return '<section class="tt-day rv in' + (i === todayIdx ? ' tt-today' : '') + '">' +
      '<h2>' + esc(day.day) + (i === todayIdx ? ' <span class="tt-today-tag">Today</span>' : '') + '</h2>' +
      rows + '</section>';
  }).join('');
})();
