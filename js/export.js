// =========================================================================
// EXCEL EXPORT & TABLE PREVIEW
// =========================================================================
function buildMathSheet(test) {
  const list = test.sections.toan;
  const rows = list.map((q) => ({
    STT: q.stt,
    'Sai/Đúng': getStatusLabel(q.status),
    'Mức độ': q.level || '',
    'Chủ đề': q.topic || '',
    'Phân loại': q.error || '',
    'Ghi chú': q.note || '',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);

  const stats = getMathStats(test);
  const acc = stats.done > 0 ? Math.round((stats.correct / stats.done) * 100) + '%' : '0%';
  const summaryAoa = [
    ['Tổng hợp kết quả Toán', 'Số lượng'],
    ['Đúng', stats.correct],
    ['Sai', stats.wrong],
    ['Chưa làm', stats.unmarked],
    ['Tỷ lệ đúng', acc],
    [],
    ['Thống kê 7 nhóm lỗi sai', 'Số câu'],
    ...MATH_ERROR_TYPES.map((err) => [err, list.filter((q) => q.error === err).length]),
  ];
  XLSX.utils.sheet_add_aoa(ws, summaryAoa, { origin: 'H1' });
  ws['!cols'] = [
    { wch: 6 }, { wch: 12 }, { wch: 10 }, { wch: 26 }, { wch: 46 }, { wch: 36 }, { wch: 4 }, { wch: 48 }, { wch: 12 },
  ];
  return ws;
}

function buildScienceSheet(test) {
  const clusters = test.sections.khoahoc;
  const rows = clusters.map((c) => {
    const cCorrect = c.questions.filter((s) => s === 'correct').length;
    const cWrong = c.questions.filter((s) => s === 'wrong').length;
    return {
      'Chùm': c.roman,
      'Môn': c.subject || '',
      'Chủ đề': c.topic || '',
      'Câu 1': getStatusLabel(c.questions[0]),
      'Câu 2': getStatusLabel(c.questions[1]),
      'Câu 3': getStatusLabel(c.questions[2]),
      'Câu 4': getStatusLabel(c.questions[3]),
      'Câu 5': getStatusLabel(c.questions[4]),
      'Đúng (/5)': cCorrect,
      'Sai (/5)': cWrong,
      'Lỗi sai': (c.errors || []).join('; '),
      'Ghi chú': c.note || '',
    };
  });
  const ws = XLSX.utils.json_to_sheet(rows);

  const stats = getScienceStats(test);
  const acc = stats.done > 0 ? Math.round((stats.correct / stats.done) * 100) + '%' : '0%';
  const summaryAoa = [
    ['Tổng hợp Khoa học (40 câu)', 'Số lượng'],
    ['Đúng', stats.correct],
    ['Sai', stats.wrong],
    ['Chưa làm', stats.unmarked],
    ['Tỷ lệ đúng', acc],
    [],
    ['Thống kê 6 nhóm lỗi sai', 'Số chùm'],
    ...SCIENCE_ERROR_TYPES.map((err) => [err, clusters.filter((c) => (c.errors || []).includes(err)).length]),
  ];
  XLSX.utils.sheet_add_aoa(ws, summaryAoa, { origin: 'A12' });
  ws['!cols'] = [
    { wch: 10 }, { wch: 10 }, { wch: 28 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 },
    { wch: 11 }, { wch: 10 }, { wch: 42 }, { wch: 36 },
  ];
  return ws;
}

function exportExcel() {
  const activeTest = getActiveTest();
  if (!activeTest) return;
  const src = getSourceById(activeTest.sourceId);
  const safeName = `${src.name}_${activeTest.testName || 'De_TSA'}`.replace(/[\\/:*?"<>|]/g, '_').trim();
  if (typeof XLSX !== 'undefined') {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, buildMathSheet(activeTest), 'Toán');
    XLSX.utils.book_append_sheet(wb, buildScienceSheet(activeTest), 'Khoa học');
    XLSX.writeFile(wb, `${safeName}_PhanTich_TSA.xlsx`);
    showToast('Đã xuất file Excel (2 sheet: Toán & Khoa học) thành công!');
  } else {
    showToast('Không tải được thư viện xuất Excel. Vui lòng kiểm tra kết nối mạng.');
  }
}
