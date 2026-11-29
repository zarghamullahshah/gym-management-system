/* IronWorks Fitness Club — landing page wiring.
   The class cards, trainer cards, prices and stats are in the HTML
   itself; this file only wires the live check-in line. */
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
})();
