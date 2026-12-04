/**
 * Study Timetable — Interactive & Adjustable Timetable App
 * Designed for iPhone, iPad, and Desktop (GitHub Pages / PWA ready)
 */
(function () {
  const STORAGE_KEY = 'hkdse_study_timetable_v1';
  const IDB_NAME = 'StudyTimetableDB';
  const IDB_STORE = 'stateStore';
  const IDB_KEY = 'timetableState';

  // Request persistent storage on iPhone/iPad/desktop browsers so data isn't evicted
  if (navigator.storage && typeof navigator.storage.persist === 'function') {
    navigator.storage.persist().catch(() => {});
  }

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('No IndexedDB'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function saveToIndexedDB(data) {
    openIdb()
      .then((db) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(data, IDB_KEY);
      })
      .catch(() => {});
  }

  function loadFromIndexedDB() {
    return openIdb()
      .then(
        (db) =>
          new Promise((resolve) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
          })
      )
      .catch(() => null);
  }

  // UTF-8 safe base64url encode/decode for Sync Link between iPhone & iPad
  function encodeStateForUrl(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeStateFromUrl(encoded) {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  function normalizeState(parsed) {
    const fallback = createDefaultState();
    if (!parsed || !Array.isArray(parsed.days) || parsed.days.length !== 7) {
      return null;
    }
    return {
      ...fallback,
      ...parsed,
      days: parsed.days.map((d, idx) => ({
        theme: typeof d.theme === 'string' ? d.theme : fallback.days[idx].theme,
        tasks: Array.isArray(d.tasks) ? d.tasks : [],
      })),
      notes: Array.isArray(parsed.notes) ? parsed.notes : fallback.notes,
    };
  }

  const DAY_META = [
    { key: 'sun', name: 'SUNDAY', short: 'SUN' },
    { key: 'mon', name: 'MONDAY', short: 'MON' },
    { key: 'tue', name: 'TUESDAY', short: 'TUE' },
    { key: 'wed', name: 'WEDNESDAY', short: 'WED' },
    { key: 'thu', name: 'THURSDAY', short: 'THU' },
    { key: 'fri', name: 'FRIDAY', short: 'FRI' },
    { key: 'sat', name: 'SATURDAY', short: 'SAT' },
  ];

  const SUBJECT_COLORS = [
    { id: 'peach', label: 'Maths / Peach', hex: '#EB8A44' },
    { id: 'blue', label: 'English / Sky', hex: '#4B9CE2' },
    { id: 'purple', label: 'BAFS & Econ / Lavender', hex: '#8E6CEF' },
    { id: 'teal', label: 'Physics / Teal', hex: '#2FA89B' },
    { id: 'rose', label: 'Follow-up / Coral', hex: '#E56B7A' },
    { id: 'gold', label: 'Review / Gold', hex: '#D9A026' },
    { id: 'green', label: 'Extra / Mint', hex: '#45B97C' },
  ];

  const MASCOT_CHEERS = [
    'HKU / CUHK / UST 加油! ✨',
    'Nice click! Keep going! 🐾',
    'One step closer! 💪',
    'Meow! Proud of you! 🎉',
    'You got this! 🌟',
  ];

  function uid() {
    return 't_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function createDefaultState() {
    return {
      goal: 'I must go to HKU/CUHK/UST',
      name: '',
      year: '',
      rowCount: 12,
      compactRows: false,
      soundEnabled: true,
      soundStyle: 'mechanical',
      viewMode: window.innerWidth <= 680 ? 'day' : 'week',
      activeDayIndex: new Date().getDay(),
      days: [
        {
          theme: '數學日',
          tasks: [
            { id: uid(), slot: 1, text: 'Maths Paper 1 and 2', color: '#EB8A44', done: false },
          ],
        },
        {
          theme: '英文日',
          tasks: [
            { id: uid(), slot: 1, text: 'Listening Part A', color: '#4B9CE2', done: false },
            { id: uid(), slot: 2, text: 'Reading A and B2', color: '#4B9CE2', done: false },
            { id: uid(), slot: 3, text: 'Theme-based Vocab', color: '#4B9CE2', done: false },
          ],
        },
        {
          theme: '數學日',
          tasks: [
            { id: uid(), slot: 1, text: 'Maths Paper 1 and 2', color: '#EB8A44', done: false },
            { id: uid(), slot: 2, text: 'Extra Math MC', color: '#EB8A44', done: false },
          ],
        },
        {
          theme: 'BAFS & Econ 日',
          tasks: [
            { id: uid(), slot: 1, text: 'BAFS背書', color: '#8E6CEF', done: false },
            { id: uid(), slot: 2, text: 'Econ答題框架', color: '#8E6CEF', done: false },
          ],
        },
        {
          theme: 'Physics 日',
          tasks: [
            { id: uid(), slot: 1, text: 'Physics Core Ex.', color: '#2FA89B', done: false },
            { id: uid(), slot: 2, text: 'Physics Elective Ex.', color: '#2FA89B', done: false },
          ],
        },
        {
          theme: '英文日',
          tasks: [
            { id: uid(), slot: 1, text: 'Theme-based Vocab', color: '#4B9CE2', done: false },
            { id: uid(), slot: 2, text: 'Listening B2', color: '#4B9CE2', done: false },
          ],
        },
        {
          theme: 'Physics 日',
          tasks: [
            { id: uid(), slot: 1, text: 'Follow-up', color: '#E56B7A', done: false },
            { id: uid(), slot: 2, text: 'Physics Core Ex.', color: '#2FA89B', done: false },
          ],
        },
      ],
      notesSubtitle: '休息時可做，可因應心情隨機切換 :)',
      notes: [
        { id: uid(), text: 'Theme-based Vocab', done: false },
        { id: uid(), text: 'Physics Core Ex.', done: false },
        { id: uid(), text: 'Maths Section B LQ', done: false },
        { id: uid(), text: 'Extra Math MC', done: false },
      ],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const normalized = normalizeState(JSON.parse(raw));
      return normalized || createDefaultState();
    } catch (_) {
      return createDefaultState();
    }
  }

  let state = loadState();
  let adjustMode = false;
  let modalContext = null; // { kind: 'task'|'note', mode: 'add'|'edit', dayIndex, slot, id }
  let toastTimer = null;
  let mascotToastTimer = null;
  let randomPickTimer = null;
  let saveIndicatorTimer = null;

  function flashSaveStatus() {
    if (!el || !el.saveStatus) return;
    el.saveStatus.textContent = '✓ Saved';
    el.saveStatus.classList.add('saving');
    clearTimeout(saveIndicatorTimer);
    saveIndicatorTimer = setTimeout(() => {
      el.saveStatus.classList.remove('saving');
      el.saveStatus.textContent = '✓ Auto-saved';
    }, 900);
  }

  function saveState() {
    state.updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota errors in private browsing
    }
    saveToIndexedDB(state);
    flashSaveStatus();
  }

  // DOM References
  const el = {
    goalInput: document.getElementById('goal-input'),
    nameInput: document.getElementById('name-input'),
    yearInput: document.getElementById('year-input'),
    mascotBtn: document.getElementById('mascot-btn'),
    mascotToast: document.getElementById('mascot-toast'),
    saveStatus: document.getElementById('save-status'),
    progressText: document.getElementById('progress-text'),
    progressFill: document.getElementById('progress-fill'),
    progressBarWrap: document.getElementById('progress-bar-wrap'),
    viewWeekBtn: document.getElementById('view-week-btn'),
    viewDayBtn: document.getElementById('view-day-btn'),
    weekView: document.getElementById('week-view'),
    dayView: document.getElementById('day-view'),
    gridHead: document.getElementById('grid-head'),
    gridBody: document.getElementById('grid-body'),
    dayTabs: document.getElementById('day-tabs'),
    dayFocusCard: document.getElementById('day-focus-card'),
    soundToggleBtn: document.getElementById('sound-toggle-btn'),
    soundIcon: document.getElementById('sound-icon'),
    soundLabel: document.getElementById('sound-label'),
    soundStyleSelect: document.getElementById('sound-style-select'),
    editModeBtn: document.getElementById('edit-mode-btn'),
    adjustBanner: document.getElementById('adjust-banner'),
    doneAdjustBtn: document.getElementById('done-adjust-btn'),
    rowsDecBtn: document.getElementById('rows-dec-btn'),
    rowsIncBtn: document.getElementById('rows-inc-btn'),
    rowsCountDisplay: document.getElementById('rows-count-display'),
    newWeekBtn: document.getElementById('new-week-btn'),
    settingsBtn: document.getElementById('settings-btn'),
    notesSubtitleInput: document.getElementById('notes-subtitle-input'),
    notesGrid: document.getElementById('notes-grid'),
    randomBreakBtn: document.getElementById('random-break-btn'),
    addNoteBtn: document.getElementById('add-note-btn'),
    // Task Modal
    taskModal: document.getElementById('task-modal'),
    taskModalTitle: document.getElementById('task-modal-title'),
    taskModalClose: document.getElementById('task-modal-close'),
    taskModalForm: document.getElementById('task-modal-form'),
    modalTaskText: document.getElementById('modal-task-text'),
    modalDayRow: document.getElementById('modal-day-row'),
    modalTaskDay: document.getElementById('modal-task-day'),
    modalTaskSlot: document.getElementById('modal-task-slot'),
    modalColorPicker: document.getElementById('modal-color-picker'),
    modalDeleteBtn: document.getElementById('modal-delete-btn'),
    modalCancelBtn: document.getElementById('modal-cancel-btn'),
    // Settings Modal
    settingsModal: document.getElementById('settings-modal'),
    settingsModalClose: document.getElementById('settings-modal-close'),
    settingsRowsDec: document.getElementById('settings-rows-dec'),
    settingsRowsInc: document.getElementById('settings-rows-inc'),
    settingsRowsVal: document.getElementById('settings-rows-val'),
    compactRowsToggle: document.getElementById('compact-rows-toggle'),
    copySyncLinkBtn: document.getElementById('copy-sync-link-btn'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonBtn: document.getElementById('import-json-btn'),
    importJsonFile: document.getElementById('import-json-file'),
    resetDefaultBtn: document.getElementById('reset-default-btn'),
    toast: document.getElementById('toast'),
  };

  // =========================================================================
  // Confetti Particle Engine (lightweight, zero dependencies)
  // =========================================================================
  const confettiCanvas = document.getElementById('confetti-canvas');
  const confettiCtx = confettiCanvas.getContext('2d');
  let particles = [];
  let confettiRaf = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function spawnConfetti(x, y, count = 22) {
    const colors = ['#F7B787', '#45B97C', '#FFD166', '#EF7A85', '#5AA9E6', '#9B7EDE'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 2.6 + Math.random() * 5.2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        size: 5 + Math.random() * 5,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        alpha: 1,
        life: 0,
        maxLife: 36 + Math.random() * 24,
      });
    }
    if (!confettiRaf) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => p.life < p.maxLife);
    for (const p of particles) {
      p.life += 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // gravity
      p.vx *= 0.985;
      p.rotation += p.vRot;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      confettiCtx.save();
      confettiCtx.globalAlpha = p.alpha;
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rotation);
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      confettiCtx.restore();
    }
    if (particles.length > 0) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    } else {
      confettiRaf = null;
    }
  }

  // =========================================================================
  // UI Helpers (Toast, Mascot Celebrate, SVG Check Button)
  // =========================================================================
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 2400);
  }

  function celebrateMascot(customMessage) {
    el.mascotBtn.classList.remove('celebrating');
    void el.mascotBtn.offsetWidth;
    el.mascotBtn.classList.add('celebrating');

    const msg = customMessage || MASCOT_CHEERS[Math.floor(Math.random() * MASCOT_CHEERS.length)];
    el.mascotToast.textContent = msg;
    el.mascotToast.classList.add('show');
    clearTimeout(mascotToastTimer);
    mascotToastTimer = setTimeout(() => {
      el.mascotToast.classList.remove('show');
    }, 2000);
  }

  function createCheckSvg() {
    return `
      <span class="check-icon" aria-hidden="true">
        <svg class="check-svg" viewBox="0 0 20 20">
          <polyline class="check-mark" points="4.2 10.5 8.2 14.5 16 6"></polyline>
        </svg>
      </span>
    `;
  }

  function getNextFreeSlot(dayIndex) {
    const used = new Set(state.days[dayIndex].tasks.map((t) => t.slot));
    for (let s = 1; s <= Math.max(state.rowCount, 16); s++) {
      if (!used.has(s)) return s;
    }
    return state.days[dayIndex].tasks.length + 1;
  }

  function getVisibleRowCount() {
    if (!state.compactRows) return state.rowCount;
    let highest = 1;
    state.days.forEach((day) => {
      day.tasks.forEach((t) => {
        if (t.slot > highest) highest = t.slot;
      });
    });
    return Math.min(state.rowCount, Math.max(3, highest + 1));
  }

  function getColorForDay(dayIndex) {
    const existing = state.days[dayIndex].tasks[0];
    if (existing && existing.color) return existing.color;
    const defaults = ['#EB8A44', '#4B9CE2', '#EB8A44', '#8E6CEF', '#2FA89B', '#4B9CE2', '#2FA89B'];
    return defaults[dayIndex] || '#EB8A44';
  }

  // =========================================================================
  // Core Actions: Toggle Finish, Add, Edit, Move, Delete
  // =========================================================================
  function toggleTaskDone(dayIndex, taskId, buttonEl) {
    const day = state.days[dayIndex];
    const task = day.tasks.find((t) => t.id === taskId);
    if (!task) return;

    task.done = !task.done;
    saveState();

    // Play the satisfying click sound immediately!
    window.soundEngine.playFinishClick(task.done);

    // Visual burst from the clicked button
    if (task.done && buttonEl) {
      const rect = buttonEl.getBoundingClientRect();
      spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
    }

    // Check if entire day was just finished
    const dayDoneCount = day.tasks.filter((t) => t.done).length;
    if (task.done && day.tasks.length > 0 && dayDoneCount === day.tasks.length) {
      window.soundEngine.playDayComplete();
      celebrateMascot(`${DAY_META[dayIndex].short} All Done! 🎉`);
      spawnConfetti(window.innerWidth / 2, window.innerHeight * 0.3, 45);
    } else if (task.done) {
      celebrateMascot();
    }

    renderAll();

    // Trigger pop animation on the newly rendered button
    const updatedBtn = document.querySelector(`[data-finish-id="${taskId}"]`);
    if (updatedBtn) {
      updatedBtn.classList.add('pop-anim');
      setTimeout(() => updatedBtn.classList.remove('pop-anim'), 340);
    }
  }

  function toggleNoteDone(noteId, buttonEl) {
    const note = state.notes.find((n) => n.id === noteId);
    if (!note) return;

    note.done = !note.done;
    saveState();

    window.soundEngine.playFinishClick(note.done);
    if (note.done && buttonEl) {
      const rect = buttonEl.getBoundingClientRect();
      spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);
      celebrateMascot('Break task crushed! ✨');
    }

    renderNotes();
    updateProgress();

    const updatedBtn = document.querySelector(`[data-note-finish-id="${noteId}"]`);
    if (updatedBtn) {
      updatedBtn.classList.add('pop-anim');
      setTimeout(() => updatedBtn.classList.remove('pop-anim'), 340);
    }
  }

  function moveTaskSlot(dayIndex, taskId, delta) {
    const day = state.days[dayIndex];
    const task = day.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const targetSlot = Math.max(1, Math.min(state.rowCount, task.slot + delta));
    if (targetSlot === task.slot) return;

    // Swap if another task occupies targetSlot
    const other = day.tasks.find((t) => t.slot === targetSlot && t.id !== taskId);
    if (other) {
      other.slot = task.slot;
    }
    task.slot = targetSlot;
    day.tasks.sort((a, b) => a.slot - b.slot);

    window.soundEngine.playTick(delta < 0 ? 740 : 540);
    saveState();
    renderTimetableViews();
  }

  function deleteTask(dayIndex, taskId) {
    const day = state.days[dayIndex];
    day.tasks = day.tasks.filter((t) => t.id !== taskId);
    window.soundEngine.playTick(400);
    saveState();
    renderAll();
    showToast('Task removed');
  }

  function deleteNote(noteId) {
    state.notes = state.notes.filter((n) => n.id !== noteId);
    window.soundEngine.playTick(400);
    saveState();
    renderNotes();
    updateProgress();
  }

  function changeRowCount(delta) {
    const next = Math.max(4, Math.min(16, state.rowCount + delta));
    if (next === state.rowCount) return;
    state.rowCount = next;
    window.soundEngine.playTick(delta > 0 ? 740 : 520);
    saveState();
    syncRowCountUI();
    renderTimetableViews();
  }

  // =========================================================================
  // Rendering Functions
  // =========================================================================
  function syncHeaderAndControls() {
    el.goalInput.value = state.goal;
    el.nameInput.value = state.name;
    el.yearInput.value = state.year;
    el.notesSubtitleInput.value = state.notesSubtitle;

    // Sound state
    window.soundEngine.setEnabled(state.soundEnabled);
    window.soundEngine.setStyle(state.soundStyle);
    el.soundToggleBtn.classList.toggle('active', state.soundEnabled);
    el.soundToggleBtn.setAttribute('aria-pressed', String(state.soundEnabled));
    el.soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
    el.soundLabel.textContent = state.soundEnabled ? 'Sound On' : 'Muted';
    el.soundStyleSelect.value = state.soundStyle;

    // View mode
    const isWeek = state.viewMode === 'week';
    el.viewWeekBtn.classList.toggle('active', isWeek);
    el.viewDayBtn.classList.toggle('active', !isWeek);
    el.weekView.classList.toggle('hidden', !isWeek);
    el.dayView.classList.toggle('hidden', isWeek);

    // Adjust mode
    document.body.classList.toggle('adjust-active', adjustMode);
    el.editModeBtn.classList.toggle('active', adjustMode);
    el.editModeBtn.setAttribute('aria-pressed', String(adjustMode));
    el.adjustBanner.classList.toggle('hidden', !adjustMode);

    syncRowCountUI();
  }

  function syncRowCountUI() {
    el.rowsCountDisplay.textContent = String(state.rowCount);
    el.settingsRowsVal.textContent = String(state.rowCount);
    el.compactRowsToggle.checked = Boolean(state.compactRows);
  }

  function updateProgress() {
    let total = 0;
    let done = 0;
    state.days.forEach((d) => {
      total += d.tasks.length;
      done += d.tasks.filter((t) => t.done).length;
    });

    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    el.progressText.textContent = `${done} / ${total} done (${pct}%)`;
    el.progressFill.style.width = `${pct}%`;
    el.progressBarWrap.setAttribute('aria-valuenow', String(pct));
  }

  function renderWeekGrid() {
    const todayIdx = new Date().getDay();
    const visibleRows = getVisibleRowCount();

    // Table Header: Row 1 = Day Themes (數學日, 英文日...), Row 2 = Day Names
    const headFrag = document.createDocumentFragment();

    const themeTr = document.createElement('tr');
    themeTr.className = 'theme-row';
    const cornerTop = document.createElement('th');
    cornerTop.className = 'corner-cell';
    themeTr.appendChild(cornerTop);

    DAY_META.forEach((meta, dayIdx) => {
      const th = document.createElement('th');
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'day-theme-input';
      input.value = state.days[dayIdx].theme;
      input.placeholder = 'Theme...';
      input.setAttribute('aria-label', `${meta.name} theme`);
      input.addEventListener('input', () => {
        state.days[dayIdx].theme = input.value;
        saveState();
      });
      input.addEventListener('change', () => {
        state.days[dayIdx].theme = input.value.trim();
        saveState();
        renderDayView();
      });
      th.appendChild(input);
      themeTr.appendChild(th);
    });
    headFrag.appendChild(themeTr);

    const dayTr = document.createElement('tr');
    dayTr.className = 'day-header-row';
    const cornerDay = document.createElement('th');
    cornerDay.className = 'corner-cell';
    cornerDay.textContent = '#';
    dayTr.appendChild(cornerDay);

    DAY_META.forEach((meta, dayIdx) => {
      const th = document.createElement('th');
      if (dayIdx === todayIdx) th.classList.add('is-today');

      const dayTasks = state.days[dayIdx].tasks;
      const doneCount = dayTasks.filter((t) => t.done).length;
      const allDone = dayTasks.length > 0 && doneCount === dayTasks.length;

      th.innerHTML = `
        <div class="day-head-title">
          <span class="day-name">${meta.name}</span>
          <span class="day-mini-badge ${allDone ? 'all-done' : ''}">
            ${allDone ? '✓ Done' : `${doneCount}/${dayTasks.length}`}
          </span>
        </div>
      `;
      dayTr.appendChild(th);
    });
    headFrag.appendChild(dayTr);

    el.gridHead.innerHTML = '';
    el.gridHead.appendChild(headFrag);

    // Table Body: Slots 1..visibleRows
    const bodyFrag = document.createDocumentFragment();

    for (let slot = 1; slot <= visibleRows; slot++) {
      const tr = document.createElement('tr');

      const numTd = document.createElement('td');
      numTd.className = 'slot-num-cell';
      numTd.textContent = String(slot);
      tr.appendChild(numTd);

      for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
        const td = document.createElement('td');
        if (dayIdx === todayIdx) td.classList.add('today-col');

        const task = state.days[dayIdx].tasks.find((t) => t.slot === slot);
        if (task) {
          const card = document.createElement('div');
          card.className = `grid-task-card ${task.done ? 'is-done' : ''}`;
          card.style.setProperty('--tag-color', task.color || '#EB8A44');

          // Finish Click Button!
          const finishBtn = document.createElement('button');
          finishBtn.type = 'button';
          finishBtn.className = `finish-btn grid-btn ${task.done ? 'is-done' : ''}`;
          finishBtn.dataset.finishId = task.id;
          finishBtn.setAttribute('aria-pressed', String(task.done));
          finishBtn.title = task.done ? 'Mark as not finished' : 'Click when finished!';
          finishBtn.innerHTML = createCheckSvg();
          finishBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleTaskDone(dayIdx, task.id, finishBtn);
          });

          const textSpan = document.createElement('span');
          textSpan.className = 'grid-task-text';
          textSpan.textContent = task.text;
          textSpan.title = 'Tap to edit task';
          textSpan.addEventListener('click', () => {
            openTaskModal({ kind: 'task', mode: 'edit', dayIndex: dayIdx, id: task.id });
          });

          const tools = document.createElement('div');
          tools.className = 'grid-task-tools';

          const upBtn = document.createElement('button');
          upBtn.type = 'button';
          upBtn.className = 'mini-icon-btn';
          upBtn.textContent = '▲';
          upBtn.title = 'Move up';
          upBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            moveTaskSlot(dayIdx, task.id, -1);
          });

          const downBtn = document.createElement('button');
          downBtn.type = 'button';
          downBtn.className = 'mini-icon-btn';
          downBtn.textContent = '▼';
          downBtn.title = 'Move down';
          downBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            moveTaskSlot(dayIdx, task.id, 1);
          });

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'mini-icon-btn del';
          delBtn.textContent = '✕';
          delBtn.title = 'Delete task';
          delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteTask(dayIdx, task.id);
          });

          tools.append(upBtn, downBtn, delBtn);
          card.append(finishBtn, textSpan, tools);
          td.appendChild(card);
        } else {
          const addBtn = document.createElement('button');
          addBtn.type = 'button';
          addBtn.className = 'empty-slot-btn';
          addBtn.textContent = '+ Add';
          addBtn.setAttribute('aria-label', `Add task to ${DAY_META[dayIdx].name} slot ${slot}`);
          addBtn.addEventListener('click', () => {
            openTaskModal({ kind: 'task', mode: 'add', dayIndex: dayIdx, slot });
          });
          td.appendChild(addBtn);
        }

        tr.appendChild(td);
      }

      bodyFrag.appendChild(tr);
    }

    el.gridBody.innerHTML = '';
    el.gridBody.appendChild(bodyFrag);
  }

  function renderDayView() {
    const todayIdx = new Date().getDay();
    const activeIdx = state.activeDayIndex;

    // Render 7 day selector tabs
    el.dayTabs.innerHTML = '';
    let activeTabEl = null;
    DAY_META.forEach((meta, idx) => {
      const day = state.days[idx];
      const doneCount = day.tasks.filter((t) => t.done).length;
      const allDone = day.tasks.length > 0 && doneCount === day.tasks.length;

      const tab = document.createElement('button');
      tab.type = 'button';
      tab.role = 'tab';
      tab.className = `day-tab ${idx === activeIdx ? 'active' : ''} ${idx === todayIdx ? 'is-today' : ''} ${allDone ? 'all-done' : ''}`;
      tab.setAttribute('aria-selected', String(idx === activeIdx));
      tab.innerHTML = `
        <span class="day-tab-short">${meta.short}</span>
        <span class="day-tab-theme">${escapeHtml(day.theme || '—')}</span>
        <span class="day-tab-stat">${allDone ? '✓' : `${doneCount}/${day.tasks.length}`}</span>
      `;
      tab.addEventListener('click', () => {
        state.activeDayIndex = idx;
        window.soundEngine.playTick(660);
        saveState();
        renderDayView();
      });
      if (idx === activeIdx) activeTabEl = tab;
      el.dayTabs.appendChild(tab);
    });

    if (activeTabEl && state.viewMode === 'day') {
      requestAnimationFrame(() => {
        activeTabEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
    }

    // Render Active Day Card
    const day = state.days[activeIdx];
    const meta = DAY_META[activeIdx];
    const sortedTasks = [...day.tasks].sort((a, b) => a.slot - b.slot);

    el.dayFocusCard.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'day-focus-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'day-focus-title-wrap';

    const h2 = document.createElement('h2');
    h2.className = 'day-focus-name';
    h2.textContent = meta.name;

    const themeInput = document.createElement('input');
    themeInput.type = 'text';
    themeInput.className = 'day-focus-theme-input';
    themeInput.value = day.theme;
    themeInput.placeholder = 'Day theme...';
    themeInput.setAttribute('aria-label', `${meta.name} theme`);
    themeInput.addEventListener('input', () => {
      state.days[activeIdx].theme = themeInput.value;
      saveState();
    });
    themeInput.addEventListener('change', () => {
      state.days[activeIdx].theme = themeInput.value.trim();
      saveState();
      renderAll();
    });

    titleWrap.append(h2, themeInput);

    const doneCount = day.tasks.filter((t) => t.done).length;
    const summaryBadge = document.createElement('span');
    summaryBadge.className = `day-mini-badge ${day.tasks.length > 0 && doneCount === day.tasks.length ? 'all-done' : ''}`;
    summaryBadge.style.fontSize = '0.85rem';
    summaryBadge.style.padding = '5px 12px';
    summaryBadge.textContent = `${doneCount} / ${day.tasks.length} Finished`;

    header.append(titleWrap, summaryBadge);
    el.dayFocusCard.appendChild(header);

    // Task list
    const list = document.createElement('div');
    list.className = 'day-focus-list';

    if (sortedTasks.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'day-empty-state';
      empty.textContent = 'No study tasks yet for this day. Add one below!';
      list.appendChild(empty);
    } else {
      sortedTasks.forEach((task) => {
        const row = document.createElement('div');
        row.className = `day-task-row ${task.done ? 'is-done' : ''}`;
        row.style.setProperty('--tag-color', task.color || '#EB8A44');

        const badge = document.createElement('span');
        badge.className = 'day-slot-badge';
        badge.textContent = String(task.slot);

        const main = document.createElement('div');
        main.className = 'day-task-main';
        const title = document.createElement('div');
        title.className = 'day-task-title';
        title.textContent = task.text;
        title.title = 'Tap to edit';
        title.addEventListener('click', () => {
          openTaskModal({ kind: 'task', mode: 'edit', dayIndex: activeIdx, id: task.id });
        });
        main.appendChild(title);

        const actions = document.createElement('div');
        actions.className = 'day-task-actions';

        if (adjustMode) {
          const upBtn = document.createElement('button');
          upBtn.type = 'button';
          upBtn.className = 'mini-icon-btn';
          upBtn.textContent = '▲';
          upBtn.addEventListener('click', () => moveTaskSlot(activeIdx, task.id, -1));

          const downBtn = document.createElement('button');
          downBtn.type = 'button';
          downBtn.className = 'mini-icon-btn';
          downBtn.textContent = '▼';
          downBtn.addEventListener('click', () => moveTaskSlot(activeIdx, task.id, 1));

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'mini-icon-btn del';
          delBtn.textContent = '✕';
          delBtn.addEventListener('click', () => deleteTask(activeIdx, task.id));

          actions.append(upBtn, downBtn, delBtn);
        }

        // Big tactile Finish Click Button!
        const finishBtn = document.createElement('button');
        finishBtn.type = 'button';
        finishBtn.className = `finish-btn lg ${task.done ? 'is-done' : ''}`;
        finishBtn.dataset.finishId = task.id;
        finishBtn.setAttribute('aria-pressed', String(task.done));
        finishBtn.innerHTML = `${createCheckSvg()}<span>${task.done ? 'Done!' : 'Finish'}</span>`;
        finishBtn.addEventListener('click', () => toggleTaskDone(activeIdx, task.id, finishBtn));

        actions.appendChild(finishBtn);
        row.append(badge, main, actions);
        list.appendChild(row);
      });
    }

    el.dayFocusCard.appendChild(list);

    // Quick Add Input right inside Day Focus card
    const quickForm = document.createElement('form');
    quickForm.className = 'day-quick-add';
    const quickInput = document.createElement('input');
    quickInput.type = 'text';
    quickInput.placeholder = `Add a task to ${meta.name}...`;
    quickInput.autocomplete = 'off';
    const quickBtn = document.createElement('button');
    quickBtn.type = 'submit';
    quickBtn.className = 'pill-btn primary';
    quickBtn.textContent = '＋ Add';

    quickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = quickInput.value.trim();
      if (!text) return;
      const slot = getNextFreeSlot(activeIdx);
      if (slot > state.rowCount) state.rowCount = Math.min(16, slot);
      state.days[activeIdx].tasks.push({
        id: uid(),
        slot,
        text,
        color: getColorForDay(activeIdx),
        done: false,
      });
      state.days[activeIdx].tasks.sort((a, b) => a.slot - b.slot);
      window.soundEngine.playTick(760);
      saveState();
      renderAll();
      showToast(`Added to ${meta.short} #${slot}`);
    });

    quickForm.append(quickInput, quickBtn);
    el.dayFocusCard.appendChild(quickForm);
  }

  function renderNotes() {
    el.notesGrid.innerHTML = '';
    if (state.notes.length === 0) {
      el.notesGrid.innerHTML = '<div class="day-empty-state">No break-time tasks yet. Click "+ Add Break Task"!</div>';
      return;
    }

    state.notes.forEach((note) => {
      const card = document.createElement('div');
      card.className = `note-card ${note.done ? 'is-done' : ''}`;
      card.dataset.noteCardId = note.id;

      const text = document.createElement('span');
      text.className = 'note-text';
      text.textContent = note.text;
      text.title = 'Tap to edit';
      text.addEventListener('click', () => {
        openTaskModal({ kind: 'note', mode: 'edit', id: note.id });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-icon-btn del note-del-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'Delete break task';
      delBtn.addEventListener('click', () => deleteNote(note.id));

      const finishBtn = document.createElement('button');
      finishBtn.type = 'button';
      finishBtn.className = `finish-btn ${note.done ? 'is-done' : ''}`;
      finishBtn.dataset.noteFinishId = note.id;
      finishBtn.setAttribute('aria-pressed', String(note.done));
      finishBtn.innerHTML = `${createCheckSvg()}<span>${note.done ? 'Done' : 'Click'}</span>`;
      finishBtn.addEventListener('click', () => toggleNoteDone(note.id, finishBtn));

      card.append(text, delBtn, finishBtn);
      el.notesGrid.appendChild(card);
    });
  }

  function renderTimetableViews() {
    renderWeekGrid();
    renderDayView();
    updateProgress();
  }

  function renderAll() {
    syncHeaderAndControls();
    renderTimetableViews();
    renderNotes();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // Modals: Add / Edit Task & Break Note
  // =========================================================================
  let selectedModalColor = SUBJECT_COLORS[0].hex;

  function renderColorPicker(activeHex) {
    selectedModalColor = activeHex || SUBJECT_COLORS[0].hex;
    el.modalColorPicker.innerHTML = '';
    SUBJECT_COLORS.forEach((c) => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = `color-swatch ${c.hex.toLowerCase() === selectedModalColor.toLowerCase() ? 'selected' : ''}`;
      swatch.style.background = c.hex;
      swatch.title = c.label;
      swatch.setAttribute('aria-label', c.label);
      swatch.addEventListener('click', () => {
        selectedModalColor = c.hex;
        window.soundEngine.playTick(700);
        renderColorPicker(selectedModalColor);
      });
      el.modalColorPicker.appendChild(swatch);
    });
  }

  function populateDayAndSlotSelects(dayIndex, slotValue) {
    el.modalTaskDay.innerHTML = '';
    DAY_META.forEach((m, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${m.name} (${state.days[idx].theme || '—'})`;
      if (idx === dayIndex) opt.selected = true;
      el.modalTaskDay.appendChild(opt);
    });

    el.modalTaskSlot.innerHTML = '';
    const maxSlot = Math.max(state.rowCount, 12);
    for (let s = 1; s <= maxSlot; s++) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = `Slot ${s}`;
      if (s === slotValue) opt.selected = true;
      el.modalTaskSlot.appendChild(opt);
    }
  }

  function openTaskModal(ctx) {
    modalContext = ctx;

    if (ctx.kind === 'note') {
      el.modalDayRow.classList.add('hidden');
      el.modalColorPicker.parentElement.classList.add('hidden');
      if (ctx.mode === 'edit') {
        const note = state.notes.find((n) => n.id === ctx.id);
        if (!note) return;
        el.taskModalTitle.textContent = 'Edit Break-Time Task';
        el.modalTaskText.value = note.text;
        el.modalDeleteBtn.classList.remove('hidden');
      } else {
        el.taskModalTitle.textContent = 'Add Break-Time Task';
        el.modalTaskText.value = '';
        el.modalDeleteBtn.classList.add('hidden');
      }
    } else {
      el.modalDayRow.classList.remove('hidden');
      el.modalColorPicker.parentElement.classList.remove('hidden');
      if (ctx.mode === 'edit') {
        const task = state.days[ctx.dayIndex].tasks.find((t) => t.id === ctx.id);
        if (!task) return;
        el.taskModalTitle.textContent = 'Edit Study Task';
        el.modalTaskText.value = task.text;
        populateDayAndSlotSelects(ctx.dayIndex, task.slot);
        renderColorPicker(task.color || getColorForDay(ctx.dayIndex));
        el.modalDeleteBtn.classList.remove('hidden');
      } else {
        el.taskModalTitle.textContent = `Add Task — ${DAY_META[ctx.dayIndex].name}`;
        el.modalTaskText.value = '';
        populateDayAndSlotSelects(ctx.dayIndex, ctx.slot || getNextFreeSlot(ctx.dayIndex));
        renderColorPicker(getColorForDay(ctx.dayIndex));
        el.modalDeleteBtn.classList.add('hidden');
      }
    }

    el.taskModal.classList.remove('hidden');
    setTimeout(() => el.modalTaskText.focus(), 40);
  }

  function closeTaskModal() {
    el.taskModal.classList.add('hidden');
    modalContext = null;
  }

  el.taskModalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!modalContext) return;
    const text = el.modalTaskText.value.trim();
    if (!text) return;

    if (modalContext.kind === 'note') {
      if (modalContext.mode === 'edit') {
        const note = state.notes.find((n) => n.id === modalContext.id);
        if (note) note.text = text;
      } else {
        state.notes.push({ id: uid(), text, done: false });
      }
      window.soundEngine.playTick(760);
      saveState();
      renderNotes();
      closeTaskModal();
      return;
    }

    const targetDayIdx = Number(el.modalTaskDay.value);
    const targetSlot = Number(el.modalTaskSlot.value);

    if (modalContext.mode === 'edit') {
      const oldDay = state.days[modalContext.dayIndex];
      const taskIdx = oldDay.tasks.findIndex((t) => t.id === modalContext.id);
      if (taskIdx === -1) return;
      const [task] = oldDay.tasks.splice(taskIdx, 1);

      task.text = text;
      task.color = selectedModalColor;
      const destDay = state.days[targetDayIdx];

      // If destination slot is already taken, bump occupant to next free slot
      const occupant = destDay.tasks.find((t) => t.slot === targetSlot);
      if (occupant) {
        occupant.slot = getNextFreeSlot(targetDayIdx);
      }
      task.slot = targetSlot;
      destDay.tasks.push(task);
      destDay.tasks.sort((a, b) => a.slot - b.slot);
    } else {
      const destDay = state.days[targetDayIdx];
      const occupant = destDay.tasks.find((t) => t.slot === targetSlot);
      if (occupant) {
        occupant.slot = getNextFreeSlot(targetDayIdx);
      }
      destDay.tasks.push({
        id: uid(),
        slot: targetSlot,
        text,
        color: selectedModalColor,
        done: false,
      });
      destDay.tasks.sort((a, b) => a.slot - b.slot);
    }

    window.soundEngine.playTick(760);
    saveState();
    renderAll();
    closeTaskModal();
  });

  el.modalDeleteBtn.addEventListener('click', () => {
    if (!modalContext) return;
    if (modalContext.kind === 'note') {
      deleteNote(modalContext.id);
    } else {
      deleteTask(modalContext.dayIndex, modalContext.id);
    }
    closeTaskModal();
  });

  el.taskModalClose.addEventListener('click', closeTaskModal);
  el.modalCancelBtn.addEventListener('click', closeTaskModal);
  el.taskModal.addEventListener('click', (e) => {
    if (e.target === el.taskModal) closeTaskModal();
  });

  // =========================================================================
  // Random Break-Time Task Picker ("可因應心情隨機切換 :)")
  // =========================================================================
  function runRandomBreakPicker() {
    const pool = state.notes.filter((n) => !n.done);
    const candidates = pool.length > 0 ? pool : state.notes;
    if (candidates.length === 0) {
      showToast('Add a break-time task first!');
      return;
    }

    clearTimeout(randomPickTimer);
    const cards = Array.from(el.notesGrid.querySelectorAll('.note-card'));
    cards.forEach((c) => c.classList.remove('picked'));

    let step = 0;
    const totalSteps = 10 + Math.floor(Math.random() * 5);

    function spin() {
      cards.forEach((c) => c.classList.remove('picked'));
      const pick = candidates[step % candidates.length];
      const cardEl = el.notesGrid.querySelector(`[data-note-card-id="${pick.id}"]`);
      if (cardEl) cardEl.classList.add('picked');

      step++;
      if (step < totalSteps) {
        window.soundEngine.playTick(540 + step * 28);
        randomPickTimer = setTimeout(spin, 65 + step * 12);
      } else {
        const finalPick = candidates[Math.floor(Math.random() * candidates.length)];
        cards.forEach((c) => c.classList.remove('picked'));
        const finalEl = el.notesGrid.querySelector(`[data-note-card-id="${finalPick.id}"]`);
        if (finalEl) {
          finalEl.classList.add('picked');
          finalEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        window.soundEngine.playFinishClick(true);
        showToast(`🎲 Break pick: ${finalPick.text}!`);
      }
    }

    spin();
  }

  // =========================================================================
  // Global Event Bindings
  // =========================================================================
  el.goalInput.addEventListener('input', () => {
    state.goal = el.goalInput.value;
    saveState();
  });

  el.nameInput.addEventListener('input', () => {
    state.name = el.nameInput.value;
    saveState();
  });

  el.yearInput.addEventListener('input', () => {
    state.year = el.yearInput.value;
    saveState();
  });

  el.notesSubtitleInput.addEventListener('input', () => {
    state.notesSubtitle = el.notesSubtitleInput.value;
    saveState();
  });

  el.mascotBtn.addEventListener('click', () => {
    window.soundEngine.playCatChime();
    celebrateMascot();
  });

  el.viewWeekBtn.addEventListener('click', () => {
    state.viewMode = 'week';
    window.soundEngine.playTick(680);
    saveState();
    syncHeaderAndControls();
  });

  el.viewDayBtn.addEventListener('click', () => {
    state.viewMode = 'day';
    window.soundEngine.playTick(740);
    saveState();
    syncHeaderAndControls();
    renderDayView();
  });

  el.soundToggleBtn.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    window.soundEngine.setEnabled(state.soundEnabled);
    if (state.soundEnabled) {
      window.soundEngine.playFinishClick(true);
    }
    saveState();
    syncHeaderAndControls();
  });

  el.soundStyleSelect.addEventListener('change', () => {
    state.soundStyle = el.soundStyleSelect.value;
    window.soundEngine.setStyle(state.soundStyle);
    if (!state.soundEnabled) {
      state.soundEnabled = true;
      window.soundEngine.setEnabled(true);
    }
    window.soundEngine.playFinishClick(true);
    saveState();
    syncHeaderAndControls();
  });

  el.editModeBtn.addEventListener('click', () => {
    adjustMode = !adjustMode;
    window.soundEngine.playTick(adjustMode ? 760 : 540);
    syncHeaderAndControls();
    renderDayView();
  });

  el.doneAdjustBtn.addEventListener('click', () => {
    adjustMode = false;
    window.soundEngine.playTick(680);
    syncHeaderAndControls();
    renderDayView();
  });

  el.rowsDecBtn.addEventListener('click', () => changeRowCount(-1));
  el.rowsIncBtn.addEventListener('click', () => changeRowCount(1));
  el.settingsRowsDec.addEventListener('click', () => changeRowCount(-1));
  el.settingsRowsInc.addEventListener('click', () => changeRowCount(1));

  el.newWeekBtn.addEventListener('click', () => {
    const anyDone =
      state.days.some((d) => d.tasks.some((t) => t.done)) ||
      state.notes.some((n) => n.done);
    if (!anyDone) {
      showToast('All tasks are already fresh & unchecked!');
      return;
    }
    if (!window.confirm('Start a new week? This will uncheck all completed tasks while keeping your timetable.')) {
      return;
    }
    state.days.forEach((d) => d.tasks.forEach((t) => (t.done = false)));
    state.notes.forEach((n) => (n.done = false));
    window.soundEngine.playTick(720);
    saveState();
    renderAll();
    showToast('Fresh week ready! 加油! ✨');
  });

  el.randomBreakBtn.addEventListener('click', runRandomBreakPicker);
  el.addNoteBtn.addEventListener('click', () => {
    openTaskModal({ kind: 'note', mode: 'add' });
  });

  // Settings Modal
  el.settingsBtn.addEventListener('click', () => {
    syncRowCountUI();
    el.settingsModal.classList.remove('hidden');
  });

  function closeSettingsModal() {
    el.settingsModal.classList.add('hidden');
  }

  el.settingsModalClose.addEventListener('click', closeSettingsModal);
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) closeSettingsModal();
  });

  el.compactRowsToggle.addEventListener('change', () => {
    state.compactRows = el.compactRowsToggle.checked;
    window.soundEngine.playTick(680);
    saveState();
    renderWeekGrid();
  });

  el.copySyncLinkBtn.addEventListener('click', async () => {
    try {
      const encoded = encodeStateForUrl(state);
      const baseUrl = window.location.href.split('#')[0];
      const syncUrl = `${baseUrl}#sync=${encoded}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(syncUrl);
        showToast('🔗 Sync link copied! Open it on your iPhone/iPad to transfer changes.');
      } else {
        window.prompt('Copy this Sync Link and open it on your other device:', syncUrl);
      }
      window.soundEngine.playTick(760);
    } catch (_) {
      showToast('Could not copy sync link — try Export instead.');
    }
  });

  el.exportJsonBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'study-timetable-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Timetable backup downloaded!');
  });

  el.importJsonBtn.addEventListener('click', () => {
    el.importJsonFile.click();
  });

  el.importJsonFile.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.days) || parsed.days.length !== 7) {
          throw new Error('Invalid format');
        }
        state = { ...createDefaultState(), ...parsed };
        saveState();
        renderAll();
        closeSettingsModal();
        showToast('Timetable imported successfully!');
      } catch (_) {
        showToast('Could not read that backup file.');
      }
      el.importJsonFile.value = '';
    };
    reader.readAsText(file);
  });

  el.resetDefaultBtn.addEventListener('click', () => {
    if (!window.confirm('Restore the original HKU/CUHK/UST timetable? All custom changes will be replaced.')) {
      return;
    }
    state = createDefaultState();
    saveState();
    renderAll();
    closeSettingsModal();
    showToast('Original timetable restored!');
  });

  // Escape key closes open modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeTaskModal();
      closeSettingsModal();
    }
  });

  // Safety flush when iOS Safari backgrounds or closes the page
  window.addEventListener('pagehide', () => saveState());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveState();
  });

  // Check if opened via a Sync Link (#sync=...) from another device
  function applySyncLinkIfPresent() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#sync=')) return false;
    try {
      const encoded = hash.slice('#sync='.length);
      const decoded = normalizeState(decodeStateFromUrl(encoded));
      if (!decoded) return false;
      const hasLocal = Boolean(localStorage.getItem(STORAGE_KEY));
      const proceed = !hasLocal || window.confirm('Load the timetable from this Sync Link? This will replace the current timetable on this device.');
      if (proceed) {
        state = decoded;
        saveState();
        renderAll();
        showToast('✨ Synced timetable loaded & saved!');
      }
      // Clean up the long hash from the URL bar
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // Register Service Worker for offline iPhone/iPad PWA use on GitHub Pages
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Initial Render + IndexedDB fallback recovery if localStorage was ever cleared
  renderAll();
  const syncedFromUrl = applySyncLinkIfPresent();
  if (!syncedFromUrl) {
    const hasLocal = Boolean(localStorage.getItem(STORAGE_KEY));
    loadFromIndexedDB().then((idbData) => {
      const recovered = normalizeState(idbData);
      if (!recovered) {
        saveToIndexedDB(state);
        return;
      }
      // Restore from IndexedDB if localStorage was empty or older
      if (!hasLocal || (recovered.updatedAt && (!state.updatedAt || recovered.updatedAt > state.updatedAt))) {
        state = recovered;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_) {}
        renderAll();
      }
    });
  }
})();
