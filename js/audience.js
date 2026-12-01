import { auth, db, $, esc, toast, watchOnline, isLiteDevice, secondsLeft, LETTERS } from "./common.js";
import { signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { loadScene, renderCamBar } from "./scene-loader.js";

const show = (id) => {
  for (const s of document.querySelectorAll("body > section")) s.classList.toggle("hidden", s.id !== id);
};
const msg = (html) => { $("#msg-body").innerHTML = html; show("scr-msg"); };

let code = (new URLSearchParams(location.search).get("s") || "").trim().toUpperCase();
let user = null, myName = "", sess = null, unsub = null;
const answers = {};        // activityId -> {choice, text} | null (đã kiểm tra, chưa trả lời)
let viewKey = "", scene = null, revealCamDoneFor = "", draft = { choice: -1, text: "" };

watchOnline();

// ---------- Đăng nhập ẩn danh (giữ phiên khi tải lại trang → không tạo tài khoản mới) ----------
onAuthStateChanged(auth, async (u) => {
  if (!u) {
    try { await signInAnonymously(auth); }
    catch (e) {
      console.error(e);
      msg(`<h2>Không kết nối được</h2><p class="muted">${e.code === "auth/too-many-requests"
        ? "Hệ thống đang quá tải lượt đăng nhập từ mạng này. Vui lòng thử lại sau ít phút hoặc chuyển sang 4G."
        : "Vui lòng kiểm tra mạng và tải lại trang."}</p><button class="btn primary" onclick="location.reload()">Tải lại</button>`);
    }
    return;
  }
  user = u;
  code ? enterSession() : show("scr-code");
});

$("#btn-code").onclick = () => {
  const c = $("#in-code").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,10}$/.test(c)) { $("#err-code").textContent = "Mã phiên gồm 4–10 chữ/số."; return; }
  code = c; history.replaceState(null, "", "?s=" + c); enterSession();
};
$("#in-code").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) $("#btn-code").click();
});

async function enterSession() {
  try {
    const s = await getDoc(doc(db, "sessions", code));
    if (!s.exists()) { show("scr-code"); $("#err-code").textContent = `Không tìm thấy phiên "${code}".`; return; }
    $("#name-title").textContent = s.data().title || "Chào mừng!";
    const p = await getDoc(doc(db, "sessions", code, "participants", user.uid));
    if (p.exists()) { myName = p.data().name; startMain(); }
    else { show("scr-name"); $("#in-name").value = localStorage.getItem("pfs_name") || ""; $("#in-name").focus(); }
  } catch (e) { console.error(e); msg(`<h2>Lỗi kết nối</h2><p class="muted">${esc(e.message)}</p>`); }
}

$("#btn-name").onclick = async () => {
  const n = $("#in-name").value.trim().replace(/\s+/g, " ");
  if (n.length < 2) { $("#err-name").textContent = "Vui lòng nhập tên (tối thiểu 2 ký tự)."; return; }
  $("#btn-name").disabled = true;
  try {
    await setDoc(doc(db, "sessions", code, "participants", user.uid), { name: n.slice(0, 40), joinedAt: serverTimestamp() });
    myName = n; localStorage.setItem("pfs_name", n); startMain();
  } catch (e) { console.error(e); $("#err-name").textContent = "Không lưu được, thử lại."; }
  $("#btn-name").disabled = false;
};
$("#in-name").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) $("#btn-name").click();
});

// ---------- Đồng bộ realtime với BTC ----------
function startMain() {
  show("scr-main");
  $("#hd-sess").textContent = `Phiên ${code} · ${myName}`;
  if (unsub) unsub();
  unsub = onSnapshot(doc(db, "sessions", code), (snap) => {
    if (!snap.exists()) return msg("<h2>Phiên đã bị xoá</h2>");
    sess = snap.data({ serverTimestamps: "estimate" });
    render();
  }, (e) => { console.error(e); toast("Mất đồng bộ, đang thử lại…"); });
  setInterval(tick, 250);
}

const act = () => sess?.activities?.[sess.currentIndex];

async function ensureAnswerLoaded(a) {
  if (a.id in answers) return;
  answers[a.id] = undefined; // đang tải
  try {
    const r = await getDoc(doc(db, "sessions", code, "responses", `${a.id}_${user.uid}`));
    answers[a.id] = r.exists() ? r.data() : null;
  } catch { answers[a.id] = null; }
  viewKey = ""; render();
}

async function ensureScene(a) {
  const wrap = $("#scene-wrap");
  const is3d = a?.type === "case3d";
  wrap.classList.toggle("hidden", !is3d);
  document.body.classList.toggle("has-scene", is3d);
  if (!is3d) return;
  if (!scene) {
    scene = await loadScene(a.sceneId);
    scene.mount($("#scene"), { lite: isLiteDevice() });
    renderCamBar($("#cam-bar"), scene);
  }
  const revealed = sess.revealed && sess.revealActivityId === a.id;
  scene.setAfter(revealed);
  if (revealed && revealCamDoneFor !== a.id) { revealCamDoneFor = a.id; scene.setCamera("hotzone"); }
  if (!revealed) revealCamDoneFor = "";
}

function render() {
  if (!sess) return;
  if (sess.ended) {
    viewKey = "ended"; $("#scene-wrap").classList.add("hidden"); document.body.classList.remove("has-scene");
    $("#hd-title").textContent = sess.title || "";
    $("#aud-body").innerHTML = `<div class="state-box"><div class="big-emoji">🎉</div><h2>Cảm ơn bạn đã tham gia!</h2><p class="muted">Phiên đã kết thúc.</p></div>`;
    $("#hd-timer").classList.add("hidden");
    return;
  }
  const a = act();
  if (!a) return;
  if (a.id !== draft.aid) draft = { aid: a.id, choice: -1, text: "" };
  ensureScene(a).catch(e => { console.error(e); toast("Không tải được cảnh 3D"); });
  if (!(a.id in answers)) ensureAnswerLoaded(a);
  const mine = answers[a.id];
  const revealed = sess.revealed && sess.revealActivityId === a.id;
  const key = [a.id, sess.voting, revealed, mine === undefined ? "?" : mine ? "y" : "n", sess.revealCorrect].join("|");
  $("#hd-title").textContent = a.title || "";
  if (key === viewKey) return;
  viewKey = key;

  const body = $("#aud-body");
  const kpi = a.kpis?.length ? `<div class="kpi-grid">${a.kpis.map(k => `<div class="kpi"><span>${esc(k.l)}</span><b>${esc(k.v)}</b></div>`).join("")}</div>` : "";

  if (revealed) { body.innerHTML = kpi + revealHtml(a, mine); return; }
  if (mine === undefined) { body.innerHTML = `<div class="state-box"><div class="spinner"></div></div>`; return; }
  if (mine) { body.innerHTML = kpi + submittedHtml(a, mine, sess.voting === "open" ? "Chờ BTC công bố đáp án…" : "Đã khoá trả lời. Chờ BTC công bố…"); return; }
  if (sess.voting === "idle") {
    body.innerHTML = kpi + `<div class="state-box"><div class="pulse-dot"></div><h3>Chờ BTC mở câu hỏi</h3><p class="muted">${a.type === "case3d" ? "Trong lúc chờ, hãy xoay và quan sát cửa hàng 3D phía trên." : "Câu hỏi sẽ tự hiện ra khi BTC bắt đầu."}</p></div>`;
    return;
  }
  if (sess.voting === "closed") {
    body.innerHTML = kpi + `<div class="state-box"><div class="big-emoji">⏱️</div><h3>Đã hết thời gian trả lời</h3><p class="muted">Bạn chưa gửi câu trả lời cho câu này. Chờ BTC công bố đáp án.</p></div>`;
    return;
  }
  body.innerHTML = kpi + formHtml(a);
  bindForm(a);
}

function formHtml(a) {
  let h = "";
  if (a.mc) h += `<div class="q-block"><label class="q-label">${esc(a.mc.question)}</label>
    <div class="opt-list">${a.mc.options.map((o, i) => `<button type="button" class="opt ${draft.choice === i ? "sel" : ""}" data-i="${i}"><span class="opt-letter">${LETTERS[i]}</span>${esc(o)}</button>`).join("")}</div></div>`;
  if (a.open) h += `<div class="q-block"><label class="q-label">${esc(a.open.question)}${a.mc ? ' <span class="muted tiny">(không bắt buộc)</span>' : ""}</label>
    <textarea id="in-text" class="input" rows="3" maxlength="500" placeholder="Nhập câu trả lời…">${esc(draft.text)}</textarea>
    ${a.open.chips?.length ? `<div class="chips">${a.open.chips.map(c => `<button type="button" class="chip" data-t="${esc(c)}">+ ${esc(c)}</button>`).join("")}</div>` : ""}</div>`;
  h += `<p id="err-sub" class="err"></p><button id="btn-sub" class="btn primary block">Gửi câu trả lời</button>
    <p class="tiny muted center">Mỗi người chỉ gửi được 1 lần.</p>`;
  return h;
}

function bindForm(a) {
  for (const b of document.querySelectorAll(".opt")) b.onclick = () => {
    draft.choice = +b.dataset.i;
    document.querySelectorAll(".opt").forEach(x => x.classList.toggle("sel", x === b));
  };
  const ta = $("#in-text");
  if (ta) ta.oninput = () => (draft.text = ta.value);
  for (const c of document.querySelectorAll(".chip")) c.onclick = () => {
    draft.text = (draft.text.trim() ? draft.text.trim() + " " : "") + c.dataset.t;
    ta.value = draft.text.slice(0, 500);
  };
  $("#btn-sub").onclick = () => submit(a);
}

async function submit(a) {
  const err = $("#err-sub");
  const text = (draft.text || "").trim().slice(0, 500);
  if (a.mc && draft.choice < 0) { err.textContent = "Vui lòng chọn một đáp án."; return; }
  if (!a.mc && a.open && !text) { err.textContent = "Vui lòng nhập câu trả lời."; return; }
  const btn = $("#btn-sub"); btn.disabled = true; btn.textContent = "Đang gửi…";
  const data = { uid: user.uid, activityId: a.id, name: myName.slice(0, 40), choice: a.mc ? draft.choice : -1, text, createdAt: serverTimestamp() };
  try {
    await setDoc(doc(db, "sessions", code, "responses", `${a.id}_${user.uid}`), data); // chỉ resolve khi server đã lưu
    answers[a.id] = data; viewKey = ""; render();
    toast("✅ Đã ghi nhận câu trả lời");
  } catch (e) {
    console.error(e);
    // permission-denied: hết giờ / đã khoá / đã trả lời trước đó (luật server chặn)
    const r = await getDoc(doc(db, "sessions", code, "responses", `${a.id}_${user.uid}`)).catch(() => null);
    if (r?.exists()) { answers[a.id] = r.data(); viewKey = ""; render(); return; }
    err.textContent = e.code === "permission-denied" ? "Không gửi được: đã hết thời gian trả lời." : "Lỗi mạng, vui lòng bấm gửi lại.";
    btn.disabled = false; btn.textContent = "Gửi câu trả lời";
  }
}

function myAnswerHtml(a, mine, correct) {
  let h = "";
  if (a.mc && mine.choice >= 0) {
    const ok = correct == null ? null : mine.choice === correct;
    h += `<div class="my-ans ${ok === true ? "ok" : ok === false ? "bad" : ""}"><span class="tiny">Bạn chọn</span><b>${LETTERS[mine.choice]}. ${esc(a.mc.options[mine.choice])}</b>${ok === true ? "<em>✓ Chính xác</em>" : ok === false ? "<em>✗ Chưa chính xác</em>" : ""}</div>`;
  }
  if (mine.text) h += `<div class="my-text">📝 ${esc(mine.text)}</div>`;
  return h;
}

function submittedHtml(a, mine, note) {
  const t = mine.createdAt?.toDate ? mine.createdAt.toDate() : new Date();
  return `<div class="state-box ok-box"><div class="big-emoji">✅</div><h3>Đã ghi nhận lúc ${t.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</h3><p class="muted">${note}</p></div>` + myAnswerHtml(a, mine, null);
}

function revealHtml(a, mine) {
  const correct = Number.isInteger(sess.revealCorrect) ? sess.revealCorrect : null;
  let h = "";
  if (a.mc && correct != null) h += `<div class="result-card"><div class="tiny">ĐÁP ÁN ĐÚNG</div><div class="result-main">${LETTERS[correct]}. ${esc(a.mc.options[correct])}</div></div>`;
  if (a.revealNote) h += `<div class="action-card">${esc(a.revealNote)}</div>`;
  if (mine) h += myAnswerHtml(a, mine, correct);
  else h += `<p class="muted center">Bạn chưa trả lời câu này.</p>`;
  if (!a.mc && !a.revealNote) h = `<div class="state-box"><div class="big-emoji">📣</div><h3>BTC đang chia sẻ kết quả trên màn chiếu</h3></div>` + (mine ? myAnswerHtml(a, mine, null) : "");
  return h;
}

function tick() {
  const el = $("#hd-timer");
  if (!sess || sess.ended || sess.voting !== "open") { el.classList.add("hidden"); return; }
  const left = secondsLeft(sess);
  el.classList.remove("hidden"); el.textContent = left;
  el.classList.toggle("warn", left <= 10);
  if (left === 0 && $("#btn-sub")) { $("#btn-sub").disabled = true; $("#btn-sub").textContent = "Hết giờ"; }
}
