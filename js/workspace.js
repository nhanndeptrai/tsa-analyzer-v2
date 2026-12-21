// =========================================================================
// NAVIGATION: DASHBOARD <-> WORKSPACE
// =========================================================================
function openTestWorkspace(testId) {
  const found = db.tests.find((t) => t.id === testId);
  if (!found) return;
  db.activeTestId = found.id;
  uiState.view = 'workspace';
  uiState.activeTab = 'toan';
  uiState.activeSection = 'toan';
  uiState.selectedMathIdx = 0;
  uiState.selectedSciIdx = 0;
  uiState.filterStatus = null;
  persistLocal();
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openDashboard() {
  uiState.view = 'dashboard';
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderApp() {
  ensureSourcesIntegrity();
  const isDash = uiState.view === 'dashboard' || !getActiveTest();
  document.getElementById('dashboardPage').classList.toggle('hidden', !isDash);
  document.getElementById('workspacePage').classList.toggle('hidden', isDash);

  if (isDash) {
    renderDashboard();
  } else {
    renderWorkspaceAll();
  }
  if (!document.getElementById('manageSourcesModal').classList.contains('hidden')) {
    renderManageSourcesList();
  }
  lucide.createIcons();
}

// =========================================================================
// WORKSPACE RENDERING
// =========================================================================
function renderWorkspaceHeaderControls() {
  const active = getActiveTest();
  if (!active) return;

  // Grouped test switcher
  const select = document.getElementById('testSwitcher');
  select.innerHTML = '';
  db.sources.forEach((src) => {
    const groupTests = db.tests.filter((t) => t.sourceId === src.id);
    if (groupTests.length === 0) return;
    const optgroup = document.createElement('optgroup');
    optgroup.label = src.name;
    groupTests.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.testName || 'Đề chưa đặt tên';
      if (t.id === active.id) opt.selected = true;
      optgroup.appendChild(opt);
    });
    select.appendChild(optgroup);
  });

  // Source selector for active test
  const srcSel = document.getElementById('testSourceSelect');
  srcSel.innerHTML = '';
  db.sources.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    if (s.id === active.sourceId) opt.selected = true;
    srcSel.appendChild(opt);
  });

  document.getElementById('testNameInput').value = active.testName || '';
}

function renderWorkspaceTabs() {
  const tabs = [
    { id: 'tabToan', key: 'toan' },
    { id: 'tabKhoaHoc', key: 'khoahoc' },
    { id: 'tabTongQuan', key: 'tongquan' },
  ];
  tabs.forEach((t) => {
    const el = document.getElementById(t.id);
    const active = uiState.activeTab === t.key;
    el.className = active
      ? 'px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer bg-white text-indigo-700 shadow-xs flex items-center gap-1.5'
      : 'px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer text-slate-600 hover:text-slate-900 flex items-center gap-1.5';
  });

  document.getElementById('mathWorkspaceView').classList.toggle('hidden', uiState.activeTab !== 'toan');
  document.getElementById('scienceWorkspaceView').classList.toggle('hidden', uiState.activeTab !== 'khoahoc');
  document.getElementById('analyticsView').classList.toggle('hidden', uiState.activeTab !== 'tongquan');
  document.getElementById('quickModeWrapper').classList.toggle('hidden', uiState.activeTab === 'tongquan');

  if (uiState.activeTab === 'toan') {
    renderMathWorkspace();
  } else if (uiState.activeTab === 'khoahoc') {
    renderScienceWorkspace();
  } else {
    renderAnalytics();
  }
}

function renderWorkspaceAll() {
  renderWorkspaceHeaderControls();
  renderWorkspaceTabs();
}
