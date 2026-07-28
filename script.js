/**
 * @license
 * Mood Mosaic — Vanilla JavaScript Application Logic
 * Offline-first Daily Mood & Memory Logger
 */

(function () {
  'use strict';

  /* ==========================================================================
     1. CONSTANTS & STORAGE KEYS
     ========================================================================== */
  const STORAGE_KEY_MEMORIES = 'mood_mosaic_memories';
  const STORAGE_KEY_THEME = 'mood_mosaic_theme';

  // Preset Mood definitions with default colors and emojis
  const MOOD_DEFS = {
    Happy: { emoji: '😀', color: '#F59E0B' },
    Excited: { emoji: '😍', color: '#EC4899' },
    Calm: { emoji: '😌', color: '#10B981' },
    Sad: { emoji: '😢', color: '#3B82F6' },
    Angry: { emoji: '😡', color: '#EF4444' },
    Tired: { emoji: '😴', color: '#8B5CF6' },
    Motivated: { emoji: '🤩', color: '#6366F1' },
    Confident: { emoji: '😎', color: '#06B6D4' }
  };

  /* ==========================================================================
     2. STATE MANAGEMENT
     ========================================================================== */
  let memories = [];
  let currentTheme = 'light';
  let activePage = 'dashboard';
  let calendarDate = new Date(); // Currently displayed month in calendar view
  let editingMemoryId = null;

  /* ==========================================================================
     3. DOM ELEMENTS
     ========================================================================== */
  const dom = {
    // Theme & Navigation
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    navBtns: document.querySelectorAll('.nav-btn'),
    pageSections: document.querySelectorAll('.page-section'),
    
    // Dashboard Elements
    dashCurrentDate: document.getElementById('dash-current-date'),
    dashAddBtn: document.getElementById('dash-add-btn'),
    statTotalCount: document.getElementById('stat-total-count'),
    statFrequentEmoji: document.getElementById('stat-frequent-emoji'),
    statFrequentMood: document.getElementById('stat-frequent-mood'),
    statAvgRating: document.getElementById('stat-avg-rating'),
    recentMemoryContainer: document.getElementById('recent-memory-container'),
    dashViewAllBtn: document.getElementById('dash-view-all-btn'),

    // Add Memory Form Elements
    memoryForm: document.getElementById('memory-form'),
    formTitle: document.getElementById('form-title'),
    memoryIdInput: document.getElementById('memory-id'),
    memoryDateInput: document.getElementById('memory-date'),
    moodOptions: document.querySelectorAll('.mood-option'),
    selectedMoodInput: document.getElementById('selected-mood'),
    selectedEmojiInput: document.getElementById('selected-emoji'),
    colorSwatches: document.querySelectorAll('.color-swatch'),
    memoryColorInput: document.getElementById('memory-color'),
    memoryTextInput: document.getElementById('memory-text'),
    charCounter: document.getElementById('char-counter'),
    memoryRatingInput: document.getElementById('memory-rating'),
    ratingDisplayVal: document.getElementById('rating-display-val'),
    interactiveStars: document.querySelectorAll('#interactive-stars span'),
    imageUploadBox: document.getElementById('image-upload-box'),
    imageInput: document.getElementById('image-input'),
    uploadPlaceholder: document.getElementById('upload-placeholder'),
    imagePreviewWrapper: document.getElementById('image-preview-wrapper'),
    imagePreview: document.getElementById('image-preview'),
    removeImageBtn: document.getElementById('remove-image-btn'),
    cancelFormBtn: document.getElementById('cancel-form-btn'),
    saveMemoryBtn: document.getElementById('save-memory-btn'),
    moodValMsg: document.getElementById('mood-val-msg'),
    textValMsg: document.getElementById('text-val-msg'),

    // Timeline Elements
    timelineSearch: document.getElementById('timeline-search'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    timelineFilterMood: document.getElementById('timeline-filter-mood'),
    timelineSort: document.getElementById('timeline-sort'),
    timelineCardsList: document.getElementById('timeline-cards-list'),

    // Stats Elements
    statsTotalEntries: document.getElementById('stats-total-entries'),
    statsHighestRatedMood: document.getElementById('stats-highest-rated-mood'),
    statsAvgRatingVal: document.getElementById('stats-avg-rating-val'),
    moodFrequencyChart: document.getElementById('mood-frequency-chart'),
    ratingDistributionChart: document.getElementById('rating-distribution-chart'),

    // Calendar Elements
    calPrevMonth: document.getElementById('cal-prev-month'),
    calNextMonth: document.getElementById('cal-next-month'),
    calTodayBtn: document.getElementById('cal-today-btn'),
    calMonthYearTitle: document.getElementById('cal-month-year-title'),
    calendarGrid: document.getElementById('calendar-grid'),

    // Modals
    settingsBtn: document.getElementById('settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    closeSettingsModal: document.getElementById('close-settings-modal'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonInput: document.getElementById('import-json-input'),
    clearAllDataBtn: document.getElementById('clear-all-data-btn'),
    loadSampleBtn: document.getElementById('load-sample-btn'),

    viewModal: document.getElementById('view-modal'),
    closeViewModal: document.getElementById('close-view-modal'),
    viewModalContent: document.getElementById('view-modal-content'),

    confirmModal: document.getElementById('confirm-modal'),
    confirmModalTitle: document.getElementById('confirm-modal-title'),
    confirmModalText: document.getElementById('confirm-modal-text'),
    confirmCancelBtn: document.getElementById('confirm-cancel-btn'),
    confirmOkBtn: document.getElementById('confirm-ok-btn'),

    toastContainer: document.getElementById('toast-container')
  };

  /* ==========================================================================
     4. INITIALIZATION, STORAGE & SAMPLE DATA
     ========================================================================== */
  const inMemoryStore = {};
  let storageAvailable = null;

  function isLocalStorageAvailable() {
    if (storageAvailable !== null) return storageAvailable;
    try {
      const testKey = '__mosaic_test__';
      window.localStorage.setItem(testKey, testKey);
      window.localStorage.removeItem(testKey);
      storageAvailable = true;
    } catch (e) {
      storageAvailable = false;
      console.warn('Local Storage is unavailable. Operating in temporary in-memory mode.', e);
    }
    return storageAvailable;
  }

  function saveData(key, value) {
    const stringVal = typeof value === 'string' ? value : JSON.stringify(value);
    inMemoryStore[key] = stringVal;
    if (isLocalStorageAvailable()) {
      try {
        window.localStorage.setItem(key, stringVal);
      } catch (e) {
        console.error('Failed to save to localStorage', e);
      }
    }
  }

  function loadData(key, defaultValue = null) {
    if (isLocalStorageAvailable()) {
      try {
        const val = window.localStorage.getItem(key);
        if (val !== null) return val;
      } catch (e) {
        console.error('Failed to load from localStorage', e);
      }
    }
    return inMemoryStore[key] !== undefined ? inMemoryStore[key] : defaultValue;
  }

  function deleteData(key) {
    delete inMemoryStore[key];
    if (isLocalStorageAvailable()) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        console.error('Failed to delete from localStorage', e);
      }
    }
  }

  function init() {
    loadTheme();
    loadMemories();
    
    // Set default date picker to today
    const todayStr = getFormattedDateIso(new Date());
    dom.memoryDateInput.value = todayStr;
    dom.dashCurrentDate.textContent = formatFullDate(new Date());

    if (!isLocalStorageAvailable()) {
      setTimeout(() => {
        showToast('Local storage is disabled. Changes will be saved in memory for this session.', 'info');
      }, 600);
    }

    setupEventListeners();
    renderActivePage();
  }

  // Load Theme setting
  function loadTheme() {
    const saved = loadData(STORAGE_KEY_THEME);
    if (saved) {
      currentTheme = saved;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      currentTheme = 'dark';
    } else {
      currentTheme = 'light';
    }
    applyTheme(currentTheme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    saveData(STORAGE_KEY_THEME, theme);
    dom.themeToggleBtn.querySelector('.theme-icon').textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  // Load Memories from Local Storage
  function loadMemories() {
    const raw = loadData(STORAGE_KEY_MEMORIES);
    if (raw) {
      try {
        memories = JSON.parse(raw);
      } catch (e) {
        console.error('Failed to parse memories from storage', e);
        memories = [];
      }
    } else {
      // Pre-populate with sample memories if completely empty
      memories = generateSampleMemories();
      saveMemories();
    }
  }

  function saveMemories() {
    saveData(STORAGE_KEY_MEMORIES, memories);
  }

  function generateSampleMemories() {
    const today = new Date();
    const d1 = new Date(today); d1.setDate(today.getDate());
    const d2 = new Date(today); d2.setDate(today.getDate() - 1);
    const d3 = new Date(today); d3.setDate(today.getDate() - 2);
    const d4 = new Date(today); d4.setDate(today.getDate() - 4);
    const d5 = new Date(today); d5.setDate(today.getDate() - 6);

    return [
      {
        id: 'sample-1',
        date: getFormattedDateIso(d1),
        mood: 'Motivated',
        emoji: '🤩',
        color: '#6366F1',
        text: 'Launched my new side project today! Received amazing feedback from colleagues.',
        rating: 5,
        image: null
      },
      {
        id: 'sample-2',
        date: getFormattedDateIso(d2),
        mood: 'Calm',
        emoji: '😌',
        color: '#10B981',
        text: 'Spent a quiet morning sipping green tea and reading in the park.',
        rating: 4,
        image: null
      },
      {
        id: 'sample-3',
        date: getFormattedDateIso(d3),
        mood: 'Excited',
        emoji: '😍',
        color: '#EC4899',
        text: 'Had a wonderful dinner with old friends. So much laughter and nostalgic memories.',
        rating: 5,
        image: null
      },
      {
        id: 'sample-4',
        date: getFormattedDateIso(d4),
        mood: 'Confident',
        emoji: '😎',
        color: '#06B6D4',
        text: 'Nailed the quarterly presentation at work! Feeling super accomplished.',
        rating: 5,
        image: null
      },
      {
        id: 'sample-5',
        date: getFormattedDateIso(d5),
        mood: 'Happy',
        emoji: '😀',
        color: '#F59E0B',
        text: 'Discovered a cozy new coffee shop downtown with incredible pastries.',
        rating: 4,
        image: null
      }
    ];
  }

  /* ==========================================================================
     5. NAVIGATION & EVENT LISTENERS
     ========================================================================== */
  function setupEventListeners() {
    // Theme Toggle
    dom.themeToggleBtn.addEventListener('click', () => {
      currentTheme = currentTheme === 'light' ? 'dark' : 'light';
      applyTheme(currentTheme);
      showToast(`Switched to ${currentTheme} mode`, 'info');
    });

    // Navigation Buttons
    dom.navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        navigateToPage(page);
      });
    });

    // Dashboard Actions
    dom.dashAddBtn.addEventListener('click', () => {
      resetForm();
      navigateToPage('add-memory');
    });

    dom.dashViewAllBtn.addEventListener('click', () => {
      navigateToPage('timeline');
    });

    // Mood Selector Buttons
    dom.moodOptions.forEach(opt => {
      opt.addEventListener('click', () => {
        selectMoodOption(opt);
      });
    });

    // Color Swatches & Custom Picker
    dom.colorSwatches.forEach(swatch => {
      swatch.addEventListener('click', () => {
        dom.colorSwatches.forEach(s => s.classList.remove('selected'));
        swatch.classList.add('selected');
        const col = swatch.dataset.color;
        dom.memoryColorInput.value = col;
      });
    });

    dom.memoryColorInput.addEventListener('input', (e) => {
      dom.colorSwatches.forEach(s => s.classList.remove('selected'));
    });

    // Character Counter
    dom.memoryTextInput.addEventListener('input', () => {
      const len = dom.memoryTextInput.value.length;
      dom.charCounter.textContent = `${len} / 120`;
      if (len > 0) {
        dom.textValMsg.classList.remove('visible');
      }
    });

    // Interactive Star Rating & Slider
    dom.interactiveStars.forEach(star => {
      star.addEventListener('click', () => {
        const rating = parseInt(star.dataset.star, 10);
        setRatingValue(rating);
      });

      star.addEventListener('mouseenter', () => {
        const rating = parseInt(star.dataset.star, 10);
        highlightStars(rating, true);
      });
    });

    document.getElementById('interactive-stars').addEventListener('mouseleave', () => {
      const current = parseInt(dom.memoryRatingInput.value, 10);
      highlightStars(current, false);
    });

    dom.memoryRatingInput.addEventListener('input', (e) => {
      setRatingValue(parseInt(e.target.value, 10));
    });

    // Image Upload Handling
    dom.imageUploadBox.addEventListener('click', (e) => {
      if (e.target.closest('#remove-image-btn')) return;
      dom.imageInput.click();
    });

    dom.imageInput.addEventListener('change', handleImageSelect);

    // Drag & Drop Image
    dom.imageUploadBox.addEventListener('dragover', (e) => {
      e.preventDefault();
      dom.imageUploadBox.classList.add('drag-over');
    });

    dom.imageUploadBox.addEventListener('dragleave', () => {
      dom.imageUploadBox.classList.remove('drag-over');
    });

    dom.imageUploadBox.addEventListener('drop', (e) => {
      e.preventDefault();
      dom.imageUploadBox.classList.remove('drag-over');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        processUploadedFile(e.dataTransfer.files[0]);
      }
    });

    dom.removeImageBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearUploadedImage();
    });

    // Form Submission
    dom.memoryForm.addEventListener('submit', handleFormSubmit);

    dom.cancelFormBtn.addEventListener('click', () => {
      resetForm();
      navigateToPage('dashboard');
    });

    // Timeline Search & Filters
    dom.timelineSearch.addEventListener('input', () => {
      if (dom.timelineSearch.value) {
        dom.clearSearchBtn.classList.remove('hidden');
      } else {
        dom.clearSearchBtn.classList.add('hidden');
      }
      renderTimelinePage();
    });

    dom.clearSearchBtn.addEventListener('click', () => {
      dom.timelineSearch.value = '';
      dom.clearSearchBtn.classList.add('hidden');
      renderTimelinePage();
    });

    dom.timelineFilterMood.addEventListener('change', renderTimelinePage);
    dom.timelineSort.addEventListener('change', renderTimelinePage);

    // Calendar Nav
    dom.calPrevMonth.addEventListener('click', () => {
      calendarDate.setMonth(calendarDate.getMonth() - 1);
      renderCalendarPage();
    });

    dom.calNextMonth.addEventListener('click', () => {
      calendarDate.setMonth(calendarDate.getMonth() + 1);
      renderCalendarPage();
    });

    dom.calTodayBtn.addEventListener('click', () => {
      calendarDate = new Date();
      renderCalendarPage();
    });

    // Settings Modal
    dom.settingsBtn.addEventListener('click', () => {
      openModal(dom.settingsModal);
    });

    dom.closeSettingsModal.addEventListener('click', () => {
      closeModal(dom.settingsModal);
    });

    dom.exportJsonBtn.addEventListener('click', exportMemoriesJson);
    dom.importJsonInput.addEventListener('change', importMemoriesJson);
    dom.clearAllDataBtn.addEventListener('click', promptClearAllData);
    dom.loadSampleBtn.addEventListener('click', () => {
      memories = generateSampleMemories();
      saveMemories();
      closeModal(dom.settingsModal);
      showToast('Sample memories loaded successfully!', 'success');
      renderActivePage();
    });

    // Close View Modal
    dom.closeViewModal.addEventListener('click', () => {
      closeModal(dom.viewModal);
    });

    // Close Modals on Overlay Click
    [dom.settingsModal, dom.viewModal, dom.confirmModal].forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          closeModal(modal);
        }
      });
    });
  }

  function navigateToPage(pageId) {
    activePage = pageId;

    // Update Nav buttons
    dom.navBtns.forEach(btn => {
      if (btn.dataset.page === pageId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Update Page sections
    dom.pageSections.forEach(sec => {
      if (sec.id === `page-${pageId}`) {
        sec.classList.add('active');
      } else {
        sec.classList.remove('active');
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderActivePage();
  }

  function renderActivePage() {
    switch (activePage) {
      case 'dashboard':
        renderDashboardPage();
        break;
      case 'timeline':
        renderTimelinePage();
        break;
      case 'stats':
        renderStatsPage();
        break;
      case 'calendar':
        renderCalendarPage();
        break;
      case 'add-memory':
        // Form stays as initialized or edited
        break;
    }
  }

  /* ==========================================================================
     6. FORM CONTROLS & HANDLERS
     ========================================================================== */
  function selectMoodOption(moodBtn) {
    dom.moodOptions.forEach(o => o.classList.remove('selected'));
    moodBtn.classList.add('selected');

    const moodName = moodBtn.dataset.mood;
    const moodEmoji = moodBtn.dataset.emoji;
    const moodColor = moodBtn.dataset.color;

    dom.selectedMoodInput.value = moodName;
    dom.selectedEmojiInput.value = moodEmoji;
    dom.memoryColorInput.value = moodColor;

    // Highlight color swatch if matches
    dom.colorSwatches.forEach(s => {
      if (s.dataset.color.toLowerCase() === moodColor.toLowerCase()) {
        s.classList.add('selected');
      } else {
        s.classList.remove('selected');
      }
    });

    dom.moodValMsg.classList.remove('visible');
  }

  function setRatingValue(rating) {
    dom.memoryRatingInput.value = rating;
    dom.ratingDisplayVal.textContent = `${rating} Star${rating > 1 ? 's' : ''} ⭐`;
    highlightStars(rating, false);
  }

  function highlightStars(rating, isHover) {
    dom.interactiveStars.forEach(s => {
      const val = parseInt(s.dataset.star, 10);
      if (isHover) {
        if (val <= rating) s.classList.add('hovered');
        else s.classList.remove('hovered');
      } else {
        s.classList.remove('hovered');
        if (val <= rating) s.classList.add('selected');
        else s.classList.remove('selected');
      }
    });
  }

  function handleImageSelect(e) {
    if (e.target.files && e.target.files[0]) {
      processUploadedFile(e.target.files[0]);
    }
  }

  function processUploadedFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file.', 'error');
      return;
    }

    // Limit size check (max ~5MB before compression)
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size should be under 5MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = function (evt) {
      compressImageDataUrl(evt.target.result, 800, 0.75, (compressedUrl) => {
        dom.imagePreview.src = compressedUrl;
        dom.uploadPlaceholder.classList.add('hidden');
        dom.imagePreviewWrapper.classList.remove('hidden');
      });
    };
    reader.readAsDataURL(file);
  }

  // Compress Base64 image via Canvas to save Local Storage space
  function compressImageDataUrl(dataUrl, maxWidth, quality, callback) {
    const img = new Image();
    img.onload = function () {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      callback(compressed);
    };
    img.src = dataUrl;
  }

  function clearUploadedImage() {
    dom.imageInput.value = '';
    dom.imagePreview.src = '';
    dom.imagePreviewWrapper.classList.add('hidden');
    dom.uploadPlaceholder.classList.remove('hidden');
  }

  function resetForm() {
    editingMemoryId = null;
    dom.formTitle.textContent = '✨ Add New Memory';
    dom.saveMemoryBtn.querySelector('span').textContent = 'Save Memory';
    dom.memoryIdInput.value = '';
    dom.memoryDateInput.value = getFormattedDateIso(new Date());

    dom.moodOptions.forEach(o => o.classList.remove('selected'));
    dom.selectedMoodInput.value = '';
    dom.selectedEmojiInput.value = '';

    dom.colorSwatches.forEach(s => s.classList.remove('selected'));
    dom.colorSwatches[0].classList.add('selected');
    dom.memoryColorInput.value = '#6366F1';

    dom.memoryTextInput.value = '';
    dom.charCounter.textContent = '0 / 120';

    setRatingValue(5);
    clearUploadedImage();

    dom.moodValMsg.classList.remove('visible');
    dom.textValMsg.classList.remove('visible');
  }

  function handleFormSubmit(e) {
    e.preventDefault();

    let isValid = true;

    const mood = dom.selectedMoodInput.value;
    const emoji = dom.selectedEmojiInput.value;
    const text = dom.memoryTextInput.value.trim();
    const dateStr = dom.memoryDateInput.value;
    const color = dom.memoryColorInput.value;
    const rating = parseInt(dom.memoryRatingInput.value, 10);
    const image = !dom.imagePreviewWrapper.classList.contains('hidden') ? dom.imagePreview.src : null;

    if (!mood) {
      dom.moodValMsg.classList.add('visible');
      isValid = false;
    } else {
      dom.moodValMsg.classList.remove('visible');
    }

    if (!text) {
      dom.textValMsg.classList.add('visible');
      isValid = false;
    } else {
      dom.textValMsg.classList.remove('visible');
    }

    if (!isValid) return;

    if (editingMemoryId) {
      // Update existing memory
      const idx = memories.findIndex(m => m.id === editingMemoryId);
      if (idx !== -1) {
        memories[idx] = {
          id: editingMemoryId,
          date: dateStr,
          mood,
          emoji,
          color,
          text,
          rating,
          image
        };
        showToast('Memory updated successfully!', 'success');
      }
    } else {
      // Create new memory
      const newMemory = {
        id: 'mem_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        date: dateStr,
        mood,
        emoji,
        color,
        text,
        rating,
        image
      };
      memories.unshift(newMemory); // Add to top
      showToast('Memory saved to your Mosaic!', 'success');
    }

    saveMemories();
    resetForm();
    navigateToPage('dashboard');
  }

  /* ==========================================================================
     7. PAGE RENDERERS
     ========================================================================== */

  // --- DASHBOARD PAGE ---
  function renderDashboardPage() {
    dom.statTotalCount.textContent = memories.length;

    if (memories.length === 0) {
      dom.statFrequentEmoji.textContent = '😀';
      dom.statFrequentMood.textContent = 'None';
      dom.statAvgRating.textContent = '0.0 / 5';
      dom.recentMemoryContainer.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">🧩</span>
          <h3>Your Mosaic is empty</h3>
          <p>Start recording your daily thoughts and moods to bring your timeline to life!</p>
        </div>
      `;
      return;
    }

    // Most frequent mood calculation
    const moodCounts = {};
    let totalRating = 0;

    memories.forEach(m => {
      moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
      totalRating += (m.rating || 5);
    });

    let topMood = null;
    let maxCount = 0;
    for (const mood in moodCounts) {
      if (moodCounts[mood] > maxCount) {
        maxCount = moodCounts[mood];
        topMood = mood;
      }
    }

    if (topMood && MOOD_DEFS[topMood]) {
      dom.statFrequentEmoji.textContent = MOOD_DEFS[topMood].emoji;
      dom.statFrequentMood.textContent = topMood;
    }

    const avgRating = (totalRating / memories.length).toFixed(1);
    dom.statAvgRating.textContent = `${avgRating} / 5`;

    // Recent memory (sorted by date newest)
    const sorted = [...memories].sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = sorted[0];

    dom.recentMemoryContainer.innerHTML = createMemoryCardHtml(recent, true);
    bindCardActionEvents(dom.recentMemoryContainer);
  }

  // --- TIMELINE PAGE ---
  function renderTimelinePage() {
    const query = dom.timelineSearch.value.trim().toLowerCase();
    const moodFilter = dom.timelineFilterMood.value;
    const sortVal = dom.timelineSort.value;

    let filtered = memories.filter(m => {
      const matchesSearch = m.text.toLowerCase().includes(query) || m.mood.toLowerCase().includes(query);
      const matchesMood = moodFilter === 'ALL' || m.mood === moodFilter;
      return matchesSearch && matchesMood;
    });

    // Sorting
    filtered.sort((a, b) => {
      if (sortVal === 'NEWEST') return new Date(b.date) - new Date(a.date);
      if (sortVal === 'OLDEST') return new Date(a.date) - new Date(b.date);
      if (sortVal === 'HIGH_RATING') return b.rating - a.rating;
      if (sortVal === 'LOW_RATING') return a.rating - b.rating;
      return 0;
    });

    if (filtered.length === 0) {
      dom.timelineCardsList.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">🔍</span>
          <h3>No memories found</h3>
          <p>Try adjusting your search query or filter settings.</p>
        </div>
      `;
      return;
    }

    dom.timelineCardsList.innerHTML = filtered.map(m => createMemoryCardHtml(m)).join('');
    bindCardActionEvents(dom.timelineCardsList);
  }

  // --- STATS PAGE ---
  function renderStatsPage() {
    dom.statsTotalEntries.textContent = memories.length;

    if (memories.length === 0) {
      dom.statsHighestRatedMood.textContent = '—';
      dom.statsAvgRatingVal.textContent = '0.0 ★';
      dom.moodFrequencyChart.innerHTML = '<p class="text-muted">No data available yet.</p>';
      dom.ratingDistributionChart.innerHTML = '<p class="text-muted">No data available yet.</p>';
      return;
    }

    const moodCounts = {};
    const moodRatingSums = {};
    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalRating = 0;

    memories.forEach(m => {
      moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
      moodRatingSums[m.mood] = (moodRatingSums[m.mood] || 0) + m.rating;
      ratingDist[m.rating] = (ratingDist[m.rating] || 0) + 1;
      totalRating += m.rating;
    });

    const avgRating = (totalRating / memories.length).toFixed(1);
    dom.statsAvgRatingVal.textContent = `${avgRating} ★`;

    // Highest rated mood average
    let highestRatedMood = '—';
    let highestAvg = 0;
    for (const mood in moodCounts) {
      const avg = moodRatingSums[mood] / moodCounts[mood];
      if (avg > highestAvg) {
        highestAvg = avg;
        highestRatedMood = `${MOOD_DEFS[mood]?.emoji || ''} ${mood} (${avg.toFixed(1)}★)`;
      }
    }
    dom.statsHighestRatedMood.textContent = highestRatedMood;

    // Mood Frequency Chart HTML
    let moodChartHtml = '';
    const sortedMoodKeys = Object.keys(moodCounts).sort((a, b) => moodCounts[b] - moodCounts[a]);

    sortedMoodKeys.forEach(mood => {
      const count = moodCounts[mood];
      const pct = Math.round((count / memories.length) * 100);
      const emoji = MOOD_DEFS[mood]?.emoji || '';
      const color = MOOD_DEFS[mood]?.color || '#6366F1';

      moodChartHtml += `
        <div class="chart-bar-item">
          <div class="bar-info">
            <span>${emoji} ${mood}</span>
            <span>${count} (${pct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${pct}%; background: ${color};"></div>
          </div>
        </div>
      `;
    });
    dom.moodFrequencyChart.innerHTML = moodChartHtml;

    // Rating Distribution Chart HTML
    let ratingChartHtml = '';
    for (let r = 5; r >= 1; r--) {
      const count = ratingDist[r] || 0;
      const pct = Math.round((count / memories.length) * 100);

      ratingChartHtml += `
        <div class="chart-bar-item">
          <div class="bar-info">
            <span>${'★'.repeat(r)} (${r} Star${r > 1 ? 's' : ''})</span>
            <span>${count} (${pct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${pct}%; background: #F59E0B;"></div>
          </div>
        </div>
      `;
    }
    dom.ratingDistributionChart.innerHTML = ratingChartHtml;
  }

  // --- CALENDAR PAGE ---
  function renderCalendarPage() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    dom.calMonthYearTitle.textContent = `${monthNames[month]} ${year}`;

    // Calculate Grid Cells
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    // Map memories by date string (YYYY-MM-DD)
    const memoryMap = {};
    memories.forEach(m => {
      // If multiple memories exist for a single date, keep the latest
      if (!memoryMap[m.date] || new Date(m.date) >= new Date(memoryMap[m.date].date)) {
        memoryMap[m.date] = m;
      }
    });

    let gridHtml = '';

    // Leading days from previous month
    for (let i = firstDay - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      gridHtml += `
        <div class="cal-day-cell other-month">
          <span class="cal-day-num">${dayNum}</span>
        </div>
      `;
    }

    // Days of current month
    const todayIso = getFormattedDateIso(new Date());

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, month, day);
      const dateIso = getFormattedDateIso(dateObj);
      const isToday = dateIso === todayIso;
      const memory = memoryMap[dateIso];

      gridHtml += `
        <div class="cal-day-cell ${isToday ? 'today' : ''}" data-date="${dateIso}">
          <span class="cal-day-num">${day}</span>
          ${memory ? `
            <div class="cal-mood-badge" style="background: ${memory.color}25; border: 1px solid ${memory.color};" title="${memory.mood}: ${memory.text}">
              <span>${memory.emoji}</span>
            </div>
          ` : ''}
        </div>
      `;
    }

    dom.calendarGrid.innerHTML = gridHtml;

    // Attach click handlers to calendar cells
    dom.calendarGrid.querySelectorAll('.cal-day-cell[data-date]').forEach(cell => {
      cell.addEventListener('click', () => {
        const dateIso = cell.dataset.date;
        const memory = memoryMap[dateIso];

        if (memory) {
          openViewModal(memory);
        } else {
          // Open Add Memory form with selected date
          resetForm();
          dom.memoryDateInput.value = dateIso;
          navigateToPage('add-memory');
          showToast(`Selected ${formatReadableDate(dateIso)} for new memory`, 'info');
        }
      });
    });
  }

  /* ==========================================================================
     8. MEMORY CARD BUILDER & MODALS
     ========================================================================== */
  function createMemoryCardHtml(memory, isFeatured = false) {
    const starsHtml = '★'.repeat(memory.rating) + '☆'.repeat(5 - memory.rating);

    return `
      <div class="memory-card glass-card ${isFeatured ? 'featured' : ''}" style="border-left-color: ${memory.color};" data-id="${memory.id}">
        <div class="card-top">
          <div class="card-mood-badge" style="color: ${memory.color};">
            <span>${memory.emoji}</span>
            <span>${memory.mood}</span>
          </div>
          <span class="card-date">${formatReadableDate(memory.date)}</span>
        </div>

        <div class="card-body">
          <p class="card-text">"${escapeHtml(memory.text)}"</p>
          ${memory.image ? `<img src="${memory.image}" alt="Memory photo" class="card-photo-thumb" data-action="view-photo" />` : ''}
        </div>

        <div class="card-bottom">
          <div class="card-rating-stars" title="${memory.rating} out of 5 stars">
            ${starsHtml}
          </div>
          <div class="card-actions">
            <button class="card-action-btn" data-action="edit" title="Edit Memory">✏️</button>
            <button class="card-action-btn" data-action="delete" title="Delete Memory">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }

  function bindCardActionEvents(container) {
    container.querySelectorAll('.memory-card').forEach(card => {
      const id = card.dataset.id;
      const memory = memories.find(m => m.id === id);
      if (!memory) return;

      const editBtn = card.querySelector('[data-action="edit"]');
      if (editBtn) {
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          editMemory(memory);
        });
      }

      const deleteBtn = card.querySelector('[data-action="delete"]');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          promptDeleteMemory(id);
        });
      }

      const photo = card.querySelector('[data-action="view-photo"]');
      if (photo) {
        photo.addEventListener('click', (e) => {
          e.stopPropagation();
          openViewModal(memory);
        });
      }

      card.addEventListener('click', () => {
        openViewModal(memory);
      });
    });
  }

  function editMemory(memory) {
    editingMemoryId = memory.id;
    dom.formTitle.textContent = '✏️ Edit Memory';
    dom.saveMemoryBtn.querySelector('span').textContent = 'Update Memory';
    dom.memoryIdInput.value = memory.id;
    dom.memoryDateInput.value = memory.date;

    // Mood
    const moodOpt = Array.from(dom.moodOptions).find(o => o.dataset.mood === memory.mood);
    if (moodOpt) selectMoodOption(moodOpt);

    // Color
    dom.memoryColorInput.value = memory.color;

    // Text
    dom.memoryTextInput.value = memory.text;
    dom.charCounter.textContent = `${memory.text.length} / 120`;

    // Rating
    setRatingValue(memory.rating);

    // Image
    if (memory.image) {
      dom.imagePreview.src = memory.image;
      dom.uploadPlaceholder.classList.add('hidden');
      dom.imagePreviewWrapper.classList.remove('hidden');
    } else {
      clearUploadedImage();
    }

    navigateToPage('add-memory');
  }

  function promptDeleteMemory(id) {
    showConfirmModal(
      'Delete Memory?',
      'Are you sure you want to delete this memory? This action cannot be undone.',
      () => {
        memories = memories.filter(m => m.id !== id);
        saveMemories();
        showToast('Memory deleted', 'success');
        renderActivePage();
      }
    );
  }

  function openViewModal(memory) {
    const starsHtml = '★'.repeat(memory.rating) + '☆'.repeat(5 - memory.rating);

    dom.viewModalContent.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.25rem;">
        <span style="font-size: 3.5rem; display: block; margin-bottom: 0.3rem;">${memory.emoji}</span>
        <h3 style="font-size: 1.4rem; color: ${memory.color};">${memory.mood} Day</h3>
        <p style="font-size: 0.85rem; color: var(--text-muted);">${formatFullDate(memory.date)}</p>
      </div>

      <div style="background: var(--input-bg); padding: 1.25rem; border-radius: var(--radius-md); margin-bottom: 1.25rem; border: 1px solid var(--glass-border);">
        <p style="font-size: 1.05rem; line-height: 1.6; color: var(--text-main);">"${escapeHtml(memory.text)}"</p>
      </div>

      ${memory.image ? `
        <div style="text-align: center; margin-bottom: 1.25rem;">
          <img src="${memory.image}" alt="Memory" style="max-width: 100%; max-height: 320px; border-radius: var(--radius-md); box-shadow: var(--shadow-md);" />
        </div>
      ` : ''}

      <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--glass-border); padding-top: 1rem;">
        <div style="color: #F59E0B; font-size: 1.1rem;">${starsHtml}</div>
        <div style="display: flex; gap: 0.5rem;">
          <button id="modal-edit-btn" class="secondary-btn btn-sm">✏️ Edit</button>
          <button id="modal-delete-btn" class="danger-btn btn-sm">🗑️ Delete</button>
        </div>
      </div>
    `;

    openModal(dom.viewModal);

    document.getElementById('modal-edit-btn').addEventListener('click', () => {
      closeModal(dom.viewModal);
      editMemory(memory);
    });

    document.getElementById('modal-delete-btn').addEventListener('click', () => {
      closeModal(dom.viewModal);
      promptDeleteMemory(memory.id);
    });
  }

  /* ==========================================================================
     9. BACKUP, IMPORT, EXPORT & CLEAR
     ========================================================================== */
  function exportMemoriesJson() {
    if (memories.length === 0) {
      showToast('No memories available to export.', 'error');
      return;
    }

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(memories, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `mood_mosaic_backup_${getFormattedDateIso(new Date())}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    showToast('Memories exported as JSON!', 'success');
  }

  function importMemoriesJson(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (evt) {
      try {
        const imported = JSON.parse(evt.target.result);
        if (Array.isArray(imported)) {
          memories = imported;
          saveMemories();
          closeModal(dom.settingsModal);
          showToast(`Successfully imported ${imported.length} memories!`, 'success');
          renderActivePage();
        } else {
          showToast('Invalid backup file format.', 'error');
        }
      } catch (err) {
        showToast('Failed to parse JSON file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function promptClearAllData() {
    showConfirmModal(
      'Delete All Memories?',
      'Are you sure you want to delete ALL memories permanently? This cannot be undone.',
      () => {
        memories = [];
        saveMemories();
        closeModal(dom.settingsModal);
        showToast('All memories deleted.', 'success');
        renderActivePage();
      }
    );
  }

  /* ==========================================================================
     10. MODALS & TOAST UTILITIES
     ========================================================================== */
  function openModal(modalEl) {
    modalEl.classList.remove('hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
  }

  function showConfirmModal(title, text, onConfirm) {
    dom.confirmModalTitle.textContent = title;
    dom.confirmModalText.textContent = text;

    openModal(dom.confirmModal);

    const handleConfirm = () => {
      closeModal(dom.confirmModal);
      cleanup();
      onConfirm();
    };

    const handleCancel = () => {
      closeModal(dom.confirmModal);
      cleanup();
    };

    function cleanup() {
      dom.confirmOkBtn.removeEventListener('click', handleConfirm);
      dom.confirmCancelBtn.removeEventListener('click', handleCancel);
    }

    dom.confirmOkBtn.addEventListener('click', handleConfirm);
    dom.confirmCancelBtn.addEventListener('click', handleCancel);
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span>${type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️'}</span>
      <span>${escapeHtml(message)}</span>
    `;

    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  /* ==========================================================================
     11. HELPER FUNCTIONS
     ========================================================================== */
  function getFormattedDateIso(d) {
    const dateObj = new Date(d);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatReadableDate(dateIso) {
    if (!dateIso) return '';
    const parts = dateIso.split('-');
    if (parts.length < 3) return dateIso;
    const year = parts[0];
    const monthIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[monthIdx]} ${day}, ${year}`;
  }

  function formatFullDate(d) {
    const dateObj = new Date(d);
    return dateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Launch app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
