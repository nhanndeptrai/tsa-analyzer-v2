// =========================================================================
// CLOUD SYNC (GOOGLE SHEETS APPS SCRIPT)
// =========================================================================
function setCloudIndicator(status, label) {
  const dots = document.querySelectorAll('.cloud-dot');
  const labels = document.querySelectorAll('.cloud-label');
  const base = 'cloud-dot w-2 h-2 rounded-full ';
  let dotCls = base + 'bg-slate-400';
  let txt = label || 'Cloud';
  if (status === 'synced') {
    dotCls = base + 'bg-emerald-500';
    txt = label || 'Đã đồng bộ';
  } else if (status === 'syncing') {
    dotCls = base + 'bg-amber-400 animate-pulse';
    txt = label || 'Đang đồng bộ...';
  } else if (status === 'error') {
    dotCls = base + 'bg-rose-500';
    txt = label || 'Lỗi Cloud';
  }
  dots.forEach((d) => { d.className = dotCls; });
  labels.forEach((l) => { l.textContent = txt; });
}

let saveIndicatorTimer = null;
let cloudDebounceTimer = null;

function saveCurrentTest(triggerCloud = true) {
  const activeTest = getActiveTest();
  if (!activeTest) return;
  activeTest.updatedAt = Date.now();
  persistLocal();

  const indicator = document.getElementById('saveIndicator');
  if (indicator) {
    indicator.textContent = 'Đã lưu';
    indicator.classList.remove('opacity-0');
    clearTimeout(saveIndicatorTimer);
    saveIndicatorTimer = setTimeout(() => indicator.classList.add('opacity-0'), 1500);
  }

  if (triggerCloud && cloudConfig.url && cloudConfig.autoSync) {
    setCloudIndicator('syncing', 'Đang lưu...');
    clearTimeout(cloudDebounceTimer);
    cloudDebounceTimer = setTimeout(() => {
      pushTestToCloud(activeTest);
    }, 1200);
  }
}

async function callCloudPost(payload) {
  if (!cloudConfig.url) throw new Error('Chưa nhập URL Apps Script.');
  const res = await fetch(cloudConfig.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, secret: cloudConfig.secret }),
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Lỗi không xác định từ Apps Script.');
  return data;
}

async function pushTestToCloud(testObj) {
  try {
    await callCloudPost({ action: 'saveTest', test: testObj, sources: stripSourceInternalFlags(db.sources) });
    setCloudIndicator('synced', 'Đã đồng bộ');
  } catch (err) {
    setCloudIndicator('error', 'Lỗi đồng bộ');
    console.error('Cloud save error:', err);
  }
}

async function pushSourcesToCloud() {
  if (!cloudConfig.url || !cloudConfig.autoSync) return;
  try {
    setCloudIndicator('syncing', 'Đang lưu...');
    await callCloudPost({ action: 'saveSources', sources: stripSourceInternalFlags(db.sources) });
    setCloudIndicator('synced', 'Đã đồng bộ');
  } catch (err) {
    setCloudIndicator('error', 'Lỗi đồng bộ');
  }
}

async function deleteTestOnCloud(testId) {
  if (!cloudConfig.url || !cloudConfig.autoSync) return;
  try {
    setCloudIndicator('syncing', 'Đang xóa...');
    await callCloudPost({ action: 'deleteTest', id: testId });
    setCloudIndicator('synced', 'Đã đồng bộ');
  } catch (err) {
    setCloudIndicator('error', 'Lỗi đồng bộ');
  }
}

function mergeSourcesList(localList, remoteList, respectDeleted = true) {
  const deletedSet = respectDeleted ? new Set(db.deletedSourceIds || []) : null;
  const combined = [...(localList || []), ...(remoteList || [])];
  return deduplicateSources(combined, deletedSet);
}

async function pullFromCloud(silent = false) {
  if (!cloudConfig.url) return false;
  setCloudIndicator('syncing', 'Đang tải...');
  try {
    const sep = cloudConfig.url.includes('?') ? '&' : '?';
    const url = `${cloudConfig.url}${sep}secret=${encodeURIComponent(cloudConfig.secret)}&t=${Date.now()}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Không thể tải dữ liệu.');

    const deletedTestSet = new Set(db.deletedTestIds || []);

    if (Array.isArray(data.sources) && data.sources.length > 0) {
      db.sources = mergeSourcesList(db.sources, data.sources, true);
    }

    if (Array.isArray(data.tests) && data.tests.length > 0) {
      const map = {};
      db.tests.forEach((t) => { map[t.id] = t; });
      const fallbackSrcId = (db.sources[0] && db.sources[0].id) || 'src_default';
      data.tests.forEach((raw) => {
        const t = normalizeTestObj(raw, fallbackSrcId);
        if (!t || deletedTestSet.has(t.id)) return;
        if (!map[t.id] || (t.updatedAt || 0) >= (map[t.id].updatedAt || 0)) {
          map[t.id] = t;
        }
      });
      db.tests = Object.values(map).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    ensureSourcesIntegrity();
    persistLocal();
    renderApp();
    setCloudIndicator('synced', 'Đã đồng bộ');
    if (!silent) showToast(`Đã tải dữ liệu từ Cloud (${db.tests.length} đề)!`);
    return true;
  } catch (err) {
    setCloudIndicator('error', 'Lỗi Cloud');
    if (!silent) showCloudFeedback('Lỗi kết nối Cloud: ' + err.message, true);
    return false;
  }
}

async function syncAllTwoWay() {
  if (!cloudConfig.url) {
    showCloudFeedback('Vui lòng nhập đường link Web App (/exec) trước.', true);
    return;
  }
  setCloudIndicator('syncing', 'Đang đồng bộ...');
  showCloudFeedback('Đang đồng bộ 2 chiều với Google Sheets...', false);
  try {
    const cleanLocalSources = stripSourceInternalFlags(db.sources);
    const data = await callCloudPost({ action: 'syncAll', tests: db.tests, sources: cleanLocalSources });
    const deletedTestSet = new Set(db.deletedTestIds || []);

    if (Array.isArray(data.sources) && data.sources.length > 0) {
      db.sources = mergeSourcesList(cleanLocalSources, data.sources, true);
    }
    if (Array.isArray(data.tests)) {
      const fallbackSrcId = (db.sources[0] && db.sources[0].id) || 'src_default';
      const map = {};
      db.tests.forEach((t) => { map[t.id] = t; });
      data.tests.forEach((raw) => {
        const t = normalizeTestObj(raw, fallbackSrcId);
        if (!t || deletedTestSet.has(t.id)) return;
        if (!map[t.id] || (t.updatedAt || 0) >= (map[t.id].updatedAt || 0)) {
          map[t.id] = t;
        }
      });
      db.tests = Object.values(map).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    ensureSourcesIntegrity();
    persistLocal();
    // Đẩy lại danh sách nguồn đã làm sạch để ghi đè nguồn rác (nếu có) trên Cloud
    try {
      await callCloudPost({ action: 'saveSources', sources: stripSourceInternalFlags(db.sources) });
    } catch (e) {}

    renderApp();
    setCloudIndicator('synced', 'Đã đồng bộ');
    showCloudFeedback(`Đồng bộ thành công! Hiện có ${db.tests.length} đề và ${db.sources.length} nguồn đề.`, false);
    showToast('Đồng bộ Cloud thành công!');
  } catch (err) {
    setCloudIndicator('error', 'Lỗi Cloud');
    showCloudFeedback('Không thể đồng bộ: ' + err.message, true);
  }
}

function showCloudFeedback(msg, isError) {
  const el = document.getElementById('cloudFeedback');
  el.textContent = msg;
  el.className = isError
    ? 'text-xs font-medium px-3 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200'
    : 'text-xs font-medium px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200';
  el.classList.remove('hidden');
}
