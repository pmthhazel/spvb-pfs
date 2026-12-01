import { auth, db, $, esc, toast, watchOnline, secondsLeft, newCode, uid8, LETTERS, DEFAULT_TIMER, defaultActivities, splitAnswers } from "./common.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc, getDoc, getDocs, setDoc, updateDoc, onSnapshot, collection, query, where,
  serverTimestamp, writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { loadScene } from "./scene-loader.js";

const params = new URLSearchParams(location.search);
const view = (id) => { for (const s of document.querySelectorAll("body > section")) s.classList.toggle("hidden", s.id !== id); };
const audienceUrl = (c) => new URL("index.html?s=" + c, location.href).href;
const sRef = (c) => doc(db, "sessions", c);
const keyRef = (c) => doc(db, "sessions", c, "private", "key");

let me = null;
watchOnline();

// ======================= ĐĂNG NHẬP =======================
onAuthStateChanged(auth, async (u) => {
  if (!u || u.isAnonymous) { view("v-login"); return; }
  const p = await getDoc(doc(db, "presenters", u.uid)).catch(() => null);
  if (!p?.exists()) {
    view("v-login");
    $("#err-login").innerHTML = `Tài khoản chưa được cấp quyền BTC.<br>Gửi mã này cho quản trị để thêm vào danh sách <code>presenters</code>:<br><code class="sel-all">${u.uid}</code>`;
    return;
  }
  me = u;
  params.get("s") ? openStage(params.get("s").toUpperCase()) : openDash();
});

$("#btn-login").onclick = async () => {
  $("#err-login").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("#in-email").value.trim(), $("#in-pass").value); }
  catch (e) { $("#err-login").textContent = "Sai email hoặc mật khẩu."; console.error(e); }
};
$("#in-pass").onkeydown = (e) => e.key === "Enter" && $("#btn-login").click();
$("#btn-logout").onclick = () => signOut(auth);

// ======================= QUẢN LÝ PHIÊN =======================
async function openDash() {
  history.replaceState(null, "", location.pathname);
  stopStage();
  view("v-dash");
  $("#dash-user").textContent = me.email;
  const list = $("#sess-list");
  list.innerHTML = `<div class="spinner"></div>`;
  const snap = await getDocs(collection(db, "sessions"));
  const rows = snap.docs.map(d => d.data()).sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  if (!rows.length) { list.innerHTML = `<p class="muted">Chưa có phiên nào. Bấm “+ Tạo phiên mới”.</p>`; return; }
  list.innerHTML = rows.map(s => `
    <div class="sess-row card">
      <div class="sess-info">
        <div class="sess-code">${esc(s.code)}</div>
        <div><b>${esc(s.title)}</b><div class="tiny muted">${s.activities?.length || 0} hoạt động · ${s.createdAt?.toDate ? s.createdAt.toDate().toLocaleString("vi-VN") : ""} · ${s.ended ? "Đã kết thúc" : `Đang ở câu ${(s.currentIndex || 0) + 1}`}</div></div>
      </div>
      <div class="row gap wrap">
        <button class="btn primary sm" data-act="present" data-c="${s.code}">▶ Trình chiếu</button>
        <button class="btn ghost sm" data-act="edit" data-c="${s.code}">✎ Soạn</button>
        <button class="btn ghost sm" data-act="link" data-c="${s.code}">🔗 Link Audience</button>
        <button class="btn ghost sm" data-act="csv" data-c="${s.code}">⬇ CSV</button>
        <button class="btn ghost sm" data-act="dup" data-c="${s.code}">⧉ Nhân bản</button>
        <button class="btn danger sm" data-act="reset" data-c="${s.code}">↺ Reset</button>
      </div>
    </div>`).join("");
  list.onclick = (e) => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const c = b.dataset.c;
    ({
      present: () => { history.pushState(null, "", "?s=" + c); openStage(c); },
      edit: () => openEditor(c),
      link: () => { navigator.clipboard?.writeText(audienceUrl(c)); toast("Đã copy: " + audienceUrl(c), 4000); },
      csv: () => exportCsv(c),
      dup: () => duplicateSession(c),
      reset: () => resetSession(c)
    })[b.dataset.act]?.();
  };
}

async function uniqueCode(wanted) {
  for (let i = 0; i < 20; i++) {
    const c = wanted && i === 0 ? wanted : newCode();
    if (!(await getDoc(sRef(c))).exists()) return c;
    if (wanted && i === 0) { toast(`Mã ${wanted} đã tồn tại, tạo mã khác.`); }
  }
  throw new Error("Không tạo được mã phiên");
}

async function createSession(title, acts, wantedCode) {
  const code = await uniqueCode(wantedCode);
  const { pub, answers } = splitAnswers(acts);
  await setDoc(keyRef(code), { answers }).catch(() => {}); // rules cho phép ghi private khi là BTC
  await setDoc(sRef(code), {
    code, title, ownerUid: me.uid, createdAt: serverTimestamp(),
    activities: pub, currentIndex: 0, currentActivityId: pub[0]?.id || "",
    voting: "idle", revealed: false, revealCorrect: null, revealActivityId: "",
    openedAt: null, durationSec: DEFAULT_TIMER, ended: false
  });
  return code;
}

$("#btn-new").onclick = async () => {
  const title = prompt("Tên phiên / chương trình:", "Workshop Perfect Store");
  if (!title) return;
  let wanted = (prompt("Mã phiên (4–10 chữ/số, để trống = tự sinh):", "") || "").trim().toUpperCase();
  if (wanted && !/^[A-Z0-9]{4,10}$/.test(wanted)) { toast("Mã không hợp lệ – sẽ tự sinh."); wanted = ""; }
  try { const c = await createSession(title.trim(), defaultActivities(), wanted); toast("Đã tạo phiên " + c); openDash(); }
  catch (e) { console.error(e); toast("Lỗi tạo phiên: " + e.message); }
};

async function loadFullActs(code) {
  const [s, k] = await Promise.all([getDoc(sRef(code)), getDoc(keyRef(code))]);
  const answers = k.exists() ? k.data().answers || {} : {};
  const acts = (s.data().activities || []).map(a => { const c = JSON.parse(JSON.stringify(a)); if (c.mc && c.id in answers) c.mc.correct = answers[c.id]; return c; });
  return { sess: s.data(), acts };
}

async function duplicateSession(code) {
  const { sess, acts } = await loadFullActs(code);
  acts.forEach(a => (a.id = uid8()));
  const c = await createSession(sess.title + " (bản sao)", acts);
  toast("Đã nhân bản → " + c); openDash();
}

async function deleteSub(code, sub) {
  const snap = await getDocs(collection(db, "sessions", code, sub));
  for (let i = 0; i < snap.docs.length; i += 450) {
    const b = writeBatch(db);
    snap.docs.slice(i, i + 450).forEach(d => b.delete(d.ref));
    await b.commit();
  }
  return snap.size;
}

async function resetSession(code) {
  const typed = prompt(`RESET sẽ XOÁ toàn bộ người tham gia & câu trả lời của phiên ${code} và đưa về câu 1.\nGõ lại mã phiên để xác nhận:`);
  if ((typed || "").trim().toUpperCase() !== code) { toast("Đã huỷ reset."); return; }
  try {
    const n = await deleteSub(code, "responses"); await deleteSub(code, "participants");
    const s = (await getDoc(sRef(code))).data();
    await updateDoc(sRef(code), { currentIndex: 0, currentActivityId: s.activities?.[0]?.id || "", voting: "idle", revealed: false, revealCorrect: null, revealActivityId: "", openedAt: null, ended: false });
    toast(`Đã reset (xoá ${n} câu trả lời).`); openDash();
  } catch (e) { console.error(e); toast("Lỗi reset: " + e.message); }
}

async function exportCsv(code) {
  const { sess, acts } = await loadFullActs(code);
  const snap = await getDocs(collection(db, "sessions", code, "responses"));
  const idx = Object.fromEntries(acts.map((a, i) => [a.id, i]));
  const rows = [["Phiên", "STT hoạt động", "Hoạt động", "Họ tên", "Lựa chọn", "Đúng/Sai", "Trả lời tự do", "Thời điểm nộp"]];
  snap.docs.map(d => d.data()).sort((a, b) => (idx[a.activityId] - idx[b.activityId]) || ((a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0))).forEach(r => {
    const a = acts[idx[r.activityId]];
    const opt = a?.mc && r.choice >= 0 ? `${LETTERS[r.choice]}. ${a.mc.options[r.choice] ?? ""}` : "";
    const ok = a?.mc && Number.isInteger(a.mc.correct) && r.choice >= 0 ? (r.choice === a.mc.correct ? "Đúng" : "Sai") : "";
    rows.push([code, a ? idx[r.activityId] + 1 : "?", a?.title || r.activityId, r.name, opt, ok, r.text, r.createdAt?.toDate ? r.createdAt.toDate().toLocaleString("vi-VN") : ""]);
  });
  const csv = "﻿" + rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `${code}_${(sess.title || "ket-qua").replace(/[^\p{L}\p{N}]+/gu, "-")}.csv`;
  a.click();
  toast(`Đã xuất ${snap.size} câu trả lời.`);
}

// ======================= TRÌNH SOẠN CÂU HỎI =======================
let edCode = "", edActs = [];
const TYPE_LABEL = { case3d: "Case study 3D", mc: "Trắc nghiệm", open: "Trả lời tự do" };

function blankAct(type) {
  const a = { id: uid8(), type, title: TYPE_LABEL[type], timerSec: DEFAULT_TIMER, mc: null, open: null, revealNote: "" };
  if (type !== "open") a.mc = { question: "", options: ["", ""], correct: 0 };
  if (type !== "mc") a.open = { question: "", chips: [] };
  if (type === "case3d") { a.sceneId = "pfs-thuha"; a.kpis = []; }
  return a;
}

async function openEditor(code) {
  edCode = code;
  const { sess, acts } = await loadFullActs(code);
  edActs = acts;
  $("#ed-title").textContent = `Soạn nội dung · ${code}`;
  $("#ed-sess-title").value = sess.title || "";
  view("v-editor"); renderEditor();
}

function renderEditor() {
  $("#ed-list").innerHTML = edActs.map((a, i) => `
    <div class="ed-card card" data-i="${i}">
      <div class="row between">
        <b>#${i + 1} · ${TYPE_LABEL[a.type]}</b>
        <div class="row gap"><button class="btn ghost sm" data-op="up">↑</button><button class="btn ghost sm" data-op="down">↓</button><button class="btn ghost sm" data-op="copy">⧉</button><button class="btn danger sm" data-op="del">🗑</button></div>
      </div>
      <div class="grid2">
        <div><label class="lbl">Tiêu đề</label><input class="input" data-f="title" value="${esc(a.title)}"></div>
        <div><label class="lbl">Thời gian trả lời (giây)</label><input class="input" type="number" min="10" max="600" data-f="timerSec" value="${a.timerSec || DEFAULT_TIMER}"></div>
      </div>
      ${a.type === "case3d" ? `<label class="lbl">Số liệu điểm bán (mỗi dòng: Nhãn | Giá trị)</label><textarea class="input" rows="3" data-f="kpis">${esc((a.kpis || []).map(k => `${k.l} | ${k.v}`).join("\n"))}</textarea>
        <label class="chk"><input type="checkbox" data-f="hasMc" ${a.mc ? "checked" : ""}> Có câu trắc nghiệm</label>
        <label class="chk"><input type="checkbox" data-f="hasOpen" ${a.open ? "checked" : ""}> Có câu trả lời tự do</label>` : ""}
      ${a.mc ? `<div class="ed-sub"><label class="lbl">Câu trắc nghiệm</label><input class="input" data-f="mcQ" value="${esc(a.mc.question)}">
        <label class="lbl">Đáp án (mỗi dòng 1 đáp án, tối đa 10)</label><textarea class="input" rows="4" data-f="mcOpts">${esc(a.mc.options.join("\n"))}</textarea>
        <label class="lbl">Đáp án đúng</label><select class="input" data-f="mcCorrect"><option value="-1">(Không chấm đúng/sai – khảo sát)</option>${a.mc.options.map((o, j) => `<option value="${j}" ${a.mc.correct === j ? "selected" : ""}>${LETTERS[j]}. ${esc(o)}</option>`).join("")}</select></div>` : ""}
      ${a.open ? `<div class="ed-sub"><label class="lbl">Câu trả lời tự do</label><input class="input" data-f="openQ" value="${esc(a.open.question)}">
        <label class="lbl">Chip gợi ý (mỗi dòng 1 chip, không bắt buộc)</label><textarea class="input" rows="2" data-f="chips">${esc((a.open.chips || []).join("\n"))}</textarea></div>` : ""}
      <label class="lbl">Ghi chú hiển thị khi công bố đáp án (không bắt buộc)</label><textarea class="input" rows="2" data-f="revealNote">${esc(a.revealNote || "")}</textarea>
    </div>`).join("") || `<p class="muted">Chưa có hoạt động.</p>`;
}

function collectEditor() {
  document.querySelectorAll(".ed-card").forEach(card => {
    const a = edActs[+card.dataset.i];
    const f = (k) => card.querySelector(`[data-f="${k}"]`);
    a.title = f("title").value.trim();
    a.timerSec = Math.min(600, Math.max(10, parseInt(f("timerSec").value) || DEFAULT_TIMER));
    a.revealNote = f("revealNote").value.trim();
    if (a.type === "case3d") {
      a.kpis = f("kpis").value.split("\n").map(l => l.split("|")).filter(p => p[0]?.trim()).map(([l, v]) => ({ l: l.trim(), v: (v || "").trim() }));
      if (f("hasMc").checked && !a.mc) a.mc = { question: "", options: ["", ""], correct: 0 };
      if (!f("hasMc").checked) a.mc = null;
      if (f("hasOpen").checked && !a.open) a.open = { question: "", chips: [] };
      if (!f("hasOpen").checked) a.open = null;
    }
    if (a.mc && f("mcQ")) {
      a.mc.question = f("mcQ").value.trim();
      a.mc.options = f("mcOpts").value.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 10);
      const c = parseInt(f("mcCorrect").value);
      a.mc.correct = c >= 0 && c < a.mc.options.length ? c : null;
    }
    if (a.open && f("openQ")) {
      a.open.question = f("openQ").value.trim();
      a.open.chips = f("chips").value.split("\n").map(s => s.trim()).filter(Boolean);
    }
  });
}

$("#ed-list").addEventListener("change", (e) => { if (e.target.matches('[data-f="hasMc"],[data-f="hasOpen"],[data-f="mcOpts"]')) { collectEditor(); renderEditor(); } });
$("#ed-list").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-op]"); if (!b) return;
  collectEditor();
  const i = +b.closest(".ed-card").dataset.i;
  const op = b.dataset.op;
  if (op === "up" && i > 0) [edActs[i - 1], edActs[i]] = [edActs[i], edActs[i - 1]];
  if (op === "down" && i < edActs.length - 1) [edActs[i + 1], edActs[i]] = [edActs[i], edActs[i + 1]];
  if (op === "copy") edActs.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(edActs[i])), id: uid8() });
  if (op === "del" && confirm(`Xoá hoạt động #${i + 1}?`)) edActs.splice(i, 1);
  renderEditor();
});
document.querySelectorAll("[data-add]").forEach(b => b.onclick = () => { collectEditor(); edActs.push(blankAct(b.dataset.add)); renderEditor(); scrollTo(0, document.body.scrollHeight); });
$("#ed-back").onclick = () => { if (confirm("Thoát trình soạn? Thay đổi chưa lưu sẽ mất.")) openDash(); };

$("#ed-save").onclick = async () => {
  collectEditor();
  const bad = edActs.findIndex(a => !a.title || (a.mc && (!a.mc.question || a.mc.options.length < 2)) || (a.open && !a.open.question) || (!a.mc && !a.open));
  if (bad >= 0) { toast(`Hoạt động #${bad + 1} còn thiếu tiêu đề / câu hỏi / đáp án (tối thiểu 2).`, 4000); return; }
  if (!edActs.length) { toast("Cần ít nhất 1 hoạt động."); return; }
  const { pub, answers } = splitAnswers(edActs);
  try {
    const s = (await getDoc(sRef(edCode))).data();
    const idx = Math.max(0, pub.findIndex(a => a.id === s.currentActivityId));
    await setDoc(keyRef(edCode), { answers });
    await updateDoc(sRef(edCode), { title: $("#ed-sess-title").value.trim() || s.title, activities: pub, currentIndex: idx, currentActivityId: pub[idx].id });
    toast("💾 Đã lưu nội dung");
  } catch (e) { console.error(e); toast("Lỗi lưu: " + e.message); }
};

$("#ed-export").onclick = () => {
  collectEditor();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ title: $("#ed-sess-title").value, activities: edActs }, null, 2)], { type: "application/json" }));
  a.download = `noi-dung_${edCode}.json`; a.click();
};
$("#ed-import").onclick = () => $("#ed-file").click();
$("#ed-file").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (!Array.isArray(j.activities)) throw new Error("File không đúng định dạng");
    if (!confirm(`Thay toàn bộ nội dung bằng ${j.activities.length} hoạt động từ file? (Chưa lưu cho tới khi bấm Lưu)`)) return;
    edActs = j.activities.map(a => ({ ...a, id: uid8() }));
    if (j.title) $("#ed-sess-title").value = j.title;
    renderEditor();
  } catch (err) { toast("Không đọc được file: " + err.message); }
  e.target.value = "";
};

// ======================= TRÌNH CHIẾU =======================
let code = "", sess = null, answerKey = {}, unsubs = [], tickH = null;
let peopleN = 0, resp = [], respFor = "", scene = null, hidden = new Set(), lastRenderKey = "", closing = false;

function stopStage() { unsubs.forEach(u => u()); unsubs = []; clearInterval(tickH); }

async function openStage(c) {
  stopStage();
  code = c; view("v-stage");
  hidden = new Set(JSON.parse(localStorage.getItem("hide_" + code) || "[]"));
  const url = audienceUrl(code);
  $("#join-url").textContent = url.replace(/^https?:\/\//, "");
  $("#qr-big-url").textContent = url.replace(/^https?:\/\//, "");
  $("#join-code").textContent = $("#qr-big-code").textContent = code;
  drawQr($("#qr-small"), url, 3); drawQr($("#qr-big"), url, 10);
  const k = await getDoc(keyRef(code)).catch(() => null);
  answerKey = k?.exists() ? k.data().answers || {} : {};
  unsubs.push(onSnapshot(sRef(code), (snap) => {
    if (!snap.exists()) { toast("Không tìm thấy phiên " + code); openDash(); return; }
    sess = snap.data({ serverTimestamps: "estimate" });
    if (respFor !== sess.currentActivityId) subscribeResponses(sess.currentActivityId);
    renderStage();
  }));
  unsubs.push(onSnapshot(collection(db, "sessions", code, "participants"), (s) => { peopleN = s.size; $("#st-people").textContent = peopleN; }));
  tickH = setInterval(tickStage, 250);
  armToolbar();
}

let unsubResp = null;
function subscribeResponses(aid) {
  if (unsubResp) unsubResp();
  respFor = aid; resp = [];
  unsubResp = onSnapshot(query(collection(db, "sessions", code, "responses"), where("activityId", "==", aid)), (s) => {
    resp = s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    $("#st-answers").textContent = resp.length;
    lastRenderKey = ""; renderStage();
  });
  unsubs.push(() => unsubResp && unsubResp());
}

function drawQr(el, text, cell) {
  if (!window.qrcode) { el.textContent = ""; return; }
  const q = window.qrcode(0, "M"); q.addData(text); q.make();
  el.innerHTML = q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
}

const curAct = () => sess?.activities?.[sess.currentIndex];
const isRevealed = () => sess.revealed && sess.revealActivityId === sess.currentActivityId;

let lastRev = null, lastSceneAct = "";
async function ensureHostScene(a) {
  const is3d = a?.type === "case3d";
  $("#h-scene").classList.toggle("hidden", !is3d);
  $("#v-stage").classList.toggle("with-scene", is3d);
  $("#tb-ba").classList.toggle("hidden", !is3d);
  if (!is3d) return;
  if (!scene) { scene = await loadScene(a.sceneId); scene.mount($("#h-scene"), { lite: false }); }
  // Đồng bộ Before/After theo trạng thái công bố (B vẫn đổi tay được)
  const rev = isRevealed();
  if (a.id !== lastSceneAct) { lastSceneAct = a.id; lastRev = null; }
  if (rev !== lastRev) { lastRev = rev; scene.setAfter(rev); setTimeout(() => scene.setCamera(rev ? "hotzone" : "corner"), 400); } // chờ khung 3D đổi kích thước xong
}

function renderStage() {
  if (!sess) return;
  const a = curAct();
  const total = sess.activities.length;
  const rev = isRevealed();
  const statusTxt = sess.ended ? "Đã kết thúc" : { idle: "Chưa mở", open: "Đang mở", closed: "Đã khoá" }[sess.voting] + (rev ? " · Đã công bố" : "");
  $("#tb-status").textContent = sess.ended ? "Kết thúc" : `Câu ${sess.currentIndex + 1}/${total} · ${statusTxt}`;
  $("#tb-next").textContent = sess.ended ? "■ Hết" : nextLabel();
  $("#tb-vote").textContent = sess.voting === "open" ? "⏸ Khoá" : "⏯ Mở";
  $("#tb-reveal").textContent = rev ? "🙈 Ẩn KQ" : "👁 Kết quả";
  $("#tb-prev").disabled = sess.currentIndex === 0 && !sess.ended;
  ensureHostScene(sess.ended ? null : a).catch(e => { console.error(e); toast("Không tải được 3D"); });

  const key = JSON.stringify([sess.ended, sess.currentIndex, sess.voting, rev, sess.revealCorrect, resp.length, [...hidden].length]);
  if (key === lastRenderKey) return;
  lastRenderKey = key;
  const main = $("#stage-main");
  if (sess.ended) { $("#v-stage").classList.remove("has-wall"); main.innerHTML = `<div class="stage-center"><div class="big-emoji">🎉</div><h1>Cảm ơn mọi người đã tham gia!</h1><p class="muted">${esc(sess.title)}</p></div>`; return; }
  if (!a) return;

  const counts = a.mc ? a.mc.options.map((_, i) => resp.filter(r => r.choice === i).length) : [];
  const mcN = counts.reduce((x, y) => x + y, 0) || 1;
  const correct = Number.isInteger(sess.revealCorrect) ? sess.revealCorrect : null;
  const kpi = a.kpis?.length ? `<div class="kpi-grid">${a.kpis.map(k => `<div class="kpi"><span>${esc(k.l)}</span><b>${esc(k.v)}</b></div>`).join("")}</div>` : "";
  const mcHtml = a.mc ? `<h2 class="stage-q">${esc(a.mc.question)}</h2><div class="stage-opts">${a.mc.options.map((o, i) => {
    const pct = Math.round(counts[i] * 100 / mcN);
    return `<div class="stage-opt ${rev && correct === i ? "correct" : ""} ${rev && correct != null && correct !== i ? "dim" : ""}">
      ${rev ? `<div class="bar" style="width:${pct}%"></div>` : ""}
      <span class="opt-letter">${LETTERS[i]}</span><span class="opt-txt">${esc(o)}</span>${rev ? `<span class="opt-num">${counts[i]} · ${pct}%</span>` : ""}${rev && correct === i ? '<span class="tick">✓</span>' : ""}</div>`;
  }).join("")}</div>` : "";
  const texts = resp.filter(r => r.text && !hidden.has(r.id)).sort((x, y) => (y.createdAt?.toMillis?.() || 0) - (x.createdAt?.toMillis?.() || 0));
  const openHtml = a.open ? `<h3 class="stage-q2">${esc(a.open.question)}</h3>${rev
    ? `<div class="wall">${texts.slice(0, 60).map(r => `<div class="wall-card"><p>${esc(r.text)}</p><small>${esc(r.name)}</small><button class="hide-btn" data-id="${r.id}" title="Ẩn ý kiến này">✕</button></div>`).join("") || '<p class="muted">Chưa có ý kiến.</p>'}</div>`
    : `<p class="muted">${resp.filter(r => r.text).length} ý kiến đã gửi – sẽ hiển thị khi công bố kết quả.</p>`}` : "";
  const note = rev && a.revealNote ? `<div class="action-card">${esc(a.revealNote)}</div>` : "";
  const waiting = sess.voting === "idle" ? `<div class="hint-line">Bấm <kbd>→</kbd> để mở trả lời · ${a.timerSec || DEFAULT_TIMER}s</div>` : "";

  const nText = resp.filter(r => r.text).length;
  $("#v-stage").classList.toggle("has-wall", a.type === "case3d" && !!a.open && rev);
  const openMini = a.open && !rev ? `<div class="open-mini">✍️ <b>${nText}</b> ý kiến cho câu “${esc(a.open.question)}” – hiển thị khi công bố</div>` : "";
  main.innerHTML = a.type === "case3d"
    ? `<div class="stage-side glass"><div class="tiny muted">${esc(sess.title)} · Câu ${sess.currentIndex + 1}</div><h1 class="stage-title">${esc(a.title)}</h1>${kpi}${mcHtml}${openMini}${note}${waiting}</div>${a.open && rev ? `<div class="stage-right glass">${openHtml}</div>` : ""}`
    : `<div class="stage-card"><div class="tiny muted">${esc(sess.title)} · Câu ${sess.currentIndex + 1}</div><h1 class="stage-title">${esc(a.title)}</h1>${mcHtml}${note}${openHtml}${waiting}</div>`;
  main.querySelectorAll(".hide-btn").forEach(b => b.onclick = () => { hidden.add(b.dataset.id); localStorage.setItem("hide_" + code, JSON.stringify([...hidden])); lastRenderKey = ""; renderStage(); });
}

function nextLabel() {
  if (sess.voting === "idle") return "▶ Mở trả lời";
  if (sess.voting === "open") return "■ Khoá";
  if (!isRevealed()) return "👁 Công bố";
  return sess.currentIndex >= sess.activities.length - 1 ? "🏁 Kết thúc" : "▶ Câu tiếp";
}

// --------- Hành động điều khiển (ghi lên server → mọi Audience tự đồng bộ) ---------
const upd = (d) => updateDoc(sRef(code), d).catch(e => { console.error(e); toast("Lỗi: " + e.message); });
function openVoting() { const a = curAct(); closing = false; return upd({ voting: "open", openedAt: serverTimestamp(), durationSec: a.timerSec || DEFAULT_TIMER }); }
function closeVoting() { return upd({ voting: "closed" }); }
function reveal(on) {
  const a = curAct();
  return upd(on ? { revealed: true, revealActivityId: a.id, revealCorrect: Number.isInteger(answerKey[a.id]) ? answerKey[a.id] : null }
                : { revealed: false, revealCorrect: null, revealActivityId: "" });
}
function goTo(i) {
  if (i < 0) return;
  if (i >= sess.activities.length) return upd({ ended: true, voting: "closed" });
  hidden.clear(); localStorage.removeItem("hide_" + code);
  return upd({ ended: false, currentIndex: i, currentActivityId: sess.activities[i].id, voting: "idle", revealed: false, revealCorrect: null, revealActivityId: "", openedAt: null });
}
async function next() {
  if (!sess || sess.ended) return;
  if (sess.voting === "idle") return openVoting();
  if (sess.voting === "open") return closeVoting();
  if (!isRevealed()) return reveal(true);
  return goTo(sess.currentIndex + 1);
}
function prev() { if (!sess) return; if (sess.ended) return upd({ ended: false }); goTo(sess.currentIndex - 1); }

function tickStage() {
  if (!sess) return;
  const el = $("#st-timer");
  if (sess.voting !== "open" || sess.ended) { el.classList.add("hidden"); return; }
  const left = secondsLeft(sess);
  el.classList.remove("hidden"); el.textContent = left; el.classList.toggle("warn", left <= 10);
  if (left === 0 && !closing && sess.openedAt) { closing = true; closeVoting(); } // hết giờ → tự khoá
}

// --------- Thanh công cụ nổi + phím tắt ---------
function armToolbar() {
  const tb = $("#toolbar"); let h;
  const showTb = () => { tb.classList.add("show"); document.body.style.cursor = ""; clearTimeout(h); h = setTimeout(() => { if (!tb.matches(":hover")) { tb.classList.remove("show"); document.body.style.cursor = "none"; } }, 3000); };
  document.onmousemove = showTb; showTb();
  $("#tb-next").onclick = next; $("#tb-prev").onclick = prev;
  $("#tb-vote").onclick = () => sess.voting === "open" ? closeVoting() : openVoting();
  $("#tb-reveal").onclick = () => reveal(!isRevealed());
  $("#tb-ba").onclick = () => scene && scene.setAfter(!scene.isAfter());
  $("#tb-qr").onclick = () => $("#qr-full").classList.toggle("hidden");
  $("#join-box").onclick = () => $("#qr-full").classList.remove("hidden");
  $("#qr-full").onclick = () => $("#qr-full").classList.add("hidden");
  $("#tb-fs").onclick = toggleFs;
  $("#tb-panels").onclick = togglePanels;
  $("#tb-settings").onclick = () => { document.body.style.cursor = ""; if (document.fullscreenElement) document.exitFullscreen(); openDash(); };
}
function togglePanels() { const on = $("#v-stage").classList.toggle("panels-off"); $("#tb-panels").textContent = on ? "▣ Hiện bảng" : "▣ Ẩn bảng"; }
function toggleFs() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }

document.addEventListener("keydown", (e) => {
  if ($("#v-stage").classList.contains("hidden") || e.target.matches("input,textarea,select")) return;
  const k = e.key.toLowerCase();
  if (k === "arrowright" || k === "n" || k === " " || k === "pagedown") { e.preventDefault(); next(); }
  else if (k === "arrowleft" || k === "pageup") { e.preventDefault(); prev(); }
  else if (k === "o") sess.voting === "open" ? closeVoting() : openVoting();
  else if (k === "r") $("#tb-reveal").click();
  else if (k === "b") $("#tb-ba").click();
  else if (k === "q") $("#qr-full").classList.toggle("hidden");
  else if (k === "escape") $("#qr-full").classList.add("hidden");
  else if (k === "f") toggleFs();
  else if (k === "h") togglePanels();
  else if (/^[1-4]$/.test(k) && scene) scene.setCamera(scene.presets[+k - 1]);
});

addEventListener("popstate", () => { const s = new URLSearchParams(location.search).get("s"); me && (s ? openStage(s) : openDash()); });
