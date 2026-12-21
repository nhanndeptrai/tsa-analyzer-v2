// =========================================================================
// INIT & EVENT LISTENERS
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
  loadCloudConfig();
  loadDatabase();
  document.getElementById('aiPromptTemplate').textContent = AI_PROMPT;

  renderApp();

  if (cloudConfig.url) {
    pullFromCloud(true);
  } else {
    setCloudIndicator('idle', 'Cloud');
  }

  // Dashboard controls
  document.getElementById('btnDashNewTest').addEventListener('click', () => openTestFormModal(null, null));
  document.getElementById('btnAddSource').addEventListener('click', () => openSourceFormModal(null));
  document.getElementById('btnManageSources').addEventListener('click', openManageSourcesModal);
  document.getElementById('btnDashViewGrid').addEventListener('click', () => {
    uiState.dashSubView = 'grid';
    renderDashboard();
    lucide.createIcons();
  });
  document.getElementById('btnDashViewProgress').addEventListener('click', () => {
    uiState.dashSubView = 'progress';
    renderDashboard();
    lucide.createIcons();
  });
  document.getElementById('dashSearchInput').addEventListener('input', (e) => {
    uiState.dashSearch = e.target.value;
    renderDashboard();
    lucide.createIcons();
  });
  document.getElementById('dashProgressSourceFilter').addEventListener('change', () => {
    renderDashProgressPanel();
  });

  // Test Form Modal
  document.getElementById('btnCloseTestFormModal').addEventListener('click', closeTestFormModal);
  document.getElementById('btnCancelTestForm').addEventListener('click', closeTestFormModal);
  document.getElementById('btnSubmitTestForm').addEventListener('click', submitTestForm);
  document.getElementById('modalTestNameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitTestForm();
  });

  // Source Form Modal
  document.getElementById('btnCloseSourceModal').addEventListener('click', closeSourceFormModal);
  document.getElementById('btnCancelSourceModal').addEventListener('click', closeSourceFormModal);
  document.getElementById('btnSubmitSourceModal').addEventListener('click', submitSourceForm);
  document.getElementById('modalSourceNameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitSourceForm();
  });

  // Manage Sources Modal
  document.getElementById('btnCloseManageSources').addEventListener('click', closeManageSourcesModal);
  document.getElementById('btnCloseManageSourcesFooter').addEventListener('click', closeManageSourcesModal);
  document.getElementById('btnManageAddSource').addEventListener('click', () => openSourceFormModal(null));

  // Delete Source Modal
  document.getElementById('btnCloseDeleteSourceModal').addEventListener('click', closeDeleteSourceModal);
  document.getElementById('btnCancelDeleteSource').addEventListener('click', closeDeleteSourceModal);
  document.getElementById('btnConfirmDeleteSource').addEventListener('click', confirmDeleteSource);

  // Workspace Header Navigation
  document.getElementById('btnBackToDashboard').addEventListener('click', openDashboard);

  document.getElementById('testSwitcher').addEventListener('change', (e) => {
    db.activeTestId = e.target.value;
    uiState.selectedMathIdx = 0;
    uiState.selectedSciIdx = 0;
    uiState.filterStatus = null;
    persistLocal();
    renderWorkspaceAll();
  });

  document.getElementById('testSourceSelect').addEventListener('change', (e) => {
    const active = getActiveTest();
    if (!active) return;
    active.sourceId = e.target.value;
    saveCurrentTest(true);
    renderWorkspaceHeaderControls();
    showToast(`Đã chuyển sang nguồn "${getSourceById(active.sourceId).name}"`);
  });

  document.getElementById('btnNewTest').addEventListener('click', () => {
    const active = getActiveTest();
    openTestFormModal(null, active ? active.sourceId : null);
  });

  document.getElementById('btnDeleteTest').addEventListener('click', () => {
    const active = getActiveTest();
    if (active) deleteTestById(active.id);
  });

  document.getElementById('testNameInput').addEventListener('input', (e) => {
    const active = getActiveTest();
    if (!active) return;
    active.testName = e.target.value;
    const switcher = document.getElementById('testSwitcher');
    const opt = Array.from(switcher.options).find((o) => o.value === active.id);
    if (opt) opt.textContent = e.target.value || 'Đề chưa đặt tên';
    saveCurrentTest(true);
  });

  // Tabs
  document.getElementById('tabToan').addEventListener('click', () => {
    uiState.activeTab = 'toan';
    uiState.activeSection = 'toan';
    uiState.filterStatus = null;
    renderWorkspaceTabs();
  });
  document.getElementById('tabKhoaHoc').addEventListener('click', () => {
    uiState.activeTab = 'khoahoc';
    uiState.activeSection = 'khoahoc';
    renderWorkspaceTabs();
  });
  document.getElementById('tabTongQuan').addEventListener('click', () => {
    uiState.activeTab = 'tongquan';
    renderWorkspaceTabs();
  });

  document.getElementById('analyticsSourceFilter').addEventListener('change', renderProgressChart);

  document.getElementById('quickCycleToggle').addEventListener('change', (e) => {
    uiState.quickCycle = e.target.checked;
  });

  // Math Events
  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      const f = pill.getAttribute('data-filter');
      uiState.filterStatus = uiState.filterStatus === f ? null : f;
      renderMathGrid();
    });
  });
  document.getElementById('btnClearFilter').addEventListener('click', () => {
    uiState.filterStatus = null;
    renderMathGrid();
  });

  document.querySelectorAll('.status-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      getActiveTest().sections.toan[uiState.selectedMathIdx].status = btn.getAttribute('data-set-status');
      saveCurrentTest(true);
      renderMathWorkspace();
    });
  });

  document.getElementById('btnToggleFlag').addEventListener('click', () => {
    const item = getActiveTest().sections.toan[uiState.selectedMathIdx];
    item.flagged = !item.flagged;
    saveCurrentTest(true);
    renderMathWorkspace();
  });

  document.getElementById('btnPrevQ').addEventListener('click', () => {
    uiState.selectedMathIdx = (uiState.selectedMathIdx - 1 + 40) % 40;
    renderMathWorkspace();
  });
  document.getElementById('btnNextQ').addEventListener('click', () => {
    uiState.selectedMathIdx = (uiState.selectedMathIdx + 1) % 40;
    renderMathWorkspace();
  });

  document.getElementById('topicSelect').addEventListener('change', (e) => {
    const val = e.target.value;
    const customInput = document.getElementById('topicCustomInput');
    if (val === '__other__') {
      customInput.classList.remove('hidden');
      customInput.value = '';
      customInput.focus();
      getActiveTest().sections.toan[uiState.selectedMathIdx].topic = '';
    } else {
      customInput.classList.add('hidden');
      customInput.value = '';
      getActiveTest().sections.toan[uiState.selectedMathIdx].topic = val;
    }
    saveCurrentTest(true);
    renderMathGrid();
  });
  document.getElementById('topicCustomInput').addEventListener('input', (e) => {
    getActiveTest().sections.toan[uiState.selectedMathIdx].topic = e.target.value;
    saveCurrentTest(true);
    renderMathGrid();
  });
  document.getElementById('errorTypeSelect').addEventListener('change', (e) => {
    getActiveTest().sections.toan[uiState.selectedMathIdx].error = e.target.value;
    saveCurrentTest(true);
    renderMathGrid();
  });
  document.getElementById('noteInput').addEventListener('input', (e) => {
    getActiveTest().sections.toan[uiState.selectedMathIdx].note = e.target.value;
    saveCurrentTest(true);
    renderMathGrid();
  });

  // Science Events (8 Clusters)
  document.getElementById('btnPrevCluster').addEventListener('click', () => {
    uiState.selectedSciIdx = (uiState.selectedSciIdx - 1 + 8) % 8;
    renderScienceWorkspace();
  });
  document.getElementById('btnNextCluster').addEventListener('click', () => {
    uiState.selectedSciIdx = (uiState.selectedSciIdx + 1) % 8;
    renderScienceWorkspace();
  });
  document.getElementById('btnSciAllCorrect').addEventListener('click', () => {
    getActiveTest().sections.khoahoc[uiState.selectedSciIdx].questions = ['correct', 'correct', 'correct', 'correct', 'correct'];
    saveCurrentTest(true);
    renderScienceWorkspace();
  });
  document.getElementById('btnSciAllWrong').addEventListener('click', () => {
    getActiveTest().sections.khoahoc[uiState.selectedSciIdx].questions = ['wrong', 'wrong', 'wrong', 'wrong', 'wrong'];
    saveCurrentTest(true);
    renderScienceWorkspace();
  });
  document.getElementById('btnSciReset5').addEventListener('click', () => {
    getActiveTest().sections.khoahoc[uiState.selectedSciIdx].questions = ['unmarked', 'unmarked', 'unmarked', 'unmarked', 'unmarked'];
    saveCurrentTest(true);
    renderScienceWorkspace();
  });
  document.getElementById('btnSciToggleFlag').addEventListener('click', () => {
    const c = getActiveTest().sections.khoahoc[uiState.selectedSciIdx];
    c.flagged = !c.flagged;
    saveCurrentTest(true);
    renderScienceWorkspace();
  });
  document.getElementById('sciTopicInput').addEventListener('input', (e) => {
    getActiveTest().sections.khoahoc[uiState.selectedSciIdx].topic = e.target.value;
    saveCurrentTest(true);
    renderScienceGrid();
  });
  document.getElementById('btnSciClearErrors').addEventListener('click', () => {
    getActiveTest().sections.khoahoc[uiState.selectedSciIdx].errors = [];
    saveCurrentTest(true);
    renderScienceWorkspace();
  });
  document.getElementById('sciNoteInput').addEventListener('input', (e) => {
    getActiveTest().sections.khoahoc[uiState.selectedSciIdx].note = e.target.value;
    saveCurrentTest(true);
    renderScienceGrid();
  });

  // Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!document.getElementById('deleteSourceModal').classList.contains('hidden')) { closeDeleteSourceModal(); return; }
      if (!document.getElementById('sourceFormModal').classList.contains('hidden')) { closeSourceFormModal(); return; }
      if (!document.getElementById('manageSourcesModal').classList.contains('hidden')) { closeManageSourcesModal(); return; }
      if (!document.getElementById('testFormModal').classList.contains('hidden')) { closeTestFormModal(); return; }
    }

    if (uiState.view !== 'workspace') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if (!document.getElementById('aiModal').classList.contains('hidden')) return;
    if (!document.getElementById('cloudModal').classList.contains('hidden')) return;
    if (!document.getElementById('testFormModal').classList.contains('hidden')) return;
    if (!document.getElementById('sourceFormModal').classList.contains('hidden')) return;
    if (!document.getElementById('manageSourcesModal').classList.contains('hidden')) return;
    if (!document.getElementById('deleteSourceModal').classList.contains('hidden')) return;

    if (uiState.activeTab === 'toan') {
      const item = getActiveTest().sections.toan[uiState.selectedMathIdx];
      if (e.key === '1') { item.status = 'correct'; saveCurrentTest(true); renderMathWorkspace(); }
      else if (e.key === '2') { item.status = 'wrong'; saveCurrentTest(true); renderMathWorkspace(); }
      else if (e.key === '3') { item.status = 'unmarked'; saveCurrentTest(true); renderMathWorkspace(); }
      else if (e.key.toLowerCase() === 'f') { item.flagged = !item.flagged; saveCurrentTest(true); renderMathWorkspace(); }
      else if (e.key === 'ArrowRight') { uiState.selectedMathIdx = (uiState.selectedMathIdx + 1) % 40; renderMathWorkspace(); }
      else if (e.key === 'ArrowLeft') { uiState.selectedMathIdx = (uiState.selectedMathIdx - 1 + 40) % 40; renderMathWorkspace(); }
    } else if (uiState.activeTab === 'khoahoc') {
      const cluster = getActiveTest().sections.khoahoc[uiState.selectedSciIdx];
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const qIdx = Number(e.key) - 1;
        cluster.questions[qIdx] = nextStatus(cluster.questions[qIdx]);
        saveCurrentTest(true);
        renderScienceWorkspace();
      } else if (e.key.toLowerCase() === 'f') {
        cluster.flagged = !cluster.flagged;
        saveCurrentTest(true);
        renderScienceWorkspace();
      } else if (e.key === 'ArrowRight') {
        uiState.selectedSciIdx = (uiState.selectedSciIdx + 1) % 8;
        renderScienceWorkspace();
      } else if (e.key === 'ArrowLeft') {
        uiState.selectedSciIdx = (uiState.selectedSciIdx - 1 + 8) % 8;
        renderScienceWorkspace();
      }
    }
  });

  // Cloud Modal
  const cloudModal = document.getElementById('cloudModal');
  const openCloudModal = () => {
    document.getElementById('cloudUrlInput').value = cloudConfig.url || '';
    document.getElementById('cloudSecretInput').value = cloudConfig.secret || '';
    document.getElementById('cloudAutoSyncCheckbox').checked = cloudConfig.autoSync !== false;
    document.getElementById('cloudFeedback').classList.add('hidden');
    cloudModal.classList.remove('hidden');
    cloudModal.classList.add('flex');
  };
  const closeCloudModal = () => {
    cloudModal.classList.add('hidden');
    cloudModal.classList.remove('flex');
  };
  document.getElementById('btnDashCloud').addEventListener('click', openCloudModal);
  document.getElementById('btnOpenCloudModal').addEventListener('click', openCloudModal);
  document.getElementById('btnCloseCloudModal').addEventListener('click', closeCloudModal);
  document.getElementById('btnCloseCloudFooter').addEventListener('click', closeCloudModal);

  document.getElementById('btnSaveAndSyncCloud').addEventListener('click', () => {
    cloudConfig.url = document.getElementById('cloudUrlInput').value.trim();
    cloudConfig.secret = document.getElementById('cloudSecretInput').value.trim();
    cloudConfig.autoSync = document.getElementById('cloudAutoSyncCheckbox').checked;
    saveCloudConfig();
    syncAllTwoWay();
  });

  document.getElementById('btnPullFromCloud').addEventListener('click', () => {
    cloudConfig.url = document.getElementById('cloudUrlInput').value.trim();
    cloudConfig.secret = document.getElementById('cloudSecretInput').value.trim();
    cloudConfig.autoSync = document.getElementById('cloudAutoSyncCheckbox').checked;
    saveCloudConfig();
    pullFromCloud(false);
  });

  document.getElementById('btnDisconnectCloud').addEventListener('click', () => {
    cloudConfig.url = '';
    cloudConfig.secret = '';
    saveCloudConfig();
    document.getElementById('cloudUrlInput').value = '';
    document.getElementById('cloudSecretInput').value = '';
    setCloudIndicator('idle', 'Cloud');
    showCloudFeedback('Đã ngắt kết nối Cloud. Dữ liệu vẫn được lưu trên trình duyệt này.', false);
  });

  // Backup / Restore JSON
  document.getElementById('btnExportBackupJson').addEventListener('click', () => {
    const exportPayload = {
      sources: stripSourceInternalFlags(db.sources),
      activeTestId: db.activeTestId,
      tests: db.tests,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `TSA_Analyzer_Backup_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải file sao lưu JSON!');
  });

  document.getElementById('importBackupJsonInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || !Array.isArray(parsed.tests) || parsed.tests.length === 0) {
          throw new Error('File JSON không đúng cấu trúc sao lưu của TSA Analyzer.');
        }
        if (Array.isArray(parsed.sources) && parsed.sources.length > 0) {
          const restoredSources = deduplicateSources(parsed.sources, null);
          const restoredIds = new Set(restoredSources.map((s) => s.id));
          db.deletedSourceIds = db.deletedSourceIds.filter((id) => !restoredIds.has(id));
          db.sources = mergeSourcesList(db.sources, restoredSources, false);
        }
        const fallbackSrcId = (db.sources[0] && db.sources[0].id) || 'src_default';
        const map = {};
        db.tests.forEach((t) => { map[t.id] = t; });
        parsed.tests.forEach((raw) => {
          const t = normalizeTestObj(raw, fallbackSrcId);
          if (t) {
            db.deletedTestIds = db.deletedTestIds.filter((id) => id !== t.id);
            map[t.id] = t;
          }
        });
        db.tests = Object.values(map).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        ensureSourcesIntegrity();
        db.activeTestId = db.tests[0] ? db.tests[0].id : null;
        persistLocal();
        renderApp();
        showToast(`Đã khôi phục thành công (${db.tests.length} đề)!`);
        if (cloudConfig.url && cloudConfig.autoSync) {
          syncAllTwoWay();
        }
      } catch (err) {
        showCloudFeedback('Lỗi đọc file sao lưu: ' + err.message, true);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  // AI Modal
  const aiModal = document.getElementById('aiModal');
  const openAiModal = () => {
    document.getElementById('aiImportError').classList.add('hidden');
    aiModal.classList.remove('hidden');
    aiModal.classList.add('flex');
  };
  const closeAiModal = () => {
    aiModal.classList.add('hidden');
    aiModal.classList.remove('flex');
  };
  document.getElementById('btnOpenAiModal').addEventListener('click', openAiModal);
  document.getElementById('btnCloseAiModal').addEventListener('click', closeAiModal);
  document.getElementById('btnCancelAiModal').addEventListener('click', closeAiModal);

  document.getElementById('btnCopyPrompt').addEventListener('click', () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(AI_PROMPT).then(() => showToast('Đã copy Prompt chuẩn!'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = AI_PROMPT;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Đã copy Prompt chuẩn!');
    }
  });

  document.getElementById('btnFillSampleJson').addEventListener('click', () => {
    const sample = {
      section: uiState.activeSection,
      items: [
        { stt: 1, status: 'D' }, { stt: 2, status: 'S' }, { stt: 3, status: 'D' },
        { stt: 4, status: 'D' }, { stt: 5, status: 'S' }, { stt: 6, status: 'D' },
        { stt: 7, status: 'D' }, { stt: 8, status: 'C' },
      ],
    };
    document.getElementById('aiCodeInput').value = JSON.stringify(sample, null, 2);
  });

  document.getElementById('btnApplyAiCode').addEventListener('click', () => {
    const raw = document.getElementById('aiCodeInput').value.trim();
    const errEl = document.getElementById('aiImportError');
    errEl.classList.add('hidden');

    if (!raw) {
      errEl.textContent = 'Vui lòng dán đoạn mã JSON vào ô trên.';
      errEl.classList.remove('hidden');
      return;
    }

    try {
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
      const data = JSON.parse(cleaned);
      const targetSec = (data.section === 'khoahoc' || data.section === 'toan') ? data.section : uiState.activeSection;
      const activeTest = getActiveTest();

      let updatedCount = 0;

      if (targetSec === 'khoahoc' && Array.isArray(data.clusters)) {
        data.clusters.forEach((entry, idx) => {
          const cIdx = entry.roman ? ROMAN_NUMERALS.indexOf(String(entry.roman).toUpperCase()) : idx;
          if (cIdx >= 0 && cIdx < 8) {
            const target = activeTest.sections.khoahoc[cIdx];
            if (typeof entry.topic === 'string') target.topic = entry.topic;
            if (typeof entry.note === 'string') target.note = entry.note;
            if (Array.isArray(entry.errors)) target.errors = entry.errors.filter((e) => SCIENCE_ERROR_TYPES.includes(e));
            if (Array.isArray(entry.questions)) {
              entry.questions.slice(0, 5).forEach((qTok, qIdx) => {
                const parsedSt = parseStatusToken(qTok);
                if (parsedSt) { target.questions[qIdx] = parsedSt; updatedCount++; }
              });
            }
          }
        });
      } else {
        const items = Array.isArray(data) ? data : data.items;
        if (!Array.isArray(items)) {
          throw new Error('Không tìm thấy danh sách "items" trong mã JSON.');
        }

        if (targetSec === 'toan') {
          const targetList = activeTest.sections.toan;
          items.forEach((entry) => {
            const idx = Number(entry.stt) - 1;
            if (idx >= 0 && idx < 40) {
              const st = parseStatusToken(entry.status);
              if (st) targetList[idx].status = st;
              if (typeof entry.topic === 'string') targetList[idx].topic = entry.topic;
              if (typeof entry.error === 'string') targetList[idx].error = entry.error;
              if (typeof entry.note === 'string') targetList[idx].note = entry.note;
              if (typeof entry.flagged === 'boolean') targetList[idx].flagged = entry.flagged;
              updatedCount++;
            }
          });
        } else {
          const clusters = activeTest.sections.khoahoc;
          items.forEach((entry) => {
            const idx = Number(entry.stt) - 1;
            if (idx >= 0 && idx < 40) {
              const cIdx = Math.floor(idx / 5);
              const qIdx = idx % 5;
              const st = parseStatusToken(entry.status);
              if (st) {
                clusters[cIdx].questions[qIdx] = st;
                updatedCount++;
              }
            }
          });
        }
      }

      uiState.activeSection = targetSec;
      uiState.activeTab = targetSec;
      saveCurrentTest(true);
      renderWorkspaceTabs();
      closeAiModal();
      showToast(`Đã tự động điền ${updatedCount} câu vào ${targetSec === 'toan' ? 'Phần Toán' : 'Phần Khoa học (8 chùm)'}!`);
    } catch (err) {
      errEl.textContent = 'Mã JSON chưa hợp lệ: ' + err.message;
      errEl.classList.remove('hidden');
    }
  });

  // Preview Modal
  const previewModal = document.getElementById('previewModal');
  const openPreview = () => {
    const activeTest = getActiveTest();
    if (!activeTest) return;
    const thead = document.getElementById('previewTableHead');
    const tbody = document.getElementById('previewTableBody');
    tbody.innerHTML = '';

    if (uiState.activeSection === 'toan') {
      document.getElementById('previewTitle').textContent = `Xem trước bảng — Phần Toán (${activeTest.testName})`;
      document.getElementById('previewSubtitle').textContent = 'Định dạng chuẩn: STT | Sai/Đúng | Chủ đề | Phân loại | Ghi chú';
      thead.innerHTML = `
        <tr class="bg-slate-100 text-slate-700">
          <th class="border border-slate-200 px-3 py-2 font-semibold w-14 text-center">STT</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold w-28 text-center">Sai/Đúng</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold w-44">Chủ đề</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold w-64">Phân loại</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold">Ghi chú</th>
        </tr>
      `;
      activeTest.sections.toan.forEach((q) => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50';
        let stBadge = '<span class="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">Chưa làm</span>';
        if (q.status === 'correct') stBadge = '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Đúng</span>';
        else if (q.status === 'wrong') stBadge = '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">Sai</span>';

        tr.innerHTML = `
          <td class="border border-slate-200 px-3 py-1.5 text-center font-medium text-slate-700">${q.stt}</td>
          <td class="border border-slate-200 px-3 py-1.5 text-center">${stBadge}</td>
          <td class="border border-slate-200 px-3 py-1.5 text-slate-700">${escapeHtml(q.topic)}</td>
          <td class="border border-slate-200 px-3 py-1.5 text-slate-700">${escapeHtml(q.error)}</td>
          <td class="border border-slate-200 px-3 py-1.5 text-slate-600">${escapeHtml(q.note)}</td>
        `;
        tbody.appendChild(tr);
      });
    } else {
      document.getElementById('previewTitle').textContent = `Xem trước bảng — Phần Khoa học (${activeTest.testName})`;
      document.getElementById('previewSubtitle').textContent = '8 chùm câu hỏi (I → VIII), mỗi chùm gồm 5 câu';
      thead.innerHTML = `
        <tr class="bg-slate-100 text-slate-700">
          <th class="border border-slate-200 px-3 py-2 font-semibold w-16 text-center">Chùm</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold w-44">Chủ đề</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold w-44 text-center">Kết quả 5 câu</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold w-20 text-center">Đúng</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold w-56">Lỗi sai</th>
          <th class="border border-slate-200 px-3 py-2 font-semibold">Ghi chú</th>
        </tr>
      `;
      activeTest.sections.khoahoc.forEach((c) => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50';
        const cCorrect = c.questions.filter((s) => s === 'correct').length;
        const dotsHtml = c.questions.map((s, i) => {
          const cls = s === 'correct' ? 'bg-emerald-200 text-emerald-900' : s === 'wrong' ? 'bg-rose-200 text-rose-900' : 'bg-slate-200 text-slate-600';
          return `<span class="inline-flex w-6 h-6 rounded-full items-center justify-center text-[11px] font-bold ${cls}">${i + 1}</span>`;
        }).join(' ');

        tr.innerHTML = `
          <td class="border border-slate-200 px-3 py-2 text-center font-bold text-violet-800">${c.roman}</td>
          <td class="border border-slate-200 px-3 py-2 font-medium text-slate-800">${escapeHtml(c.topic)}</td>
          <td class="border border-slate-200 px-3 py-2 text-center"><div class="flex items-center justify-center gap-1">${dotsHtml}</div></td>
          <td class="border border-slate-200 px-3 py-2 text-center font-bold text-slate-800">${cCorrect}/5</td>
          <td class="border border-slate-200 px-3 py-2 text-rose-700">${escapeHtml((c.errors || []).join(', '))}</td>
          <td class="border border-slate-200 px-3 py-2 text-slate-600">${escapeHtml(c.note)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    previewModal.classList.remove('hidden');
    previewModal.classList.add('flex');
  };
  const closePreview = () => {
    previewModal.classList.add('hidden');
    previewModal.classList.remove('flex');
  };
  document.getElementById('btnPreviewTable').addEventListener('click', openPreview);
  document.getElementById('btnClosePreviewModal').addEventListener('click', closePreview);
  document.getElementById('btnClosePreviewFooter').addEventListener('click', closePreview);
  document.getElementById('btnExportFromPreview').addEventListener('click', exportExcel);
  document.getElementById('btnExportExcel').addEventListener('click', exportExcel);

  // Reset Modal
  const resetModal = document.getElementById('resetModal');
  document.getElementById('btnResetSection').addEventListener('click', () => {
    resetModal.classList.remove('hidden');
    resetModal.classList.add('flex');
  });
  document.getElementById('btnCancelReset').addEventListener('click', () => {
    resetModal.classList.add('hidden');
    resetModal.classList.remove('flex');
  });
  document.getElementById('btnResetCurrent').addEventListener('click', () => {
    const active = getActiveTest();
    if (uiState.activeSection === 'toan') {
      active.sections.toan = createEmptyMathSection();
      uiState.selectedMathIdx = 0;
    } else {
      active.sections.khoahoc = createEmptyScienceSection();
      uiState.selectedSciIdx = 0;
    }
    saveCurrentTest(true);
    renderWorkspaceTabs();
    resetModal.classList.add('hidden');
    resetModal.classList.remove('flex');
    showToast('Đã đặt lại phần hiện tại');
  });
  document.getElementById('btnResetAll').addEventListener('click', () => {
    const active = getActiveTest();
    active.sections.toan = createEmptyMathSection();
    active.sections.khoahoc = createEmptyScienceSection();
    uiState.selectedMathIdx = 0;
    uiState.selectedSciIdx = 0;
    saveCurrentTest(true);
    renderWorkspaceTabs();
    resetModal.classList.add('hidden');
    resetModal.classList.remove('flex');
    showToast('Đã đặt lại toàn bộ đề hiện tại');
  });
});
