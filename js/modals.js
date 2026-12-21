// =========================================================================
// CRUD FOR SOURCES & TESTS
// =========================================================================
function openTestFormModal(testId, presetSourceId) {
  if (db.sources.length === 0) {
    showToast('Hãy tạo ít nhất 1 nguồn đề trước khi tạo đề thi.');
    openSourceFormModal(null);
    return;
  }

  uiState.editingTestId = testId;
  const modal = document.getElementById('testFormModal');
  const titleEl = document.getElementById('testFormModalTitle');
  const submitBtn = document.getElementById('btnSubmitTestForm');
  const nameInput = document.getElementById('modalTestNameInput');
  const srcSelect = document.getElementById('modalTestSourceSelect');

  srcSelect.innerHTML = '';
  db.sources.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    srcSelect.appendChild(opt);
  });

  if (testId) {
    const existing = db.tests.find((t) => t.id === testId);
    if (!existing) return;
    titleEl.textContent = 'Chỉnh sửa thông tin đề';
    submitBtn.textContent = 'Lưu thay đổi';
    nameInput.value = existing.testName || '';
    srcSelect.value = db.sources.some((s) => s.id === existing.sourceId) ? existing.sourceId : db.sources[0].id;
  } else {
    titleEl.textContent = 'Tạo đề TSA mới';
    submitBtn.textContent = 'Tạo & Mở đề';
    const candidateSrc = presetSourceId || (uiState.dashFilterSource !== 'all' ? uiState.dashFilterSource : db.sources[0].id);
    const targetSrc = db.sources.some((s) => s.id === candidateSrc) ? candidateSrc : db.sources[0].id;
    const countInSrc = db.tests.filter((t) => t.sourceId === targetSrc).length;
    const srcObj = getSourceById(targetSrc);
    nameInput.value = `Đề ${srcObj.name} ${String(countInSrc + 1).padStart(2, '0')}`;
    srcSelect.value = targetSrc;
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(() => { nameInput.focus(); nameInput.select(); }, 50);
}

function closeTestFormModal() {
  const modal = document.getElementById('testFormModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  uiState.editingTestId = null;
}

function submitTestForm() {
  const name = cleanString(document.getElementById('modalTestNameInput').value);
  const sourceId = cleanString(document.getElementById('modalTestSourceSelect').value);
  if (!name) {
    showToast('Vui lòng nhập tên đề thi hợp lệ.');
    return;
  }
  if (!sourceId || !db.sources.some((s) => s.id === sourceId)) {
    showToast('Vui lòng chọn nguồn đề hợp lệ.');
    return;
  }

  if (uiState.editingTestId) {
    const existing = db.tests.find((t) => t.id === uiState.editingTestId);
    if (existing) {
      existing.testName = name;
      existing.sourceId = sourceId;
      existing.updatedAt = Date.now();
      persistLocal();
      if (cloudConfig.url && cloudConfig.autoSync) pushTestToCloud(existing);
      closeTestFormModal();
      renderApp();
      showToast(`Đã cập nhật "${name}"`);
    }
  } else {
    const newTest = createNewTestObj(name, sourceId);
    db.tests.unshift(newTest);
    db.activeTestId = newTest.id;
    persistLocal();
    if (cloudConfig.url && cloudConfig.autoSync) pushTestToCloud(newTest);
    closeTestFormModal();
    openTestWorkspace(newTest.id);
    showToast(`Đã tạo "${name}"`);
  }
}

function deleteTestById(testId) {
  const target = db.tests.find((t) => t.id === testId);
  if (!target) return;
  if (!window.confirm(`Bạn có chắc chắn muốn xóa hoàn toàn "${target.testName}" không?`)) return;
  db.tests = db.tests.filter((t) => t.id !== testId);
  if (!db.deletedTestIds.includes(testId)) db.deletedTestIds.push(testId);
  if (db.activeTestId === testId) {
    db.activeTestId = db.tests[0] ? db.tests[0].id : null;
    if (!db.activeTestId) uiState.view = 'dashboard';
  }
  persistLocal();
  deleteTestOnCloud(testId);
  renderApp();
  showToast(`Đã xóa "${target.testName}"`);
}

function openSourceFormModal(sourceId) {
  uiState.editingSourceId = sourceId;
  const modal = document.getElementById('sourceFormModal');
  const titleEl = document.getElementById('sourceFormModalTitle');
  const nameInput = document.getElementById('modalSourceNameInput');

  if (sourceId) {
    const existing = db.sources.find((s) => s.id === sourceId);
    if (!existing) return;
    titleEl.textContent = 'Chỉnh sửa nguồn đề';
    nameInput.value = existing.name;
    uiState.selectedSourceColor = existing.color || 'indigo';
  } else {
    titleEl.textContent = 'Thêm nguồn đề mới';
    nameInput.value = '';
    uiState.selectedSourceColor = SOURCE_COLOR_KEYS[db.sources.length % SOURCE_COLOR_KEYS.length];
  }

  renderSourceColorPicker();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(() => nameInput.focus(), 50);
}

function renderSourceColorPicker() {
  const picker = document.getElementById('sourceColorPicker');
  picker.innerHTML = '';
  Object.entries(SOURCE_COLOR_THEMES).forEach(([key, theme]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const active = uiState.selectedSourceColor === key;
    btn.className = `w-8 h-8 rounded-full ${theme.swatch} cursor-pointer transition-transform ${active ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-75 hover:opacity-100'}`;
    btn.addEventListener('click', () => {
      uiState.selectedSourceColor = key;
      renderSourceColorPicker();
    });
    picker.appendChild(btn);
  });
}

function closeSourceFormModal() {
  const modal = document.getElementById('sourceFormModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  uiState.editingSourceId = null;
}

function submitSourceForm() {
  const name = cleanString(document.getElementById('modalSourceNameInput').value);
  if (!name) {
    showToast('Vui lòng nhập tên nguồn đề hợp lệ.');
    return;
  }

  if (uiState.editingSourceId) {
    const existing = db.sources.find((s) => s.id === uiState.editingSourceId);
    if (existing) {
      existing.name = name;
      existing.color = uiState.selectedSourceColor;
      existing.updatedAt = Date.now();
      persistLocal();
      pushSourcesToCloud();
      closeSourceFormModal();
      renderApp();
      showToast(`Đã cập nhật nguồn "${name}"`);
    }
  } else {
    const newSrc = {
      id: generateId('src'),
      name,
      color: uiState.selectedSourceColor,
      updatedAt: Date.now(),
    };
    db.sources.push(newSrc);
    persistLocal();
    pushSourcesToCloud();
    closeSourceFormModal();
    renderApp();
    showToast(`Đã thêm nguồn đề "${name}"`);
  }
}

// -------------------------------------------------------------------------
// MANAGE SOURCES MODAL & DELETE ANY SOURCE MODAL
// -------------------------------------------------------------------------
function openManageSourcesModal() {
  const modal = document.getElementById('manageSourcesModal');
  renderManageSourcesList();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  lucide.createIcons();
}

function closeManageSourcesModal() {
  const modal = document.getElementById('manageSourcesModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderManageSourcesList() {
  const listEl = document.getElementById('manageSourcesList');
  listEl.innerHTML = '';

  if (db.sources.length === 0) {
    listEl.innerHTML = `
      <div class="text-center py-8 text-sm text-slate-500">
        Hiện chưa có nguồn đề nào. Hãy bấm <strong>Thêm nguồn mới</strong> bên dưới.
      </div>
    `;
    return;
  }

  db.sources.forEach((src) => {
    const theme = getSourceTheme(src.color);
    const count = db.tests.filter((t) => t.sourceId === src.id).length;

    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/70 transition-colors';

    const left = document.createElement('div');
    left.className = 'flex items-center gap-2.5 min-w-0';
    left.innerHTML = `
      <span class="w-3 h-3 rounded-full ${theme.dot} shrink-0"></span>
      <div class="min-w-0">
        <p class="text-sm font-bold text-slate-900 truncate">${escapeHtml(src.name)}</p>
        <p class="text-xs text-slate-500">${count} đề thi</p>
      </div>
    `;

    const right = document.createElement('div');
    right.className = 'flex items-center gap-1.5 shrink-0';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer';
    editBtn.innerHTML = '<i data-lucide="pencil" class="w-3.5 h-3.5"></i><span>Sửa</span>';
    editBtn.addEventListener('click', () => openSourceFormModal(src.id));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer';
    delBtn.innerHTML = '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span>Xóa</span>';
    delBtn.addEventListener('click', () => openDeleteSourceModal(src.id));

    right.appendChild(editBtn);
    right.appendChild(delBtn);
    row.appendChild(left);
    row.appendChild(right);
    listEl.appendChild(row);
  });
}

function openDeleteSourceModal(sourceId) {
  const src = db.sources.find((s) => s.id === sourceId);
  if (!src) return;

  uiState.deletingSourceId = src.id;
  const testsInSrc = db.tests.filter((t) => t.sourceId === src.id);
  const otherSources = db.sources.filter((s) => s.id !== src.id);

  const descEl = document.getElementById('deleteSourceDesc');
  const optionsBox = document.getElementById('deleteSourceOptionsBox');
  const moveOptLabel = document.getElementById('deleteSourceMoveOption');
  const targetSel = document.getElementById('deleteSourceTargetSelect');
  const purgeRadio = document.getElementById('deleteSourcePurgeRadio');
  const moveRadio = moveOptLabel.querySelector('input[type="radio"]');

  if (testsInSrc.length === 0) {
    descEl.innerHTML = `Bạn có chắc chắn muốn xóa nguồn đề <strong>${escapeHtml(src.name)}</strong>? Nguồn này hiện chưa có đề nào.`;
    optionsBox.classList.add('hidden');
  } else {
    descEl.innerHTML = `Nguồn đề <strong>${escapeHtml(src.name)}</strong> đang chứa <strong>${testsInSrc.length} đề thi</strong>. Hãy chọn cách xử lý các đề này:`;
    optionsBox.classList.remove('hidden');

    if (otherSources.length > 0) {
      moveOptLabel.classList.remove('hidden');
      targetSel.innerHTML = '';
      otherSources.forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o.id;
        opt.textContent = o.name;
        targetSel.appendChild(opt);
      });
      moveRadio.checked = true;
      purgeRadio.checked = false;
    } else {
      // Đang xóa nguồn cuối cùng mà vẫn còn đề
      moveOptLabel.classList.add('hidden');
      moveRadio.checked = false;
      purgeRadio.checked = true;
    }
  }

  const modal = document.getElementById('deleteSourceModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  lucide.createIcons();
}

function closeDeleteSourceModal() {
  const modal = document.getElementById('deleteSourceModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  uiState.deletingSourceId = null;
}

async function confirmDeleteSource() {
  const sourceId = uiState.deletingSourceId;
  if (!sourceId) return;
  const src = db.sources.find((s) => s.id === sourceId);
  if (!src) {
    closeDeleteSourceModal();
    return;
  }

  const testsInSrc = db.tests.filter((t) => t.sourceId === sourceId);
  const otherSources = db.sources.filter((s) => s.id !== sourceId);
  const modeInput = document.querySelector('input[name="deleteSourceMode"]:checked');
  const mode = testsInSrc.length === 0 ? 'empty' : (modeInput ? modeInput.value : 'move');

  const movedTests = [];
  const removedTestIds = [];

  if (testsInSrc.length > 0) {
    if (mode === 'move' && otherSources.length > 0) {
      const targetId = document.getElementById('deleteSourceTargetSelect').value || otherSources[0].id;
      testsInSrc.forEach((t) => {
        t.sourceId = targetId;
        t.updatedAt = Date.now();
        movedTests.push(t);
      });
    } else {
      // Xóa toàn bộ đề thuộc nguồn này
      testsInSrc.forEach((t) => {
        removedTestIds.push(t.id);
        if (!db.deletedTestIds.includes(t.id)) db.deletedTestIds.push(t.id);
      });
      const removeSet = new Set(removedTestIds);
      db.tests = db.tests.filter((t) => !removeSet.has(t.id));
      if (removeSet.has(db.activeTestId)) {
        db.activeTestId = db.tests[0] ? db.tests[0].id : null;
        if (!db.activeTestId) uiState.view = 'dashboard';
      }
    }
  }

  // Xóa đúng nguồn đề theo ID duy nhất & đánh dấu đã xóa để Cloud không hồi sinh
  db.sources = db.sources.filter((s) => s.id !== sourceId);
  if (!db.deletedSourceIds.includes(sourceId)) db.deletedSourceIds.push(sourceId);
  if (uiState.dashFilterSource === sourceId) uiState.dashFilterSource = 'all';

  persistLocal();
  closeDeleteSourceModal();
  renderApp();

  if (removedTestIds.length > 0) {
    showToast(`Đã xóa nguồn "${src.name}" và ${removedTestIds.length} đề bên trong.`);
  } else if (movedTests.length > 0) {
    const targetObj = getSourceById(movedTests[0].sourceId);
    showToast(`Đã xóa nguồn "${src.name}" (chuyển ${movedTests.length} đề sang "${targetObj.name}").`);
  } else {
    showToast(`Đã xóa nguồn "${src.name}".`);
  }

  // Đồng bộ xóa lên Cloud (ghi đè danh sách nguồn + cập nhật/xóa đề liên quan, KHÔNG kéo lại nguồn cũ)
  if (cloudConfig.url && cloudConfig.autoSync) {
    try {
      setCloudIndicator('syncing', 'Đang cập nhật Cloud...');
      await callCloudPost({ action: 'saveSources', sources: stripSourceInternalFlags(db.sources) });
      for (const t of movedTests) {
        await callCloudPost({ action: 'saveTest', test: t, sources: stripSourceInternalFlags(db.sources) });
      }
      for (const tid of removedTestIds) {
        await callCloudPost({ action: 'deleteTest', id: tid });
      }
      setCloudIndicator('synced', 'Đã đồng bộ');
    } catch (err) {
      setCloudIndicator('error', 'Lỗi đồng bộ');
      console.error('Cloud deleteSource error:', err);
    }
  }
}
