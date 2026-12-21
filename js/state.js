let db = {
  sources: DEFAULT_SOURCES.map((s) => ({ ...s, updatedAt: Date.now() })),
  activeTestId: null,
  tests: [],
  deletedSourceIds: [],
  deletedTestIds: [],
};

let cloudConfig = {
  url: DEFAULT_CLOUD_CONFIG.url || '',
  secret: DEFAULT_CLOUD_CONFIG.secret || '',
  autoSync: true,
};

let uiState = {
  view: 'dashboard',           // 'dashboard' | 'workspace'
  dashSubView: 'grid',         // 'grid' | 'progress'
  dashFilterSource: 'all',
  dashSearch: '',
  activeTab: 'toan',           // 'toan' | 'khoahoc' | 'tongquan'
  activeSection: 'toan',       // 'toan' | 'khoahoc'
  selectedMathIdx: 0,          // 0..39
  selectedSciIdx: 0,           // 0..7
  filterStatus: null,
  quickCycle: false,
  editingTestId: null,
  editingSourceId: null,
  deletingSourceId: null,
  selectedSourceColor: 'indigo',
};

let chartInstances = {
  dashProgress: null,
  dashGlobalMathErr: null,
  dashGlobalSciErr: null,
  progressAll: null,
  errorToan: null,
  topicToan: null,
  errorKhoaHoc: null,
  topicKhoaHoc: null,
};
