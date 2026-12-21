// =========================================================================
// ANALYTICS VIEW (IN WORKSPACE)
// =========================================================================
function renderProgressChart() {
  const sel = document.getElementById('analyticsSourceFilter');
  const prevVal = sel.value || 'all';
  sel.innerHTML = '<option value="all">Tất cả nguồn</option>';
  db.sources.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    if (s.id === prevVal) opt.selected = true;
    sel.appendChild(opt);
  });

  const filtered = (sel.value === 'all' ? db.tests : db.tests.filter((t) => t.sourceId === sel.value))
    .slice()
    .reverse();

  document.getElementById('totalTestsBadge').textContent = `${filtered.length} đề`;
  const labels = filtered.map((t) => t.testName || 'Chưa đặt tên');
  const toanScores = filtered.map((t) => getMathStats(t).correct);
  const khScores = filtered.map((t) => getScienceStats(t).correct);

  const ctx = document.getElementById('progressChartAll').getContext('2d');
  if (chartInstances.progressAll) chartInstances.progressAll.destroy();
  chartInstances.progressAll = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels.length ? labels : ['Chưa có đề'],
      datasets: [
        {
          label: 'Phần Toán (đúng / 40)',
          data: labels.length ? toanScores : [0],
          borderColor: 'rgba(79, 70, 229, 0.9)',
          backgroundColor: 'rgba(79, 70, 229, 0.15)',
          tension: 0.25,
          fill: false,
          pointRadius: 5,
        },
        {
          label: 'Phần Khoa học (đúng / 40)',
          data: labels.length ? khScores : [0],
          borderColor: 'rgba(124, 58, 237, 0.9)',
          backgroundColor: 'rgba(124, 58, 237, 0.15)',
          tension: 0.25,
          fill: false,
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
}

function renderAnalytics() {
  const activeTest = getActiveTest();
  if (!activeTest) return;

  document.getElementById('analyticsToanHeading').textContent = `Thống kê Phần Toán (40 câu) — ${activeTest.testName}`;
  document.getElementById('analyticsKhoaHocHeading').textContent = `Thống kê Phần Khoa học (8 chùm · 40 câu) — ${activeTest.testName}`;

  renderProgressChart();

  // --- Math Analytics ---
  const mathList = activeTest.sections.toan;
  const mStats = getMathStats(activeTest);
  const mAcc = mStats.done > 0 ? Math.round((mStats.correct / mStats.done) * 100) : 0;

  document.getElementById('kpiToanScore').textContent = `${mStats.correct} / 40`;
  document.getElementById('kpiToanWrong').textContent = mStats.wrong;
  document.getElementById('kpiToanUnmarked').textContent = mStats.unmarked;
  document.getElementById('toanAccBadge').textContent = `Tỷ lệ đúng: ${mAcc}% (${mStats.correct}/${mStats.done})`;

  const mErrCounts = MATH_ERROR_TYPES.map((err) => mathList.filter((q) => q.error === err).length);
  const maxMErr = Math.max(...mErrCounts);
  document.getElementById('kpiToanTopError').textContent =
    maxMErr > 0 ? `${MATH_ERROR_TYPES[mErrCounts.indexOf(maxMErr)]} (${maxMErr} câu)` : 'Chưa có dữ liệu';

  const mTopicMap = {};
  mathList.forEach((q) => {
    if (q.status === 'wrong') {
      const t = (q.topic || 'Chưa ghi chủ đề').trim();
      mTopicMap[t] = (mTopicMap[t] || 0) + 1;
    }
  });
  const sortedMTopics = Object.entries(mTopicMap).sort((a, b) => b[1] - a[1]).slice(0, 8);

  const mErrCtx = document.getElementById('errorChartToan').getContext('2d');
  if (chartInstances.errorToan) chartInstances.errorToan.destroy();
  chartInstances.errorToan = new Chart(mErrCtx, {
    type: 'bar',
    data: {
      labels: MATH_ERROR_TYPES.map((e, i) => `Lỗi ${i + 1}: ${e.length > 26 ? e.slice(0, 26) + '…' : e}`),
      datasets: [{ label: 'Số câu', data: mErrCounts, backgroundColor: 'rgba(225, 29, 72, 0.78)', borderRadius: 6 }],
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

  const mTopCtx = document.getElementById('topicChartToan').getContext('2d');
  if (chartInstances.topicToan) chartInstances.topicToan.destroy();
  chartInstances.topicToan = new Chart(mTopCtx, {
    type: 'bar',
    data: {
      labels: sortedMTopics.length ? sortedMTopics.map((x) => x[0]) : ['Chưa có câu sai'],
      datasets: [{ label: 'Số câu sai', data: sortedMTopics.length ? sortedMTopics.map((x) => x[1]) : [0], backgroundColor: 'rgba(79, 70, 229, 0.78)', borderRadius: 6 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    },
  });

  // --- Science Analytics (8 Clusters & 6 Error Types) ---
  const sciClusters = activeTest.sections.khoahoc;
  const sStats = getScienceStats(activeTest);
  const sAcc = sStats.done > 0 ? Math.round((sStats.correct / sStats.done) * 100) : 0;

  document.getElementById('kpiKhoaHocScore').textContent = `${sStats.correct} / 40`;
  document.getElementById('kpiKhoaHocWrong').textContent = sStats.wrong;
  document.getElementById('kpiKhoaHocUnmarked').textContent = sStats.unmarked;
  document.getElementById('khAccBadge').textContent = `Tỷ lệ đúng: ${sAcc}% (${sStats.correct}/${sStats.done})`;

  const sErrCounts = SCIENCE_ERROR_TYPES.map((err) =>
    sciClusters.filter((c) => (c.errors || []).includes(err)).length
  );
  const maxSErr = Math.max(...sErrCounts);
  document.getElementById('kpiKhoaHocTopError').textContent =
    maxSErr > 0 ? `${SCIENCE_ERROR_TYPES[sErrCounts.indexOf(maxSErr)]} (${maxSErr} chùm)` : 'Chưa có dữ liệu';

  const sErrCtx = document.getElementById('errorChartKhoaHoc').getContext('2d');
  if (chartInstances.errorKhoaHoc) chartInstances.errorKhoaHoc.destroy();
  chartInstances.errorKhoaHoc = new Chart(sErrCtx, {
    type: 'bar',
    data: {
      labels: SCIENCE_ERROR_TYPES.map((e) => (e.length > 28 ? e.slice(0, 28) + '…' : e)),
      datasets: [{ label: 'Số chùm', data: sErrCounts, backgroundColor: 'rgba(225, 29, 72, 0.78)', borderRadius: 6 }],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { title: (items) => SCIENCE_ERROR_TYPES[items[0].dataIndex] } },
      },
      scales: { x: { beginAtZero: true, max: 8, ticks: { precision: 0, stepSize: 1 } }, y: { ticks: { font: { size: 11 } } } },
    },
  });

  const clusterLabels = sciClusters.map((c) => {
    const subj = c.subject ? `[${c.subject}] ` : '';
    return c.topic ? `${c.roman} ${subj}${c.topic.slice(0, 12)}${c.topic.length > 12 ? '…' : ''}` : `Chùm ${c.roman}${c.subject ? ' (' + c.subject + ')' : ''}`;
  });
  const clusterWrongCounts = sciClusters.map((c) => c.questions.filter((s) => s === 'wrong').length);

  const sTopCtx = document.getElementById('topicChartKhoaHoc').getContext('2d');
  if (chartInstances.topicKhoaHoc) chartInstances.topicKhoaHoc.destroy();
  chartInstances.topicKhoaHoc = new Chart(sTopCtx, {
    type: 'bar',
    data: {
      labels: clusterLabels,
      datasets: [{ label: 'Số câu sai (/5)', data: clusterWrongCounts, backgroundColor: 'rgba(124, 58, 237, 0.8)', borderRadius: 6 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => {
              const c = sciClusters[items[0].dataIndex];
              const subj = c.subject ? ` (${c.subject})` : '';
              return `Chùm ${c.roman}${subj}${c.topic ? ' — ' + c.topic : ''}`;
            },
          },
        },
      },
      scales: { y: { beginAtZero: true, max: 5, ticks: { precision: 0, stepSize: 1 } } },
    },
  });
}
