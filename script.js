// ============================================================
// 数据存储层
// ============================================================
const STORAGE_KEY = 'studyCheckinData';

const DEFAULT_DAILY_ITEMS = [
  { id: 'exercise', icon: '🏃', name: '运动', desc: '保持身体健康' },
  { id: 'water', icon: '💧', name: '喝很多水', desc: '每天8杯水以上' },
  { id: 'task', icon: '📝', name: '完成今日学习任务', desc: '今日事今日毕' },
  { id: 'focus', icon: '🎯', name: '专注时长超过一小时', desc: '深度专注成就高效' }
];

// 所有面板的定义（id -> 渲染函数）
const PANEL_DEFS = {
  timer:       { label: '⏱ 今日学习时间 + 三段式打卡', render: renderTimerPanel, single: true },
  schedule:    { label: '📅 周日程表', render: renderSchedulePanel, single: true },
  exam:        { label: '⏰ 考试倒计时', render: renderExamPanel, single: true },
  daily:       { label: '✅ 每日打卡 + 📋 任务', render: renderDailyTaskPanel, single: true },
  stats:       { label: '📊 统计看板', render: renderStatsPanel, single: true },
  history:     { label: '📈 历史数据总览', render: renderHistoryPanel, single: true }
};

function getDefaultData() {
  return {
    dailyItems: DEFAULT_DAILY_ITEMS.map(i => ({ ...i })),
    sessions: {},
    todayFocusSeconds: 0,
    focusRecords: [],
    streak: 0, longestStreak: 0,
    checkinHistory: {},
    tasks: [],
    dailyRecords: {},
    themeKey: '#C4B7A6',
    focusSessions: [],
    exams: [],
    panelOrder: ['timer', 'schedule', 'exam', 'daily', 'stats', 'history']
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      const m = { ...getDefaultData(), ...data };
      if (!m.dailyItems || !m.dailyItems.length) m.dailyItems = DEFAULT_DAILY_ITEMS.map(i => ({ ...i }));
      if (!m.panelOrder || !m.panelOrder.length) m.panelOrder = getDefaultData().panelOrder;
      return m;
    }
  } catch(e) {}
  return getDefaultData();
}

function saveData() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appData)); } catch(e) {} }

const appData = loadData();
const today = getTodayStr();

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDateDisplay(dateStr) {
  const d = new Date(dateStr);
  return `${d.getMonth()+1}月${d.getDate()}日 星期${['日','一','二','三','四','五','六'][d.getDay()]}`;
}

function getWeekDates(startDate) {
  const base = startDate ? new Date(startDate) : new Date();
  const diff = base.getDay() === 0 ? 6 : base.getDay() - 1;
  const mon = new Date(base); mon.setDate(base.getDate() - diff);
  return Array.from({length:7}, (_,i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  });
}

function hexToRgb(h) { return { r: parseInt(h.slice(1,3),16), g: parseInt(h.slice(3,5),16), b: parseInt(h.slice(5,7),16) }; }

// ============================================================
// 主题
// ============================================================
const THEMES = {
  '#C4B7A6':{name:'莫兰迪灰褐',bg:'#F0EDE8',header:'#E8E3DA',card:'#FBF9F6',accent:'#C4B7A6',text:'#7C6F64',textStrong:'#A58B72',border:'#EDE9E2',subBg:'#F5F2EE',light:'#DCD5CB'},
  '#B5A88C':{name:'大地米色',bg:'#EDE8DE',header:'#E3DCD0',card:'#FAF7F2',accent:'#B5A88C',text:'#706657',textStrong:'#9A8B72',border:'#E8E2D6',subBg:'#F2EDE4',light:'#D5CCBC'},
  '#9CA3AF':{name:'高级灰蓝',bg:'#E8ECF0',header:'#DCE1E8',card:'#F8F9FA',accent:'#9CA3AF',text:'#5C6370',textStrong:'#788091',border:'#E4E8ED',subBg:'#F0F2F5',light:'#D1D6DE'},
  '#A8B5A0':{name:'雾霾绿',bg:'#E8EDE4',header:'#DCE3D5',card:'#F7F9F5',accent:'#A8B5A0',text:'#5E6B56',textStrong:'#7E8E74',border:'#E3E8DD',subBg:'#EFF3EB',light:'#CED6C5'},
  '#C4A4A4':{name:'莫兰迪粉',bg:'#F0E8E8',header:'#E8DDDD',card:'#FBF7F7',accent:'#C4A4A4',text:'#735D5D',textStrong:'#9A7A7A',border:'#EDE2E2',subBg:'#F5EEEE',light:'#DCCCCC'},
  '#A8A0C4':{name:'丁香紫',bg:'#EBE8F0',header:'#E0DCE8',card:'#F9F7FB',accent:'#A8A0C4',text:'#5C5670',textStrong:'#7A729A',border:'#E6E2ED',subBg:'#F1EEF5',light:'#D4D0DE'}
};
const ts = document.createElement('style'); document.head.appendChild(ts);

function applyTheme(key) {
  const t = THEMES[key]; if (!t) return;
  const a = hexToRgb(t.accent);
  ts.textContent = `
    body{background:${t.bg}!important}header{background:${t.header}!important}
    .card,.modal{background:${t.card}!important;box-shadow:0 2px 12px rgba(${a.r},${a.g},${a.b},0.08)!important}
    .card-header,.modal-header{border-color:${t.border}!important}
    .card-header h2,.modal-header h3,.header-left h1{color:${t.text}!important}
    .stat-item,.history-stat-item,.chart-container,.schedule-table th,.exam-item-card{background:${t.subBg}!important}
    .stat-value,.history-stat-value{color:${t.text}!important}
    .stat-label,.history-stat-label,.chart-legend,.modal-hint,.exam-date-label,.exam-countdown-label,.exam-empty,.schedule-table .time-col{color:${t.textStrong}!important}
    .btn-primary,.btn-float-start,.btn-add{background:${t.accent}!important;color:#FBF9F6!important}
    .btn-primary:disabled,.btn-float-start:disabled{background:${t.light}!important}
    .btn-pause{background:${t.light}!important}
    .btn-reset,.btn-edit-daily{background:${t.subBg}!important;color:${t.text}!important}
    .btn-reset:hover,.btn-edit-daily:hover{background:${t.border}!important}
    .session-checkbox:checked+.check-label,.daily-checkbox:checked+.check-label{background:${t.accent}!important;border-color:${t.accent}!important}
    .check-label{border-color:${t.light}!important}
    .progress-fill{background:linear-gradient(90deg,${t.accent},${t.textStrong})!important}
    .progress-bar,.task-progress{background:${t.subBg}!important}
    .legend-dot-bar{background:${t.accent}!important}
    .legend-dot-line{background:${t.textStrong}!important}
    .header-right .streak{background:${t.light}!important;color:${t.text}!important}
    .header-right .streak strong,.today-summary strong{color:${t.textStrong}!important}
    .timer-display,.float-timer-display,.schedule-nav span,.exam-countdown{color:${t.text}!important}
    .exam-countdown.urgent{color:#C4A4A4!important}
    .exam-name{color:${t.text}!important}
    .today-summary{color:${t.textStrong}!important}
    .session-name,.daily-name,.task-text,.schedule-table th{color:${t.text}!important}
    .session-time,.daily-desc,.session-duration,.task-text.completed{color:${t.textStrong}!important}
    .daily-item,.session-item,.edit-daily-row,.layout-item{border-color:${t.border}!important}
    .task-item,.schedule-table td{border-color:${t.border}!important}
    .task-input-group input,.form-input,.edit-daily-name-input{border-color:${t.border}!important;background:${t.card}!important;color:${t.text}!important}
    .task-input-group input:focus,.form-input:focus,.edit-daily-name-input:focus{border-color:${t.accent}!important}
    .float-timer{background:${t.card}!important}
    .float-timer-header{background:${t.header}!important}
    .float-timer-title{color:${t.text}!important}
    .btn-float-toggle{background:${t.light}!important;color:${t.text}!important}
    footer,.schedule-block{color:${t.textStrong}!important}
    .timer-colon{color:${t.textStrong}!important}
    .schedule-block{background:${t.accent}!important;color:#FBF9F6!important}
    .exam-delete-btn,.layout-drag-handle{color:${t.light}!important}
  `;
  document.querySelectorAll('.theme-dot').forEach(d => d.classList.toggle('active', d.dataset.color === key));
  appData.themeKey = key; saveData();
}

function initTheme() {
  document.querySelectorAll('.theme-dot').forEach(d => d.addEventListener('click', function() { applyTheme(this.dataset.color); }));
  applyTheme(appData.themeKey || '#C4B7A6');
}

// ============================================================
// 面板渲染引擎
// ============================================================
const panelContainer = document.getElementById('panelContainer');

function renderAllPanels() {
  panelContainer.innerHTML = '';
  appData.panelOrder.forEach(pid => {
    if (PANEL_DEFS[pid]) PANEL_DEFS[pid].render();
  });
}

// ===== 面板1: 计时器 + 三段式 =====
function renderTimerPanel() {
  const div = document.createElement('div'); div.className = 'row';
  div.innerHTML = `
    <div class="card study-time-card">
      <div class="card-header"><h2>⏱ 今日学习时间</h2></div>
      <div class="card-body">
        <div class="timer-display"><span id="timerHours">00</span><span class="timer-colon">:</span><span id="timerMinutes">00</span><span class="timer-colon">:</span><span id="timerSeconds">00</span></div>
        <div class="timer-controls">
          <button class="btn btn-primary" id="startBtn">▶ 开始学习</button>
          <button class="btn btn-pause" id="pauseBtn" disabled>⏸ 暂停</button>
          <button class="btn btn-reset" id="resetBtn">⬛ 结束</button>
        </div>
        <div class="today-summary"><p>今日已专注 <strong id="todayTotalTime">0</strong> 分钟 | 时段: <span id="currentSessionLabel">未开始</span></p></div>
      </div>
    </div>
    <div class="card session-card">
      <div class="card-header"><h2>📖 三段式学习打卡</h2></div>
      <div class="card-body">
        ${['morning','afternoon','evening'].map((s,i) => `
          <div class="session-item" data-session="${s}">
            <div class="session-info"><span class="session-icon">${['🌅','☀️','🌙'][i]}</span><div><span class="session-name">${['上午','下午','晚上'][i]}</span><span class="session-time">${['08:00 - 12:00','14:00 - 18:00','19:00 - 23:00'][i]}</span></div></div>
            <div class="session-check"><span class="session-duration" id="${s}Duration">0 min</span><input type="checkbox" id="${s}Check" class="session-checkbox"><label for="${s}Check" class="check-label"></label></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  panelContainer.appendChild(div);
  // 绑定计时器按钮
  bindTimerButtons();
  bindSessionCheckboxes();
}

// ===== 面板2: 周日程表 =====
function renderSchedulePanel() {
  const div = document.createElement('div'); div.className = 'card schedule-card';
  div.innerHTML = `
    <div class="card-header"><h2>📅 周日程表</h2></div>
    <div class="card-body">
      <div class="schedule-nav">
        <button class="btn btn-small" id="prevWeekBtn">◀ 上一周</button>
        <span id="scheduleWeekLabel">本周</span>
        <button class="btn btn-small" id="nextWeekBtn">下一周 ▶</button>
      </div>
      <div class="schedule-container">
        <table class="schedule-table"><thead><tr id="scheduleHeader"><th class="time-col">时间</th></tr></thead><tbody id="scheduleBody"></tbody></table>
      </div>
    </div>
  `;
  panelContainer.appendChild(div);
  bindScheduleControls();
  renderScheduleTable();
}

// ===== 面板3: 考试倒计时 =====
function renderExamPanel() {
  const div = document.createElement('div'); div.className = 'card exam-countdown-card';
  div.innerHTML = `
    <div class="card-header"><h2>⏰ 考试倒计时</h2><button class="btn btn-small btn-edit-daily" id="manageExamBtn">✏️ 管理</button></div>
    <div class="card-body"><div id="examGrid" class="exam-grid"></div></div>
  `;
  panelContainer.appendChild(div);
  document.getElementById('manageExamBtn')?.addEventListener('click', openExamModal);
  renderExamGrid();
}

function renderExamGrid() {
  const grid = document.getElementById('examGrid');
  if (!grid) return;
  if (!appData.exams || appData.exams.length === 0) {
    grid.innerHTML = '<div class="exam-empty">还没有考试，点击右上角 ✏️ 管理 添加</div>';
    return;
  }
  const now = new Date();
  grid.innerHTML = appData.exams.map((e, idx) => {
    const examDate = new Date(e.date);
    const diffMs = examDate - now;
    let countdown, label, urgent = false;
    if (diffMs <= 0) { countdown = '00'; label = '已过期'; urgent = true; }
    else {
      const days = Math.floor(diffMs / (1000*60*60*24));
      const hours = Math.floor((diffMs % (1000*60*60*24)) / (1000*60*60));
      if (days >= 1) { countdown = days; label = '天'; }
      else { countdown = hours; label = '小时'; urgent = true; }
    }
    const dateStr = `${examDate.getFullYear()}/${String(examDate.getMonth()+1).padStart(2,'0')}/${String(examDate.getDate()).padStart(2,'0')}`;
    return `<div class="exam-item-card">
      <div class="exam-name">${e.name}</div>
      <div class="exam-countdown${urgent?' urgent':''}">${countdown}</div>
      <div class="exam-countdown-label">${label}</div>
      <div class="exam-date-label">${dateStr}</div>
      <button class="exam-delete-btn" data-exam-idx="${idx}">🗑 删除</button>
    </div>`;
  }).join('');
  // 删除事件
  grid.querySelectorAll('.exam-delete-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const idx = parseInt(this.dataset.examIdx);
      appData.exams.splice(idx, 1);
      saveData();
      renderExamGrid();
      updateCountdownInterval();
    });
  });
}

let countdownTimer = null;
function updateCountdownInterval() {
  if (countdownTimer) clearInterval(countdownTimer);
  if (appData.exams && appData.exams.length > 0) {
    countdownTimer = setInterval(renderExamGrid, 60000);
  }
}

// ===== 面板4: 每日打卡 + 任务 =====
function renderDailyTaskPanel() {
  const div = document.createElement('div'); div.className = 'row';
  div.innerHTML = `
    <div class="card daily-card">
      <div class="card-header"><h2>✅ 每日打卡</h2><button class="btn btn-small btn-edit-daily" id="editDailyBtn">✏️ 编辑</button></div>
      <div class="card-body daily-items-container" id="dailyItemsContainer"></div>
    </div>
    <div class="card task-card">
      <div class="card-header"><h2>📋 任务完成情况</h2><div class="task-progress"><span id="taskProgressText">0/0</span></div></div>
      <div class="card-body">
        <div class="progress-bar-container"><div class="progress-bar"><div class="progress-fill" id="taskProgressFill" style="width:0%"></div></div><span class="progress-percent" id="taskProgressPercent">0%</span></div>
        <div class="task-list" id="taskList"></div>
        <div class="task-input-group"><input type="text" id="taskInput" placeholder="添加新任务..." maxlength="50"><button class="btn btn-add" id="addTaskBtn">+</button></div>
      </div>
    </div>
  `;
  panelContainer.appendChild(div);
  bindDailyCheckboxes();
  bindTaskButtons();
  renderDailyItems();
  renderTasks();
}

// ===== 面板5: 统计看板 =====
function renderStatsPanel() {
  const div = document.createElement('div'); div.className = 'card stats-card';
  div.innerHTML = `
    <div class="card-header"><h2>📊 统计看板</h2></div>
    <div class="card-body">
      <div class="stats-grid">
        ${[
          {icon:'📅',label:'本周学习天数',id:'weekDays',val:'0 天'},
          {icon:'⏰',label:'本周总时长',id:'weekHours',val:'0 小时'},
          {icon:'🔥',label:'最长连续打卡',id:'longestStreak',val:'0 天'},
          {icon:'✅',label:'今日打卡完成',id:'todayCompleted',val:'0/4'},
          {icon:'📚',label:'已完成任务',id:'completedTasks',val:'0'},
          {icon:'🎯',label:'任务完成率',id:'taskRate',val:'0%'}
        ].map(s => `<div class="stat-item"><span class="stat-icon">${s.icon}</span><span class="stat-label">${s.label}</span><span class="stat-value" id="${s.id}">${s.val}</span></div>`).join('')}
      </div>
    </div>
  `;
  panelContainer.appendChild(div);
}

// ===== 面板6: 历史数据总览 =====
function renderHistoryPanel() {
  const div = document.createElement('div'); div.className = 'card history-card';
  div.innerHTML = `
    <div class="card-header"><h2>📈 历史数据总览</h2></div>
    <div class="card-body">
      <div class="history-stats-grid">
        ${[
          {icon:'🗓️',label:'累计学习天数',id:'totalDays',val:'0 天'},
          {icon:'⏱️',label:'累计专注时长',id:'totalHours',val:'0 小时'},
          {icon:'🏆',label:'累计打卡次数',id:'totalCheckins',val:'0 次'},
          {icon:'📋',label:'累计完成任务',id:'totalCompletedTasks',val:'0 个'},
          {icon:'📊',label:'日均专注时长',id:'avgDailyMinutes',val:'0 分钟'},
          {icon:'💪',label:'打卡成功率',id:'checkinRate',val:'0%'}
        ].map(s => `<div class="history-stat-item"><span class="history-stat-icon">${s.icon}</span><span class="history-stat-label">${s.label}</span><span class="history-stat-value" id="${s.id}">${s.val}</span></div>`).join('')}
      </div>
      <div class="chart-container"><canvas id="historyChart" width="900" height="260"></canvas></div>
      <div class="chart-legend"><span class="legend-item"><span class="legend-dot legend-dot-bar"></span>专注时长（分钟）</span><span class="legend-item"><span class="legend-dot legend-dot-line"></span>打卡完成</span></div>
    </div>
  `;
  panelContainer.appendChild(div);
}

// ============================================================
// 专注弹窗
// ============================================================
let currentSessionPlan = '', currentSessionTaskId = '', currentSessionExam = '', currentSessionStartTime = null;

const startModal = document.getElementById('startSessionModal');
const endModal = document.getElementById('endSessionModal');
const sessionPlanInput = document.getElementById('sessionPlanInput');
const sessionTaskSelect = document.getElementById('sessionTaskSelect');
const sessionExamInput = document.getElementById('sessionExamInput');
const sessionActualInput = document.getElementById('sessionActualInput');
const endSessionPlanHint = document.getElementById('endSessionPlanHint');
const endSessionDuration = document.getElementById('endSessionDuration');
const currentSessionLabel = document.getElementById('currentSessionLabel');

function openStartModal() {
  sessionTaskSelect.innerHTML = '<option value="">— 不关联 —</option>';
  appData.tasks.forEach(t => {
    const o = document.createElement('option'); o.value = t.id; o.textContent = t.text; sessionTaskSelect.appendChild(o);
  });
  sessionPlanInput.value = ''; sessionExamInput.value = '';
  startModal.style.display = 'flex'; setTimeout(() => sessionPlanInput.focus(), 100);
}
function closeStartModal() { startModal.style.display = 'none'; }

function openEndModal() {
  sessionActualInput.value = '';
  endSessionPlanHint.textContent = `📌 计划内容：${currentSessionPlan || '未填写'}`;
  endSessionDuration.textContent = `${Math.floor(timerSeconds/60)} 分 ${timerSeconds%60} 秒`;
  endModal.style.display = 'flex'; setTimeout(() => sessionActualInput.focus(), 100);
}
function closeEndModal() { endModal.style.display = 'none'; }

function confirmStart() {
  currentSessionPlan = sessionPlanInput.value.trim();
  currentSessionTaskId = sessionTaskSelect.value;
  currentSessionExam = sessionExamInput.value.trim();
  currentSessionStartTime = new Date().toISOString();
  closeStartModal();
  if (currentSessionPlan && currentSessionLabel) currentSessionLabel.textContent = currentSessionPlan;
  if (isRunning && !isPaused) return;
  setTimerUIState(true, false); lastTickTime = Date.now();
}

function confirmEnd() {
  const actual = sessionActualInput.value.trim() || currentSessionPlan || '未备注';
  const dur = timerSeconds;
  if (dur > 0) {
    appData.focusSessions.push({ id: Date.now(), date: today, startTime: currentSessionStartTime||new Date().toISOString(), endTime: new Date().toISOString(), durationSeconds: dur, plan: currentSessionPlan||'', actual, taskId: currentSessionTaskId||'', exam: currentSessionExam||'' });
    appData.focusRecords.push({ date: today, seconds: dur });
    appData.todayFocusSeconds += dur;
  }
  closeEndModal();
  timerSeconds = 0; setTimerUIState(false, false); updateTimerDisplay();
  currentSessionPlan = ''; currentSessionTaskId = ''; currentSessionExam = ''; currentSessionStartTime = null;
  if (currentSessionLabel) currentSessionLabel.textContent = '未开始';
  saveData(); updateTodaySummary(); updateStats(); updateHistoryStats(); updateDailyFocusCheck(); renderScheduleTable();
}

document.getElementById('confirmStartBtn')?.addEventListener('click', confirmStart);
document.getElementById('cancelStartBtn')?.addEventListener('click', closeStartModal);
startModal?.addEventListener('click', function(e) { if (e.target === this) closeStartModal(); });
document.getElementById('confirmEndBtn')?.addEventListener('click', confirmEnd);
document.getElementById('cancelEndBtn')?.addEventListener('click', closeEndModal);
endModal?.addEventListener('click', function(e) { if (e.target === this) closeEndModal(); });

// ============================================================
// 计时器
// ============================================================
let timerSeconds = 0, isRunning = false, isPaused = false;
let lastTickTime = null, accumulatedMs = 0;

function updateTimerDisplay() {
  const h = Math.floor(timerSeconds/3600), m = Math.floor((timerSeconds%3600)/60), s = timerSeconds%60;
  const els = document.querySelectorAll('#timerHours, #floatHours');
  document.querySelectorAll('#timerHours, #floatHours').forEach(el => el.textContent = String(h).padStart(2,'0'));
  document.querySelectorAll('#timerMinutes, #floatMinutes').forEach(el => el.textContent = String(m).padStart(2,'0'));
  document.querySelectorAll('#timerSeconds, #floatSeconds').forEach(el => el.textContent = String(s).padStart(2,'0'));
}

function setTimerUIState(running, paused) {
  isRunning = running; isPaused = paused;
  const sb = document.getElementById('startBtn'); if (sb) sb.disabled = running && !paused;
  const pb = document.getElementById('pauseBtn'); if (pb) pb.disabled = !running || paused;
  const fsb = document.getElementById('floatStartBtn'); if (fsb) fsb.disabled = running && !paused;
  const fpb = document.getElementById('floatPauseBtn'); if (fpb) fpb.disabled = !running || paused;
  if (sb) sb.textContent = running && !paused ? '▶ 学习中...' : running && paused ? '▶ 继续学习' : '▶ 开始学习';
}

function bindTimerButtons() {
  document.getElementById('startBtn')?.addEventListener('click', function() {
    if (isRunning && !isPaused) return;
    if (isPaused) { setTimerUIState(true, false); lastTickTime = Date.now(); return; }
    openStartModal();
  });
  document.getElementById('pauseBtn')?.addEventListener('click', function() {
    if (!isRunning || isPaused) return; setTimerUIState(true, true);
  });
  document.getElementById('resetBtn')?.addEventListener('click', function() {
    if (timerSeconds > 0 && isRunning) openEndModal();
    else { timerSeconds = 0; setTimerUIState(false, false); updateTimerDisplay(); }
  });
}

setInterval(() => {
  if (isRunning && !isPaused) {
    const now = Date.now();
    if (lastTickTime) {
      accumulatedMs += now - lastTickTime;
      const ws = Math.floor(accumulatedMs / 1000);
      if (ws > 0) { timerSeconds += ws; accumulatedMs -= ws * 1000; updateTimerDisplay(); }
    }
    lastTickTime = now;
  }
}, 200);

// ============================================================
// 浮窗
// ============================================================
const floatTimer = document.getElementById('floatTimer');
let floatWindow = null;

document.getElementById('floatToggleBtn')?.addEventListener('click', function() {
  if (floatWindow && !floatWindow.closed) { closeFloatWindow(); this.textContent = '🪟 独立浮窗'; }
  else { openFloatWindow(); this.textContent = '🔴 关闭浮窗'; }
});

function openFloatWindow() {
  if (floatWindow && !floatWindow.closed) { floatWindow.focus(); return; }
  syncTimerState();
  floatWindow = window.open('float-timer.html','FloatTimer','width=280,height=200,left='+(window.screenX+window.innerWidth-310)+',top='+(window.screenY+120)+',menubar=no,toolbar=no,location=no,status=no,resizable=no');
  if (floatWindow) startFloatPoll();
}

function closeFloatWindow() {
  if (floatWindow && !floatWindow.closed) floatWindow.close();
  floatWindow = null; stopFloatPoll();
}

let fpTimer = null;
function startFloatPoll() {
  stopFloatPoll();
  fpTimer = setInterval(() => {
    if (!floatWindow || floatWindow.closed) { floatWindow = null; stopFloatPoll(); return; }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data.pendingFloatRecords && data.pendingFloatRecords.length > 0) {
          data.pendingFloatRecords.forEach(r => { appData.focusRecords.push({date:today,seconds:r.seconds}); appData.todayFocusSeconds += r.seconds; });
          data.pendingFloatRecords = [];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); saveData();
          updateTodaySummary(); updateStats(); updateHistoryStats(); updateDailyFocusCheck();
        }
      }
    } catch(e) {}
  }, 500);
}
function stopFloatPoll() { if (fpTimer) { clearInterval(fpTimer); fpTimer = null; } }

function syncTimerState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    data.floatTimerState = { seconds: timerSeconds, running: isRunning, paused: isPaused, lastTick: lastTickTime ? new Date(lastTickTime).toISOString() : null, fromFloat: false, updatedAt: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch(e) {}
}
setInterval(syncTimerState, 500);

document.getElementById('floatStartBtn')?.addEventListener('click', function() {
  if (isRunning && !isPaused) return;
  if (isPaused) { setTimerUIState(true, false); lastTickTime = Date.now(); return; }
  openStartModal();
});
document.getElementById('floatPauseBtn')?.addEventListener('click', function() {
  if (!isRunning || isPaused) return; setTimerUIState(true, true);
});
document.getElementById('floatResetBtn')?.addEventListener('click', function() {
  if (timerSeconds > 0 && isRunning) openEndModal();
  else { timerSeconds = 0; setTimerUIState(false, false); updateTimerDisplay(); }
});
document.getElementById('floatTimerClose')?.addEventListener('click', () => floatTimer?.classList.remove('show'));
document.getElementById('floatTimerHeader')?.addEventListener('mousedown', function(e) {
  let drag = true;
  const r = floatTimer.getBoundingClientRect();
  const ox = e.clientX - r.left, oy = e.clientY - r.top;
  const mv = (ev) => { if (!drag) return; floatTimer.style.left = (ev.clientX-ox)+'px'; floatTimer.style.right = 'auto'; floatTimer.style.top = Math.max(0, ev.clientY-oy)+'px'; };
  const up = () => { drag = false; document.removeEventListener('mousemove',mv); document.removeEventListener('mouseup',up); };
  document.addEventListener('mousemove',mv); document.addEventListener('mouseup',up);
});

// ============================================================
// 三段式打卡
// ============================================================
function bindSessionCheckboxes() {
  ['morning','afternoon','evening'].forEach(s => {
    document.getElementById(s+'Check')?.addEventListener('change', function() {
      if (!appData.sessions[today]) appData.sessions[today] = {morning:false,afternoon:false,evening:false};
      appData.sessions[today][s] = this.checked;
      saveData(); updateSessionDurations(); updateDailyFocusCheck(); updateStreak(); updateStats(); updateHistoryStats();
    });
  });
}

function updateSessionDurations() {
  const td = appData.focusRecords.filter(r => r.date === today).reduce((s,r) => s+r.seconds, 0) + appData.todayFocusSeconds;
  ['morning','afternoon','evening'].forEach((s,i) => {
    const el = document.getElementById(s+'Duration');
    if (el) el.textContent = (document.getElementById(s+'Check')?.checked ? Math.floor(td * [0.4,0.35,0.25][i] / 60) : 0) + ' min';
  });
}

// ============================================================
// 每日打卡 + 任务
// ============================================================
function bindDailyCheckboxes() {
  document.getElementById('editDailyBtn')?.addEventListener('click', openDailyEdit);
  // 编辑弹窗已全局绑定
}

function renderDailyItems() {
  const c = document.getElementById('dailyItemsContainer');
  if (!c) return;
  if (!appData.dailyItems) { appData.dailyItems = DEFAULT_DAILY_ITEMS.map(i=>({...i})); saveData(); }
  if (!appData.dailyRecords[today]) { appData.dailyRecords[today] = {}; appData.dailyItems.forEach(i => appData.dailyRecords[today][i.id]=false); saveData(); }
  else {
    let ch = false;
    appData.dailyItems.forEach(i => { if (appData.dailyRecords[today][i.id]===undefined) { appData.dailyRecords[today][i.id]=false; ch=true; } });
    if (ch) saveData();
  }
  c.innerHTML = appData.dailyItems.map(item => `
    <div class="daily-item">
      <span class="daily-icon">${item.icon}</span>
      <div class="daily-info"><span class="daily-name">${item.name}</span><span class="daily-desc">${item.desc}</span></div>
      <input type="checkbox" class="daily-checkbox" id="daily-${item.id}" ${appData.dailyRecords[today][item.id]?'checked':''}>
      <label for="daily-${item.id}" class="check-label"></label>
    </div>
  `).join('');
  c.querySelectorAll('.daily-checkbox').forEach(cb => {
    cb.addEventListener('change', function() {
      const id = this.id.replace('daily-','');
      if (!appData.dailyRecords[today]) appData.dailyRecords[today] = {};
      appData.dailyRecords[today][id] = this.checked;
      saveData(); updateStreak(); updateStats(); updateHistoryStats();
    });
  });
}

function updateDailyFocusCheck() {
  const tm = Math.floor((appData.todayFocusSeconds + appData.focusRecords.filter(r=>r.date===today).reduce((s,r)=>s+r.seconds,0)) / 60);
  const fi = appData.dailyItems?.find(i => i.id === 'focus');
  if (!fi) return;
  if (tm >= 60 && !appData.dailyRecords[today]?.focus) {
    if (!appData.dailyRecords[today]) appData.dailyRecords[today] = {};
    appData.dailyRecords[today].focus = true;
    saveData(); renderDailyItems(); updateStreak(); updateStats(); updateHistoryStats();
  }
}

function renderTasks() {
  const tl = document.getElementById('taskList');
  if (!tl) return;
  if (!appData.tasks.length) { tl.innerHTML = '<p style="color:#B5A695;text-align:center;padding:16px 0;font-size:0.9em;">还没有任务，添加一个吧 📝</p>'; updateTaskProgress(0,0); return; }
  const total = appData.tasks.length, completed = appData.tasks.filter(t => t.completed).length;
  tl.innerHTML = appData.tasks.map(t => `
    <div class="task-item">
      <input type="checkbox" class="session-checkbox" id="t-${t.id}" ${t.completed?'checked':''}>
      <label for="t-${t.id}" class="check-label"></label>
      <span class="task-text${t.completed?' completed':''}">${t.text}</span>
      <button class="task-delete" data-task-id="${t.id}">✕</button>
    </div>
  `).join('');
  tl.querySelectorAll('.session-checkbox').forEach(cb => {
    cb.addEventListener('change', function() {
      const task = appData.tasks.find(t => t.id === parseInt(this.id.replace('t-','')));
      if (task) { task.completed = this.checked; saveData(); renderTasks(); updateStats(); updateHistoryStats(); }
    });
  });
  tl.querySelectorAll('.task-delete').forEach(btn => {
    btn.addEventListener('click', function() {
      appData.tasks = appData.tasks.filter(t => t.id !== parseInt(this.dataset.taskId));
      saveData(); renderTasks(); updateStats(); updateHistoryStats();
    });
  });
  updateTaskProgress(total, completed);
}

function updateTaskProgress(total, completed) {
  const tp = document.getElementById('taskProgressText'), pf = document.getElementById('taskProgressFill'), pp = document.getElementById('taskProgressPercent');
  if (!tp) return;
  if (total === 0) { tp.textContent = '0/0'; if(pf) pf.style.width = '0%'; if(pp) pp.textContent = '0%'; return; }
  const rate = Math.round(completed/total*100);
  tp.textContent = `${completed}/${total}`;
  if(pf) pf.style.width = `${rate}%`;
  if(pp) pp.textContent = `${rate}%`;
}

function bindTaskButtons() {
  const input = document.getElementById('taskInput');
  const btn = document.getElementById('addTaskBtn');
  if (!input || !btn) return;
  btn.addEventListener('click', function() {
    const text = input.value.trim();
    if (!text) return;
    appData.tasks.push({ id: Date.now(), text, completed: false });
    input.value = ''; saveData(); renderTasks(); updateStats(); updateHistoryStats();
  });
  input.addEventListener('keydown', function(e) { if (e.key === 'Enter') btn.click(); });
}

// ============================================================
// 每日打卡编辑
// ============================================================
let editCache = [];
function openDailyEdit() {
  editCache = appData.dailyItems.map(i => ({...i}));
  renderEditList();
  document.getElementById('editDailyModal').style.display = 'flex';
}

document.getElementById('modalCloseBtn')?.addEventListener('click', () => document.getElementById('editDailyModal').style.display = 'none');
document.getElementById('cancelDailyBtn')?.addEventListener('click', () => document.getElementById('editDailyModal').style.display = 'none');
document.getElementById('editDailyModal')?.addEventListener('click', function(e) { if (e.target === this) this.style.display = 'none'; });

document.getElementById('saveDailyBtn')?.addEventListener('click', function() {
  const valid = editCache.filter(i => i.name.trim());
  if (!valid.length) { alert('至少保留一个打卡项目'); return; }
  const oldIds = new Set(appData.dailyItems.map(i => i.id));
  appData.dailyItems = valid.map(i => ({...i, id: oldIds.has(i.id) ? i.id : 'c_'+Date.now()+'_'+Math.random().toString(36).slice(2,6), name: i.name.trim() }));
  if (!appData.dailyRecords[today]) appData.dailyRecords[today] = {};
  appData.dailyItems.forEach(i => { if (appData.dailyRecords[today][i.id] === undefined) appData.dailyRecords[today][i.id] = false; });
  const vIds = new Set(appData.dailyItems.map(i => i.id));
  Object.keys(appData.dailyRecords[today]).forEach(k => { if (!vIds.has(k)) delete appData.dailyRecords[today][k]; });
  saveData(); renderDailyItems(); updateStreak(); updateStats(); updateHistoryStats();
  document.getElementById('editDailyModal').style.display = 'none';
});

document.getElementById('addDailyItemBtn')?.addEventListener('click', function() {
  editCache.push({ id: 'c'+Date.now(), icon: '📌', name: '新打卡项目', desc: '' });
  renderEditList();
});

function renderEditList() {
  const list = document.getElementById('editDailyList');
  if (!list) return;
  list.innerHTML = '';
  editCache.forEach((item, idx) => {
    const row = document.createElement('div'); row.className = 'edit-daily-row';
    row.innerHTML = `<span class="edit-daily-icon">${item.icon}</span>
      <input type="text" class="edit-daily-name-input" value="${item.name}" placeholder="打卡名称">
      <button class="edit-daily-delete">✕</button>`;
    row.querySelector('input').addEventListener('input', function() { editCache[idx].name = this.value; });
    row.querySelector('.edit-daily-delete').addEventListener('click', function() { editCache.splice(idx, 1); renderEditList(); });
    list.appendChild(row);
  });
}

// ============================================================
// 考试管理弹窗
// ============================================================
const examModal = document.getElementById('examModal');
document.getElementById('examModalClose')?.addEventListener('click', () => examModal.style.display = 'none');
document.getElementById('examSaveBtn')?.addEventListener('click', () => examModal.style.display = 'none');
examModal?.addEventListener('click', function(e) { if (e.target === this) this.style.display = 'none'; });

function openExamModal() {
  document.getElementById('examNameInput').value = '';
  document.getElementById('examDateInput').value = '';
  renderExamManageList();
  examModal.style.display = 'flex';
}

document.getElementById('addExamBtn')?.addEventListener('click', function() {
  const name = document.getElementById('examNameInput').value.trim();
  const date = document.getElementById('examDateInput').value;
  if (!name || !date) { alert('请填写考试名称和日期'); return; }
  appData.exams.push({ name, date });
  saveData();
  document.getElementById('examNameInput').value = '';
  document.getElementById('examDateInput').value = '';
  renderExamManageList();
  renderExamGrid();
  updateCountdownInterval();
});

function renderExamManageList() {
  const list = document.getElementById('examList');
  if (!list) return;
  if (!appData.exams.length) { list.innerHTML = '<p class="modal-hint">暂无考试</p>'; return; }
  list.innerHTML = appData.exams.map((e, idx) => `
    <div class="edit-daily-row">
      <span style="flex:1;font-size:0.9em;color:#7C6F64;">${e.name} (${e.date})</span>
      <button class="edit-daily-delete" data-eidx="${idx}">✕</button>
    </div>
  `).join('');
  list.querySelectorAll('.edit-daily-delete').forEach(btn => {
    btn.addEventListener('click', function() {
      appData.exams.splice(parseInt(this.dataset.eidx), 1);
      saveData(); renderExamManageList(); renderExamGrid(); updateCountdownInterval();
    });
  });
}

// ============================================================
// 周日程表
// ============================================================
let schWeekOffset = 0;
const TIME_SLOTS = ['06:00','07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'];

function bindScheduleControls() {
  document.getElementById('prevWeekBtn')?.addEventListener('click', function() { schWeekOffset--; renderScheduleTable(); });
  document.getElementById('nextWeekBtn')?.addEventListener('click', function() { schWeekOffset++; renderScheduleTable(); });
}

function renderScheduleTable() {
  const h = document.getElementById('scheduleHeader'), b = document.getElementById('scheduleBody'), lb = document.getElementById('scheduleWeekLabel');
  if (!h || !b) return;
  const base = new Date(); base.setDate(base.getDate() + schWeekOffset * 7);
  const wd = getWeekDates(base);
  const first = new Date(wd[0]), last = new Date(wd[6]);
  if (lb) lb.textContent = schWeekOffset === 0 ? '本周' : schWeekOffset === -1 ? '上周' : `第${Math.abs(schWeekOffset)+1}周`;
  const wdays = ['一','二','三','四','五','六','日'];
  h.innerHTML = '<th class="time-col">时间</th>';
  wd.forEach((d,i) => {
    const dt = new Date(d);
    const th = document.createElement('th'); th.textContent = `${dt.getMonth()+1}/${dt.getDate()}\n周${wdays[i]}`; th.style.whiteSpace = 'pre-line'; h.appendChild(th);
  });
  b.innerHTML = '';
  TIME_SLOTS.forEach(t => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="time-col">${t}</td>`;
    wd.forEach(ds => {
      const td = document.createElement('td');
      const sessions = appData.focusSessions.filter(s => {
        if (s.date !== ds) return false;
        const sh = parseInt(s.startTime.slice(11,13)), sl = parseInt(t.split(':')[0]);
        return sh >= sl && sh < sl + 1;
      });
      sessions.forEach(s => {
        const bl = document.createElement('div'); bl.className = 'schedule-block';
        const mins = Math.round(s.durationSeconds/60);
        const lab = s.actual || s.plan || '学习';
        bl.innerHTML = `<span class="block-label">${lab} ${mins}min</span>`;
        bl.title = `${lab}\n时长：${mins} 分钟${s.exam ? '\n考试：'+s.exam : ''}`;
        td.appendChild(bl);
      });
      tr.appendChild(td);
    });
    b.appendChild(tr);
  });
}

// ============================================================
// 连续打卡
// ============================================================
function updateStreak() {
  const tr = appData.dailyRecords[today];
  if (!tr) return;
  const items = appData.dailyItems || DEFAULT_DAILY_ITEMS;
  const completed = items.filter(i => tr[i.id]).length;
  const checkedIn = items.length > 0 && completed >= items.length;
  if (checkedIn) appData.checkinHistory[today] = true;
  else delete appData.checkinHistory[today];
  let streak = 0;
  const d = new Date();
  while (true) {
    const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    if (appData.checkinHistory[ds]) { streak++; d.setDate(d.getDate()-1); } else break;
  }
  appData.streak = streak;
  if (streak > appData.longestStreak) appData.longestStreak = streak;
  saveData();
  const el = document.getElementById('streakCount');
  if (el) el.textContent = streak;
}

// ============================================================
// 统计看板
// ============================================================
function updateStats() {
  const wd = getWeekDates();
  setText('weekDays', `${wd.filter(d => appData.checkinHistory[d]).length} 天`);
  let ws = 0;
  wd.forEach(d => {
    if (d === today) ws += appData.todayFocusSeconds;
    appData.focusRecords.filter(r => r.date === d).forEach(r => ws += r.seconds);
  });
  setText('weekHours', `${(ws/3600).toFixed(1)} 小时`);
  setText('longestStreak', `${appData.longestStreak} 天`);
  const tr = appData.dailyRecords[today] || {};
  const items = appData.dailyItems || DEFAULT_DAILY_ITEMS;
  setText('todayCompleted', `${items.filter(i => tr[i.id]).length}/${items.length}`);
  const tt = appData.tasks.length, tc = appData.tasks.filter(t => t.completed).length;
  setText('completedTasks', tc);
  setText('taskRate', tt > 0 ? `${Math.round(tc/tt*100)}%` : '0%');
  updateTodaySummary();
}

function setText(id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; }

function updateTodaySummary() {
  const ts = appData.todayFocusSeconds + appData.focusRecords.filter(r=>r.date===today).reduce((s,r)=>s+r.seconds,0);
  setText('todayTotalTime', Math.floor(ts/60));
}

// ============================================================
// 历史数据
// ============================================================
function updateHistoryStats() {
  const all = new Set();
  [...Object.keys(appData.checkinHistory), ...Object.keys(appData.dailyRecords), ...Object.keys(appData.sessions)].forEach(d => all.add(d));
  appData.focusRecords.forEach(r => all.add(r.date));
  const td = all.size;
  setText('totalDays', `${td} 天`);
  let ts = appData.focusRecords.reduce((s,r) => s+r.seconds, 0) + appData.todayFocusSeconds;
  setText('totalHours', `${(ts/3600).toFixed(1)} 小时`);
  setText('totalCheckins', `${Object.values(appData.checkinHistory).filter(v=>v).length} 次`);
  setText('totalCompletedTasks', `${appData.tasks.filter(t=>t.completed).length} 个`);
  setText('avgDailyMinutes', `${td > 0 ? Math.round(ts/60/td) : 0} 分钟`);
  setText('checkinRate', `${td > 0 ? Math.round(Object.values(appData.checkinHistory).filter(v=>v).length/td*100) : 0}%`);
  drawHistoryChart();
}

function drawHistoryChart() {
  const canvas = document.getElementById('historyChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cw = canvas.parentElement.clientWidth - 24;
  const dpr = window.devicePixelRatio || 1;
  const dw = Math.max(cw, 600), dh = 240;
  canvas.style.width = dw+'px'; canvas.style.height = dh+'px';
  canvas.width = dw*dpr; canvas.height = dh*dpr;
  ctx.scale(dpr, dpr);

  const dates=[], ma=[], ca=[];
  const now = new Date();
  for (let i=13; i>=0; i--) {
    const d = new Date(now); d.setDate(now.getDate()-i);
    const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    let sec = 0;
    if (ds === today) sec += appData.todayFocusSeconds;
    appData.focusRecords.filter(r => r.date === ds).forEach(r => sec += r.seconds);
    dates.push(ds); ma.push(Math.round(sec/60)); ca.push(appData.checkinHistory[ds]?1:0);
  }

  const pad = {top:24,right:16,bottom:40,left:48};
  const ch = dh - pad.top - pad.bottom, cW = dw - pad.left - pad.right;
  const yMax = Math.ceil(Math.max(...ma,10)/30)*30;

  ctx.clearRect(0,0,dw,dh); ctx.fillStyle='#F5F2EE'; ctx.fillRect(0,0,dw,dh);
  ctx.strokeStyle='#E8E3DA'; ctx.lineWidth=0.5;
  for (let i=0; i<=4; i++) {
    const y = pad.top + (ch/4)*i;
    ctx.beginPath(); ctx.moveTo(pad.left,y); ctx.lineTo(dw-pad.right,y); ctx.stroke();
    ctx.fillStyle='#B5A695'; ctx.font='11px sans-serif'; ctx.textAlign='right';
    ctx.fillText(`${yMax-(yMax/4)*i}`, pad.left-8, y+4);
  }
  const n = dates.length; if (!n) return;
  const bw = Math.min((cW/n)*0.55,28), bg = cW/n;

  for (let i=0; i<n; i++) {
    const x = pad.left + bg*i + (bg-bw)/2;
    const bh = (ma[i]/yMax)*ch, y = pad.top + ch - bh;
    const grad = ctx.createLinearGradient(x,y,x,pad.top+ch);
    grad.addColorStop(0,'#C4B7A6'); grad.addColorStop(1,'#D6C9B8');
    ctx.fillStyle = grad;
    if (bh > 0) {
      ctx.beginPath(); ctx.moveTo(x+3,y); ctx.lineTo(x+bw-3,y);
      ctx.quadraticCurveTo(x+bw,y,x+bw,y+3);
      ctx.lineTo(x+bw,pad.top+ch); ctx.lineTo(x,pad.top+ch);
      ctx.lineTo(x,y+3); ctx.quadraticCurveTo(x,y,x+3,y);
      ctx.closePath(); ctx.fill();
      if (ma[i]>0) { ctx.fillStyle='#7C6F64'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(`${ma[i]}`, x+bw/2, y-5); }
    }
    if (ca[i]===1) {
      const dx = pad.left + bg*i + bg/2;
      ctx.fillStyle='#A58B72'; ctx.beginPath(); ctx.arc(dx,pad.top+14,6,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#FBF9F6'; ctx.font='bold 8px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('✓',dx,pad.top+14); ctx.textBaseline='alphabetic';
    }
    const wdays = ['日','一','二','三','四','五','六'];
    const dt = new Date(dates[i]);
    if (n>7) {
      if (i%2===0||i===n-1) { ctx.fillStyle='#9A8C80'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(`${dt.getMonth()+1}/${dt.getDate()}`, pad.left+bg*i+bg/2, dh-pad.bottom+16); }
    } else { ctx.fillStyle='#9A8C80'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText(`${dt.getMonth()+1}/${dt.getDate()} 周${wdays[dt.getDay()]}`, pad.left+bg*i+bg/2, dh-pad.bottom+16); }
  }
  const rd = Math.min(n,7), rm = ma.slice(n-rd).reduce((s,v)=>s+v,0);
  ctx.fillStyle='#9A8C80'; ctx.font='10px sans-serif'; ctx.textAlign='left';
  ctx.fillText(`近${rd}天日均 ${rd>0?Math.round(rm/rd):0} 分钟`, pad.left, 14);
}

// ============================================================
// 面板排序功能
// ============================================================
document.getElementById('editLayoutBtn')?.addEventListener('click', openLayoutModal);

const layoutModal = document.getElementById('layoutModal');
document.getElementById('layoutModalClose')?.addEventListener('click', () => layoutModal.style.display = 'none');
document.getElementById('layoutCancelBtn')?.addEventListener('click', () => layoutModal.style.display = 'none');
layoutModal?.addEventListener('click', function(e) { if (e.target === this) this.style.display = 'none'; });

let layoutCache = [];

function openLayoutModal() {
  layoutCache = [...appData.panelOrder];
  renderLayoutList();
  layoutModal.style.display = 'flex';
}

function renderLayoutList() {
  const list = document.getElementById('layoutList');
  if (!list) return;
  list.innerHTML = '';
  layoutCache.forEach((pid, idx) => {
    const def = PANEL_DEFS[pid];
    if (!def) return;
    const div = document.createElement('div'); div.className = 'layout-item';
    div.innerHTML = `
      <span class="layout-drag-handle">⠿</span>
      <span class="layout-item-name">${def.label}</span>
      <button class="layout-arrow-btn" data-dir="up" ${idx===0?'disabled':''}>▲</button>
      <button class="layout-arrow-btn" data-dir="down" ${idx===layoutCache.length-1?'disabled':''}>▼</button>
    `;
    div.querySelector('[data-dir="up"]')?.addEventListener('click', function() {
      if (idx === 0) return;
      [layoutCache[idx-1], layoutCache[idx]] = [layoutCache[idx], layoutCache[idx-1]];
      renderLayoutList();
    });
    div.querySelector('[data-dir="down"]')?.addEventListener('click', function() {
      if (idx === layoutCache.length-1) return;
      [layoutCache[idx], layoutCache[idx+1]] = [layoutCache[idx+1], layoutCache[idx]];
      renderLayoutList();
    });
    list.appendChild(div);
  });
}

document.getElementById('layoutSaveBtn')?.addEventListener('click', function() {
  appData.panelOrder = [...layoutCache];
  saveData();
  renderAllPanels();
  // 重新绑定所有数据更新
  loadSessionStates();
  renderDailyItems();
  renderTasks();
  updateStats();
  updateStreak();
  updateHistoryStats();
  updateDailyFocusCheck();
  updateSessionDurations();
  layoutModal.style.display = 'none';
});

// ============================================================
// 初始化
// ============================================================
function init() {
  const dateEl = document.getElementById('currentDate');
  if (dateEl) dateEl.textContent = formatDateDisplay(today);

  initTheme();
  renderAllPanels();
  loadSessionStates();
  renderDailyItems();
  renderTasks();
  renderExamGrid();
  updateCountdownInterval();

  updateStats();
  updateStreak();
  updateHistoryStats();
  updateDailyFocusCheck();

  // 处理浮窗遗留
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data.pendingFloatRecords && data.pendingFloatRecords.length > 0) {
        data.pendingFloatRecords.forEach(r => { appData.focusRecords.push({date:today,seconds:r.seconds}); appData.todayFocusSeconds += r.seconds; });
        data.pendingFloatRecords = [];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); saveData();
        updateTodaySummary(); updateStats(); updateHistoryStats(); updateDailyFocusCheck();
      }
    }
  } catch(e) {}
}

function loadSessionStates() {
  if (!appData.sessions[today]) { appData.sessions[today] = {morning:false,afternoon:false,evening:false}; saveData(); }
  const ts = appData.sessions[today];
  ['morning','afternoon','evening'].forEach(s => {
    const el = document.getElementById(s+'Check');
    if (el) el.checked = ts[s] || false;
  });
}

document.addEventListener('DOMContentLoaded', init);