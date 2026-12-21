// -------------------------------------------------------------------------
// MATH WORKSPACE (40 QUESTIONS)
// -------------------------------------------------------------------------
function populateMathTopicOptions() {
  const select = document.getElementById('topicSelect');
  select.innerHTML = '<option value="">-- Chọn chủ đề --</option>';
  MATH_TOPICS.forEach((t) => {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    select.appendChild(opt);
  });
  const otherOpt = document.createElement('option');
  otherOpt.value = '__other__';
  otherOpt.textContent = 'Khác (tự điền)';
  select.appendChild(otherOpt);
}

function renderMathGrid() {
  const activeTest = getActiveTest();
  if (!activeTest) return;
  const list = activeTest.sections.toan;
  const grid = document.getElementById('questionGrid');
  grid.innerHTML = '';

  let unmarked = 0, correct = 0, wrong = 0, flagged = 0, categorizedWrong = 0;

  list.forEach((item, idx) => {
    if (item.status === 'unmarked') unmarked++;
    else if (item.status === 'correct') correct++;
    else if (item.status === 'wrong') {
      wrong++;
      if (item.error) categorizedWrong++;
    }
    if (item.flagged) flagged++;

    const isSelected = idx === uiState.selectedMathIdx;
    const matchesFilter =
      !uiState.filterStatus ||
      (uiState.filterStatus === 'flagged' ? item.flagged : item.status === uiState.filterStatus);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = item.stt;

    let colorCls = 'bg-slate-200/80 text-slate-700 hover:bg-slate-300/80';
    if (item.status === 'correct') colorCls = 'bg-emerald-200/90 text-emerald-900 hover:bg-emerald-300/90';
    else if (item.status === 'wrong') colorCls = 'bg-rose-200/90 text-rose-900 hover:bg-rose-300/90';

    const flagCls = item.flagged ? 'border-2 border-amber-400' : 'border border-transparent';
    const selectedCls = isSelected ? 'ring-2 ring-rose-500 ring-offset-2 font-bold' : 'font-semibold';
    const dimCls = matchesFilter ? 'opacity-100' : 'opacity-25';

    btn.className = `q-circle w-10 h-10 sm:w-11 sm:h-11 rounded-full text-sm flex items-center justify-center cursor-pointer relative ${colorCls} ${flagCls} ${selectedCls} ${dimCls}`;

    if (item.level) {
      btn.title = `Câu ${item.stt} — ${item.level}`;
    }

    if (item.level || item.topic || item.error || item.note) {
      const dot = document.createElement('span');
      dot.className = 'absolute -bottom-0.5 right-0.5 w-2 h-2 rounded-full bg-indigo-500 ring-1 ring-white';
      btn.appendChild(dot);
    }

    btn.addEventListener('click', () => {
      uiState.selectedMathIdx = idx;
      if (uiState.quickCycle) {
        item.status = nextStatus(item.status);
        saveCurrentTest(true);
      }
      renderMathWorkspace();
    });

    grid.appendChild(btn);
  });

  document.getElementById('countUnmarked').textContent = unmarked;
  document.getElementById('countCorrect').textContent = correct;
  document.getElementById('countWrong').textContent = wrong;
  document.getElementById('countFlagged').textContent = flagged;

  const done = correct + wrong;
  const acc = done > 0 ? Math.round((correct / done) * 100) : 0;
  document.getElementById('accuracyRate').textContent = `${acc}% (${correct}/${done})`;
  document.getElementById('categorizedWrongCount').textContent = categorizedWrong;
  document.getElementById('totalWrongRef').textContent = wrong;

  document.getElementById('btnClearFilter').classList.toggle('hidden', !uiState.filterStatus);
  document.querySelectorAll('.filter-pill').forEach((pill) => {
    const f = pill.getAttribute('data-filter');
    pill.classList.toggle('ring-2', uiState.filterStatus === f);
    pill.classList.toggle('ring-indigo-400', uiState.filterStatus === f);
    pill.classList.toggle('rounded-xl', uiState.filterStatus === f);
    pill.classList.toggle('p-1', uiState.filterStatus === f);
  });
}

function renderMathDetail() {
  const activeTest = getActiveTest();
  if (!activeTest) return;
  const item = activeTest.sections.toan[uiState.selectedMathIdx];

  document.getElementById('detailTitle').textContent = `Câu ${item.stt} — Phần Toán`;
  const badge = document.getElementById('detailBadge');
  badge.textContent = item.stt;
  let badgeBg = 'bg-slate-200 text-slate-700';
  if (item.status === 'correct') badgeBg = 'bg-emerald-200 text-emerald-900';
  else if (item.status === 'wrong') badgeBg = 'bg-rose-200 text-rose-900';
  const flagBorder = item.flagged ? 'border-2 border-amber-400' : '';
  badge.className = `w-10 h-10 rounded-full flex items-center justify-center font-bold text-base ring-2 ring-rose-500 ring-offset-2 ${badgeBg} ${flagBorder}`;

  document.querySelectorAll('.status-btn').forEach((btn) => {
    const st = btn.getAttribute('data-set-status');
    const active = item.status === st;
    if (st === 'correct') {
      btn.className = active
        ? 'status-btn py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-emerald-600 text-white border-emerald-600 shadow-xs'
        : 'status-btn py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-200';
    } else if (st === 'wrong') {
      btn.className = active
        ? 'status-btn py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-rose-600 text-white border-rose-600 shadow-xs'
        : 'status-btn py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-white text-slate-700 border-slate-200 hover:bg-rose-50 hover:border-rose-200';
    } else {
      btn.className = active
        ? 'status-btn py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-slate-700 text-white border-slate-700 shadow-xs'
        : 'status-btn py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-white text-slate-700 border-slate-200 hover:bg-slate-100';
    }
  });

  const flagBtn = document.getElementById('btnToggleFlag');
  flagBtn.className = item.flagged
    ? 'mt-2.5 w-full py-2 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-amber-50 text-amber-800 border-amber-400'
    : 'mt-2.5 w-full py-2 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-white text-slate-600 border-slate-200 hover:bg-amber-50/50';
  document.getElementById('flagBtnText').textContent = item.flagged
    ? 'Đã đánh dấu xem lại (bấm để bỏ)'
    : 'Đánh dấu xem lại (viền vàng)';

  populateMathTopicOptions();
  const topicSelect = document.getElementById('topicSelect');
  const topicCustomInput = document.getElementById('topicCustomInput');
  const currentTopic = item.topic || '';

  if (!currentTopic) {
    topicSelect.value = '';
    topicCustomInput.classList.add('hidden');
    topicCustomInput.value = '';
  } else if (MATH_TOPICS.includes(currentTopic)) {
    topicSelect.value = currentTopic;
    topicCustomInput.classList.add('hidden');
    topicCustomInput.value = '';
  } else {
    topicSelect.value = '__other__';
    topicCustomInput.classList.remove('hidden');
    topicCustomInput.value = currentTopic;
  }

  const levelSelect = document.getElementById('mathLevelSelect');
  if (levelSelect) {
    levelSelect.value = item.level || '';
    if (!levelSelect.dataset.bound) {
      levelSelect.dataset.bound = '1';
      levelSelect.addEventListener('change', (e) => {
        const active = getActiveTest();
        if (!active) return;
        active.sections.toan[uiState.selectedMathIdx].level = e.target.value;
        saveCurrentTest(true);
        renderMathGrid();
      });
    }
  }

  document.getElementById('errorTypeSelect').value = item.error || '';
  document.getElementById('noteInput').value = item.note || '';
}

function renderMathWorkspace() {
  renderMathGrid();
  renderMathDetail();
}
