import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const DEFAULT_TIMER = 40;

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const uid8 = () => Math.random().toString(36).slice(2, 10);
export const LETTERS = "ABCDEFGHIJ";

export function newCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = ""; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}

export function toast(msg, ms = 2600) {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), ms);
}

export function watchOnline() {
  const b = document.createElement("div");
  b.className = "offline-bar"; b.textContent = "Mất kết nối – đang tự kết nối lại…";
  document.body.appendChild(b);
  const upd = () => b.classList.toggle("show", !navigator.onLine);
  addEventListener("online", upd); addEventListener("offline", upd); upd();
}

export const isLiteDevice = () => matchMedia("(max-width: 900px), (pointer: coarse)").matches;

/** Thời gian còn lại (giây) của câu đang mở */
export function secondsLeft(s) {
  if (s.voting !== "open" || !s.openedAt) return 0;
  const end = s.openedAt.toMillis() + (s.durationSec || DEFAULT_TIMER) * 1000;
  return Math.max(0, Math.ceil((end - Date.now()) / 1000));
}

// ---------- Mẫu nội dung mặc định (BTC sửa được trong trình soạn) ----------
// Lưu ý: "correct" chỉ nằm ở bản nháp của BTC; khi lưu sẽ bị tách sang vùng private, không gửi xuống Audience.
export function defaultActivities() {
  return [
    {
      id: uid8(), type: "case3d", sceneId: "pfs-thuha", timerSec: DEFAULT_TIMER,
      title: "Case Study: Identify Perfect Store Opportunities – Tạp Hóa Thu Hà",
      // Firestore không hỗ trợ mảng lồng mảng → dùng {l: nhãn, v: giá trị}
      kpis: [["Kế hoạch VT", "5"], ["VT trong lịch", "1"], ["Tổng ĐH", "2"], ["Tổng SKU", "20"], ["Vol SOG", "82"], ["Vol Bán", "50"], ["Vol HeroSKU", "-"], ["HeroSKU/TN", "15 / 21"]].map(([l, v]) => ({ l, v })),
      mc: { question: 'Cửa hàng "Tạp Hóa Thu Hà" hiện tại đã đạt chuẩn PFS Hitlist chưa?', options: ["YES – Đạt PFS", "NO – Chưa đạt"], correct: 1 },
      open: { question: "Nhận xét hiện trạng & đề xuất action triển khai", chips: ["Thiếu VC / Kệ CVS tại Hot-zone.", "Vol SOG 82 & HeroSKU 15/21 tiềm năng cao.", "Lắp đặt Tủ lạnh VC + Kệ CVS chuẩn Purity & Full Charge trong phạm vi 3m."] },
      revealNote: "NO – Not a PFS Hitlist: điểm bán chưa có tủ VC / kệ CVS. ACTION: lắp Tủ VC + Kệ CVS tại Hot-zone ≤ 3m để đạt PFS Hitlist (≥36 facings, ≥3 shelves, ≥8 SS wide)."
    },
    {
      id: uid8(), type: "mc", timerSec: DEFAULT_TIMER,
      title: "Câu hỏi nhanh (mẫu – BTC sửa lại)",
      mc: { question: "Thiết bị VC / CVS cần đặt trong phạm vi Hot-zone tối đa bao nhiêu mét?", options: ["1 m", "3 m", "5 m", "10 m"], correct: 1 },
      open: null, revealNote: ""
    },
    {
      id: uid8(), type: "open", timerSec: DEFAULT_TIMER,
      title: "Chia sẻ (mẫu – BTC sửa lại)", mc: null,
      open: { question: "Điều bạn tâm đắc nhất sau phần case study hôm nay?", chips: [] },
      revealNote: ""
    }
  ];
}

/** Tách đáp án ra khỏi activities trước khi lưu lên session (công khai) */
export function splitAnswers(acts) {
  const answers = {};
  const pub = acts.map(a => {
    const c = JSON.parse(JSON.stringify(a));
    if (c.mc) { if (Number.isInteger(c.mc.correct)) answers[c.id] = c.mc.correct; delete c.mc.correct; }
    return c;
  });
  return { pub, answers };
}
