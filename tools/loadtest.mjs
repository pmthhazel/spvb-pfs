// Load test: giả lập N người tham gia cùng lúc (mặc định 200).
// CHỈ chạy trên Firebase Emulator hoặc project TEST riêng (không chạy trên project thật đang dùng).
//
// Cách chạy (cần Node 18+):
//   npm i firebase@10.12.2
//   # Emulator:  FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node tools/loadtest.mjs --code TEST01 --n 200 --project demo-pfs
//   # Project test thật: node tools/loadtest.mjs --code TEST01 --n 200 --config ./test-config.json
//     (lưu ý: giới hạn 100 tài khoản ẩn danh/giờ/IP – phải tăng quota tạm thời trước)
// Trong lúc chạy: mở host.html?s=TEST01, bấm → để mở câu hỏi. Script in ra độ trễ đồng bộ & thời gian ghi.
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, connectAuthEmulator } from "firebase/auth";
import { getFirestore, doc, setDoc, onSnapshot, serverTimestamp, connectFirestoreEmulator } from "firebase/firestore";
import { readFileSync } from "node:fs";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const CODE = arg("code"), N = +arg("n", 200);
if (!CODE) { console.error("Thiếu --code"); process.exit(1); }
const emu = process.env.FIRESTORE_EMULATOR_HOST;
const config = emu ? { projectId: arg("project", "demo-pfs"), apiKey: "fake" } : JSON.parse(readFileSync(arg("config"), "utf8"));

const syncLat = [], writeLat = [], fails = {};
let joined = 0, answered = 0;
const pct = (a, p) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN;

async function user(i) {
  const app = initializeApp(config, "u" + i);
  const auth = getAuth(app), db = getFirestore(app);
  if (emu) { connectAuthEmulator(auth, "http://" + process.env.FIREBASE_AUTH_EMULATOR_HOST, { disableWarnings: true }); const [h, p] = emu.split(":"); connectFirestoreEmulator(db, h, +p); }
  const { user: u } = await signInAnonymously(auth);
  await setDoc(doc(db, "sessions", CODE, "participants", u.uid), { name: "Bot " + i, joinedAt: serverTimestamp() });
  joined++;
  const done = new Set();
  onSnapshot(doc(db, "sessions", CODE), async (snap) => {
    const s = snap.data({ serverTimestamps: "estimate" });
    if (!s || s.voting !== "open" || done.has(s.currentActivityId) || !s.openedAt) return;
    done.add(s.currentActivityId);
    syncLat.push(Date.now() - s.openedAt.toMillis());          // độ trễ BTC mở → máy người chơi nhận
    const a = s.activities[s.currentIndex];
    await new Promise(r => setTimeout(r, 1000 + Math.random() * 15000)); // người thật suy nghĩ 1–16s
    const t0 = Date.now();
    try {
      await setDoc(doc(db, "sessions", CODE, "responses", `${a.id}_${u.uid}`), {
        uid: u.uid, activityId: a.id, name: "Bot " + i,
        choice: a.mc ? Math.floor(Math.random() * a.mc.options.length) : -1,
        text: a.open ? "Ý kiến thử nghiệm số " + i : "", createdAt: serverTimestamp()
      });
      writeLat.push(Date.now() - t0); answered++;
    } catch (e) { fails[e.code] = (fails[e.code] || 0) + 1; }
  });
}

console.log(`Khởi tạo ${N} người chơi ảo vào phiên ${CODE}…`);
await Promise.all(Array.from({ length: N }, (_, i) => new Promise(r => setTimeout(r, i * 30)).then(() => user(i)).catch(e => { fails[e.code || e.message] = (fails[e.code || e.message] || 0) + 1; })));
console.log(`Đã vào phiên: ${joined}/${N}. Mở câu hỏi trên màn BTC…`);
setInterval(() => {
  console.log(`[${new Date().toLocaleTimeString()}] đã trả lời ${answered} | đồng bộ p50 ${pct(syncLat, .5)}ms p95 ${pct(syncLat, .95)}ms | ghi p50 ${pct(writeLat, .5)}ms p95 ${pct(writeLat, .95)}ms | lỗi ${JSON.stringify(fails)}`);
}, 5000);
