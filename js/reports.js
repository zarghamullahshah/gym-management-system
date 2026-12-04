/* IronWorks Fitness Club — renewals & revenue report: this month's
   revenue by plan, renewals due, the week's check-in trend and class
   utilisation. Read-only: it renders the same store as the gym app. */
'use strict';

(function () {
  var state = loadState();
  var today = todayStr();
  var ym = today.slice(0, 7);

  var DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function dayLabel(dateStr) {
    var d = parseDate(dateStr);
    return DAY_SHORT[d.getDay()] + ' ' + d.getDate() + ' ' + MONTH_SHORT[d.getMonth()];
  }

  function leftText(left) {
    if (left === 0) return 'today';
    return left + (left === 1 ? ' day' : ' days');
  }

  /* ---------- KPIs ---------- */

  function renderKpis() {
    document.getElementById('r-revenue').textContent = formatRs(monthRevenue(state.payments, ym));
    document.getElementById('r-expiring').textContent = expiringMembers(state.members, today).length;
    document.getElementById('r-week').textContent = weekCheckIns(state.checkIns, today);
    /* Strictly active, same as the app KPI — not active + expiring. */
    document.getElementById('r-active').textContent = memberCounts(state.members, today).active;
    document.getElementById('reports-date').textContent = today;
  }

  /* ---------- Revenue by plan ---------- */

  function renderRevenue() {
    var total = monthRevenue(state.payments, ym);
    var split = revenueByPlan(state.payments, PLANS, ym);
    var splitTotal = split.reduce(function (s, row) { return s + row.revenue; }, 0);
    var body = document.getElementById('revenue-body');
    body.innerHTML = split.map(function (row) {
      var plan = planById(row.planId);
      var share = total ? Math.round((row.revenue / total) * 100) : 0;
      return '<tr><td><b>' + esc(row.name) + '</b></td><td>' + formatRs(plan ? plan.price : 0) +
        '</td><td>' + row.count + '</td><td>' + formatRs(row.revenue) +
        '</td><td>' + share + '%</td></tr>';
    }).join('') +
      '<tr><td><b>Total</b></td><td></td><td>' +
      split.reduce(function (s, row) { return s + row.count; }, 0) +
      '</td><td><b>' + formatRs(total) + '</b></td><td>100%</td></tr>';
    document.getElementById('revenue-total').textContent = formatRs(total);
    document.getElementById('revenue-month').textContent = ym;
    var other = total - splitTotal;
    document.getElementById('revenue-note').textContent = other > 0
      ? formatRs(other) + ' taken this month was not a plan price, so it sits outside the split above.'
      : 'Every payment this month matches a plan price, so the split above adds up to the total.';
  }

  /* ---------- Renewals due ---------- */

  function renderRenewals() {
    var due = expiringMembers(state.members, today);
    var body = document.getElementById('renewals-body');
    body.innerHTML = due.length ? due.map(function (m) {
      var plan = planById(m.planId);
      return '<tr><td><b>' + esc(m.name) + '</b></td><td>' + m.id + '</td><td>' + esc(m.phone) +
        '</td><td>' + (plan ? plan.name : m.planId) + '</td><td>' + m.endDate +
        '</td><td><span class="status expiring">' + leftText(daysLeft(m, today)) + '</span></td></tr>';
    }).join('') : '<tr><td colspan="6" class="muted">No renewals due in the next 7 days.</td></tr>';
  }

  /* ---------- Check-in trend ---------- */

  function renderTrend() {
    var days = [];
    for (var d = 6; d >= 0; d--) days.push(addDaysStr(today, -d));
    var counts = days.map(function (date) { return checkInsForDate(state.checkIns, date).length; });
    var max = Math.max.apply(null, counts.concat([1]));
    var box = document.getElementById('trend-list');
    box.innerHTML = days.map(function (date, i) {
      var pct = Math.round((counts[i] / max) * 100);
      return '<div style="display:flex;align-items:center;gap:12px;padding:7px 0;border-bottom:1px solid var(--line)">' +
        '<span style="width:92px;flex:none" class="muted">' + dayLabel(date) +
        (date === today ? ' · today' : '') + '</span>' +
        '<span style="flex:1;height:14px;background:var(--surface-warm);border-radius:7px;overflow:hidden">' +
        '<span style="display:block;height:100%;width:' + pct + '%;background:var(--accent)"></span></span>' +
        '<b style="width:36px;text-align:right;flex:none">' + counts[i] + '</b></div>';
    }).join('');
  }

  /* ---------- Class utilisation ---------- */

  function renderClasses() {
    var body = document.getElementById('classes-body');
    body.innerHTML = CLASSES.map(function (cls) {
      var booked = classBookings(state.bookings, cls.id).length;
      var pct = cls.cap ? Math.round((booked / cls.cap) * 100) : 0;
      return '<tr><td><b>' + esc(cls.name) + '</b></td><td>' + esc(cls.days) + ' · ' + esc(cls.time) +
        '</td><td>' + booked + '</td><td>' + cls.cap + '</td><td>' +
        '<span style="display:inline-block;vertical-align:middle;width:90px;height:10px;background:var(--surface-warm);border-radius:5px;overflow:hidden">' +
        '<span style="display:block;height:100%;width:' + pct + '%;background:var(--accent)"></span></span> ' +
        pct + '%</td></tr>';
    }).join('');
  }

  renderKpis();
  renderRevenue();
  renderRenewals();
  renderTrend();
  renderClasses();
})();
