/* IronWorks Fitness Club — gym app dashboard: members, check-in,
   classes and payments. Everything saves to localStorage at once. */
'use strict';

(function () {
  var state = loadState();
  var today = todayStr();
  var ym = today.slice(0, 7);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Inline icons for the JS-rendered rows. They are literals in the
     template strings, never inside a span JS rewrites, so a re-render
     keeps them. */
  var IC_CLOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm4.2 14.2L11 13V7h1.5v5.2l4.5 2.7-.8 1.3z"/></svg>';
  var IC_PERSON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
  var IC_CHECK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';

  function save() { saveState(state); }

  function statusOf(m) { return memberStatus(m, today); }

  function activeMembers() {
    return state.members.filter(function (m) { return statusOf(m) !== 'expired'; });
  }

  /* ---------- Tabs ---------- */

  var tabBtns = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      tabBtns.forEach(function (b) { b.classList.toggle('on', b === btn); });
      panels.forEach(function (p) {
        p.style.display = p.getAttribute('data-panel') === btn.getAttribute('data-tab') ? '' : 'none';
      });
    });
  });

  /* ---------- KPIs ---------- */

  function renderKpis() {
    /* "Active members" counts strictly active members (more than 7
       days left). Expiring members have their own KPI next to it —
       the old count lumped the two together and read 29 against a
       table that totals 36. memberCounts is the single computation
       for every surface that shows these numbers. */
    document.getElementById('k-active').textContent = memberCounts(state.members, today).active;
    document.getElementById('k-today').textContent = todayCheckIns(state.checkIns, today);
    document.getElementById('k-revenue').textContent = formatRs(monthRevenue(state.payments, ym));
    document.getElementById('k-expiring').textContent =
      state.members.filter(function (m) { return statusOf(m) === 'expiring'; }).length;
    document.getElementById('app-date').textContent = today;
  }

  /* ---------- Members ---------- */

  var memberSearch = document.getElementById('member-search');

  function renderMembers() {
    var q = memberSearch.value.trim().toLowerCase();
    var list = state.members.filter(function (m) {
      return !q || m.name.toLowerCase().indexOf(q) !== -1 ||
        m.id.toLowerCase().indexOf(q) !== -1 || m.phone.indexOf(q) !== -1;
    });
    var body = document.getElementById('members-body');
    body.innerHTML = list.length ? list.map(function (m) {
      var plan = planById(m.planId);
      var st = statusOf(m);
      var left = daysLeft(m, today);
      var leftText = st === 'expired' ? 'expired ' + Math.abs(left) + 'd ago'
        : st === 'expiring' ? left + (left === 1 ? ' day' : ' days') + ' left'
        : left + (left === 1 ? ' day' : ' days') + ' left';
      return '<tr><td><b>' + m.id + '</b></td><td>' + esc(m.name) + '</td><td>' + esc(m.phone) +
        '</td><td>' + (plan ? plan.name : m.planId) + (m.trial ? ' <span class="status">Trial</span>' : '') + '</td><td>' + m.joinDate +
        '</td><td>' + m.endDate + '<br><span class="muted small">' + leftText + '</span></td>' +
        '<td><span class="status ' + st + '">' + st + '</span></td>' +
        '<td>' + (m.trial
          ? '<button type="button" class="mini-btn primary" data-convert="' + m.id + '">Convert to paid</button> '
          : '<button type="button" class="mini-btn primary" data-renew="' + m.id + '">Renew</button> ') +
        '<button type="button" class="mini-btn" data-del="' + m.id + '">Delete</button></td></tr>';
    }).join('') : '<tr><td colspan="8" class="muted">No members match that search.</td></tr>';

    body.querySelectorAll('[data-renew]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-renew');
        var m = memberById(state.members, id);
        if (!m) return;
        state.members = renewMember(state.members, id, today);
        /* A renewal is paid for on the spot, in cash at the desk. */
        state.payments = recordPayment(state.payments, {
          memberId: id, date: today, amount: planById(m.planId).price, method: 'cash'
        });
        save();
        render();
        showToast(m.name + ' renewed — ' + formatRs(planById(m.planId).price) + ' taken.');
      });
    });
    body.querySelectorAll('[data-convert]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-convert');
        var m = memberById(state.members, id);
        if (!m) return;
        state.members = convertTrial(state.members, id, today);
        /* Converting takes the plan price on the spot, in cash at the desk. */
        state.payments = recordPayment(state.payments, {
          memberId: id, date: today, amount: planById(m.planId).price, method: 'cash'
        });
        save();
        render();
        showToast(m.name + ' is now on the ' + planById(m.planId).name + ' plan — ' + formatRs(planById(m.planId).price) + ' taken.');
      });
    });
    body.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var m = memberById(state.members, id);
        if (!m) return;
        if (!window.confirm('Delete ' + m.name + ' (' + id + ')? Their bookings and check-ins go too; payments stay on the books.')) return;
        state.members = removeMember(state.members, id);
        state.bookings = state.bookings.filter(function (bk) { return bk.memberId !== id; });
        state.checkIns = state.checkIns.filter(function (c) { return c.memberId !== id; });
        save();
        render();
        showToast(m.name + ' deleted.');
      });
    });
  }

  memberSearch.addEventListener('input', renderMembers);

  /* The trial box changes what the join button does, so its label
     follows the box: a trial takes nothing today. */
  var trialBox = document.getElementById('new-trial');
  var joinBtn = document.querySelector('#add-member-form button[type="submit"]');
  if (trialBox && joinBtn) {
    trialBox.addEventListener('change', function () {
      joinBtn.textContent = trialBox.checked ? 'Start free trial' : 'Add member & take payment';
    });
  }

  document.getElementById('add-member-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('new-name').value.trim();
    var phone = document.getElementById('new-phone').value.trim();
    var planId = document.getElementById('new-plan').value;
    var method = document.getElementById('new-method').value;
    var trial = trialBox ? trialBox.checked : false;
    if (!name) { showToast('Give the member a name.'); return; }
    if (!phone) { showToast('Add a phone number so the desk can reach them.'); return; }
    var normPhone = normalizePhone(phone);
    if (!normPhone) { showToast('That phone number does not look right — use an 03XX-XXXXXXX mobile number.'); return; }
    var res = addMember(state.members, { name: name, phone: normPhone, planId: planId, trial: trial }, today);
    if (!res.member) { showToast('That plan does not exist.'); return; }
    state.members = res.members;
    if (trial) {
      save();
      e.target.reset();
      if (joinBtn) joinBtn.textContent = 'Add member & take payment';
      render();
      showToast(res.member.name + ' is on a free trial (' + res.member.id + ') — first session on us, 7 days to use it.');
      return;
    }
    state.payments = recordPayment(state.payments, {
      memberId: res.member.id, date: today,
      amount: planById(planId).price, method: method
    });
    save();
    e.target.reset();
    render();
    showToast(res.member.name + ' joined on the ' + planById(planId).name +
      ' plan (' + res.member.id + ') — ' + formatRs(planById(planId).price) + ' taken.');
  });

  /* ---------- Check-in ---------- */

  var checkinSearch = document.getElementById('checkin-search');

  function renderCheckin() {
    var q = checkinSearch.value.trim().toLowerCase();
    var list = activeMembers().filter(function (m) {
      return !q || m.name.toLowerCase().indexOf(q) !== -1 ||
        m.id.toLowerCase().indexOf(q) !== -1;
    });
    var box = document.getElementById('checkin-list');
    box.innerHTML = list.length ? list.map(function (m) {
      var done = hasCheckedIn(state.checkIns, m.id, today);
      return '<div class="queue-item"><div><b>' + esc(m.name) + '</b> <span class="muted small">' + m.id +
        ' · ' + planById(m.planId).name + '</span></div><div>' +
        (done
          ? '<span class="status collected">Checked in</span>'
          : '<button type="button" class="mini-btn primary" data-checkin="' + m.id + '">' + IC_CHECK + 'Check in</button>') +
        '</div></div>';
    }).join('') : '<p class="muted">No active members match that search.</p>';

    box.querySelectorAll('[data-checkin]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-checkin');
        var res = checkIn(state.checkIns, id, today, timeNowStr());
        if (!res.ok) { showToast('Already checked in today.'); return; }
        state.checkIns = res.checkIns;
        save();
        render();
        showToast(memberById(state.members, id).name + ' checked in. Have a good session.');
      });
    });

    var todays = checkInsForDate(state.checkIns, today)
      .slice().sort(function (a, b) { return (a.time || '') < (b.time || '') ? 1 : -1; });
    var done = document.getElementById('today-checkins');
    done.innerHTML = todays.length ? todays.map(function (c) {
      var m = memberById(state.members, c.memberId);
      return '<div class="queue-item"><div><b>' + esc(m ? m.name : c.memberId) + '</b> <span class="muted small">' +
        c.memberId + '</span></div><span class="muted">' + esc(c.time || '') + '</span></div>';
    }).join('') : '<p class="muted">Nobody has checked in yet today.</p>';
    document.getElementById('today-count').textContent = todays.length + ' in today';
  }

  checkinSearch.addEventListener('input', renderCheckin);

  /* ---------- Classes ---------- */

  function renderClasses() {
    var box = document.getElementById('classes-list');
    var options = activeMembers().map(function (m) {
      return '<option value="' + m.id + '">' + esc(m.name) + ' (' + m.id + ')</option>';
    }).join('');
    box.innerHTML = CLASSES.map(function (cls) {
      var trainer = trainerById(cls.trainerId);
      var booked = classBookings(state.bookings, cls.id);
      var left = spotsLeft(cls, state.bookings);
      var rows = booked.length ? booked.map(function (bk) {
        var m = memberById(state.members, bk.memberId);
        return '<div class="queue-item"><div><b>' + esc(m ? m.name : bk.memberId) + '</b> <span class="muted small">' +
          bk.memberId + '</span></div><button type="button" class="mini-btn" data-cancel="' + bk.id + '">Cancel</button></div>';
      }).join('') : '<p class="muted small">Nobody booked yet.</p>';
      return '<article class="card photo-card class-card">' +
        '<img src="' + esc(cls.photo) + '" alt="' + esc(cls.name) + ' class" loading="lazy">' +
        '<div class="photo-body"><div class="row"><h3>' + esc(cls.name) + '</h3>' +
        '<span class="price">' + left + ' spots left</span></div>' +
        '<p class="meta">' + esc(cls.days) + ' · ' + IC_CLOCK + esc(cls.time) + ' · ' +
        IC_PERSON + esc(trainer ? trainer.name : '') + ' · cap ' + cls.cap + '</p>' +
        '<p class="meta">' + esc(cls.desc) + '</p>' +
        '<div class="book-row"><select data-book-select="' + cls.id + '" aria-label="Member to book">' + options +
        '</select><button type="button" class="mini-btn primary" data-book="' + cls.id + '">Book a spot</button></div>' +
        '<div style="margin-top:12px">' + rows + '</div></div></article>';
    }).join('');

    box.querySelectorAll('[data-book]').forEach(function (b) {
      b.addEventListener('click', function () {
        var cls = classById(b.getAttribute('data-book'));
        var sel = box.querySelector('[data-book-select="' + cls.id + '"]');
        var memberId = sel ? sel.value : null;
        if (!memberId) { showToast('Add a member first.'); return; }
        var res = bookClass(state.bookings, cls, memberId);
        if (!res.ok) {
          showToast(res.reason === 'full'
            ? cls.name + ' is full — no spots left.'
            : memberById(state.members, memberId).name + ' is already booked into ' + cls.name + '.');
          return;
        }
        state.bookings = res.bookings;
        save();
        render();
        showToast(memberById(state.members, memberId).name + ' booked into ' + cls.name + '.');
      });
    });
    box.querySelectorAll('[data-cancel]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.bookings = cancelBooking(state.bookings, b.getAttribute('data-cancel'));
        save();
        render();
        showToast('Booking cancelled.');
      });
    });
  }

  /* ---------- Payments ---------- */

  function renderPayments() {
    var list = monthPayments(state.payments, ym)
      .slice().sort(function (a, b) {
        return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      });
    var body = document.getElementById('payments-body');
    body.innerHTML = list.length ? list.map(function (p) {
      var m = memberById(state.members, p.memberId);
      var plan = m ? planById(m.planId) : null;
      return '<tr><td>' + p.date + '</td><td>' + esc(m ? m.name : p.memberId) + '</td><td>' +
        (plan ? plan.name : '—') + '</td><td>' + formatRs(p.amount) + '</td><td>' + esc(p.method) + '</td></tr>';
    }).join('') : '<tr><td colspan="5" class="muted">No payments taken this month yet.</td></tr>';
    document.getElementById('payments-total').textContent = formatRs(monthRevenue(state.payments, ym));
    document.getElementById('payments-month').textContent = ym;
  }

  /* Member + amount selects for the payment form. */
  function fillPaymentForm() {
    var sel = document.getElementById('pay-member');
    sel.innerHTML = state.members.map(function (m) {
      return '<option value="' + m.id + '">' + esc(m.name) + ' (' + m.id + ')</option>';
    }).join('');
    var amount = document.getElementById('pay-amount');
    var m = memberById(state.members, sel.value);
    if (m) amount.value = planById(m.planId).price;
    sel.addEventListener('change', function () {
      var mm = memberById(state.members, sel.value);
      if (mm) amount.value = planById(mm.planId).price;
    });
  }

  document.getElementById('pay-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var memberId = document.getElementById('pay-member').value;
    var amount = Math.round(Number(document.getElementById('pay-amount').value));
    var method = document.getElementById('pay-method').value;
    if (!memberId) { showToast('Pick a member first.'); return; }
    if (!isFinite(amount) || amount <= 0) { showToast('Give the payment an amount in Rs.'); return; }
    state.payments = recordPayment(state.payments, { memberId: memberId, date: today, amount: amount, method: method });
    save();
    render();
    showToast(formatRs(amount) + ' recorded for ' + memberById(state.members, memberId).name + ' (' + method + ').');
  });

  function render() {
    renderKpis();
    renderMembers();
    renderCheckin();
    renderClasses();
    renderPayments();
  }

  fillPaymentForm();
  render();
})();
