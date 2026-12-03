document.addEventListener('DOMContentLoaded', function () {
  var loginScreen = document.getElementById('loginScreen');
  var dashboard = document.getElementById('dashboard');
  var tabLogin = document.getElementById('tabLogin');
  var tabSignup = document.getElementById('tabSignup');
  var loginForm = document.getElementById('loginForm');
  var signupForm = document.getElementById('signupForm');
  var authError = document.getElementById('authError');
  var historyFilter = 'all';

  function getUser() { return JSON.parse(localStorage.getItem('healthmate_current') || 'null'); }
  function getMeds() { var u = getUser(); return u ? JSON.parse(localStorage.getItem('healthmate_meds_' + u.email) || '[]') : []; }
  function saveMeds(m) { var u = getUser(); localStorage.setItem('healthmate_meds_' + u.email, JSON.stringify(m)); }
  function getStatus(m) {
    if (m.taken) return 'taken';
    var dt = new Date(m.date + 'T' + m.time);
    if (dt < new Date()) return 'missed';
    return 'pending';
  }

  function switchAuth(mode) {
    tabLogin.classList.toggle('active', mode === 'login');
    tabSignup.classList.toggle('active', mode === 'signup');
    loginForm.classList.toggle('hidden', mode !== 'login');
    signupForm.classList.toggle('hidden', mode !== 'signup');
    if (authError) authError.innerText = '';
  }
  function showDashboard() {
    loginScreen.style.display = 'none';
    dashboard.style.display = 'flex';
    dashboard.removeAttribute('hidden');
  }
  function showLogin() {
    dashboard.style.display = 'none';
    loginScreen.style.display = 'flex';
    loginScreen.removeAttribute('hidden');
  }

  // SIDEBAR
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sidebarOverlay');
  var menuBtn = document.getElementById('menuBtn');
  var closeBtn = document.getElementById('closeSidebarBtn');
  function isMobile() { return window.innerWidth <= 900; }
  function openSidebar() {
    if (isMobile()) {
      sidebar.classList.add('open');
      sidebar.style.transform = 'translateX(0)';
      if (overlay) overlay.classList.remove('hidden');
    } else {
      sidebar.classList.toggle('collapsed');
      sidebar.style.transform = '';
    }
  }
  function closeSidebarMobile() {
    if (!sidebar) return;
    sidebar.classList.remove('open');
    if (isMobile()) sidebar.style.transform = 'translateX(-110%)';
    else sidebar.style.transform = '';
    if (overlay) overlay.classList.add('hidden');
  }
  function toggleSidebar() {
    if (isMobile() && sidebar.classList.contains('open')) closeSidebarMobile();
    else openSidebar();
  }
  if (menuBtn) menuBtn.addEventListener('click', toggleSidebar);
  if (closeBtn) closeBtn.addEventListener('click', closeSidebarMobile);
  if (overlay) overlay.addEventListener('click', closeSidebarMobile);
  window.addEventListener('resize', function () { if (!isMobile()) closeSidebarMobile(); });
    // DARK MODE - sidebar bottom
  var darkBtn = document.getElementById('darkModeBtn');
  function applyTheme() {
    var saved = localStorage.getItem('healthmate_theme') || 'dark';
    var isLight = saved === 'light';
    document.body.classList.toggle('light-mode', isLight);
    if (darkBtn) darkBtn.innerHTML = isLight ? '<span class="dark-icon">☀️</span><span class="nav-text">Light Mode</span>' : '<span class="dark-icon">🌙</span><span class="nav-text">Dark Mode</span>';
  }
  if (darkBtn) darkBtn.addEventListener('click', function () {
    var isLight = document.body.classList.contains('light-mode');
    localStorage.setItem('healthmate_theme', isLight ? 'dark' : 'light');
    applyTheme();
  });
  applyTheme();
  if (tabLogin) tabLogin.addEventListener('click', function () { switchAuth('login'); });
  if (tabSignup) tabSignup.addEventListener('click', function () { switchAuth('signup'); });

  if (signupForm) signupForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = Object.fromEntries(new FormData(signupForm));
    var users = JSON.parse(localStorage.getItem('healthmate_users') || '{}');
    if (users[data.email]) { authError.innerText = 'This email already has an account. Please Log In.'; return switchAuth('login'); }
    users[data.email] = data;
    localStorage.setItem('healthmate_users', JSON.stringify(users));
    localStorage.setItem('healthmate_current', JSON.stringify(data));
    localStorage.setItem('healthmate_meds_' + data.email, '[]');
    startApp();
  });

  if (loginForm) loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = Object.fromEntries(new FormData(loginForm));
    var users = JSON.parse(localStorage.getItem('healthmate_users') || '{}');
    var user = users[data.email];
    if (!user || user.password !== data.password) { authError.innerText = 'Wrong email or password.'; return; }
    localStorage.setItem('healthmate_current', JSON.stringify(user));
    startApp();
  });

  var logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', function () { localStorage.removeItem('healthmate_current'); showLogin(); });

  document.querySelectorAll('.nav-btn[data-page]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.page').forEach(function (p) { p.classList.add('hidden'); });
      document.getElementById('page-' + btn.dataset.page).classList.remove('hidden');
      document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
     if (btn.dataset.page === 'profile') fillProfile();
      if (isMobile()) closeSidebarMobile();
      render();
    });
  });

  var addMedBtn = document.getElementById('addMedBtn');
  if (addMedBtn) addMedBtn.addEventListener('click', function () {
    var f = new FormData(document.getElementById('medForm'));
    var d = Object.fromEntries(f);
    if (!d.name || !d.dose || !d.date || !d.time) return alert('Fill name, dose, date and time');
    var meds = getMeds();
    meds.push({ id: Date.now(), name: d.name, dose: d.dose, date: d.date, time: d.time, taken: false, notified: false });
    saveMeds(meds);
    document.getElementById('medForm').reset();
    document.querySelector('.nav-btn[data-page="home"]').click();
    render();
  });

  var dateInput = document.querySelector('#medForm input[name="date"]');
  if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);

  document.querySelectorAll('.pill-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.pill-btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active'); historyFilter = b.dataset.filter; render();
    });
  });
  var filterMed = document.getElementById('filterMed');
  if (filterMed) filterMed.addEventListener('change', render);
  var printBtn = document.getElementById('printReportBtn');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
  var allowBtn = document.getElementById('allowNotifBtn');
  if (allowBtn) allowBtn.addEventListener('click', function () { Notification.requestPermission().then(function (p) { alert('Notifications: ' + p); }); });
  var testBtn = document.getElementById('testReminderBtn');
  if (testBtn) testBtn.addEventListener('click', function () { showReminder('Test - Paracetamol 500mg'); });

  function showReminder(text) {
    var pop = document.getElementById('reminderPopup');
    if (pop) { document.getElementById('popupText').innerText = text; pop.classList.remove('hidden'); }
    if (Notification.permission === 'granted') { try { new Notification('HealthMate: Time to take medication', { body: text }); } catch (e) {} }
  }
  function checkReminders() {
    if (!getUser()) return;
    var meds = getMeds(); var changed = false; var now = new Date();
    meds.forEach(function (m) {
      if (m.taken || m.notified) return;
      var dt = new Date(m.date + 'T' + m.time);
      var diffMin = (dt - now) / 60000;
      if (diffMin <= 0 && diffMin > -5) { showReminder(m.name + ' ' + m.dose + ' at ' + m.time); m.notified = true; changed = true; }
    });
    if (changed) saveMeds(meds);
  }
  setInterval(checkReminders, 30000);

  function startApp() {
    var user = getUser(); if (!user) return;
    showDashboard();
    var firstName = user.name.split(' ')[0];
    document.getElementById('userName').innerText = firstName;
    document.getElementById('sidebarName').innerText = user.name;
    
    document.getElementById('avatarLetter').innerText = user.name.charAt(0).toUpperCase();
    var topUser = document.getElementById('topbarUser');
    if (topUser) topUser.innerText = 'Hi, ' + firstName;
    var hour = new Date().getHours();
    document.getElementById('greetWord').innerText = hour < 12 ? 'Good morning,' : hour < 17 ? 'Good afternoon,' : 'Good evening,';
    render();
  }

    // EDIT PROFILE
  function fillProfile() {
    var user = getUser(); if (!user) return;
    var pf = document.getElementById('profileForm');
    if (pf) {
      pf.name.value = user.name || '';
      pf.email.value = user.email || '';
      pf.phone.value = user.phone || '';
      pf.age.value = user.age || '';
      document.getElementById('profileTitle').innerText = 'Hi, ' + user.name.split(' ')[0];
      document.getElementById('profileAvatar').innerText = user.name.charAt(0).toUpperCase();
    }
  }
  var profileForm = document.getElementById('profileForm');
  if (profileForm) profileForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = Object.fromEntries(new FormData(profileForm));
    var users = JSON.parse(localStorage.getItem('healthmate_users') || '{}');
    var oldUser = getUser();
    if (d.email !== oldUser.email && users[d.email]) { document.getElementById('profileMsg').innerText = 'That email is already used.'; return; }
    delete users[oldUser.email];
        var updated = { ...oldUser, name: d.name, email: d.email, phone: d.phone, age: d.age };
    // Keep age private - never show it, but keep it saved if it exists
    users[d.email] = updated;
    localStorage.setItem('healthmate_users', JSON.stringify(users));
    localStorage.setItem('healthmate_current', JSON.stringify(updated));
    // Move meds to new email key if email changed
    if (d.email !== oldUser.email) {
      var meds = JSON.parse(localStorage.getItem('healthmate_meds_' + oldUser.email) || '[]');
      localStorage.setItem('healthmate_meds_' + d.email, JSON.stringify(meds));
    }
    document.getElementById('profileMsg').innerText = 'Saved! Contact info updated.';
    document.getElementById('userName').innerText = d.name.split(' ')[0];
    document.getElementById('sidebarName').innerText = d.name;
    var topUser = document.getElementById('topbarUser'); if (topUser) topUser.innerText = 'Hi, ' + d.name.split(' ')[0];
        fillProfile();
  });

  var passwordForm = document.getElementById('passwordForm');
  if (passwordForm) passwordForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = Object.fromEntries(new FormData(passwordForm));
    var user = getUser();
    var users = JSON.parse(localStorage.getItem('healthmate_users') || '{}');
    if (d.current !== user.password) { document.getElementById('passwordMsg').innerText = 'Current password is wrong.'; return; }
    if (d.new !== d.confirm) { document.getElementById('passwordMsg').innerText = 'New passwords do not match.'; return; }
    user.password = d.new;
    users[user.email] = user;
    localStorage.setItem('healthmate_users', JSON.stringify(users));
    localStorage.setItem('healthmate_current', JSON.stringify(user));
    document.getElementById('passwordMsg').innerText = 'Password updated!';
    passwordForm.reset();
  });

  function render() {
    var user = getUser(); if (!user) return;
    var meds = getMeds();
    var records = meds.map(function (m) { return { name: m.name, dose: m.dose, date: m.date, time: m.time, status: getStatus(m) }; });
    var taken = records.filter(function (r) { return r.status === 'taken'; }).length;
    var missed = records.filter(function (r) { return r.status === 'missed'; }).length;
    var total = records.length;
    var adh = total ? Math.round(taken / total * 100) : 0;
    document.getElementById('doseCount').innerText = taken + '/' + total;
    var next = meds.filter(function (m) { return getStatus(m) === 'pending'; }).sort(function (a, b) { return new Date(a.date + 'T' + a.time) - new Date(b.date + 'T' + b.time); })[0];
    document.getElementById('nextDoseTitle').innerText = next ? next.name + ' ' + next.dose : 'No doses';
    document.getElementById('nextDoseSub').innerText = next ? 'Next on ' + next.date + ' at ' + next.time : 'Add a medication to see your schedule.';
    document.getElementById('todayDate').innerText = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    var todayStr = new Date().toISOString().slice(0, 10);
    var todayMeds = meds.filter(function (m) { return m.date === todayStr; });
    function medHtml(m) {
      var s = getStatus(m);
      var pill = s === 'taken' ? '<span class="pill pill-taken">Taken</span>' : s === 'missed' ? '<span class="pill pill-missed">Missed</span>' : '<span class="pill pill-pending">Pending</span>';
      return '<div class="dose-item"><div><b>' + m.name + '</b><br><span>' + m.dose + ' - ' + m.date + ' ' + m.time + '</span></div>' + pill + '<button class="btn-small" data-id="' + m.id + '">' + (m.taken ? 'Undo' : 'Mark Taken') + '</button></div>';
    }
    document.getElementById('todayList').innerHTML = todayMeds.map(medHtml).join('');
    document.getElementById('todayEmpty').style.display = todayMeds.length ? 'none' : 'block';
    document.getElementById('medList').innerHTML = meds.map(medHtml).join('') || 'No medications yet.';
    var remList = document.getElementById('reminderList');
    if (remList) remList.innerHTML = meds.filter(function (m) { return getStatus(m) === 'pending'; }).map(medHtml).join('') || 'No upcoming reminders.';
    var statAdh = document.getElementById('statAdh');
    if (statAdh) {
      statAdh.innerText = adh + '%';
      document.getElementById('statTaken').innerText = taken;
      document.getElementById('statMissed').innerText = missed;
      var sel = document.getElementById('filterMed');
      var names = ['all'].concat(meds.map(function (m) { return m.name; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
      var cur = sel.value || 'all';
      sel.innerHTML = names.map(function (n) { return '<option value="' + n + '">' + (n === 'all' ? 'All medications' : n) + '</option>'; }).join('');
      sel.value = names.indexOf(cur) > -1 ? cur : 'all';
      var filtered = records.filter(function (r) {
        if (historyFilter !== 'all' && r.status !== historyFilter) return false;
        if (sel.value !== 'all' && r.name !== sel.value) return false;
        return true;
      });
      document.getElementById('historyList').innerHTML = filtered.map(function (r) {
        var pill = r.status === 'taken' ? '<span class="pill pill-taken">Taken</span>' : r.status === 'missed' ? '<span class="pill pill-missed">Missed</span>' : '<span class="pill pill-pending">Pending</span>';
        return '<div class="dose-item"><div><b>' + r.name + ' ' + r.dose + '</b><br><span>' + r.date + ' at ' + r.time + '</span></div>' + pill + '</div>';
      }).join('');
      document.getElementById('historyEmpty').style.display = filtered.length ? 'none' : 'block';
    }
    document.querySelectorAll('.btn-small[data-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.dataset.id);
        var all = getMeds();
        var m = all.find(function (x) { return x.id === id; });
        m.taken = !m.taken;
        if (m.taken) m.takenAt = new Date().toLocaleString();
        saveMeds(all); render();
      });
    });
    var grid = document.getElementById('weekGrid');
    if (grid) { grid.innerHTML = ''; for (var i = 0; i < 28; i++) { var b = document.createElement('button'); b.className = 'week-day'; grid.appendChild(b); } }
  }

  if (localStorage.getItem('healthmate_current')) startApp(); else showLogin();
});