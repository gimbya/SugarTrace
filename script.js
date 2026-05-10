/* ═══════════════════════════════════════════════
   SUGARTRACE — app.js
   All interactivity: routing, logging, charts,
   quiz, dark mode, form validation, localStorage
═══════════════════════════════════════════════ */

// ── State ─────────────────────────────────────
let glucoseLogs = JSON.parse(localStorage.getItem('glucoseLogs') || '[]');
let mealLogs    = JSON.parse(localStorage.getItem('mealLogs')    || '[]');
let exerciseLogs= JSON.parse(localStorage.getItem('exerciseLogs')|| '[]');
let sleepLogs   = JSON.parse(localStorage.getItem('sleepLogs')   || '[]');
let stressLogs  = JSON.parse(localStorage.getItem('stressLogs')  || '[]');

let charts = {};
let currentPage = 'home';
let eduCategory = 'all';

// ── Page Routing ───────────────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  currentPage = name;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Highlight active nav
  document.querySelectorAll('.nav-links a').forEach((a, i) => {
    a.style.color = '';
  });

  if (name === 'dashboard') {
    setTimeout(renderDashboard, 100);
  }
  if (name === 'tracker') {
    renderGlucoseLogs();
  }
}

// ── Dark Mode ──────────────────────────────────
const themeToggle = document.getElementById('themeToggle');
const saved = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', saved);
updateToggleIcon(saved);

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateToggleIcon(next);

  // Re-render charts with new colors
  if (currentPage === 'dashboard') {
    setTimeout(renderDashboard, 50);
  }
});

function updateToggleIcon(theme) {
  document.querySelector('.toggle-icon').textContent = theme === 'dark' ? '☀' : '☽';
}

// ── Mobile Menu ────────────────────────────────
document.getElementById('hamburger').addEventListener('click', () => {
  document.getElementById('mobileMenu').classList.toggle('open');
});

function closeMobileMenu() {
  document.getElementById('mobileMenu').classList.remove('open');
}

// ── Toast ──────────────────────────────────────
function showToast(msg, duration = 2800) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

// ── Helpers ────────────────────────────────────
function fmtDate(dt) {
  if (!dt) return 'Just now';
  const d = new Date(dt);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function glucoseStatus(val) {
  if (val < 70)  return { label: 'Low', cls: 'low' };
  if (val < 140) return { label: 'Normal', cls: 'normal' };
  if (val < 200) return { label: 'High', cls: 'high' };
  return { label: 'Very High', cls: 'very-high' };
}

function save(key, arr) {
  localStorage.setItem(key, JSON.stringify(arr));
}

function getChartColors() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    text: dark ? '#f0ece6' : '#1a1714',
    text2: dark ? '#b0a89e' : '#5c564e',
    grid: dark ? '#36322c' : '#e8e2d9',
    accent: '#c0622b',
    teal: dark ? '#4aa89a' : '#2b7a6f',
    gold: dark ? '#e0b84a' : '#c89a2e',
    red: dark ? '#e05548' : '#c0362b',
    surface: dark ? '#211f1b' : '#ffffff',
  };
}

// ── Glucose Logger ─────────────────────────────
function logGlucose() {
  const val = parseFloat(document.getElementById('glucoseValue').value);
  const time = document.getElementById('glucoseTime').value;
  const notes = document.getElementById('glucoseNotes').value.trim();
  const type = document.querySelector('input[name="readingType"]:checked')?.value || 'Fasting';

  if (!val || val < 20 || val > 600) {
    showToast('⚠️ Please enter a valid glucose level (20–600 mg/dL)');
    return;
  }

  const entry = { val, type, time: time || new Date().toISOString(), notes, id: Date.now() };
  glucoseLogs.unshift(entry);
  save('glucoseLogs', glucoseLogs);

  // Update gauge
  updateGauge(val);

  renderGlucoseLogs();

  // Clear form
  document.getElementById('glucoseValue').value = '';
  document.getElementById('glucoseNotes').value = '';

  showToast(`✦ Logged: ${val} mg/dL — ${glucoseStatus(val).label}`);
}

function updateGauge(val) {
  const gauge = document.querySelector('.gauge');
  const { label, cls } = glucoseStatus(val);
  document.getElementById('gaugeValue').textContent = val;
  document.getElementById('gaugeStatus').textContent = label;
  gauge.className = 'gauge ' + cls;
}

function renderGlucoseLogs() {
  const list = document.getElementById('glucoseLogList');
  if (!list) return;
  if (glucoseLogs.length === 0) {
    list.innerHTML = '<p class="empty-state">No readings logged yet. Add your first one!</p>';
    return;
  }
  list.innerHTML = glucoseLogs.slice(0, 20).map(e => {
    const { label, cls } = glucoseStatus(e.val);
    return `<div class="log-item ${cls}">
      <div class="log-val">${e.val}<span style="font-size:0.75rem;color:var(--text-3)"> mg/dL</span></div>
      <div class="log-info">
        <div class="log-type">${e.type} · <span style="color:var(--${cls === 'normal' ? 'teal' : cls === 'low' ? 'gold' : 'red'})">${label}</span></div>
        <div class="log-time">${fmtDate(e.time)}</div>
        ${e.notes ? `<div class="log-note">${e.notes}</div>` : ''}
      </div>
    </div>`;
  }).join('');

  // Update hero glucose randomly-ish
  if (glucoseLogs.length) document.getElementById('heroGlucose').textContent = glucoseLogs[0].val;
}

function clearGlucoseLogs() {
  if (!confirm('Clear all glucose readings?')) return;
  glucoseLogs = [];
  save('glucoseLogs', glucoseLogs);
  renderGlucoseLogs();
  document.getElementById('gaugeValue').textContent = '—';
  document.getElementById('gaugeStatus').textContent = 'No reading yet';
  document.querySelector('.gauge').className = 'gauge';
  showToast('Readings cleared');
}

// ── Lifestyle Loggers ──────────────────────────
function logMeal() {
  const mealType = document.getElementById('mealType').value;
  const desc = document.getElementById('mealDescription').value.trim();
  const carbs = document.getElementById('mealCarbs').value;
  const cals = document.getElementById('mealCalories').value;
  const time = document.getElementById('mealTime').value;

  if (!desc) { showToast('⚠️ Please describe what you ate'); return; }

  const entry = { mealType, desc, carbs, cals, time: time || new Date().toISOString(), id: Date.now() };
  mealLogs.unshift(entry);
  save('mealLogs', mealLogs);

  document.getElementById('mealDescription').value = '';
  document.getElementById('mealCarbs').value = '';
  document.getElementById('mealCalories').value = '';

  renderSimpleLog('mealLogList', mealLogs, e =>
    `<div class="log-item normal">
      <div class="log-val" style="font-size:1.6rem">🍽</div>
      <div class="log-info">
        <div class="log-type">${e.mealType} ${e.carbs ? '· ' + e.carbs + 'g carbs' : ''} ${e.cals ? '· ' + e.cals + ' kcal' : ''}</div>
        <div class="log-note">${e.desc}</div>
        <div class="log-time">${fmtDate(e.time)}</div>
      </div>
    </div>`
  );

  showToast(`🍽 ${mealType} logged!`);
}

function logExercise() {
  const type = document.getElementById('exerciseType').value;
  const dur  = document.getElementById('exerciseDuration').value;
  const intensity = document.getElementById('exerciseIntensity').value;
  const notes = document.getElementById('exerciseNotes').value.trim();
  const time = document.getElementById('exerciseTime').value;

  if (!dur) { showToast('⚠️ Please enter exercise duration'); return; }

  const entry = { type, dur, intensity, notes, time: time || new Date().toISOString(), id: Date.now() };
  exerciseLogs.unshift(entry);
  save('exerciseLogs', exerciseLogs);

  document.getElementById('exerciseDuration').value = '';
  document.getElementById('exerciseNotes').value = '';

  renderSimpleLog('exerciseLogList', exerciseLogs, e =>
    `<div class="log-item normal">
      <div class="log-val" style="font-size:1.6rem">🏃</div>
      <div class="log-info">
        <div class="log-type">${e.type} · ${e.dur} min · ${e.intensity}</div>
        ${e.notes ? `<div class="log-note">${e.notes}</div>` : ''}
        <div class="log-time">${fmtDate(e.time)}</div>
      </div>
    </div>`
  );

  showToast(`🏃 ${type} session logged!`);
}

function logSleep() {
  const bedtime = document.getElementById('sleepBedtime').value;
  const wake    = document.getElementById('sleepWake').value;
  const quality = document.querySelector('input[name="sleepQuality"]:checked')?.value || 'Fair';
  const date    = document.getElementById('sleepDate').value;

  if (!bedtime || !wake) { showToast('⚠️ Please enter both bedtime and wake time'); return; }

  // Calculate duration
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wake.split(':').map(Number);
  let dur = (wh + wm/60) - (bh + bm/60);
  if (dur < 0) dur += 24; // overnight
  const durStr = dur.toFixed(1);

  const entry = { bedtime, wake, duration: durStr, quality, date: date || new Date().toISOString(), id: Date.now() };
  sleepLogs.unshift(entry);
  save('sleepLogs', sleepLogs);

  renderSimpleLog('sleepLogList', sleepLogs, e =>
    `<div class="log-item ${e.duration >= 7 ? 'normal' : 'high'}">
      <div class="log-val" style="font-size:1.6rem">😴</div>
      <div class="log-info">
        <div class="log-type">${e.duration} hours · ${e.quality} quality</div>
        <div class="log-note">${e.bedtime} → ${e.wake}</div>
        <div class="log-time">${e.date ? new Date(e.date).toLocaleDateString('en-IN') : 'Today'}</div>
      </div>
    </div>`
  );

  showToast(`😴 ${durStr} hours of sleep logged!`);
}

function logStress() {
  const level  = document.getElementById('stressLevel').value;
  const cause  = document.querySelector('input[name="stressCause"]:checked')?.value || 'Other';
  const notes  = document.getElementById('stressNotes').value.trim();
  const date   = document.getElementById('stressDate').value;

  const cls = level <= 3 ? 'normal' : level <= 6 ? 'high' : 'very-high';
  const entry = { level, cause, notes, date: date || new Date().toISOString(), id: Date.now() };
  stressLogs.unshift(entry);
  save('stressLogs', stressLogs);

  document.getElementById('stressNotes').value = '';

  renderSimpleLog('stressLogList', stressLogs, e => {
    const c = e.level <= 3 ? 'normal' : e.level <= 6 ? 'high' : 'very-high';
    return `<div class="log-item ${c}">
      <div class="log-val" style="font-size:1.6rem">🧘</div>
      <div class="log-info">
        <div class="log-type">Level ${e.level}/10 · ${e.cause}</div>
        ${e.notes ? `<div class="log-note">${e.notes}</div>` : ''}
        <div class="log-time">${e.date ? new Date(e.date).toLocaleDateString('en-IN') : 'Today'}</div>
      </div>
    </div>`;
  });

  showToast(`🧘 Stress level ${level}/10 logged`);
}

function renderSimpleLog(listId, arr, renderFn) {
  const list = document.getElementById(listId);
  if (!list) return;
  if (!arr.length) {
    list.innerHTML = '<p class="empty-state">Nothing logged yet.</p>';
    return;
  }
  list.innerHTML = arr.slice(0, 15).map(renderFn).join('');
}

function clearLogs(listId, storageKey) {
  if (!confirm('Clear all entries?')) return;
  if (storageKey === 'mealLogs') mealLogs = [];
  if (storageKey === 'exerciseLogs') exerciseLogs = [];
  if (storageKey === 'sleepLogs') sleepLogs = [];
  if (storageKey === 'stressLogs') stressLogs = [];
  localStorage.removeItem(storageKey);
  const list = document.getElementById(listId);
  if (list) list.innerHTML = '<p class="empty-state">Nothing logged yet.</p>';
  showToast('Cleared!');
}

// ── Lifestyle Tabs ─────────────────────────────
function switchTab(name, btn) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('tab-' + name).classList.add('active');

  // Render logs when tab opened
  if (name === 'meal') renderSimpleLog('mealLogList', mealLogs, e =>
    `<div class="log-item normal"><div class="log-val" style="font-size:1.6rem">🍽</div><div class="log-info"><div class="log-type">${e.mealType}</div><div class="log-note">${e.desc}</div><div class="log-time">${fmtDate(e.time)}</div></div></div>`);
  if (name === 'exercise') renderSimpleLog('exerciseLogList', exerciseLogs, e =>
    `<div class="log-item normal"><div class="log-val" style="font-size:1.6rem">🏃</div><div class="log-info"><div class="log-type">${e.type} · ${e.dur} min</div><div class="log-time">${fmtDate(e.time)}</div></div></div>`);
  if (name === 'sleep') renderSimpleLog('sleepLogList', sleepLogs, e =>
    `<div class="log-item normal"><div class="log-val" style="font-size:1.6rem">😴</div><div class="log-info"><div class="log-type">${e.duration}h · ${e.quality}</div><div class="log-time">${e.date ? new Date(e.date).toLocaleDateString('en-IN') : 'Today'}</div></div></div>`);
  if (name === 'stress') renderSimpleLog('stressLogList', stressLogs, e => {
    const c = e.level <= 3 ? 'normal' : e.level <= 6 ? 'high' : 'very-high';
    return `<div class="log-item ${c}"><div class="log-val" style="font-size:1.6rem">🧘</div><div class="log-info"><div class="log-type">Level ${e.level}/10 · ${e.cause}</div><div class="log-time">${e.date ? new Date(e.date).toLocaleDateString('en-IN') : 'Today'}</div></div></div>`;
  });
}

// ── Dashboard ──────────────────────────────────
function renderDashboard() {
  const c = getChartColors();

  // Stats
  const avgG = glucoseLogs.length
    ? Math.round(glucoseLogs.reduce((a, e) => a + e.val, 0) / glucoseLogs.length)
    : null;
  document.getElementById('dashAvgGlucose').textContent    = avgG ?? '—';
  document.getElementById('dashTotalReadings').textContent  = glucoseLogs.length;
  document.getElementById('dashExerciseSessions').textContent = exerciseLogs.length;

  const avgSleep = sleepLogs.length
    ? (sleepLogs.reduce((a, e) => a + parseFloat(e.duration || 0), 0) / sleepLogs.length).toFixed(1)
    : null;
  document.getElementById('dashAvgSleep').textContent = avgSleep ?? '—';

  // Chart defaults
  Chart.defaults.color = c.text2;
  Chart.defaults.borderColor = c.grid;

  // ── Glucose Trend Line ──
  destroyChart('glucoseChart');
  const glCtx = document.getElementById('glucoseChart').getContext('2d');
  const glData = [...glucoseLogs].reverse().slice(-14);
  charts.glucoseChart = new Chart(glCtx, {
    type: 'line',
    data: {
      labels: glData.map(e => fmtDate(e.time).split(',')[0]),
      datasets: [{
        label: 'Glucose (mg/dL)',
        data: glData.map(e => e.val),
        borderColor: c.accent,
        backgroundColor: hexAlpha(c.accent, 0.12),
        tension: 0.4,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: glData.map(e => {
          const { cls } = glucoseStatus(e.val);
          return cls === 'normal' ? c.teal : cls === 'low' ? c.gold : c.red;
        }),
        pointBorderColor: c.surface,
        pointBorderWidth: 2,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.raw} mg/dL — ${glucoseStatus(ctx.raw).label}`
          }
        }
      },
      scales: {
        y: {
          min: 40,
          grid: { color: c.grid },
          ticks: { color: c.text2 },
          title: { display: true, text: 'mg/dL', color: c.text2 }
        },
        x: { grid: { color: c.grid }, ticks: { color: c.text2, maxTicksLimit: 7 } }
      }
    }
  });

  // ── Doughnut ──
  destroyChart('glucoseDoughnut');
  const low   = glucoseLogs.filter(e => e.val < 70).length;
  const norm  = glucoseLogs.filter(e => e.val >= 70 && e.val < 140).length;
  const high  = glucoseLogs.filter(e => e.val >= 140 && e.val < 200).length;
  const vhigh = glucoseLogs.filter(e => e.val >= 200).length;

  const dCtx = document.getElementById('glucoseDoughnut').getContext('2d');
  charts.glucoseDoughnut = new Chart(dCtx, {
    type: 'doughnut',
    data: {
      labels: ['Low (<70)', 'Normal', 'High', 'Very High'],
      datasets: [{
        data: [low || 0, norm || (glucoseLogs.length ? 0 : 1), high || 0, vhigh || 0],
        backgroundColor: [c.gold, c.teal, c.accent, c.red],
        borderColor: c.surface,
        borderWidth: 3,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: c.text2, padding: 12 } }
      },
      cutout: '65%'
    }
  });

  // ── Exercise Bar ──
  destroyChart('exerciseChart');
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const today = new Date().getDay();
  const weekDurations = Array(7).fill(0);

  exerciseLogs.forEach(e => {
    const d = new Date(e.time);
    const diff = Math.floor((Date.now() - d) / 86400000);
    if (diff < 7) {
      const idx = (today - diff + 7) % 7;
      weekDurations[idx] += parseFloat(e.dur) || 0;
    }
  });

  const eLabels = Array.from({length: 7}, (_, i) => days[(today - 6 + i + 7) % 7]);
  const eData   = Array.from({length: 7}, (_, i) => weekDurations[(today - 6 + i + 7) % 7]);

  const eCtx = document.getElementById('exerciseChart').getContext('2d');
  charts.exerciseChart = new Chart(eCtx, {
    type: 'bar',
    data: {
      labels: eLabels,
      datasets: [{
        label: 'Minutes',
        data: eData,
        backgroundColor: hexAlpha(c.teal, 0.7),
        borderColor: c.teal,
        borderWidth: 1.5,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { grid: { color: c.grid }, ticks: { color: c.text2 }, title: { display: true, text: 'Minutes', color: c.text2 } },
        x: { grid: { display: false }, ticks: { color: c.text2 } }
      }
    }
  });

  // ── Stress Line ──
  destroyChart('stressChart');
  const sCtx = document.getElementById('stressChart').getContext('2d');
  const sData = [...stressLogs].reverse().slice(-14);
  charts.stressChart = new Chart(sCtx, {
    type: 'line',
    data: {
      labels: sData.map(e => e.date ? new Date(e.date).toLocaleDateString('en-IN', {day:'numeric',month:'short'}) : '—'),
      datasets: [{
        label: 'Stress Level',
        data: sData.map(e => e.level),
        borderColor: c.gold,
        backgroundColor: hexAlpha(c.gold, 0.12),
        tension: 0.4,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: c.gold,
        pointBorderColor: c.surface,
        pointBorderWidth: 2,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 10, grid: { color: c.grid }, ticks: { color: c.text2 } },
        x: { grid: { color: c.grid }, ticks: { color: c.text2, maxTicksLimit: 7 } }
      }
    }
  });

  generateInsights();
}

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

function hexAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function generateInsights() {
  const items = [];
  const list = document.getElementById('insightsList');

  if (glucoseLogs.length === 0) {
    list.innerHTML = '<p class="empty-state">Log some data to generate personalized insights.</p>';
    return;
  }

  const avg = glucoseLogs.reduce((a, e) => a + e.val, 0) / glucoseLogs.length;
  if (avg < 80) items.push({ cls: 'warn', msg: `⚠️ Your average glucose is ${Math.round(avg)} mg/dL — slightly low. Ensure you're eating regularly.` });
  else if (avg >= 80 && avg < 140) items.push({ cls: 'good', msg: `✅ Your average glucose is ${Math.round(avg)} mg/dL — in a healthy range. Keep it up!` });
  else if (avg >= 140 && avg < 180) items.push({ cls: 'warn', msg: `⚠️ Your average glucose is ${Math.round(avg)} mg/dL — slightly elevated. Consider reviewing your diet.` });
  else items.push({ cls: 'alert', msg: `🚨 Your average glucose is ${Math.round(avg)} mg/dL — consistently high. Please consult your healthcare provider.` });

  const highCount = glucoseLogs.filter(e => e.val >= 180).length;
  if (highCount > 2) items.push({ cls: 'alert', msg: `🚨 You have ${highCount} readings above 180 mg/dL. This warrants medical attention.` });

  const exerciseThisWeek = exerciseLogs.filter(e => {
    const d = new Date(e.time);
    return (Date.now() - d.getTime()) < 7 * 86400000;
  });
  if (exerciseThisWeek.length === 0) items.push({ cls: 'warn', msg: `🏃 No exercise logged this week. Even a 30-minute walk can lower blood sugar by up to 20%.` });
  else {
    const totalMins = exerciseThisWeek.reduce((a, e) => a + (parseFloat(e.dur) || 0), 0);
    if (totalMins >= 150) items.push({ cls: 'good', msg: `✅ Great! You've logged ${Math.round(totalMins)} minutes of exercise this week — meeting the 150-minute recommendation.` });
    else items.push({ cls: 'info', msg: `ℹ️ You've done ${Math.round(totalMins)} minutes this week. Aim for 150 min/week for optimal blood sugar control.` });
  }

  if (sleepLogs.length > 0) {
    const avgSleep = sleepLogs.reduce((a, e) => a + parseFloat(e.duration || 0), 0) / sleepLogs.length;
    if (avgSleep < 6) items.push({ cls: 'alert', msg: `😴 You're averaging ${avgSleep.toFixed(1)} hours of sleep — below the recommended 7–9 hours. Poor sleep raises blood sugar.` });
    else if (avgSleep >= 7) items.push({ cls: 'good', msg: `😴 You're averaging ${avgSleep.toFixed(1)} hours of sleep — good for blood sugar regulation.` });
  } else {
    items.push({ cls: 'info', msg: `😴 Start logging your sleep to see insights on how rest affects your blood glucose.` });
  }

  if (stressLogs.length > 0) {
    const avgStress = stressLogs.reduce((a, e) => a + parseFloat(e.level), 0) / stressLogs.length;
    if (avgStress > 7) items.push({ cls: 'alert', msg: `🧘 High average stress level (${avgStress.toFixed(1)}/10). Chronic stress raises cortisol and blood sugar.` });
    else if (avgStress <= 4) items.push({ cls: 'good', msg: `🧘 Your stress levels look manageable (${avgStress.toFixed(1)}/10). Well done!` });
  }

  list.innerHTML = items.map(i => `<div class="insight-item ${i.cls}">${i.msg}</div>`).join('');
}

// ── Education ──────────────────────────────────
function filterEduCategory(cat, btn) {
  eduCategory = cat;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  applyEduFilter();
}

function filterEduCards() {
  applyEduFilter();
}

function applyEduFilter() {
  const query = document.getElementById('eduSearch')?.value.toLowerCase() || '';
  document.querySelectorAll('.edu-card').forEach(card => {
    const catMatch = eduCategory === 'all' || card.dataset.category === eduCategory;
    const textMatch = card.textContent.toLowerCase().includes(query);
    card.style.display = catMatch && textMatch ? '' : 'none';
  });
}

function toggleEdu(el) {
  const detail = el.querySelector('.edu-detail');
  const btn    = el.querySelector('.expand-btn');
  const open   = detail.classList.toggle('open');
  btn.textContent = open ? 'Show less ↑' : 'Read more ↓';
}

// ── Quiz ───────────────────────────────────────
const quizData = [
  {
    q: 'What is the normal fasting blood glucose range?',
    opts: ['40–60 mg/dL', '70–99 mg/dL', '120–150 mg/dL', '200–250 mg/dL'],
    correct: 1,
    expl: 'Normal fasting blood glucose is 70–99 mg/dL. 100–125 is prediabetes; 126+ indicates diabetes.'
  },
  {
    q: 'Which type of diabetes is primarily caused by lifestyle factors?',
    opts: ['Type 1', 'Type 2', 'Gestational', 'MODY'],
    correct: 1,
    expl: 'Type 2 diabetes is strongly linked to obesity, poor diet, and physical inactivity — all modifiable factors.'
  },
  {
    q: 'What does HbA1c measure?',
    opts: ['Current blood glucose', 'Kidney function', '3-month average blood sugar', 'Insulin levels'],
    correct: 2,
    expl: 'HbA1c reflects average blood glucose over roughly 3 months. A target below 7% is recommended for most people with diabetes.'
  },
  {
    q: 'What is the "15-15 Rule" for hypoglycemia?',
    opts: [
      'Eat 15 meals, wait 15 days',
      'Eat 15g fast carbs, wait 15 minutes then recheck',
      'Walk 15 minutes, drink 15ml juice',
      'Take 15 units insulin per 15 readings'
    ],
    correct: 1,
    expl: 'For blood sugar below 70 mg/dL: eat 15g of fast-acting carbs (e.g. glucose tablets, juice), wait 15 min, then recheck.'
  },
  {
    q: 'How much exercise per week helps prevent Type 2 diabetes?',
    opts: ['30 minutes total', '150 minutes', '400 minutes', 'Exercise has no effect'],
    correct: 1,
    expl: 'At least 150 minutes of moderate exercise per week is recommended for diabetes prevention and management.'
  },
  {
    q: 'Which food has the LOWEST glycemic index?',
    opts: ['White bread', 'Brown rice', 'Lentils', 'Cornflakes'],
    correct: 2,
    expl: 'Lentils have a very low GI (~25-30). They digest slowly, causing gradual blood sugar rises — ideal for diabetics.'
  },
];

let quizIdx = 0;
let quizScore = 0;
let quizAnswered = false;

function loadQuiz() {
  quizIdx = 0;
  quizScore = 0;
  document.getElementById('quizStartBtn').style.display = 'none';
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const area = document.getElementById('quizArea');
  if (quizIdx >= quizData.length) {
    area.innerHTML = `
      <div class="quiz-score">You scored ${quizScore}/${quizData.length} 🎉</div>
      <p style="color:var(--text-2);margin-bottom:1.5rem">${quizScore >= 5 ? 'Excellent knowledge!' : quizScore >= 3 ? 'Good effort! Keep learning.' : 'Keep reading the articles above to improve!'}</p>
    `;
    document.getElementById('quizStartBtn').textContent = 'Restart Quiz';
    document.getElementById('quizStartBtn').style.display = '';
    return;
  }

  const q = quizData[quizIdx];
  quizAnswered = false;

  area.innerHTML = `
    <div style="margin-bottom:0.5rem;font-size:0.8rem;color:var(--text-3)">Question ${quizIdx + 1} of ${quizData.length}</div>
    <div class="quiz-question">${q.q}</div>
    <div class="quiz-options">
      ${q.opts.map((opt, i) => `<button class="quiz-option" onclick="answerQuiz(${i})">${opt}</button>`).join('')}
    </div>
    <div id="quizFeedback"></div>
  `;
}

function answerQuiz(chosen) {
  if (quizAnswered) return;
  quizAnswered = true;

  const q = quizData[quizIdx];
  const btns = document.querySelectorAll('.quiz-option');
  const fb   = document.getElementById('quizFeedback');

  btns.forEach((b, i) => {
    if (i === q.correct) b.classList.add('correct');
    else if (i === chosen && chosen !== q.correct) b.classList.add('wrong');
    b.onclick = null;
  });

  if (chosen === q.correct) {
    quizScore++;
    fb.innerHTML = `<div class="quiz-feedback correct">✅ Correct! ${q.expl}</div>`;
  } else {
    fb.innerHTML = `<div class="quiz-feedback wrong">❌ Not quite. ${q.expl}</div>`;
  }

  fb.innerHTML += `<button class="btn-primary" style="margin-top:0.75rem" onclick="nextQuestion()">${quizIdx < quizData.length - 1 ? 'Next Question →' : 'See Results'}</button>`;
}

function nextQuestion() {
  quizIdx++;
  renderQuizQuestion();
}

// ── Default Datetime ───────────────────────────
function setDefaultTimes() {
  const now = new Date().toISOString().slice(0, 16);
  const today = new Date().toISOString().slice(0, 10);
  ['glucoseTime','mealTime','exerciseTime'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = now;
  });
  ['sleepDate','stressDate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = today;
  });
}

// ── Init ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setDefaultTimes();
  renderGlucoseLogs();

  // Seed demo data if first visit
  if (glucoseLogs.length === 0 && localStorage.getItem('seeded') !== '1') {
    const now = Date.now();
    const demoGlucose = [98, 115, 87, 142, 108, 76, 131, 99, 163, 104];
    demoGlucose.forEach((val, i) => {
      glucoseLogs.push({
        val,
        type: ['Fasting','Post-meal','Pre-meal','Bedtime'][i % 4],
        time: new Date(now - i * 14 * 3600000).toISOString(),
        notes: '',
        id: now - i * 14 * 3600000
      });
    });

    const exerciseTypes = ['Walking','Yoga','Running','Cycling','Walking'];
    exerciseTypes.forEach((type, i) => {
      exerciseLogs.push({ type, dur: [30,45,25,40,30][i], intensity: 'Moderate', notes: '', time: new Date(now - i * 28 * 3600000).toISOString(), id: now - i * 100 });
    });

    [7.5,6.0,8.0,7.0,5.5].forEach((dur, i) => {
      sleepLogs.push({ duration: dur, quality: dur >= 7 ? 'Good' : 'Fair', bedtime: '23:00', wake: '06:30', date: new Date(now - i * 86400000).toISOString(), id: now - i * 200 });
    });

    [4,6,3,7,5].forEach((level, i) => {
      stressLogs.push({ level, cause: 'Work', notes: '', date: new Date(now - i * 86400000).toISOString(), id: now - i * 300 });
    });

    save('glucoseLogs', glucoseLogs);
    save('exerciseLogs', exerciseLogs);
    save('sleepLogs', sleepLogs);
    save('stressLogs', stressLogs);
    localStorage.setItem('seeded', '1');
    renderGlucoseLogs();
  }

  // Update gauge with latest reading
  if (glucoseLogs.length > 0) updateGauge(glucoseLogs[0].val);
});