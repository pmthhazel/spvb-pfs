// Tải Three.js + cảnh 3D chỉ khi phiên có hoạt động 3D (giảm tải cho điện thoại)
const SRC = [
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"
];
const SCENES = { "pfs-thuha": "js/scenes/pfs-thuha.js" };
const CAM_LABELS = { corner: "🏪 Toàn cảnh", cartons: "📦 Tháp thùng", noodles: "🍜 Kệ mì", hotzone: "🔥 Hot-zone" };
let p = null;

function addScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error("Không tải được " + src));
    document.head.appendChild(s);
  });
}

export function loadScene(sceneId) {
  if (!p) p = (async () => {
    for (const s of SRC) await addScript(s);
    await addScript(SCENES[sceneId] || SCENES["pfs-thuha"]);
    return window.PFSScene;
  })();
  return p;
}

export function renderCamBar(el, sceneApi) {
  el.innerHTML = "";
  for (const k of sceneApi.presets) {
    const b = document.createElement("button");
    b.className = "cam-btn"; b.textContent = CAM_LABELS[k] || k;
    b.onclick = () => sceneApi.setCamera(k);
    el.appendChild(b);
  }
}
