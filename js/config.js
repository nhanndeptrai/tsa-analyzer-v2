// =========================================================================
// CẤU HÌNH CLOUD MẶC ĐỊNH (TÙY CHỌN)
// Bạn có thể dán sẵn Web App URL (/exec) của Google Apps Script mới tại đây
// trước khi đẩy lên GitHub, hoặc nhập trực tiếp qua nút "Cloud" trên web.
// =========================================================================
const DEFAULT_CLOUD_CONFIG = {
  url: '',    // VD: 'https://script.google.com/macros/s/AKfycb.../exec'
  secret: '', // VD: 'TSA2026'
};

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

const MATH_ERROR_TYPES = [
  'Chưa chắc kiến thức',
  'Đọc hoặc chọn lọc sai dữ kiện (phân tích đề chưa chuẩn)',
  'Xây dựng mô hình chưa đúng',
  'Chọn phương pháp chưa phù hợp',
  'Suy luận thiếu chặt chẽ',
  'Sai tính toán hoặc thao tác',
  'Phân bố thời gian chưa hợp lí',
];

const SCIENCE_ERROR_TYPES = [
  'Đọc dữ liệu',
  'Kiến thức nền',
  'Hiểu nghiên cứu',
  'Tính toán',
  'Suy luận',
  'Đánh giá bằng chứng hoặc lựa chọn kết luận',
];

const MATH_TOPICS = [
  'Số học',
  'Oxy',
  'Hàm số',
  'Hình học không gian',
  'Thống kê',
  'Nguyên hàm - Tích phân',
  'Phương trình - Bất PT - Hệ PT - Hệ BPT',
  'Tổ hợp - Xác suất',
  'Lượng giác',
  'Mũ - Logarit',
  'Dãy số',
  'Giới hạn - Đạo hàm',
  'Oxyz',
];

const SOURCE_COLOR_THEMES = {
  indigo:  { dot: 'bg-indigo-500',  badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',   header: 'border-indigo-200 bg-indigo-50/40',  swatch: 'bg-indigo-500' },
  emerald: { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', header: 'border-emerald-200 bg-emerald-50/40', swatch: 'bg-emerald-500' },
  violet:  { dot: 'bg-violet-500',  badge: 'bg-violet-50 text-violet-700 border-violet-200',   header: 'border-violet-200 bg-violet-50/40',  swatch: 'bg-violet-500' },
  sky:     { dot: 'bg-sky-500',     badge: 'bg-sky-50 text-sky-700 border-sky-200',           header: 'border-sky-200 bg-sky-50/40',        swatch: 'bg-sky-500' },
  amber:   { dot: 'bg-amber-500',   badge: 'bg-amber-50 text-amber-700 border-amber-200',     header: 'border-amber-200 bg-amber-50/40',    swatch: 'bg-amber-500' },
  rose:    { dot: 'bg-rose-500',    badge: 'bg-rose-50 text-rose-700 border-rose-200',        header: 'border-rose-200 bg-rose-50/40',      swatch: 'bg-rose-500' },
  teal:    { dot: 'bg-teal-500',    badge: 'bg-teal-50 text-teal-700 border-teal-200',        header: 'border-teal-200 bg-teal-50/40',      swatch: 'bg-teal-500' },
  slate:   { dot: 'bg-slate-500',   badge: 'bg-slate-100 text-slate-700 border-slate-200',    header: 'border-slate-200 bg-slate-50/70',    swatch: 'bg-slate-500' },
};

const SOURCE_COLOR_KEYS = Object.keys(SOURCE_COLOR_THEMES);

const DEFAULT_SOURCES = [
  { id: 'src_hocmai', name: 'HOCMAI', color: 'sky' },
  { id: 'src_lab',    name: 'LAB',    color: 'emerald' },
  { id: 'src_aeck',   name: 'AECK',   color: 'violet' },
];

const DB_STORAGE_KEY = 'tsa_analyzer_db_v3';
const LEGACY_DB_V2_KEY = 'tsa_analyzer_db_v2';
const LEGACY_DB_V1_KEY = 'tsa_analyzer_state_v1';
const CLOUD_CONFIG_KEY = 'tsa_analyzer_cloud_cfg_v2';

// =========================================================================
// AI PROMPT (C2) — SUPPORTS BOTH MATH (40) & SCIENCE (40 OR 8 CLUSTERS)
// =========================================================================
const AI_PROMPT = `Hãy đọc hình ảnh bảng câu trả lời đề TSA của tôi (nhận diện màu sắc/ký hiệu từng câu từ 1 đến 40) và trả về DUY NHẤT một đoạn mã JSON theo đúng quy chuẩn sau để tôi dán vào web TSA Analyzer (không giải thích thêm ngoài khối JSON):

{
  "section": "toan",
  "items": [
    { "stt": 1, "status": "D" },
    { "stt": 2, "status": "S" },
    { "stt": 3, "status": "C" }
  ]
}

Quy ước bắt buộc:
- "section": "toan" (Phần Toán) hoặc "khoahoc" (Phần Khoa học — web sẽ tự động gom mỗi 5 câu vào 8 chùm I → VIII).
- "stt": số thứ tự câu từ 1 đến 40.
- "status": chỉ dùng 1 trong 3 giá trị: "D" (Đúng), "S" (Sai), hoặc "C" (Chưa làm).`;
