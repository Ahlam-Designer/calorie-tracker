/* ============================================
   CalorieFlow — Application Logic
   ============================================ */

(function () {
  'use strict';

  // ============================================
  // Constants & Config
  // ============================================

  const STORAGE_KEYS = {
    ENTRIES: 'calorieflow_entries',
    SETTINGS: 'calorieflow_settings',
    THEME: 'calorieflow_theme',
  };

  const MEAL_EMOJIS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍎',
  };

  const MEAL_LABELS = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snack',
  };

  const DEFAULT_SETTINGS = {
    goal: 2000,
    name: '',
  };

  // ============================================
  // State
  // ============================================

  let settings = { ...DEFAULT_SETTINGS };
  let entries = [];

  // ============================================
  // DOM References
  // ============================================

  const dom = {
    // Header
    headerDate: document.getElementById('header-date'),

    // Progress
    progressRingFill: document.getElementById('progress-ring-fill'),
    progressCalories: document.getElementById('progress-calories'),
    goalDisplay: document.getElementById('goal-display'),
    remainingDisplay: document.getElementById('remaining-display'),

    // Meal stats
    statBreakfast: document.getElementById('stat-breakfast'),
    statLunch: document.getElementById('stat-lunch'),
    statDinner: document.getElementById('stat-dinner'),
    statSnack: document.getElementById('stat-snack'),

    // Form
    foodForm: document.getElementById('food-form'),
    foodName: document.getElementById('food-name'),
    foodCalories: document.getElementById('food-calories'),
    foodMeal: document.getElementById('food-meal'),

    // Food log
    foodLogList: document.getElementById('food-log-list'),
    emptyState: document.getElementById('empty-state'),
    btnClearToday: document.getElementById('btn-clear-today'),

    // Chart
    weeklyChart: document.getElementById('weekly-chart'),

    // Streak
    streakCount: document.getElementById('streak-count'),
    streakSub: document.getElementById('streak-sub'),

    // History
    historyList: document.getElementById('history-list'),

    // Settings modal
    btnSettings: document.getElementById('btn-settings'),
    settingsModal: document.getElementById('settings-modal'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    btnCancelSettings: document.getElementById('btn-cancel-settings'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    settingGoal: document.getElementById('setting-goal'),
    settingName: document.getElementById('setting-name'),
    btnClearAllData: document.getElementById('btn-clear-all-data'),

    // Theme
    btnTheme: document.getElementById('btn-theme'),

    // Toast
    toastContainer: document.getElementById('toast-container'),
  };

  // ============================================
  // Utility Functions
  // ============================================

  function getTodayKey() {
    return new Date().toISOString().split('T')[0];
  }

  function getDateKey(date) {
    return date.toISOString().split('T')[0];
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function formatShortDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }

  function formatDayName(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  }

  function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  // ============================================
  // LocalStorage
  // ============================================

  function loadEntries() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      entries = data ? JSON.parse(data) : [];
    } catch {
      entries = [];
    }
  }

  function saveEntries() {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  function loadSettings() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      settings = data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : { ...DEFAULT_SETTINGS };
    } catch {
      settings = { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  function loadTheme() {
    const theme = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_KEYS.THEME, next);
    drawWeeklyChart(); // redraw chart with correct colors
  }

  // ============================================
  // Entries Helpers
  // ============================================

  function getTodayEntries() {
    const today = getTodayKey();
    return entries.filter((e) => e.date === today);
  }

  function getEntriesForDate(dateKey) {
    return entries.filter((e) => e.date === dateKey);
  }

  function getTotalCaloriesForDate(dateKey) {
    return getEntriesForDate(dateKey).reduce((sum, e) => sum + e.calories, 0);
  }

  function getMealCalories(mealType) {
    const today = getTodayKey();
    return entries
      .filter((e) => e.date === today && e.meal === mealType)
      .reduce((sum, e) => sum + e.calories, 0);
  }

  // ============================================
  // UI Update Functions
  // ============================================

  function updateHeaderDate() {
    dom.headerDate.textContent = formatDate(getTodayKey());
  }

  function animateNumber(element, target, duration = 600) {
    const start = parseInt(element.textContent) || 0;
    if (start === target) return;

    const startTime = performance.now();
    const diff = target - start;

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + diff * eased);
      element.textContent = current;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  }

  function updateProgressRing() {
    const todayCalories = getTotalCaloriesForDate(getTodayKey());
    const goal = settings.goal;
    const remaining = Math.max(0, goal - todayCalories);
    const progress = Math.min(todayCalories / goal, 1);

    // Animate numbers
    animateNumber(dom.progressCalories, todayCalories);
    animateNumber(dom.goalDisplay, goal);
    animateNumber(dom.remainingDisplay, remaining);

    // Update ring
    const circumference = 2 * Math.PI * 78; // r = 78
    const offset = circumference - progress * circumference;
    dom.progressRingFill.style.strokeDasharray = circumference;
    dom.progressRingFill.style.strokeDashoffset = offset;

    // Color based on progress
    const ringGradient = ensureRingGradient();
    if (todayCalories > goal) {
      ringGradient.querySelector('stop:first-child').setAttribute('stop-color', '#F87171');
      ringGradient.querySelector('stop:last-child').setAttribute('stop-color', '#EF4444');
    } else if (progress > 0.85) {
      ringGradient.querySelector('stop:first-child').setAttribute('stop-color', '#FBBF24');
      ringGradient.querySelector('stop:last-child').setAttribute('stop-color', '#F59E0B');
    } else {
      ringGradient.querySelector('stop:first-child').setAttribute('stop-color', '#FF6B35');
      ringGradient.querySelector('stop:last-child').setAttribute('stop-color', '#F7C948');
    }

    // Update remaining color
    if (todayCalories > goal) {
      dom.remainingDisplay.style.color = 'var(--danger)';
      dom.remainingDisplay.textContent = '+' + (todayCalories - goal);
    } else {
      dom.remainingDisplay.style.color = '';
    }
  }

  function ensureRingGradient() {
    const svg = dom.progressRingFill.closest('svg');
    let defs = svg.querySelector('defs');
    if (!defs) {
      defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      svg.prepend(defs);
    }
    let grad = defs.querySelector('#ring-gradient');
    if (!grad) {
      grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      grad.setAttribute('id', 'ring-gradient');
      grad.setAttribute('x1', '0%');
      grad.setAttribute('y1', '0%');
      grad.setAttribute('x2', '100%');
      grad.setAttribute('y2', '100%');
      const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stop1.setAttribute('offset', '0%');
      stop1.setAttribute('stop-color', '#FF6B35');
      const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stop2.setAttribute('offset', '100%');
      stop2.setAttribute('stop-color', '#F7C948');
      grad.appendChild(stop1);
      grad.appendChild(stop2);
      defs.appendChild(grad);
    }
    return grad;
  }

  function updateMealStats() {
    animateNumber(dom.statBreakfast, getMealCalories('breakfast'));
    animateNumber(dom.statLunch, getMealCalories('lunch'));
    animateNumber(dom.statDinner, getMealCalories('dinner'));
    animateNumber(dom.statSnack, getMealCalories('snack'));
  }

  function updateFoodLog() {
    const todayEntries = getTodayEntries().sort((a, b) => b.timestamp - a.timestamp);

    if (todayEntries.length === 0) {
      dom.foodLogList.innerHTML = `
        <div class="empty-state" id="empty-state">
          <div class="empty-state-icon">🍽️</div>
          <p>No meals logged yet today.</p>
          <span>Start tracking by adding a food entry above!</span>
        </div>
      `;
      return;
    }

    dom.foodLogList.innerHTML = todayEntries
      .map(
        (entry) => `
      <div class="food-entry" data-id="${entry.id}">
        <div class="food-entry-meal ${entry.meal}">
          ${MEAL_EMOJIS[entry.meal]}
        </div>
        <div class="food-entry-info">
          <div class="food-entry-name">${escapeHtml(entry.name)}</div>
          <div class="food-entry-time">${MEAL_LABELS[entry.meal]} · ${formatTime(entry.timestamp)}</div>
        </div>
        <div class="food-entry-calories">${entry.calories} kcal</div>
        <button class="food-entry-delete" data-id="${entry.id}" title="Delete entry" aria-label="Delete ${escapeHtml(entry.name)}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    `
      )
      .join('');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ============================================
  // Weekly Chart (Canvas)
  // ============================================

  function getWeekData() {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = getDateKey(date);
      days.push({
        key,
        label: formatDayName(key),
        shortDate: formatShortDate(key),
        calories: getTotalCaloriesForDate(key),
        isToday: i === 0,
      });
    }
    return days;
  }

  function drawWeeklyChart() {
    const canvas = dom.weeklyChart;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const data = getWeekData();
    const goal = settings.goal;

    // Get computed colors based on theme
    const computedStyle = getComputedStyle(document.documentElement);
    const textTertiary = computedStyle.getPropertyValue('--text-tertiary').trim();
    const textSecondary = computedStyle.getPropertyValue('--text-secondary').trim();
    const borderColor = computedStyle.getPropertyValue('--border-color').trim();
    const accentPrimary = computedStyle.getPropertyValue('--accent-primary').trim();

    // Chart dimensions
    const padding = { top: 20, right: 20, bottom: 40, left: 45 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Calculate max value
    const maxVal = Math.max(goal * 1.3, ...data.map((d) => d.calories), 100);

    ctx.clearRect(0, 0, width, height);

    // Draw horizontal grid lines
    const gridLines = 4;
    ctx.strokeStyle = borderColor || 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = textTertiary || '#5a5a6e';
    ctx.textAlign = 'right';

    for (let i = 0; i <= gridLines; i++) {
      const y = padding.top + (chartHeight / gridLines) * i;
      const val = Math.round(maxVal - (maxVal / gridLines) * i);

      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillText(val, padding.left - 8, y + 4);
    }

    // Draw goal line
    const goalY = padding.top + chartHeight * (1 - goal / maxVal);
    ctx.strokeStyle = textTertiary || '#5a5a6e';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padding.left, goalY);
    ctx.lineTo(width - padding.right, goalY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw bars
    const barWidth = Math.min(32, (chartWidth / data.length) * 0.5);
    const barGap = (chartWidth - barWidth * data.length) / (data.length + 1);

    data.forEach((day, i) => {
      const x = padding.left + barGap * (i + 1) + barWidth * i;
      const barHeight = (day.calories / maxVal) * chartHeight;
      const y = padding.top + chartHeight - barHeight;

      // Bar gradient
      const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartHeight);
      if (day.calories > goal) {
        gradient.addColorStop(0, '#F87171');
        gradient.addColorStop(1, 'rgba(248, 113, 113, 0.3)');
      } else {
        gradient.addColorStop(0, accentPrimary || '#FF6B35');
        gradient.addColorStop(1, 'rgba(255, 107, 53, 0.15)');
      }

      // Draw rounded bar
      const radius = Math.min(6, barWidth / 2);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      if (barHeight > radius * 2) {
        ctx.moveTo(x, y + radius);
        ctx.arcTo(x, y, x + barWidth, y, radius);
        ctx.arcTo(x + barWidth, y, x + barWidth, y + barHeight, radius);
        ctx.lineTo(x + barWidth, padding.top + chartHeight);
        ctx.lineTo(x, padding.top + chartHeight);
      } else if (barHeight > 0) {
        ctx.rect(x, y, barWidth, barHeight);
      }
      ctx.closePath();
      ctx.fill();

      // Glow effect for today
      if (day.isToday && day.calories > 0) {
        ctx.shadowColor = accentPrimary || '#FF6B35';
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
      }

      // Day label
      ctx.fillStyle = day.isToday ? (accentPrimary || '#FF6B35') : (textSecondary || '#8a8a9a');
      ctx.font = day.isToday ? 'bold 11px Inter, sans-serif' : '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(day.label, x + barWidth / 2, height - padding.bottom + 16);

      // Calorie value on top of bar
      if (day.calories > 0) {
        ctx.fillStyle = textSecondary || '#8a8a9a';
        ctx.font = '10px Inter, sans-serif';
        ctx.fillText(day.calories, x + barWidth / 2, y - 6);
      }
    });
  }

  // ============================================
  // Streak Calculation
  // ============================================

  function calculateStreak() {
    let streak = 0;
    const today = new Date();

    // Check if today qualifies
    const todayKey = getDateKey(today);
    const todayCalories = getTotalCaloriesForDate(todayKey);

    // Start checking from yesterday if today hasn't been completed
    // or from today if under goal
    let startOffset = 1; // Start from yesterday
    if (todayCalories > 0 && todayCalories <= settings.goal) {
      streak = 1;
      startOffset = 1;
    }

    for (let i = startOffset; i < 365; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = getDateKey(date);
      const cals = getTotalCaloriesForDate(key);

      if (cals > 0 && cals <= settings.goal) {
        streak++;
      } else if (cals > 0 && cals > settings.goal) {
        break;
      } else {
        // No entries — break streak
        break;
      }
    }

    return streak;
  }

  function updateStreak() {
    const streak = calculateStreak();
    animateNumber(dom.streakCount, streak);

    if (streak === 0) {
      dom.streakSub.textContent = 'Stay within your goal to build your streak!';
    } else if (streak === 1) {
      dom.streakSub.textContent = "Great start! Keep it going tomorrow!";
    } else if (streak < 7) {
      dom.streakSub.textContent = `${streak} days strong! Keep pushing!`;
    } else if (streak < 30) {
      dom.streakSub.textContent = `Amazing ${streak}-day streak! You're on fire!`;
    } else {
      dom.streakSub.textContent = `Incredible ${streak}-day streak! Legendary!`;
    }
  }

  // ============================================
  // History
  // ============================================

  function updateHistory() {
    const today = new Date();
    const days = [];

    for (let i = 1; i <= 14; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = getDateKey(date);
      const cals = getTotalCaloriesForDate(key);
      if (cals > 0) {
        days.push({ key, calories: cals });
      }
    }

    if (days.length === 0) {
      dom.historyList.innerHTML = `
        <div class="empty-state-small">
          <p>History will appear as you track over multiple days.</p>
        </div>
      `;
      return;
    }

    dom.historyList.innerHTML = days
      .map((day) => {
        const overGoal = day.calories > settings.goal;
        return `
        <div class="history-item">
          <span class="history-item-date">${formatShortDate(day.key)}</span>
          <span class="history-item-calories ${overGoal ? 'over-goal' : 'under-goal'}">
            ${day.calories} kcal
            <span class="history-item-status">${overGoal ? '⚠️' : '✅'}</span>
          </span>
        </div>
      `;
      })
      .join('');
  }

  // ============================================
  // Master UI Update
  // ============================================

  function updateAllUI() {
    updateHeaderDate();
    updateProgressRing();
    updateMealStats();
    updateFoodLog();
    updateStreak();
    updateHistory();
    drawWeeklyChart();
  }

  // ============================================
  // Toast Notifications
  // ============================================

  function showToast(message, icon = '✅') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // ============================================
  // Event Handlers
  // ============================================

  // Add food entry
  function handleAddFood(e) {
    e.preventDefault();

    const name = dom.foodName.value.trim();
    const calories = parseInt(dom.foodCalories.value);
    const meal = dom.foodMeal.value;

    if (!name || !calories || calories < 1) {
      showToast('Please fill in all fields correctly.', '⚠️');
      return;
    }

    const entry = {
      id: generateId(),
      name,
      calories,
      meal,
      date: getTodayKey(),
      timestamp: Date.now(),
    };

    entries.push(entry);
    saveEntries();

    // Reset form
    dom.foodName.value = '';
    dom.foodCalories.value = '';
    dom.foodName.focus();

    updateAllUI();
    showToast(`${name} — ${calories} kcal added!`, MEAL_EMOJIS[meal]);
  }

  // Delete food entry
  function handleDeleteEntry(id) {
    const entryEl = document.querySelector(`.food-entry[data-id="${id}"]`);
    if (entryEl) {
      entryEl.classList.add('removing');
      setTimeout(() => {
        entries = entries.filter((e) => e.id !== id);
        saveEntries();
        updateAllUI();
        showToast('Entry removed.', '🗑️');
      }, 300);
    }
  }

  // Clear today
  function handleClearToday() {
    const today = getTodayKey();
    const todayEntries = entries.filter((e) => e.date === today);
    if (todayEntries.length === 0) {
      showToast('Nothing to clear!', 'ℹ️');
      return;
    }

    if (confirm('Are you sure you want to clear all entries for today?')) {
      entries = entries.filter((e) => e.date !== today);
      saveEntries();
      updateAllUI();
      showToast("Today's entries cleared.", '🗑️');
    }
  }

  // Settings
  function openSettings() {
    dom.settingGoal.value = settings.goal;
    dom.settingName.value = settings.name || '';
    dom.settingsModal.classList.add('active');
  }

  function closeSettings() {
    dom.settingsModal.classList.remove('active');
  }

  function saveSettingsHandler() {
    const newGoal = parseInt(dom.settingGoal.value);
    if (!newGoal || newGoal < 500 || newGoal > 10000) {
      showToast('Goal must be between 500 and 10,000 kcal.', '⚠️');
      return;
    }

    settings.goal = newGoal;
    settings.name = dom.settingName.value.trim();
    saveSettings();
    closeSettings();
    updateAllUI();
    showToast('Settings saved!', '⚙️');
  }

  function handleClearAllData() {
    if (confirm('This will permanently delete ALL your data. Are you sure?')) {
      localStorage.removeItem(STORAGE_KEYS.ENTRIES);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      entries = [];
      settings = { ...DEFAULT_SETTINGS };
      closeSettings();
      updateAllUI();
      showToast('All data has been cleared.', '🗑️');
    }
  }

  // ============================================
  // Event Listeners
  // ============================================

  function bindEvents() {
    // Form submit
    dom.foodForm.addEventListener('submit', handleAddFood);

    // Delete entry (event delegation)
    dom.foodLogList.addEventListener('click', (e) => {
      const btn = e.target.closest('.food-entry-delete');
      if (btn) {
        handleDeleteEntry(btn.dataset.id);
      }
    });

    // Clear today
    dom.btnClearToday.addEventListener('click', handleClearToday);

    // Theme toggle
    dom.btnTheme.addEventListener('click', toggleTheme);

    // Settings
    dom.btnSettings.addEventListener('click', openSettings);
    dom.btnCloseSettings.addEventListener('click', closeSettings);
    dom.btnCancelSettings.addEventListener('click', closeSettings);
    dom.btnSaveSettings.addEventListener('click', saveSettingsHandler);
    dom.btnClearAllData.addEventListener('click', handleClearAllData);

    // Close modal on overlay click
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) {
        closeSettings();
      }
    });

    // Keyboard: Escape closes modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.settingsModal.classList.contains('active')) {
        closeSettings();
      }
    });

    // Resize: redraw chart
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(drawWeeklyChart, 200);
    });

    // Auto-select meal based on time of day
    autoSelectMeal();
  }

  function autoSelectMeal() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 11) {
      dom.foodMeal.value = 'breakfast';
    } else if (hour >= 11 && hour < 15) {
      dom.foodMeal.value = 'lunch';
    } else if (hour >= 15 && hour < 20) {
      dom.foodMeal.value = 'dinner';
    } else {
      dom.foodMeal.value = 'snack';
    }
  }

  // ============================================
  // Initialize
  // ============================================

  function init() {
    loadTheme();
    loadSettings();
    loadEntries();
    ensureRingGradient();
    bindEvents();
    updateAllUI();
  }

  // Start the app
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
