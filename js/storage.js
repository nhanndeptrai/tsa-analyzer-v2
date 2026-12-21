function createEmptyMathSection() {
  return Array.from({ length: 40 }, (_, i) => ({
    stt: i + 1,
    status: 'unmarked',
    flagged: false,
    level: '',
    topic: '',
    error: '',
    note: '',
  }));
}

function createEmptyScienceSection() {
  return ROMAN_NUMERALS.map((roman, i) => ({
    index: i + 1,
    roman,
    subject: '',
    topic: '',
    flagged: false,
    questions: ['unmarked', 'unmarked', 'unmarked', 'unmarked', 'unmarked'],
    errors: [],
    note: '',
  }));
}

function createNewTestObj(name, sourceId) {
  const validSourceId = !isInvalidText(sourceId)
    ? String(sourceId).trim()
    : ((db.sources[0] && db.sources[0].id) || 'src_default');
  return {
    id: generateId('tsa'),
    testName: cleanString(name) || 'Đề TSA 01',
    sourceId: validSourceId,
    updatedAt: Date.now(),
    sections: {
      toan: createEmptyMathSection(),
      khoahoc: createEmptyScienceSection(),
    },
  };
}

// Chuẩn hóa 1 đối tượng nguồn đề (chống lỗi undefined, lệch trường, dữ liệu mảng/chuỗi từ Cloud/localStorage)
function normalizeSourceObj(raw, fallbackIdx = 0) {
  if (raw === null || raw === undefined) return null;

  let id = '';
  let name = '';
  let color = '';
  let updatedAt = 0;

  if (typeof raw === 'string') {
    name = cleanString(raw);
    if (!name) return null;
    const matchedDefault = DEFAULT_SOURCES.find((d) => d.name.toLowerCase() === name.toLowerCase());
    id = matchedDefault ? matchedDefault.id : `src_str_${fallbackIdx}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    color = matchedDefault ? matchedDefault.color : SOURCE_COLOR_KEYS[fallbackIdx % SOURCE_COLOR_KEYS.length];
  } else if (Array.isArray(raw)) {
    id = cleanString(raw[0]);
    name = cleanString(raw[1]);
    color = cleanString(raw[2]);
  } else if (typeof raw === 'object') {
    id = cleanString(raw.id || raw.sourceId || raw.source_id || raw.ID || raw.key);
    name = cleanString(raw.name || raw.sourceName || raw.source_name || raw.title || raw.label || raw.Name);
    color = cleanString(raw.color || raw.Color || raw.theme);
    updatedAt = Number(raw.updatedAt) || 0;
  } else {
    return null;
  }

  // Khôi phục tên/màu nếu trùng ID mặc định
  const matchedById = id ? DEFAULT_SOURCES.find((d) => d.id === id) : null;
  if (matchedById) {
    if (!name) name = matchedById.name;
    if (!color) color = matchedById.color;
  } else if (!id && name) {
    const matchedByName = DEFAULT_SOURCES.find((d) => d.name.toLowerCase() === name.toLowerCase());
    if (matchedByName) {
      id = matchedByName.id;
      if (!color) color = matchedByName.color;
    }
  }

  // Nếu cả ID và tên đều không hợp lệ -> bỏ qua rác
  if (!id && !name) return null;

  const needsNameRecovery = !name;
  if (!id) {
    id = generateId(`src_rec_${fallbackIdx}`);
  }
  if (!SOURCE_COLOR_THEMES[color]) {
    color = SOURCE_COLOR_KEYS[fallbackIdx % SOURCE_COLOR_KEYS.length];
  }

  return {
    id,
    name: name || '',
    color,
    updatedAt: updatedAt || Date.now(),
    _needsNameRecovery: needsNameRecovery,
  };
}

function deduplicateSources(rawList, deletedSet = null) {
  const map = new Map();
  (Array.isArray(rawList) ? rawList : []).forEach((item, idx) => {
    const norm = normalizeSourceObj(item, idx);
    if (!norm) return;
    if (deletedSet && deletedSet.has(norm.id)) return;

    const existing = map.get(norm.id);
    if (!existing) {
      map.set(norm.id, norm);
    } else {
      // Ưu tiên bản có tên hợp lệ thay vì bản thiếu tên / undefined
      const keepIncoming =
        (existing._needsNameRecovery && !norm._needsNameRecovery) ||
        (!norm._needsNameRecovery && (norm.updatedAt || 0) >= (existing.updatedAt || 0));
      if (keepIncoming) {
        map.set(norm.id, {
          ...existing,
          ...norm,
          name: norm.name || existing.name,
          _needsNameRecovery: !norm.name && existing._needsNameRecovery,
        });
      }
    }
  });
  return Array.from(map.values());
}

function stripSourceInternalFlags(sourcesList) {
  return (sourcesList || []).map((s) => ({
    id: s.id,
    name: s.name,
    color: SOURCE_COLOR_THEMES[s.color] ? s.color : 'indigo',
    updatedAt: Number(s.updatedAt) || Date.now(),
  }));
}

// Tự động chuẩn hóa cả dữ liệu cũ (40 câu Khoa học) sang cấu trúc mới (8 chùm I-VIII)
function normalizeScienceSection(rawKh) {
  if (!Array.isArray(rawKh)) return createEmptyScienceSection();
  if (rawKh.length === 8 && rawKh[0] && Array.isArray(rawKh[0].questions)) {
    return ROMAN_NUMERALS.map((roman, i) => {
      const item = rawKh[i] || {};
      const qs = Array.isArray(item.questions) ? item.questions.slice(0, 5) : [];
      while (qs.length < 5) qs.push('unmarked');
      return {
        index: i + 1,
        roman,
        subject: typeof item.subject === 'string' ? item.subject : '',
        topic: typeof item.topic === 'string' ? item.topic : '',
        flagged: Boolean(item.flagged),
        questions: qs.map((s) => (['correct', 'wrong', 'unmarked'].includes(s) ? s : 'unmarked')),
        errors: Array.isArray(item.errors) ? item.errors.filter((e) => typeof e === 'string' && e) : [],
        note: typeof item.note === 'string' ? item.note : '',
      };
    });
  }
  if (rawKh.length >= 8) {
    return ROMAN_NUMERALS.map((roman, cIdx) => {
      const slice = rawKh.slice(cIdx * 5, cIdx * 5 + 5);
      const qs = [];
      const topics = [];
      const notes = [];
      let flagged = false;
      for (let j = 0; j < 5; j++) {
        const q = slice[j];
        if (q && typeof q === 'object') {
          qs.push(['correct', 'wrong', 'unmarked'].includes(q.status) ? q.status : 'unmarked');
          if (q.topic && !topics.includes(q.topic)) topics.push(q.topic);
          if (q.note) notes.push(`C${cIdx * 5 + j + 1}: ${q.note}`);
          if (q.flagged) flagged = true;
        } else {
          qs.push('unmarked');
        }
      }
      return {
        index: cIdx + 1,
        roman,
        subject: '',
        topic: topics.join(', '),
        flagged,
        questions: qs,
        errors: [],
        note: notes.join(' | '),
      };
    });
  }
  return createEmptyScienceSection();
}

function normalizeMathSection(rawToan) {
  if (!Array.isArray(rawToan)) return createEmptyMathSection();
  return Array.from({ length: 40 }, (_, i) => {
    const q = rawToan[i] || {};
    return {
      stt: i + 1,
      status: ['correct', 'wrong', 'unmarked'].includes(q.status) ? q.status : 'unmarked',
      flagged: Boolean(q.flagged),
      level: typeof q.level === 'string' ? q.level : '',
      topic: typeof q.topic === 'string' ? q.topic : '',
      error: typeof q.error === 'string' ? q.error : '',
      note: typeof q.note === 'string' ? q.note : '',
    };
  });
}

function normalizeTestObj(raw, fallbackSourceId) {
  if (!raw || typeof raw !== 'object') return null;
  const rawSrcId = cleanString(raw.sourceId || raw.source_id || raw.source);
  const validFallback = cleanString(fallbackSourceId) || 'src_default';
  return {
    id: cleanString(raw.id) || generateId('tsa'),
    testName: cleanString(raw.testName || raw.name || raw.title) || 'Đề chưa đặt tên',
    sourceId: rawSrcId || validFallback,
    updatedAt: Number(raw.updatedAt) || Date.now(),
    sections: {
      toan: normalizeMathSection(raw.sections && raw.sections.toan),
      khoahoc: normalizeScienceSection(raw.sections && raw.sections.khoahoc),
    },
  };
}

function getSourceById(id) {
  if (id) {
    const found = db.sources.find((s) => s.id === id);
    if (found) return found;
  }
  if (db.sources.length > 0) return db.sources[0];
  return { id: 'src_default', name: 'Chưa phân nguồn', color: 'slate' };
}

function getSourceTheme(color) {
  return SOURCE_COLOR_THEMES[color] || SOURCE_COLOR_THEMES.indigo;
}

function getActiveTest() {
  let found = db.tests.find((t) => t.id === db.activeTestId);
  if (!found && db.tests.length > 0) {
    found = db.tests[0];
    db.activeTestId = found.id;
  }
  return found || null;
}

function getMathStats(test) {
  const list = (test && test.sections && test.sections.toan) || [];
  let correct = 0, wrong = 0, unmarked = 0, flagged = 0;
  list.forEach((q) => {
    if (q.status === 'correct') correct++;
    else if (q.status === 'wrong') wrong++;
    else unmarked++;
    if (q.flagged) flagged++;
  });
  return { correct, wrong, unmarked, flagged, done: correct + wrong };
}

function getScienceStats(test) {
  const clusters = (test && test.sections && test.sections.khoahoc) || [];
  let correct = 0, wrong = 0, unmarked = 0, flaggedClusters = 0, topicFilled = 0;
  clusters.forEach((c) => {
    if (c.flagged) flaggedClusters++;
    if (c.topic && c.topic.trim()) topicFilled++;
    (c.questions || []).forEach((st) => {
      if (st === 'correct') correct++;
      else if (st === 'wrong') wrong++;
      else unmarked++;
    });
  });
  return { correct, wrong, unmarked, flaggedClusters, topicFilled, done: correct + wrong };
}

function loadCloudConfig() {
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      cloudConfig.url = parsed.url || DEFAULT_CLOUD_CONFIG.url || '';
      cloudConfig.secret = parsed.secret || DEFAULT_CLOUD_CONFIG.secret || '';
      cloudConfig.autoSync = parsed.autoSync !== false;
    }
  } catch (e) {}
}

function saveCloudConfig() {
  try {
    localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cloudConfig));
  } catch (e) {}
}

// Đảm bảo danh sách nguồn & đề luôn sạch: không trùng ID, không có tên undefined, không rớt đề
function ensureSourcesIntegrity() {
  if (!Array.isArray(db.deletedSourceIds)) db.deletedSourceIds = [];
  if (!Array.isArray(db.deletedTestIds)) db.deletedTestIds = [];
  db.deletedSourceIds = Array.from(new Set(db.deletedSourceIds.map(cleanString).filter(Boolean)));
  db.deletedTestIds = Array.from(new Set(db.deletedTestIds.map(cleanString).filter(Boolean)));

  const deletedSrcSet = new Set(db.deletedSourceIds);
  const deletedTestSet = new Set(db.deletedTestIds);

  // Lọc bỏ đề đã xóa & trùng ID
  const testMap = new Map();
  (Array.isArray(db.tests) ? db.tests : []).forEach((raw) => {
    const t = normalizeTestObj(raw, 'src_default');
    if (!t || deletedTestSet.has(t.id)) return;
    const prev = testMap.get(t.id);
    if (!prev || (t.updatedAt || 0) >= (prev.updatedAt || 0)) {
      testMap.set(t.id, t);
    }
  });
  db.tests = Array.from(testMap.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  // Chuẩn hóa và khử trùng nguồn đề
  let normalizedSources = deduplicateSources(db.sources, deletedSrcSet);

  // Đếm số đề đang trỏ về từng nguồn (cả theo ID lẫn theo tên để cứu dữ liệu cũ)
  const countBySourceId = new Map();
  db.tests.forEach((t) => {
    countBySourceId.set(t.sourceId, (countBySourceId.get(t.sourceId) || 0) + 1);
  });

  // Xử lý các nguồn bị thiếu tên (từng bị lỗi undefined):
  // - Nếu không có đề nào thuộc nguồn đó -> xóa sạch nguồn rác
  // - Nếu đang chứa đề -> đặt tên sạch "Nguồn đề #N" để giữ nguyên toàn bộ đề
  let unnamedCounter = 1;
  const cleanedSources = [];
  normalizedSources.forEach((src) => {
    const hasTests = (countBySourceId.get(src.id) || 0) > 0;
    if (src._needsNameRecovery) {
      if (!hasTests) return;
      src.name = `Nguồn chưa đặt tên ${unnamedCounter++}`;
      src._needsNameRecovery = false;
    }
    if (!cleanString(src.name)) {
      src.name = `Nguồn chưa đặt tên ${unnamedCounter++}`;
    }
    cleanedSources.push(src);
  });

  db.sources = stripSourceInternalFlags(cleanedSources);

  // Nếu còn đề nhưng chưa có nguồn nào -> tạo 1 nguồn mặc định để không bị mất đề
  if (db.sources.length === 0 && db.tests.length > 0) {
    const defaultSrc = { id: 'src_default', name: 'Nguồn mặc định', color: 'indigo', updatedAt: Date.now() };
    db.sources = [defaultSrc];
    db.deletedSourceIds = db.deletedSourceIds.filter((id) => id !== defaultSrc.id);
  }

  // Gán lại nguồn hợp lệ cho các đề có sourceId không tồn tại (hoặc bị sai tên)
  if (db.sources.length > 0) {
    const validIds = new Set(db.sources.map((s) => s.id));
    const idByLowerName = new Map(db.sources.map((s) => [s.name.toLowerCase(), s.id]));
    const fallbackId = db.sources[0].id;
    db.tests.forEach((t) => {
      if (!t.sourceId || !validIds.has(t.sourceId)) {
        const matchedByName = t.sourceId ? idByLowerName.get(t.sourceId.toLowerCase()) : null;
        t.sourceId = matchedByName || fallbackId;
      }
    });
  }

  // Kiểm tra bộ lọc đang chọn ở Dashboard
  if (uiState.dashFilterSource !== 'all' && !db.sources.some((s) => s.id === uiState.dashFilterSource)) {
    uiState.dashFilterSource = 'all';
  }

  if (db.activeTestId && !db.tests.some((t) => t.id === db.activeTestId)) {
    db.activeTestId = db.tests[0] ? db.tests[0].id : null;
  }
}

function loadDatabase() {
  try {
    const rawV3 = localStorage.getItem(DB_STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      if (parsed && typeof parsed === 'object') {
        db.deletedSourceIds = Array.isArray(parsed.deletedSourceIds) ? parsed.deletedSourceIds : [];
        db.deletedTestIds = Array.isArray(parsed.deletedTestIds) ? parsed.deletedTestIds : [];
        db.sources = Array.isArray(parsed.sources) ? parsed.sources : [];
        db.tests = Array.isArray(parsed.tests) ? parsed.tests : [];
        db.activeTestId = cleanString(parsed.activeTestId) || null;
        ensureSourcesIntegrity();
        persistLocal();
        return;
      }
    }

    // Chuyển đổi tự động từ bản v2 cũ nếu có trên trình duyệt
    const rawV2 = localStorage.getItem(LEGACY_DB_V2_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && Array.isArray(parsed.tests) && parsed.tests.length > 0) {
        db.sources = DEFAULT_SOURCES.map((s) => ({ ...s, updatedAt: Date.now() }));
        db.tests = parsed.tests.map((t) => normalizeTestObj(t, db.sources[0].id)).filter(Boolean);
        db.activeTestId = db.tests[0] ? db.tests[0].id : null;
        ensureSourcesIntegrity();
        persistLocal();
        return;
      }
    }

    const rawV1 = localStorage.getItem(LEGACY_DB_V1_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1);
      if (legacy && legacy.sections) {
        db.sources = DEFAULT_SOURCES.map((s) => ({ ...s, updatedAt: Date.now() }));
        const migrated = normalizeTestObj(legacy, db.sources[0].id);
        db.tests = migrated ? [migrated] : [];
        db.activeTestId = migrated ? migrated.id : null;
        ensureSourcesIntegrity();
        persistLocal();
        return;
      }
    }
  } catch (e) {}

  // Khởi tạo dữ liệu mẫu ban đầu gọn gàng (chỉ lần đầu tiên)
  db.sources = DEFAULT_SOURCES.map((s) => ({ ...s, updatedAt: Date.now() }));
  db.deletedSourceIds = [];
  db.deletedTestIds = [];
  const sample = createNewTestObj('Đề TSA 01', 'src_hocmai');
  db.tests = [sample];
  db.activeTestId = sample.id;
  ensureSourcesIntegrity();
  persistLocal();
}

function persistLocal() {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify({
      sources: stripSourceInternalFlags(db.sources),
      activeTestId: db.activeTestId,
      tests: db.tests,
      deletedSourceIds: db.deletedSourceIds,
      deletedTestIds: db.deletedTestIds,
    }));
  } catch (e) {}
}
