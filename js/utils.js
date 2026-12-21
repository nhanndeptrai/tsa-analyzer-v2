function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function isInvalidText(val) {
  if (val === undefined || val === null) return true;
  const s = String(val).trim();
  if (!s) return true;
  const low = s.toLowerCase();
  return low === 'undefined' || low === 'null' || low === 'nan';
}

function cleanString(val) {
  if (isInvalidText(val)) return '';
  return String(val).trim();
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  toast.classList.remove('hidden');
  toast.classList.add('flex');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.add('hidden');
    toast.classList.remove('flex');
  }, 2600);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatShortDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

function getStatusLabel(status) {
  if (status === 'correct') return 'Đúng';
  if (status === 'wrong') return 'Sai';
  return 'Chưa làm';
}

function nextStatus(status) {
  if (status === 'unmarked') return 'correct';
  if (status === 'correct') return 'wrong';
  return 'unmarked';
}

function parseStatusToken(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (['D', 'Đ', 'CORRECT', 'ĐÚNG', 'DUNG', '1', 'TRUE'].includes(s)) return 'correct';
  if (['S', 'WRONG', 'SAI', '0', 'FALSE'].includes(s)) return 'wrong';
  if (['C', 'UNMARKED', 'CHƯA LÀM', 'CHUA LAM', ''].includes(s)) return 'unmarked';
  return null;
}
