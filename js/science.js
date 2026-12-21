// -------------------------------------------------------------------------
// SCIENCE WORKSPACE (8 CLUSTERS I -> VIII, EACH WITH 5 QUESTIONS)
// -------------------------------------------------------------------------
function refreshScienceTopicSuggestions() {
  const datalist = document.getElementById('sciTopicSuggestions');
  const set = new Set(['Khí lí tưởng', 'Mạ điện Au', 'Mô hình bơm cơ học', 'Quang hợp & Hô hấp', 'Pin điện hóa', 'Di truyền học']);
  db.tests.forEach((t) => {
    (t.sections.khoahoc || []).forEach((c) => {
      if (c.topic && c.topic.trim()) set.add(c.topic.trim());
    });
  });
  datalist.innerHTML = '';
  Array.from(set).forEach((topic) => {
    const opt = document.createElement('option');
    opt.value = topic;
    datalist.appendChild(opt);
  });
}

function renderScienceGrid() {
  const activeTest = getActiveTest();
  if (!activeTest) return;
  const clusters = activeTest.sections.khoahoc;
  const grid = document.getElementById('scienceClusterGrid');
  grid.innerHTML = '';

  const stats = getScienceStats(activeTest);
  document.getElementById('sciCountUnmarked').textContent = stats.unmarked;
  document.getElementById('sciCountCorrect').textContent = stats.correct;
  document.getElementById('sciCountWrong').textContent = stats.wrong;
  document.getElementById('sciCountFlagged').textContent = stats.flaggedClusters;

  const acc = stats.done > 0 ? Math.round((stats.correct / stats.done) * 100) : 0;
  document.getElementById('sciAccuracyRate').textContent = `${acc}% (${stats.correct}/${stats.done})`;
  document.getElementById('sciTopicFilledCount').textContent = stats.topicFilled;

  clusters.forEach((cluster, idx) => {
    const isSelected = idx === uiState.selectedSciIdx;
    const cCorrect = cluster.questions.filter((s) => s === 'correct').length;
    const cWrong = cluster.questions.filter((s) => s === 'wrong').length;
    const cDone = cCorrect + cWrong;

    const card = document.createElement('div');
    const borderCls = isSelected
      ? 'border-violet-500 ring-2 ring-violet-500/20 bg-violet-50/30'
      : cluster.flagged
        ? 'border-amber-400 bg-amber-50/20 hover:border-amber-500'
        : 'border-slate-200 bg-white hover:border-violet-300';

    card.className = `rounded-2xl border p-3.5 cursor-pointer transition-all flex flex-col gap-3 ${borderCls}`;

    const startQ = idx * 5 + 1;
    const endQ = idx * 5 + 5;

    const subjColorMap = {
      'Lí': 'bg-sky-100 text-sky-700',
      'Hóa': 'bg-amber-100 text-amber-700',
      'Sinh': 'bg-emerald-100 text-emerald-700',
    };
    const subjBadgeHtml = cluster.subject
      ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${subjColorMap[cluster.subject] || 'bg-slate-100 text-slate-600'}">${escapeHtml(cluster.subject)}</span>`
      : '';

    const scoreBadgeCls = cDone === 0
      ? 'bg-slate-100 text-slate-500'
      : cCorrect >= 4
        ? 'bg-emerald-100 text-emerald-800'
        : cCorrect === 3
          ? 'bg-amber-100 text-amber-800'
          : 'bg-rose-100 text-rose-700';

    const topRow = document.createElement('div');
    topRow.className = 'flex items-start justify-between gap-2';
    topRow.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-9 h-9 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 ${isSelected ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-800'}">
          ${cluster.roman}
        </span>
        <div class="min-w-0">
          <p class="text-xs font-bold text-slate-900 truncate">${cluster.topic ? escapeHtml(cluster.topic) : `<span class="text-slate-400 font-medium">Chưa nhập chủ đề</span>`}</p>
          <div class="flex items-center gap-1.5 mt-0.5">
            <p class="text-[11px] text-slate-400">Câu ${startQ}–${endQ}</p>
            ${subjBadgeHtml}
          </div>
        </div>
      </div>
      <span class="text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${scoreBadgeCls}">
        ${cCorrect}/5
      </span>
    `;
    card.appendChild(topRow);

    const miniRow = document.createElement('div');
    miniRow.className = 'flex items-center justify-between gap-1.5 pt-1';
    cluster.questions.forEach((st, qIdx) => {
      const cBtn = document.createElement('button');
      cBtn.type = 'button';
      cBtn.textContent = qIdx + 1;
      let stCls = 'bg-slate-200/80 text-slate-700 hover:bg-slate-300/80';
      if (st === 'correct') stCls = 'bg-emerald-200/90 text-emerald-900 hover:bg-emerald-300';
      else if (st === 'wrong') stCls = 'bg-rose-200/90 text-rose-900 hover:bg-rose-300';

      cBtn.className = `q-circle w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center cursor-pointer ${stCls}`;
      cBtn.title = `Chùm ${cluster.roman} - Câu ${qIdx + 1}: ${getStatusLabel(st)}`;

      cBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        uiState.selectedSciIdx = idx;
        if (uiState.quickCycle) {
          cluster.questions[qIdx] = nextStatus(cluster.questions[qIdx]);
          saveCurrentTest(true);
        }
        renderScienceWorkspace();
      });

      miniRow.appendChild(cBtn);
    });
    card.appendChild(miniRow);

    if ((cluster.errors && cluster.errors.length > 0) || (cluster.note && cluster.note.trim())) {
      const metaRow = document.createElement('div');
      metaRow.className = 'flex flex-wrap items-center gap-1 pt-1 border-t border-slate-100';
      (cluster.errors || []).slice(0, 2).forEach((err) => {
        const tag = document.createElement('span');
        tag.className = 'text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200/70 truncate max-w-[140px]';
        tag.textContent = err;
        metaRow.appendChild(tag);
      });
      if ((cluster.errors || []).length > 2) {
        const more = document.createElement('span');
        more.className = 'text-[10px] font-semibold text-rose-600';
        more.textContent = `+${cluster.errors.length - 2}`;
        metaRow.appendChild(more);
      }
      if (cluster.note && cluster.note.trim()) {
        const noteBadge = document.createElement('span');
        noteBadge.className = 'ml-auto text-[10px] font-medium text-indigo-600';
        noteBadge.textContent = 'Có ghi chú';
        metaRow.appendChild(noteBadge);
      }
      card.appendChild(metaRow);
    }

    card.addEventListener('click', () => {
      uiState.selectedSciIdx = idx;
      renderScienceWorkspace();
    });

    grid.appendChild(card);
  });
}

function renderScienceDetail() {
  const activeTest = getActiveTest();
  if (!activeTest) return;
  const cluster = activeTest.sections.khoahoc[uiState.selectedSciIdx];
  const startQ = uiState.selectedSciIdx * 5 + 1;
  const endQ = uiState.selectedSciIdx * 5 + 5;

  const badge = document.getElementById('sciDetailBadge');
  badge.textContent = cluster.roman;
  badge.className = cluster.flagged
    ? 'w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-base bg-amber-100 text-amber-800 border-2 border-amber-400 ring-2 ring-violet-500 ring-offset-2'
    : 'w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-base bg-violet-100 text-violet-800 ring-2 ring-violet-500 ring-offset-2';

  document.getElementById('sciDetailTitle').textContent = `Chùm ${cluster.roman} — Phần Khoa học`;
  document.getElementById('sciDetailSubtitle').textContent = `Câu ${startQ} đến câu ${endQ} · Chỉ chọn đúng/sai cho từng câu`;

  const cCorrect = cluster.questions.filter((s) => s === 'correct').length;
  const cWrong = cluster.questions.filter((s) => s === 'wrong').length;
  document.getElementById('sciClusterScorePill').textContent = `Đúng: ${cCorrect}/5 · Sai: ${cWrong}`;

  const circlesWrap = document.getElementById('sciFiveCircles');
  circlesWrap.innerHTML = '';
  cluster.questions.forEach((st, qIdx) => {
    const col = document.createElement('div');
    col.className = 'flex flex-col items-center gap-1';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = qIdx + 1;

    let colorCls = 'bg-slate-200 text-slate-700 hover:bg-slate-300 border-transparent';
    let stText = 'Chưa';
    let stTextCls = 'text-slate-400';

    if (st === 'correct') {
      colorCls = 'bg-emerald-200 text-emerald-900 hover:bg-emerald-300 border-emerald-400';
      stText = 'Đúng';
      stTextCls = 'text-emerald-600 font-semibold';
    } else if (st === 'wrong') {
      colorCls = 'bg-rose-200 text-rose-900 hover:bg-rose-300 border-rose-400';
      stText = 'Sai';
      stTextCls = 'text-rose-600 font-semibold';
    }

    btn.className = `q-circle w-12 h-12 rounded-full text-base font-bold border-2 flex items-center justify-center cursor-pointer shadow-2xs ${colorCls}`;
    btn.addEventListener('click', () => {
      cluster.questions[qIdx] = nextStatus(cluster.questions[qIdx]);
      saveCurrentTest(true);
      renderScienceWorkspace();
    });

    const caption = document.createElement('span');
    caption.className = `text-[11px] ${stTextCls}`;
    caption.textContent = stText;

    col.appendChild(btn);
    col.appendChild(caption);
    circlesWrap.appendChild(col);
  });

  const flagBtn = document.getElementById('btnSciToggleFlag');
  flagBtn.className = cluster.flagged
    ? 'mt-2.5 w-full py-2 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-amber-50 text-amber-800 border-amber-400'
    : 'mt-2.5 w-full py-2 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-white text-slate-600 border-slate-200 hover:bg-amber-50/50';
  document.getElementById('sciFlagBtnText').textContent = cluster.flagged
    ? 'Đã đánh dấu xem lại chùm này (bấm để bỏ)'
    : 'Đánh dấu xem lại chùm này (viền vàng)';

  const subjSelect = document.getElementById('sciSubjectSelect');
  if (subjSelect) {
    subjSelect.value = cluster.subject || '';
    if (!subjSelect.dataset.bound) {
      subjSelect.dataset.bound = '1';
      subjSelect.addEventListener('change', (e) => {
        const active = getActiveTest();
        if (!active) return;
        active.sections.khoahoc[uiState.selectedSciIdx].subject = e.target.value;
        saveCurrentTest(true);
        renderScienceGrid();
      });
    }
  }

  refreshScienceTopicSuggestions();
  document.getElementById('sciTopicInput').value = cluster.topic || '';
  document.getElementById('sciNoteInput').value = cluster.note || '';

  const chipsWrap = document.getElementById('sciErrorChips');
  chipsWrap.innerHTML = '';
  SCIENCE_ERROR_TYPES.forEach((errName) => {
    const selected = (cluster.errors || []).includes(errName);
    const btn = document.createElement('button');
    btn.type = 'button';
    const fullWidth = errName.length > 26 ? 'sm:col-span-2' : '';
    btn.className = `${fullWidth} px-3 py-2 rounded-xl text-xs font-semibold border text-left transition-all flex items-center gap-2 cursor-pointer ${
      selected
        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
        : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50 hover:border-rose-200'
    }`;
    btn.innerHTML = `
      <span class="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${selected ? 'bg-white/20 border-white/60' : 'border-slate-300'}">
        ${selected ? '✓' : ''}
      </span>
      <span class="leading-snug">${escapeHtml(errName)}</span>
    `;
    btn.addEventListener('click', () => {
      if (!Array.isArray(cluster.errors)) cluster.errors = [];
      const pos = cluster.errors.indexOf(errName);
      if (pos >= 0) cluster.errors.splice(pos, 1);
      else cluster.errors.push(errName);
      saveCurrentTest(true);
      renderScienceWorkspace();
    });
    chipsWrap.appendChild(btn);
  });
}

function renderScienceWorkspace() {
  renderScienceGrid();
  renderScienceDetail();
}
