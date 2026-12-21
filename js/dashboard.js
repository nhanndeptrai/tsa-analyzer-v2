// =========================================================================
// DASHBOARD RENDERING
// =========================================================================
function renderDashboard() {
  // KPIs
  document.getElementById('dashKpiTotalTests').textContent = db.tests.length;
  document.getElementById('dashKpiTotalSources').textContent = db.sources.length;

  const mathDoneTests = db.tests.filter((t) => getMathStats(t).done > 0);
  const sciDoneTests = db.tests.filter((t) => getScienceStats(t).done > 0);

  const avgToan = mathDoneTests.length
    ? (mathDoneTests.reduce((acc, t) => acc + getMathStats(t).correct, 0) / mathDoneTests.length).toFixed(1)
    : '0';
  const avgSci = sciDoneTests.length
    ? (sciDoneTests.reduce((acc, t) => acc + getScienceStats(t).correct, 0) / sciDoneTests.length).toFixed(1)
    : '0';

  document.getElementById('dashKpiAvgToan').innerHTML = `${avgToan} <span class="text-sm font-medium text-slate-400">/ 40</span>`;
  document.getElementById('dashKpiAvgKhoaHoc').innerHTML = `${avgSci} <span class="text-sm font-medium text-slate-400">/ 40</span>`;

  // Sub-view toggle buttons
  const isGrid = uiState.dashSubView === 'grid';
  document.getElementById('btnDashViewGrid').className = isGrid
    ? 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-white text-indigo-700 shadow-xs cursor-pointer flex items-center gap-1.5'
    : 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1.5';
  document.getElementById('btnDashViewProgress').className = !isGrid
    ? 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-white text-indigo-700 shadow-xs cursor-pointer flex items-center gap-1.5'
    : 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1.5';

  document.getElementById('dashSourcesContainer').classList.toggle('hidden', !isGrid);
  document.getElementById('dashSourcePills').classList.toggle('hidden', !isGrid);
  document.getElementById('dashProgressPanel').classList.toggle('hidden', isGrid);

  if (!isGrid) {
    renderDashProgressPanel();
    return;
  }

  // Source Filter Pills
  const pillsEl = document.getElementById('dashSourcePills');
  pillsEl.innerHTML = '';
  const makePill = (id, label, count) => {
    const active = uiState.dashFilterSource === id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = active
      ? 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white shadow-xs cursor-pointer'
      : 'px-3 py-1.5 rounded-xl text-xs font-medium bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 cursor-pointer';
    btn.textContent = `${cleanString(label) || 'Nguồn đề'} (${count})`;
    btn.addEventListener('click', () => {
      uiState.dashFilterSource = id;
      renderDashboard();
      lucide.createIcons();
    });
    return btn;
  };

  pillsEl.appendChild(makePill('all', 'Tất cả', db.tests.length));
  db.sources.forEach((src) => {
    const c = db.tests.filter((t) => t.sourceId === src.id).length;
    pillsEl.appendChild(makePill(src.id, src.name, c));
  });

  // Render grouped source sections
  const container = document.getElementById('dashSourcesContainer');
  container.innerHTML = '';
  const searchQ = uiState.dashSearch.trim().toLowerCase();

  if (db.sources.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3';
    emptyBox.innerHTML = `
      <div class="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
        <i data-lucide="folder-plus" class="w-6 h-6"></i>
      </div>
      <div>
        <h3 class="text-base font-bold text-slate-900">Chưa có nguồn đề nào</h3>
        <p class="text-xs sm:text-sm text-slate-500 mt-1">Hãy thêm một nguồn đề mới (VD: HOCMAI, LAB, AECK...) để bắt đầu lưu và phân tích đề TSA.</p>
      </div>
    `;
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs cursor-pointer';
    addBtn.innerHTML = '<i data-lucide="folder-plus" class="w-4 h-4"></i><span>Thêm nguồn đề đầu tiên</span>';
    addBtn.addEventListener('click', () => openSourceFormModal(null));
    emptyBox.appendChild(addBtn);
    container.appendChild(emptyBox);
    return;
  }

  const sourcesToShow = uiState.dashFilterSource === 'all'
    ? db.sources
    : db.sources.filter((s) => s.id === uiState.dashFilterSource);

  sourcesToShow.forEach((src) => {
    const theme = getSourceTheme(src.color);
    const safeSrcName = cleanString(src.name) || 'Nguồn chưa đặt tên';
    let srcTests = db.tests.filter((t) => t.sourceId === src.id);
    if (searchQ) {
      srcTests = srcTests.filter((t) => (t.testName || '').toLowerCase().includes(searchQ));
    }

    const sectionEl = document.createElement('div');
    sectionEl.className = 'bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden';

    // Section Header (built with direct DOM listeners to bind exact src.id safely)
    const headerEl = document.createElement('div');
    headerEl.className = `px-4 sm:px-5 py-3.5 border-b ${theme.header} flex flex-wrap items-center justify-between gap-2`;
    headerEl.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-3 h-3 rounded-full ${theme.dot} shrink-0"></span>
        <h2 class="text-sm sm:text-base font-bold text-slate-900 truncate">${escapeHtml(safeSrcName)}</h2>
        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${theme.badge}">${srcTests.length} đề</span>
      </div>
    `;

    const actionsEl = document.createElement('div');
    actionsEl.className = 'flex items-center gap-1.5';

    const btnAddTest = document.createElement('button');
    btnAddTest.type = 'button';
    btnAddTest.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-indigo-700 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 transition-colors cursor-pointer';
    btnAddTest.innerHTML = '<i data-lucide="plus" class="w-3.5 h-3.5"></i><span>Thêm đề</span>';
    btnAddTest.addEventListener('click', (e) => {
      e.stopPropagation();
      openTestFormModal(null, src.id);
    });

    const btnEditSrc = document.createElement('button');
    btnEditSrc.type = 'button';
    btnEditSrc.title = 'Đổi tên / màu nguồn';
    btnEditSrc.className = 'p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer';
    btnEditSrc.innerHTML = '<i data-lucide="pencil" class="w-3.5 h-3.5"></i>';
    btnEditSrc.addEventListener('click', (e) => {
      e.stopPropagation();
      openSourceFormModal(src.id);
    });

    const btnDelSrc = document.createElement('button');
    btnDelSrc.type = 'button';
    btnDelSrc.title = `Xóa nguồn "${safeSrcName}"`;
    btnDelSrc.className = 'inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:text-rose-700 bg-white/80 hover:bg-rose-50 border border-rose-200/80 transition-colors cursor-pointer';
    btnDelSrc.innerHTML = '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span class="hidden sm:inline">Xóa nguồn</span>';
    btnDelSrc.addEventListener('click', (e) => {
      e.stopPropagation();
      openDeleteSourceModal(src.id);
    });

    actionsEl.appendChild(btnAddTest);
    actionsEl.appendChild(btnEditSrc);
    actionsEl.appendChild(btnDelSrc);
    headerEl.appendChild(actionsEl);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'p-4 sm:p-5';

    if (srcTests.length === 0) {
      const emptyRow = document.createElement('div');
      emptyRow.className = 'flex flex-col sm:flex-row items-center justify-between gap-3 py-4 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-center sm:text-left';
      const p = document.createElement('p');
      p.className = 'text-xs sm:text-sm text-slate-500';
      p.innerHTML = searchQ
        ? 'Không tìm thấy đề phù hợp trong nguồn này.'
        : `Chưa có đề nào trong nguồn <strong>${escapeHtml(safeSrcName)}</strong>.`;
      emptyRow.appendChild(p);

      if (!searchQ) {
        const firstBtn = document.createElement('button');
        firstBtn.type = 'button';
        firstBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer shrink-0';
        firstBtn.innerHTML = '<i data-lucide="plus" class="w-3.5 h-3.5"></i><span>Tạo đề đầu tiên</span>';
        firstBtn.addEventListener('click', () => openTestFormModal(null, src.id));
        emptyRow.appendChild(firstBtn);
      }
      bodyEl.appendChild(emptyRow);
    } else {
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5';

      srcTests.forEach((t) => {
        const m = getMathStats(t);
        const s = getScienceStats(t);
        const mPct = Math.round((m.correct / 40) * 100);
        const sPct = Math.round((s.correct / 40) * 100);

        const card = document.createElement('div');
        card.className = 'test-card group rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md p-4 cursor-pointer flex flex-col justify-between gap-3';
        card.innerHTML = `
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h3 class="text-sm sm:text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors truncate">${escapeHtml(t.testName)}</h3>
              <p class="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                <i data-lucide="clock" class="w-3 h-3"></i>
                <span>Cập nhật: ${formatShortDate(t.updatedAt)}</span>
              </p>
            </div>
            <div class="card-actions flex items-center gap-0.5 shrink-0"></div>
          </div>

          <div class="space-y-2.5">
            <div>
              <div class="flex items-center justify-between text-xs mb-1">
                <span class="font-medium text-slate-600">Toán (40 câu)</span>
                <span class="font-bold text-indigo-700">${m.correct}/40 <span class="font-normal text-slate-400">(${m.wrong} sai)</span></span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-indigo-500 transition-all" style="width:${mPct}%"></div>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between text-xs mb-1">
                <span class="font-medium text-slate-600">Khoa học (8 chùm)</span>
                <span class="font-bold text-violet-700">${s.correct}/40 <span class="font-normal text-slate-400">(${s.wrong} sai)</span></span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-violet-500 transition-all" style="width:${sPct}%"></div>
              </div>
            </div>
          </div>

          <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span class="text-slate-500">Tổng: <strong class="text-slate-800">${m.correct + s.correct}/80</strong> đúng</span>
            <span class="font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
              Mở đề <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </span>
          </div>
        `;

        const cardActions = card.querySelector('.card-actions');
        const editTestBtn = document.createElement('button');
        editTestBtn.type = 'button';
        editTestBtn.title = 'Đổi tên / chuyển nguồn';
        editTestBtn.className = 'p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer';
        editTestBtn.innerHTML = '<i data-lucide="pencil" class="w-3.5 h-3.5"></i>';
        editTestBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openTestFormModal(t.id, null);
        });

        const delTestBtn = document.createElement('button');
        delTestBtn.type = 'button';
        delTestBtn.title = 'Xóa đề';
        delTestBtn.className = 'p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer';
        delTestBtn.innerHTML = '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i>';
        delTestBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteTestById(t.id);
        });

        cardActions.appendChild(editTestBtn);
        cardActions.appendChild(delTestBtn);

        card.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          openTestWorkspace(t.id);
        });

        grid.appendChild(card);
      });
      bodyEl.appendChild(grid);
    }

    sectionEl.appendChild(headerEl);
    sectionEl.appendChild(bodyEl);
    container.appendChild(sectionEl);
  });
}

function renderDashProgressPanel() {
  const sel = document.getElementById('dashProgressSourceFilter');
  const currentVal = sel.value || 'all';
  sel.innerHTML = '<option value="all">Tất cả nguồn đề</option>';
  db.sources.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    if (s.id === currentVal) opt.selected = true;
    sel.appendChild(opt);
  });

  const filterSrc = sel.value;
  const filteredTests = (filterSrc === 'all' ? db.tests : db.tests.filter((t) => t.sourceId === filterSrc))
    .slice()
    .reverse();

  const labels = filteredTests.map((t) => t.testName || 'Chưa đặt tên');
  const mathScores = filteredTests.map((t) => getMathStats(t).correct);
  const sciScores = filteredTests.map((t) => getScienceStats(t).correct);

  const ctx = document.getElementById('dashProgressChart').getContext('2d');
  if (chartInstances.dashProgress) chartInstances.dashProgress.destroy();
  chartInstances.dashProgress = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels.length ? labels : ['Chưa có đề'],
      datasets: [
        {
          label: 'Phần Toán (đúng / 40)',
          data: labels.length ? mathScores : [0],
          borderColor: 'rgba(79, 70, 229, 0.92)',
          backgroundColor: 'rgba(79, 70, 229, 0.12)',
          tension: 0.25,
          pointRadius: 5,
        },
        {
          label: 'Phần Khoa học (đúng / 40)',
          data: labels.length ? sciScores : [0],
          borderColor: 'rgba(124, 58, 237, 0.92)',
          backgroundColor: 'rgba(124, 58, 237, 0.12)',
          tension: 0.25,
          pointRadius: 5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, max: 40, ticks: { stepSize: 5 } } },
    },
  });

  // Global Math Errors across filtered tests
  const mathErrCounts = MATH_ERROR_TYPES.map((err) =>
    filteredTests.reduce((sum, t) => sum + t.sections.toan.filter((q) => q.error === err).length, 0)
  );
  const mCtx = document.getElementById('dashGlobalMathErrChart').getContext('2d');
  if (chartInstances.dashGlobalMathErr) chartInstances.dashGlobalMathErr.destroy();
  chartInstances.dashGlobalMathErr = new Chart(mCtx, {
    type: 'bar',
    data: {
      labels: MATH_ERROR_TYPES.map((e, i) => `Lỗi ${i + 1}: ${e.length > 25 ? e.slice(0, 25) + '…' : e}`),
      datasets: [{ label: 'Số câu', data: mathErrCounts, backgroundColor: 'rgba(79, 70, 229, 0.78)', borderRadius: 6 }],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { title: (items) => MATH_ERROR_TYPES[items[0].dataIndex] } },
      },
      scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { ticks: { font: { size: 11 } } } },
    },
  });

  // Global Science Errors across filtered tests
  const sciErrCounts = SCIENCE_ERROR_TYPES.map((err) =>
    filteredTests.reduce((sum, t) => sum + t.sections.khoahoc.filter((c) => (c.errors || []).includes(err)).length, 0)
  );
  const sCtx = document.getElementById('dashGlobalSciErrChart').getContext('2d');
  if (chartInstances.dashGlobalSciErr) chartInstances.dashGlobalSciErr.destroy();
  chartInstances.dashGlobalSciErr = new Chart(sCtx, {
    type: 'bar',
    data: {
      labels: SCIENCE_ERROR_TYPES.map((e) => (e.length > 28 ? e.slice(0, 28) + '…' : e)),
      datasets: [{ label: 'Số chùm gặp lỗi', data: sciErrCounts, backgroundColor: 'rgba(124, 58, 237, 0.8)', borderRadius: 6 }],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { title: (items) => SCIENCE_ERROR_TYPES[items[0].dataIndex] } },
      },
      scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { ticks: { font: { size: 11 } } } },
    },
  });
}
