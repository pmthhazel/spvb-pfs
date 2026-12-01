/* Cảnh 3D "Tạp Hóa Thu Hà" v2 – dựng theo ảnh mẫu, dùng chung cho Audience & BTC.
   API giữ nguyên: PFSScene.mount(container,{lite}) · setAfter(bool) · setCamera(key) · isAfter() · presets
   Hệ toạ độ: x trái→phải, y lên, z hướng ra đường (mặt tiền tại z = 0, vỉa hè y = 0). */
(function () {
  const T = THREE;
  let scene, camera, renderer, controls, root, beforeG, afterG, mountedEl = null, isAfter = false, LITE = false;
  const camTargetPos = new T.Vector3(), camTargetLook = new T.Vector3();
  let transitioning = false;
  const PRESETS = {
    corner:  { pos: [-0.8, 2.1, 7.2], look: [0.2, 1.5, 0] },
    cartons: { pos: [0.7, 1.55, 3.4], look: [0.7, 1.15, -0.5] },
    noodles: { pos: [-2.4, 1.5, 3.6], look: [-2.3, 0.75, 0.55] },
    hotzone: { pos: [-2.5, 1.6, 4.1], look: [-3.1, 0.9, 0.7] }
  };

  // ======================================================================
  // 1. TEXTURE (vẽ bằng canvas, có cache)
  // ======================================================================
  const texCache = {};
  function tex(key, w, h, draw, repeat) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    texCache[key] = t; return t;
  }
  function fitText(ctx, text, maxW, size, weight) {
    let s = size;
    do { ctx.font = `${weight || 900} ${s}px Inter, Arial, sans-serif`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 8);
  }
  function centerText(ctx, text, x, y, maxW, size, color, weight) {
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(ctx, text, maxW, size, weight); ctx.fillText(text, x, y);
  }

  // Bảng thương hiệu sản phẩm (chỉ chữ + màu, không dùng logo)
  const BR = {
    coca:     { bg: '#d71920', fg: '#ffffff', t: 'Coca-Cola', s: 'ORIGINAL' , liquid: 0x2a120a, cap: 0xd71920 },
    pepsi:    { bg: '#0a3f9c', fg: '#ffffff', t: 'PEPSI', s: 'SẢNG KHOÁI', stripe: '#e11d2e', liquid: 0x1c0f0a, cap: 0x0a3f9c },
    sevenup:  { bg: '#0e9f4a', fg: '#ffffff', t: '7UP', s: 'CHANH TƯƠI', stripe: '#e11d2e', liquid: 0xc8f7d4, cap: 0x0e9f4a },
    fanta:    { bg: '#f47b16', fg: '#ffffff', t: 'FANTA', s: 'HƯƠNG CAM', stripe: '#1d4ed8', liquid: 0xff8a00, cap: 0xf47b16 },
    sprite:   { bg: '#118a3c', fg: '#ffffff', t: 'Sprite', s: 'CHANH', liquid: 0xd9fbe1, cap: 0x118a3c },
    mirinda:  { bg: '#f97316', fg: '#ffffff', t: 'MIRINDA', s: 'CAM', liquid: 0xff7a00, cap: 0xf97316 },
    sting:    { bg: '#d4111e', fg: '#ffd400', t: 'STING', s: 'DÂU', liquid: 0xc8102e, cap: 0xd4111e },
    teaplus:  { bg: '#7cb518', fg: '#14320a', t: 'TEA+', s: 'Ô LONG', liquid: 0xb5651d, cap: 0x7cb518 },
    aquafina: { bg: '#1e88e5', fg: '#ffffff', t: 'AQUAFINA', s: 'TINH KHIẾT', liquid: 0xe6f4ff, cap: 0x1e88e5 },
    lavie:    { bg: '#1f9de0', fg: '#ffffff', t: 'LaVie', s: 'NƯỚC KHOÁNG', stripe: '#e11d2e', liquid: 0xeaf6ff, cap: 0x1f9de0 },
    neptune:  { bg: '#ffd31a', fg: '#c1121f', t: 'Neptune', s: 'DẦU ĂN', liquid: 0xf5c518, cap: 0xc1121f },
    simply:   { bg: '#ffe066', fg: '#0b6e4f', t: 'Simply', s: 'DẦU ĐẬU NÀNH', liquid: 0xf5d020, cap: 0x0b6e4f },
    namngu:   { bg: '#fde68a', fg: '#9f1239', t: 'NAM NGƯ', s: 'NƯỚC MẮM', liquid: 0x5a2a0a, cap: 0xc1121f },
    chinsu:   { bg: '#ffffff', fg: '#d71920', t: 'CHIN-SU', s: 'TƯƠNG ỚT', liquid: 0xb3120f, cap: 0xffc300 },
    soy:      { bg: '#facc15', fg: '#1e293b', t: 'XÌ DẦU', s: 'NƯỚC TƯƠNG', liquid: 0x2a1408, cap: 0xd71920 },
    vinamilk: { bg: '#0b4ea2', fg: '#ffffff', t: 'Vinamilk', s: 'SỮA TƯƠI 100%', stripe: '#7dd3fc' },
    thmilk:   { bg: '#f8fafc', fg: '#0b4ea2', t: 'TH true MILK', s: 'SỮA TƯƠI SẠCH', stripe: '#0ea5e9' },
    milo:     { bg: '#127a3a', fg: '#ffffff', t: 'MILO', s: 'NĂNG LƯỢNG', stripe: '#ffd400' },
    greenbox: { bg: '#1aa053', fg: '#ffffff', t: 'TRÀ XANH', s: 'THÙNG 24 CHAI', stripe: '#a3e635' },
    orangebox:{ bg: '#f59e0b', fg: '#ffffff', t: 'NƯỚC CAM', s: 'THÙNG 24 LON', stripe: '#fde047' },
    chocopie: { bg: '#c1121f', fg: '#ffffff', t: 'ChocoPie', s: 'ORION', stripe: '#f59e0b' },
    haohao:   { bg: '#f7c948', fg: '#c1121f', t: 'Hảo Hảo', s: 'MÌ TÔM CHUA CAY', stripe: '#e11d74' },
    omachi:   { bg: '#f4e2c3', fg: '#9a3412', t: 'Omachi', s: 'MÌ KHOAI TÂY', stripe: '#b45309' }
  };
  const PACKS = {
    haohao: { bg: '#e11d74', o: '#ffd400', fg: '#9d174d', t: 'Hảo Hảo' },
    bamien: { bg: '#16a34a', o: '#fde047', fg: '#14532d', t: '3 Miền' },
    omachi: { bg: '#c2410c', o: '#fef3c7', fg: '#9a3412', t: 'Omachi' },
    kokomi: { bg: '#dc2626', o: '#fde047', fg: '#7f1d1d', t: 'Kokomi' },
    milikket:{ bg: '#f59e0b', o: '#ffffff', fg: '#b45309', t: 'Miliket' },
    poca:   { bg: '#d71920', o: '#1d4ed8', fg: '#ffd400', t: 'Poca' },
    lays:   { bg: '#ffd31a', o: '#d71920', fg: '#ffffff', t: "Lay's" },
    oishi:  { bg: '#16a34a', o: '#fde047', fg: '#14532d', t: 'Oishi' },
    oishir: { bg: '#ea580c', o: '#ffffff', fg: '#c2410c', t: 'Oishi' },
    swing:  { bg: '#7c3aed', o: '#fde047', fg: '#4c1d95', t: 'Swing' }
  };
  const SACHETS = {
    comfort: { bg: '#38bdf8', fg: '#0c4a6e', t: 'Comfort' },
    downy:   { bg: '#1e3a8a', fg: '#ffffff', t: 'Downy' },
    omo:     { bg: '#1d4ed8', fg: '#ffffff', t: 'OMO' },
    clear:   { bg: '#0f172a', fg: '#38bdf8', t: 'CLEAR' },
    sunsilk: { bg: '#db2777', fg: '#ffffff', t: 'Sunsilk' },
    dove:    { bg: '#e2e8f0', fg: '#1e3a8a', t: 'Dove' },
    snackg:  { bg: '#65a30d', fg: '#fef08a', t: 'Oishi' },
    snacko:  { bg: '#f97316', fg: '#ffffff', t: 'Oishi' },
    pantene: { bg: '#a16207', fg: '#ffffff', t: 'Pantene' },
    tide:    { bg: '#ea580c', fg: '#1e3a8a', t: 'Tide' },
    lux:     { bg: '#7e22ce', fg: '#ffffff', t: 'Lux' },
    nescafe: { bg: '#7f1d1d', fg: '#fde68a', t: 'NESCAFÉ' }
  };

  const labelTex = (k) => tex('lbl_' + k, 256, 128, (c, w, h) => {
    const b = BR[k]; c.fillStyle = b.bg; c.fillRect(0, 0, w, h);
    if (b.stripe) { c.fillStyle = b.stripe; c.fillRect(0, h - 22, w, 10); }
    for (let i = 0; i < 2; i++) centerText(c, b.t, 64 + i * 128, 52, 120, 40, b.fg);
    for (let i = 0; i < 2; i++) centerText(c, b.s || '', 64 + i * 128, 92, 116, 15, b.fg, 700);
  });
  const cartonTex = (k) => tex('car_' + k, 512, 256, (c, w, h) => {
    const b = BR[k]; c.fillStyle = b.bg; c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(0,0,0,.15)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (b.stripe) { c.fillStyle = b.stripe; c.fillRect(0, h - 40, w, 16); }
    centerText(c, b.t, w / 2, 104, 470, 92, b.fg);
    centerText(c, b.s || '', w / 2, 178, 440, 26, b.fg, 800);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  });
  const cartonSideTex = (k) => tex('cars_' + k, 256, 256, (c, w, h) => {
    const b = BR[k]; c.fillStyle = b.bg; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, w, h);
    centerText(c, b.t, w / 2, h / 2, 230, 44, b.fg);
  });
  const packTex = (k) => tex('pk_' + k, 256, 192, (c, w, h) => {
    const p = PACKS[k]; c.fillStyle = p.bg; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14);
    c.fillStyle = p.o; c.beginPath(); c.ellipse(w / 2, h * 0.45, w * 0.42, h * 0.24, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
    centerText(c, p.t, w / 2, h * 0.46, w * 0.75, 50, p.fg);
    c.fillStyle = '#fde047'; c.beginPath(); c.ellipse(w / 2, h * 0.8, w * 0.28, h * 0.09, 0, 0, Math.PI * 2); c.fill();
  });
  const cupTex = (k) => tex('cup_' + k, 512, 128, (c, w, h) => {
    const p = PACKS[k]; c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h);
    c.fillStyle = p.bg; c.fillRect(0, 0, w, h * 0.62);
    for (let i = 0; i < 3; i++) centerText(c, p.t, 85 + i * 170, 42, 150, 34, '#ffffff');
    c.fillStyle = p.o; c.fillRect(0, h * 0.62, w, 10);
  });
  const sachetTex = (k) => tex('sa_' + k, 128, 512, (c, w, h) => {
    const s = SACHETS[k]; c.fillStyle = '#e5e7eb'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const y = i * 128 + 6; c.fillStyle = s.bg; c.fillRect(6, y, w - 12, 116);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(6, y, w - 12, 10);
      centerText(c, s.t, w / 2, y + 60, w - 22, 26, s.fg);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(6, y + 112, w - 12, 4);
    }
  });
  const signTex = () => tex('sign', 2048, 400, (c, w, h) => {
    c.fillStyle = '#f7f3ec'; c.fillRect(0, 0, w, h);
    c.font = '900 210px Inter, Arial, sans-serif'; c.textBaseline = 'middle';
    const a = 'TẠP HÓA ', b = 'THU HÀ', wa = c.measureText(a).width, wb = c.measureText(b).width, x = (w - wa - wb) / 2;
    c.textAlign = 'left'; c.fillStyle = '#0b3b8c'; c.fillText(a, x, 160); c.fillStyle = '#b8321a'; c.fillText(b, x + wa, 160);
    centerText(c, 'BÁNH KẸO • NƯỚC GIẢI KHÁT • ĐỒ GIA DỤNG', w / 2, 315, 1500, 78, '#0b3b8c', 800);
  });
  const tileTex = (key, base, line, n, rep) => tex(key, 512, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    c.strokeStyle = line; c.lineWidth = 3;
    for (let i = 0; i <= n; i++) { const p = i * w / n; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke(); c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke(); }
  }, rep);
  const plasterTex = () => tex('plaster', 512, 512, (c, w, h) => {
    c.fillStyle = '#ece6dc'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { c.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '120,110,95'},${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, [4, 2]);
  const meshTex = () => tex('mesh_alpha', 256, 128, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000';
    for (let y = 14; y < h - 6; y += 14) for (let x = 6; x < w - 6; x += 14) c.fillRect(x, y, 9, 9);
  });
  const posTex = () => tex('pos', 256, 192, (c, w, h) => {
    c.fillStyle = '#0f172a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e40af'; c.fillRect(10, 10, w - 20, h - 20);
    c.fillStyle = '#93c5fd'; for (let i = 0; i < 5; i++) c.fillRect(24, 30 + i * 26, 120 + (i % 3) * 30, 12);
  });
  const qrTex = () => tex('qr', 128, 192, (c, w, h) => {
    c.fillStyle = '#d71920'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(14, 40, w - 28, w - 28);
    c.fillStyle = '#111'; for (let i = 0; i < 90; i++) c.fillRect(18 + Math.floor(Math.random() * 11) * 8, 44 + Math.floor(Math.random() * 11) * 8, 8, 8);
    centerText(c, 'QR PAY', w / 2, 22, w - 10, 20, '#fff');
  });
  const coolerHeadTex = () => tex('coolhead', 512, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0a3f9c'); g.addColorStop(1, '#1e88e5'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    centerText(c, 'PEPSI • STING • TEA+', w / 2, 52, 480, 46, '#fff'); centerText(c, 'VSC COOLER • PURITY & FULL CHARGE', w / 2, 100, 470, 20, '#ffd400', 800);
  });
  const cvsHeadTex = () => tex('cvshead', 512, 128, (c, w, h) => {
    c.fillStyle = '#0b2559'; c.fillRect(0, 0, w, h); c.fillStyle = '#38bdf8'; c.fillRect(0, h - 16, w, 16);
    centerText(c, 'ĐẦU KỆ CVS • HERO SKU', w / 2, 58, 480, 44, '#fff');
  });

  // ======================================================================
  // 2. INSTANCING – gom vật thể lặp lại để chạy mượt trên điện thoại
  // ======================================================================
  const batches = new Map();
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
  function inst(group, key, geo, mat, x, y, z, ry, sc, rx, rz) {
    const k = group.uuid + '|' + key;
    let b = batches.get(k);
    if (!b) { b = { group, geo, mat, list: [] }; batches.set(k, b); }
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
    _s.set(1, 1, 1).multiplyScalar(sc || 1);
    b.list.push(new T.Matrix4().compose(_v.set(x, y, z), _q, _s));
  }
  function flush() {
    for (const b of batches.values()) {
      const m = new T.InstancedMesh(b.geo, b.mat, b.list.length);
      b.list.forEach((mx, i) => m.setMatrixAt(i, mx));
      m.castShadow = !LITE; m.receiveShadow = !LITE;
      b.group.add(m);
    }
    batches.clear();
  }
  const G = {}, M = {};
  const geo = (k, f) => G[k] || (G[k] = f());
  const mat = (k, f) => M[k] || (M[k] = f());
  const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0 }, o));

  function add(group, mesh, x, y, z, ry) {
    mesh.position.set(x, y, z); if (ry) mesh.rotation.y = ry;
    mesh.castShadow = !LITE; mesh.receiveShadow = !LITE; group.add(mesh); return mesh;
  }
  const box = (w, h, d, m) => new T.Mesh(new T.BoxGeometry(w, h, d), m);

  // ======================================================================
  // 3. SẢN PHẨM
  // ======================================================================
  // Chai PET tiện tròn (lathe) – kích cỡ: 's' 330ml, 'm' 500ml, 'l' 1.5L
  const SIZES = { s: [0.032, 0.2], m: [0.036, 0.24], l: [0.05, 0.34], xl: [0.07, 0.32] };
  function petGeo(size) {
    return geo('pet_' + size, () => {
      const [r, h] = SIZES[size];
      const p = [[0, 0], [r * 0.85, 0], [r, h * 0.04], [r, h * 0.55], [r * 0.93, h * 0.62], [r * 0.55, h * 0.78], [r * 0.38, h * 0.86], [r * 0.38, h * 0.9], [0, h * 0.9]]
        .map(([a, b]) => new T.Vector2(a, b));
      return new T.LatheGeometry(p, 14);
    });
  }
  function bottle(group, sku, size, x, y, z, ry) {
    const b = BR[sku], [r, h] = SIZES[size];
    inst(group, 'pet_' + sku + size, petGeo(size), mat('liq_' + sku, () => std({ color: b.liquid, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.9 })), x, y, z, ry);
    inst(group, 'lab_' + sku + size, geo('lab_' + size, () => new T.CylinderGeometry(r * 1.02, r * 1.02, h * 0.26, 14, 1, true)),
      mat('labm_' + sku, () => std({ map: labelTex(sku), roughness: 0.4, side: T.DoubleSide })), x, y + h * 0.36, z, ry);
    inst(group, 'cap_' + sku + size, geo('cap_' + size, () => new T.CylinderGeometry(r * 0.42, r * 0.42, h * 0.08, 10)),
      mat('capm_' + sku, () => std({ color: b.cap || 0xffffff, roughness: 0.4 })), x, y + h * 0.94, z);
  }
  // Chai thuỷ tinh nước mắm / tương ớt
  function sauce(group, sku, x, y, z) {
    const b = BR[sku];
    const g = geo('sauce', () => new T.LatheGeometry([[0, 0], [0.034, 0], [0.036, 0.02], [0.036, 0.13], [0.018, 0.19], [0.014, 0.23], [0, 0.23]].map(([a, c]) => new T.Vector2(a, c)), 12));
    inst(group, 'sauce_' + sku, g, mat('sliq_' + sku, () => std({ color: b.liquid, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.92 })), x, y, z);
    inst(group, 'slab_' + sku, geo('slab', () => new T.CylinderGeometry(0.037, 0.037, 0.07, 12, 1, true)), mat('labm_' + sku, () => std({ map: labelTex(sku), roughness: 0.4, side: T.DoubleSide })), x, y + 0.07, z);
    inst(group, 'scap_' + sku, geo('scap', () => new T.CylinderGeometry(0.016, 0.016, 0.03, 8)), mat('capm_' + sku, () => std({ color: b.cap })), x, y + 0.245, z);
  }
  function can(group, x, y, z) {
    inst(group, 'can', geo('can', () => new T.CylinderGeometry(0.045, 0.045, 0.1, 14)), mat('canm', () => [
      std({ map: tex('ongtho', 256, 128, (c, w, h) => { c.fillStyle = '#fff7e0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e3a8a'; c.fillRect(0, 0, w, 26); c.fillRect(0, h - 26, w, 26); centerText(c, 'ÔNG THỌ', w / 2, h / 2, 230, 40, '#b91c1c'); }), metalness: 0.3, roughness: 0.4 }),
      std({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.3 }), std({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.3 })]), x, y + 0.05, z);
  }
  function cup(group, k, x, y, z, ry) {
    inst(group, 'cup_' + k, geo('cupg', () => new T.CylinderGeometry(0.058, 0.044, 0.1, 16, 1, true)), mat('cupm_' + k, () => std({ map: cupTex(k), side: T.DoubleSide, roughness: 0.5 })), x, y + 0.05, z, ry);
    inst(group, 'lid', geo('lid', () => new T.CylinderGeometry(0.06, 0.06, 0.006, 16)), mat('lidm', () => std({ color: 0xf8fafc, metalness: 0.5, roughness: 0.3 })), x, y + 0.102, z);
  }
  function pack(group, k, x, y, z, ry, rx) { // gói mì / bim bim đặt nghiêng mặt trước
    inst(group, 'pack_' + k, geo('packg', () => new T.BoxGeometry(0.17, 0.12, 0.045)),
      mat('packm_' + k, () => { const f = std({ map: packTex(k), roughness: 0.35, metalness: 0.15 }), s = std({ color: PACKS[k].bg, roughness: 0.4 }); return [s, s, s, s, f, f]; }), x, y + 0.06, z, ry, 1, rx);
  }
  function chip(group, k, x, y, z, ry, sc) { // bịch snack phồng
    inst(group, 'chip_' + k, geo('chipg', () => { const g = new T.BoxGeometry(0.16, 0.22, 0.06, 4, 4, 1); const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.08, y = p.getY(i) / 0.11; p.setZ(i, p.getZ(i) * (1 - 0.55 * x * x) * (1 - 0.35 * y * y) * 1.6); } g.computeVertexNormals(); return g; }),
      mat('chipm_' + k, () => { const f = std({ map: packTex(k), roughness: 0.25, metalness: 0.25 }), sd = std({ color: PACKS[k].bg, roughness: 0.3, metalness: 0.2 }); return [sd, sd, sd, sd, f, f]; }), x, y + 0.11 * (sc || 1), z, ry, sc, -0.12);
  }
  function carton(group, k, x, y, z, w, h, d) {
    w = w || 0.46; h = h || 0.25; d = d || 0.36;
    const f = std({ map: cartonTex(k), roughness: 0.55 }), s = std({ map: cartonSideTex(k), roughness: 0.6 }), t = std({ color: BR[k].bg, roughness: 0.7 });
    return add(group, box(w, h, d, [s, s, t, t, f, f]), x, y + h / 2, z);
  }
  function basket(group, color, w, h, d, x, y, z) {
    const k = 'bsk_' + color;
    const m = mat(k, () => std({ color, alphaMap: meshTex(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.5 }));
    const none = mat('invisible', () => new T.MeshBasicMaterial({ visible: false }));
    add(group, box(w, h, d, [m, m, none, m, m, m]), x, y + h / 2, z);
    add(group, box(w + 0.01, 0.02, d + 0.01, mat(k + 'rim', () => std({ color, roughness: 0.45 }))), x, y + h, z); // viền
  }
  function bread(group, x, y, z, n) { // túi bánh mì: vài ổ vàng + túi nilon trong
    for (let i = 0; i < (n || 3); i++)
      inst(group, 'bun', geo('bun', () => { const g = new T.SphereGeometry(0.06, 12, 10); g.scale(1.25, 0.65, 1); return g; }),
        mat('bunm', () => std({ color: 0xd9902b, roughness: 0.75 })), x + (i % 2 ? 0.04 : -0.04), y + 0.04 + i * 0.045, z + (i % 3 - 1) * 0.02, i);
    inst(group, 'bag', geo('bagg', () => { const g = new T.SphereGeometry(0.11, 12, 10); g.scale(1, 1.15, 0.9); return g; }),
      mat('bagm', () => std({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.1 })), x, y + 0.12, z);
    inst(group, 'knot', geo('knot', () => new T.ConeGeometry(0.03, 0.08, 8)), mat('bagm'), x, y + 0.27, z);
  }
  function sachetStrip(group, k, x, y, z, len, rz) {
    inst(group, 'sa_' + k + len, geo('sag' + len, () => { const g = new T.PlaneGeometry(0.15, 0.17 * len); g.translate(0, -0.085 * len, 0); return g; }),
      mat('sam_' + k + len, () => { const t = sachetTex(k).clone(); t.needsUpdate = true; t.repeat.set(1, len / 4); t.offset.set(0, 1 - len / 4); return std({ map: t, side: T.DoubleSide, roughness: 0.35, metalness: 0.1 }); }), x, y, z, 0, 1, 0, rz);
  }

  // ======================================================================
  // 4. KHUNG KỆ
  // ======================================================================
  const steel = () => mat('steel', () => std({ color: 0xe8ecf1, metalness: 0.35, roughness: 0.3 }));
  function steelRack(group, x, z, w, d, h, levels) {
    const ys = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => {
      add(group, new T.Mesh(geo('post' + h, () => new T.CylinderGeometry(0.015, 0.015, h, 8)), steel()), x + a * (w / 2 - 0.02), h / 2 + 0.05, z + b * (d / 2 - 0.02));
      add(group, new T.Mesh(geo('wheel', () => new T.CylinderGeometry(0.03, 0.03, 0.025, 12)), mat('rubber', () => std({ color: 0x111827, roughness: 0.8 }))), x + a * (w / 2 - 0.02), 0.03, z + b * (d / 2 - 0.02)).rotation.z = Math.PI / 2;
    });
    for (let i = 0; i < levels; i++) {
      const y = 0.12 + i * (h - 0.1) / (levels - 1 || 1);
      add(group, box(w, 0.02, d, steel()), x, y, z);
      add(group, box(w, 0.035, 0.01, steel()), x, y + 0.02, z + d / 2);
      ys.push(y + 0.01);
    }
    return ys;
  }
  function wireRack(group, x, z, w, d, h, levels) {
    const red = mat('redwire', () => std({ color: 0xc81e1e, metalness: 0.5, roughness: 0.35 }));
    const chrome = mat('chrome', () => std({ color: 0xe5e7eb, metalness: 0.8, roughness: 0.25, alphaMap: meshTex(), alphaTest: 0.5, side: T.DoubleSide }));
    const ys = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(group, new T.Mesh(geo('rpost' + h, () => new T.CylinderGeometry(0.016, 0.016, h, 8)), red), x + a * (w / 2), h / 2 + 0.05, z + b * (d / 2)));
    for (let i = 0; i < levels; i++) {
      const y = 0.15 + i * (h - 0.2) / (levels - 1);
      add(group, box(w, 0.012, d, chrome), x, y, z);
      add(group, box(w, 0.06, 0.012, chrome), x, y + 0.03, z + d / 2);
      add(group, box(w, 0.015, 0.015, red), x, y + 0.06, z + d / 2);
      ys.push(y + 0.008);
    }
    return ys;
  }
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];

  // ======================================================================
  // 5. DỰNG CẢNH
  // ======================================================================
  function buildWorld() {
    // Đường + vỉa hè gạch
    add(root, new T.Mesh(new T.PlaneGeometry(60, 40), std({ color: 0x565d68, roughness: 0.95 })), 0, -0.14, 6).rotation.x = -Math.PI / 2;
    for (let x = -20; x < 20; x += 3) add(root, new T.Mesh(new T.PlaneGeometry(1.5, 0.12), new T.MeshBasicMaterial({ color: 0xf1f5f9 })), x, -0.135, 7).rotation.x = -Math.PI / 2;
    const side = add(root, box(16, 0.14, 4.6, std({ map: tileTex('sidewalk', '#c9c3b8', '#a8a196', 8, [10, 3]), roughness: 0.85 })), 0, -0.07, 2.3);
    side.receiveShadow = true;
    add(root, box(16, 0.16, 0.16, std({ color: 0x9ca3af, roughness: 0.8 })), 0, -0.06, 4.6);

    // Mặt tiền: tường thạch cao + khoảng mở cửa x∈[-2.75, 2.85], cao 2.75
    const wall = mat('wall', () => std({ map: plasterTex(), roughness: 0.9 }));
    add(root, box(3.6, 4.6, 0.3, wall), -4.55, 2.3, -0.15);
    add(root, box(3.6, 4.6, 0.3, wall), 4.65, 2.3, -0.15);
    add(root, box(5.6, 1.85, 0.3, wall), 0.05, 3.675, -0.15);
    add(root, box(12.8, 0.3, 0.5, wall), 0.05, 4.65, -0.1);         // gờ mái
    add(root, box(0.6, 4.6, 3.6, wall), -6.6, 2.3, -1.8);              // hông nhà trái
    // Biển hiệu: nền trắng + 2 tấm ốp tối 2 bên
    add(root, box(5.4, 1.15, 0.08, std({ map: signTex(), roughness: 0.35 })), 0.05, 3.42, 0.05);
    add(root, box(1.25, 1.15, 0.08, std({ color: 0x3f4652, roughness: 0.5 })), -3.3, 3.42, 0.05);
    add(root, box(1.25, 1.15, 0.08, std({ color: 0x3f4652, roughness: 0.5 })), 3.4, 3.42, 0.05);
    add(root, box(8.0, 0.06, 0.12, std({ color: 0x2b313b })), 0.05, 2.83, 0.05);
    // Khung cửa cuốn (thanh trên)
    add(root, box(5.7, 0.12, 0.2, std({ color: 0x9aa3ad, metalness: 0.5, roughness: 0.4 })), 0.05, 2.72, 0.02);

    // Nội thất: sàn, tường sau, trần + đèn
    add(root, box(5.6, 0.04, 3.2, std({ map: tileTex('floor', '#eef0f3', '#c7ccd3', 6, [4, 2]), roughness: 0.4 })), 0.05, 0.02, -1.6);
    add(root, box(5.6, 2.8, 0.1, std({ color: 0xe7e2d8, roughness: 0.9 })), 0.05, 1.4, -3.15);
    add(root, box(0.1, 2.8, 3.2, std({ color: 0xe7e2d8, roughness: 0.9 })), -2.75, 1.4, -1.6);
    add(root, box(0.1, 2.8, 3.2, std({ color: 0xe7e2d8, roughness: 0.9 })), 2.85, 1.4, -1.6);
    add(root, box(5.6, 0.06, 3.2, std({ color: 0xf5f5f4 })), 0.05, 2.8, -1.6);
    const ledM = new T.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 4; i++) add(root, box(0.6, 0.02, 0.08, ledM), -1.8 + i * 1.25, 2.76, -0.6);
    for (let i = 0; i < 3; i++) add(root, box(0.6, 0.02, 0.08, ledM), -1.2 + i * 1.25, 2.76, -2.0);
    // Cửa nhỏ bên trái trong cùng
    add(root, box(0.75, 1.9, 0.04, std({ color: 0x475569, roughness: 0.5 })), -2.2, 0.97, -3.08);
  }

  function buildBackShelves() {
    // Tường kệ chai phía sau (6 tầng) + kệ bên phải trong cửa hàng
    const shelfM = mat('shelfwood', () => std({ color: 0xd1d5db, metalness: 0.4, roughness: 0.4 }));
    const skus = ['pepsi', 'coca', 'sevenup', 'sting', 'teaplus', 'aquafina', 'fanta', 'mirinda', 'sprite', 'lavie', 'namngu', 'soy', 'chinsu'];
    for (let l = 0; l < 6; l++) {
      const y = 0.32 + l * 0.33;
      add(root, box(5.3, 0.025, 0.36, shelfM), 0.05, y, -2.9);
      const sku = skus[(l * 3) % skus.length], sku2 = skus[(l * 3 + 4) % skus.length];
      for (let i = 0; i < 52; i++) {
        const x = -2.5 + i * 0.1;
        if (l < 2 && x > 1.2) continue; // chỗ quầy
        const s = i % 13 < 7 ? sku : sku2;
        if (BR[s].liquid !== undefined && ['namngu', 'soy', 'chinsu'].includes(s)) sauce(root, s, x, y + 0.012, -2.85);
        else bottle(root, s, 's', x, y + 0.012, -2.85);
      }
    }
    // Quầy thu ngân + máy POS + QR (bên phải, trong)
    add(root, box(1.3, 0.95, 0.55, std({ color: 0xd6c3a3, roughness: 0.7 })), 2.05, 0.495, -1.35);
    add(root, box(1.36, 0.04, 0.6, std({ color: 0xf1f5f9, roughness: 0.3 })), 2.05, 0.99, -1.35);
    const pos = add(root, box(0.42, 0.3, 0.03, [0, 0, 0, 0, 1, 0].map(i => i ? std({ map: posTex(), emissive: 0x1e3a8a, emissiveIntensity: 0.4 }) : std({ color: 0x111827 }))), 2.25, 1.24, -1.3, -0.25);
    add(root, box(0.06, 0.14, 0.06, std({ color: 0x111827 })), 2.25, 1.06, -1.33);
    add(root, box(0.13, 0.2, 0.012, std({ map: qrTex() })), 1.7, 1.11, -1.18, 0.15);
    pos.castShadow = false;
    // Hàng hoá trên kệ cao bên phải: lon sữa + bao gạo
    const hi = add(root, box(1.4, 0.03, 0.5, shelfM), 2.1, 2.05, -0.75);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) can(root, 1.55 + c * 0.1, 2.07 + r * 0.1, -0.6);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) can(root, 1.6 + c * 0.1, 2.07 + r * 0.1, -0.78);
    const rice = mat('rice', () => std({ color: 0xcdb48c, roughness: 0.95 }));
    for (let i = 0; i < 4; i++) { const s = add(root, new T.Mesh(geo('sack', () => { const g = new T.SphereGeometry(0.3, 14, 10); g.scale(1, 0.32, 0.6); return g; }), rice), 2.42, 2.12 + i * 0.13, -0.7); s.rotation.y = i * 0.2; }
    void hi;
  }

  function buildSachets() {
    // 2 tầng dây gói treo ngang cửa
    const ks = Object.keys(SACHETS).filter(k => !k.startsWith('snack'));
    for (let i = 0; i < 30; i++) {
      const x = -1.95 + i * 0.16, k = ks[Math.floor(i / 2) % ks.length];
      sachetStrip(root, k, x, 2.66, -0.32, 3, (Math.random() - 0.5) * 0.04);
    }
    // cụm snack treo phía trái
    for (let i = 0; i < 6; i++) sachetStrip(root, i % 2 ? 'snackg' : 'snacko', -2.55 + i * 0.16, 2.3, -0.12, 4, (Math.random() - 0.5) * 0.05);
    // thanh treo
    add(root, new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 4.9, 6), steel()), 0.4, 2.67, -0.32).rotation.z = Math.PI / 2;
    add(root, new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 1.0, 6), steel()), -2.15, 2.31, -0.12).rotation.z = Math.PI / 2;
  }

  function buildCartonTower() {
    // Cột thùng giữa (theo ảnh mẫu)
    const cols = [
      { x: -0.12, items: ['coca', 'coca', 'coca', 'thmilk', 'vinamilk'] },
      { x: 0.36, items: ['pepsi', 'pepsi', 'pepsi'] },
      { x: 0.84, items: ['sevenup', 'sevenup', 'greenbox', 'greenbox', 'milo'] },
      { x: 1.32, items: ['fanta', 'fanta', 'orangebox', 'orangebox'] },
      { x: 1.8, items: ['chocopie', 'chocopie', 'chocopie', 'chocopie', 'chocopie'] }
    ];
    cols.forEach(c => c.items.forEach((k, i) => carton(root, k, c.x, 0.04 + i * 0.255, -0.62, 0.46, 0.25, 0.36)));
    // Chai 1.5L xếp dưới chân tháp (2 hàng)
    const pets = ['sevenup', 'sevenup', 'sevenup', 'coca', 'coca', 'coca', 'coca', 'pepsi', 'pepsi', 'coca', 'sevenup'];
    for (let r = 0; r < 2; r++) pets.forEach((s, i) => bottle(root, s, 'l', -0.25 + i * 0.105, 0.04, -0.3 + r * 0.11));
    // Thùng Hảo Hảo + Omachi phía trước
    carton(root, 'omachi', -0.42, 0, 0.42, 0.44, 0.3, 0.36);
    carton(root, 'haohao', -0.42, 0.3, 0.42, 0.44, 0.3, 0.36);
  }

  function buildLeftRacks() {
    // Kệ inox 3 tầng (giữa trái)
    const A = steelRack(root, -1.55, 0.6, 1.55, 0.6, 1.3, 4);
    // tầng 1: chai PET đứng
    ['coca', 'coca', 'coca', 'fanta', 'fanta', 'fanta', 'sevenup', 'sevenup', 'sevenup', 'lavie', 'lavie', 'lavie', 'lavie'].forEach((s, i) => {
      bottle(root, s, 'l', -2.25 + i * 0.115, A[0], 0.72); bottle(root, s, 'l', -2.25 + i * 0.115, A[0], 0.55);
    });
    // tầng 2: rổ nhựa + mì ly
    ['#f472b6', '#facc15', '#fb923c', '#f472b6'].forEach((c, i) => basket(root, c, 0.36, 0.1, 0.5, -2.08 + i * 0.37, A[1], 0.6));
    for (let i = 0; i < 12; i++) for (let r = 0; r < 2; r++) cup(root, ['haohao', 'omachi', 'kokomi', 'bamien'][i % 4], -2.2 + i * 0.12, A[1] + 0.04, 0.48 + r * 0.22);
    // tầng 3: gói mì xếp nghiêng
    const pk = ['kokomi', 'omachi', 'bamien', 'bamien', 'haohao', 'milikket', 'haohao'];
    for (let i = 0; i < 8; i++) for (let r = 0; r < 3; r++) pack(root, pk[i % pk.length], -2.2 + i * 0.185, A[2] + r * 0.004, 0.42 + r * 0.14, 0, -0.35);
    for (let i = 0; i < 8; i++) pack(root, pk[(i + 2) % pk.length], -2.2 + i * 0.185, A[2] + 0.1, 0.62, 0, -0.35);
    // tầng 4: dầu ăn + nước mắm + hũ
    for (let i = 0; i < 4; i++) bottle(root, i < 1 ? 'neptune' : 'simply', 'xl', -2.2 + i * 0.16, A[3], 0.6);
    for (let i = 0; i < 4; i++) sauce(root, i % 2 ? 'namngu' : 'soy', -1.55 + i * 0.09, A[3], 0.62);
    for (let i = 0; i < 4; i++) sauce(root, 'chinsu', -1.15 + i * 0.09, A[3], 0.62);
    for (let i = 0; i < 4; i++) cup(root, 'kokomi', -0.98 + i * 0.13 - 0.13, A[3], 0.45);

    // Kệ inox 2 tầng (trái ngoài) – thuộc Hot-zone HIỆN TRẠNG, sẽ được thay bằng CVS + tủ VC
    const B = steelRack(beforeG, -3.15, 0.85, 1.4, 0.6, 0.9, 3);
    for (let i = 0; i < 11; i++) for (let r = 0; r < 3; r++) cup(beforeG, ['haohao', 'omachi', 'bamien', 'kokomi'][(i + r) % 4], -3.75 + i * 0.12, B[2], 0.66 + r * 0.17);
    for (let i = 0; i < 7; i++) for (let r = 0; r < 3; r++) pack(beforeG, ['haohao', 'omachi', 'kokomi', 'bamien'][(i + r) % 4], -3.7 + i * 0.185, B[1] + r * 0.004, 0.66 + r * 0.14, 0, -0.35);
    for (let i = 0; i < 7; i++) for (let r = 0; r < 2; r++) pack(beforeG, ['bamien', 'haohao', 'omachi'][(i + r) % 3], -3.7 + i * 0.185, B[0], 0.7 + r * 0.16, 0, -0.35);
    

    // Lốc nước LaVie (bọc màng co) 2×2
    const wrap = mat('wrap', () => std({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05 }));
    for (let sx = 0; sx < 2; sx++) for (let sy = 0; sy < 2; sy++) {
      const cx = -4.6, cz = 0.75 + sx * 0.42, cy = sy * 0.36;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) bottle(root, 'lavie', 'm', cx - 0.14 + b * 0.093, cy, cz - 0.09 + a * 0.09);
      add(root, box(0.4, 0.3, 0.3, wrap), cx, cy + 0.15, cz).castShadow = false;
    }
  }

  function buildHotzoneBefore() {
    // Bàn inox trưng bày + rổ bánh mì / snack (cố định)
    const g = root;
    const tx = 2.05, tz = 0.7;
    add(g, box(2.1, 0.035, 0.85, steel()), tx, 0.74, tz);
    add(g, box(2.1, 0.02, 0.8, steel()), tx, 0.22, tz);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(g, box(0.035, 0.74, 0.035, steel()), tx + a * 1.02, 0.37, tz + b * 0.4));
    // trên bàn
    bread(g, 1.18, 0.76, 0.6, 3); bread(g, 1.3, 0.76, 0.85, 3); bread(g, 1.42, 0.76, 0.6, 2);
    const top = [['#d71920', 'chip'], ['#f5efe0', 'bread'], ['#f5efe0', 'chip2'], ['#2563eb', 'bread'], ['#d71920', 'bread']];
    top.forEach(([c, what], i) => {
      const x = 1.68 + i * 0.36;
      basket(g, c, 0.33, 0.13, 0.42, x, 0.757, tz);
      if (what === 'chip') { chip(g, 'poca', x - 0.08, 0.77, tz, -0.1, 0.9); chip(g, 'poca', x + 0.08, 0.77, tz + 0.03, 0.15, 0.9); }
      else if (what === 'chip2') { chip(g, 'poca', x - 0.06, 0.77, tz, 0.1, 0.9); bread(g, x + 0.08, 0.77, tz, 2); }
      else { bread(g, x - 0.07, 0.77, tz - 0.05, 2); bread(g, x + 0.07, 0.77, tz + 0.06, 2); }
    });
    // dưới bàn
    basket(g, '#111827', 0.55, 0.3, 0.42, 1.38, 0.235, tz);
    basket(g, '#f5efe0', 0.5, 0.14, 0.38, 1.38, 0.54, tz); bread(g, 1.3, 0.55, tz, 2); bread(g, 1.46, 0.55, tz, 2);
    basket(g, '#d71920', 0.34, 0.18, 0.34, 1.86, 0.235, tz - 0.05); chip(g, 'oishir', 1.86, 0.25, tz - 0.05, 0, 0.7);
    basket(g, '#16a34a', 0.34, 0.18, 0.34, 2.24, 0.235, tz - 0.05); chip(g, 'oishi', 2.24, 0.25, tz - 0.05, 0, 0.7);
    // rổ lớn dưới đất phía trước
    basket(g, '#f472b6', 0.42, 0.38, 0.42, 2.55, 0, 1.05); bread(g, 2.48, 0.25, 1.0, 3); bread(g, 2.62, 0.25, 1.1, 3);
    basket(g, '#86efac', 0.44, 0.36, 0.44, 3.02, 0, 1.0); bread(g, 2.95, 0.24, 0.95, 3); bread(g, 3.1, 0.24, 1.05, 3);
  }

  function buildRightRack() {
    // Kệ lưới đỏ 4 tầng (bên phải)
    const x = 3.55, z = 0.6;
    const L = wireRack(root, x, z, 0.95, 0.5, 1.6, 4);
    ['sunlight', 'cif', 'comfortp', 'comfortb', 'comfortp'].forEach((k, i) => jug(root, k, x - 0.38 + i * 0.19, L[0], z + 0.02));
    ['sunlightr', 'omoP', 'comfortb2', 'sunlightr', 'omoP'].forEach((k, i) => pouch(root, k, x - 0.38 + i * 0.19, L[1], z + 0.05));
    for (let i = 0; i < 9; i++) sauce(root, ['namngu', 'chinsu', 'soy'][i % 3], x - 0.4 + i * 0.1, L[2], z + 0.1);
    for (let i = 0; i < 9; i++) sauce(root, ['soy', 'namngu', 'chinsu'][i % 3], x - 0.4 + i * 0.1, L[2], z - 0.08);
    ['lays', 'lays', 'oishir', 'swing', 'oishi'].forEach((k, i) => chip(root, k, x - 0.38 + i * 0.19, L[3], z + 0.05, (i - 2) * 0.08, 1.05));
    // cột điện
    add(root, new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 5.5, 14), std({ color: 0xbfc5cc, roughness: 0.6 })), 4.85, 2.7, 1.2);
  }
  const JUG = { sunlight: [0x84cc16, 0xfacc15, 'Sunlight', '#15803d', '#d9f99d'], cif: [0xf8fafc, 0x16a34a, 'Cif', '#16a34a', '#ffffff'], comfortp: [0xf472b6, 0xbe185d, 'Comfort', '#be185d', '#fdf2f8'], comfortb: [0x3b5bdb, 0x1e3a8a, 'Comfort', '#1e3a8a', '#dbeafe'] };
  function jug(group, k, x, y, z) {
    const [body, cap, t, fg, bg] = JUG[k];
    const bm = mat('jug_' + k, () => std({ color: body, roughness: 0.3 }));
    add(group, box(0.13, 0.26, 0.1, bm), x - 0.01, y + 0.13, z);
    add(group, box(0.03, 0.14, 0.05, bm), x + 0.07, y + 0.15, z);
    add(group, new T.Mesh(geo('jcap', () => new T.CylinderGeometry(0.025, 0.028, 0.04, 10)), mat('jcap_' + k, () => std({ color: cap }))), x - 0.03, y + 0.28, z);
    add(group, new T.Mesh(geo('jlab', () => new T.PlaneGeometry(0.11, 0.14)), mat('jl_' + k, () => std({ map: tex('jl_' + k, 128, 160, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); centerText(c, t, w / 2, h / 2, w - 10, 30, fg); }) }))), x - 0.01, y + 0.13, z + 0.051);
  }
  const POUCH = { sunlightr: ['#facc15', '#15803d', 'Sunlight'], omoP: ['#1d4ed8', '#ffffff', 'OMO'], comfortb2: ['#38bdf8', '#0c4a6e', 'Comfort'] };
  function pouch(group, k, x, y, z) {
    const [bg, fg, t] = POUCH[k];
    const f = mat('pou_' + k, () => std({ map: tex('pou_' + k, 128, 192, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, 0, w, 20); centerText(c, t, w / 2, h / 2, w - 12, 30, fg); }), roughness: 0.3, metalness: 0.1 }));
    add(group, box(0.15, 0.22, 0.06, f), x, y + 0.11, z);
    add(group, new T.Mesh(geo('spout', () => new T.CylinderGeometry(0.012, 0.014, 0.04, 8)), mat('white', () => std({ color: 0xffffff }))), x + 0.04, y + 0.235, z).rotation.z = -0.4;
  }

  function canB(group, sku, x, y, z) { // lon 330ml theo thương hiệu
    inst(group, 'canb_' + sku, geo('canb', () => new T.CylinderGeometry(0.033, 0.033, 0.12, 14)),
      mat('canbm_' + sku, () => [std({ map: labelTex(sku), metalness: 0.45, roughness: 0.3 }), std({ color: 0xd1d5db, metalness: 0.9, roughness: 0.25 }), std({ color: 0xd1d5db, metalness: 0.9, roughness: 0.25 })]), x, y + 0.06, z);
  }
  // Xếp 1 tầng: mỗi mục [sku, kiểu 'can'|'s'|'m'|'l', số mặt]
  function fillShelf(group, items, x0, y, z, depth) {
    const W = { can: 0.072, s: 0.07, m: 0.078, l: 0.106 };
    let x = x0;
    items.forEach(([sku, t, n]) => {
      for (let i = 0; i < n; i++) {
        for (let d = 0; d < depth; d++) t === 'can' ? canB(group, sku, x + W[t] / 2, y, z - d * 0.13) : bottle(group, sku, t, x + W[t] / 2, y, z - d * 0.13);
        x += W[t];
      }
    });
  }
  const headTex = (key, bg, l1, l2, c1, c2) => tex(key, 512, 160, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    centerText(c, l1, w / 2, h * 0.42, w - 40, 70, c1); if (l2) centerText(c, l2, w / 2, h * 0.8, w - 60, 26, c2, 800);
  });

  function buildHotzoneAfter() {
    // SAU ACTION: Tủ lạnh VC + Kệ CVS tại Hot-zone (theo ảnh mẫu) – chỉ hiện khi công bố
    const g = afterG;
    // ---------------- TỦ LẠNH VC: thân đen, cửa kính, hộp đèn, 6 tầng, lưới tản nhiệt ----------------
    const cx = -2.73, cz = 0.8, W = 0.8, H = 2.1, D = 0.7; // cánh trái: CVS (trái) → tủ VC (phải)
    const black = std({ color: 0x15171b, roughness: 0.35, metalness: 0.3 });
    add(g, box(0.05, H, D, black), cx - W / 2 + 0.025, H / 2, cz);
    add(g, box(0.05, H, D, black), cx + W / 2 - 0.025, H / 2, cz);
    add(g, box(W, 0.06, D, black), cx, H - 0.03, cz);
    // hộp đèn đầu tủ
    const head = headTex('vc_head', ['#0b1630', '#0a0f1f'], 'PEPSI', 'TỦ VC • PURITY & FULL CHARGE', '#3b82f6', '#e2e8f0');
    add(g, box(W, 0.3, D, black), cx, H - 0.21, cz);
    add(g, box(W - 0.04, 0.26, 0.02, std({ map: head, emissive: 0xffffff, emissiveMap: head, emissiveIntensity: 0.6 })), cx, H - 0.21, cz + D / 2 + 0.005);
    // lưới tản nhiệt + đế
    add(g, box(W, 0.3, D, black), cx, 0.15, cz);
    const grill = tex('grill', 256, 96, (c, w, h) => { c.fillStyle = '#0b0c0f'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2d33'; for (let x = 8; x < w; x += 12) c.fillRect(x, 10, 6, h - 20); });
    add(g, box(W - 0.06, 0.22, 0.01, std({ map: grill, roughness: 0.8 })), cx, 0.15, cz + D / 2 + 0.005);
    // lưng sáng
    add(g, box(W - 0.1, H - 0.66, 0.02, std({ color: 0xf1f5f9, emissive: 0xffffff, emissiveIntensity: 0.45 })), cx, 0.3 + (H - 0.66) / 2, cz - D / 2 + 0.03);
    const rowsVC = [
      [['sting', 's', 4], ['mirinda', 's', 3], ['sevenup', 's', 3]],
      [['pepsi', 'can', 5], ['sevenup', 'can', 5]],
      [['sting', 'm', 4], ['mirinda', 'm', 5]],
      [['aquafina', 'm', 5], ['teaplus', 'm', 4]],
      [['pepsi', 'm', 5], ['sevenup', 'm', 4]],
      [['pepsi', 'l', 3], ['sevenup', 'l', 2], ['mirinda', 'l', 2]]
    ];
    rowsVC.forEach((items, r) => {
      const y = 1.66 - r * 0.25 - (r === 5 ? 0.12 : 0);
      add(g, box(W - 0.1, 0.012, D - 0.12, std({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.3 })), cx, y, cz);
      add(g, box(W - 0.1, 0.035, 0.008, std({ color: 0x1d4ed8 })), cx, y + 0.012, cz + D / 2 - 0.07);
      fillShelf(g, items, cx - (W - 0.12) / 2, y + 0.006, cz + 0.2, 3);
    });
    // cửa kính viền đen + tay nắm
    const frame = std({ color: 0x0b0c0f, roughness: 0.4 });
    add(g, box(W, 0.05, 0.03, frame), cx, H - 0.38, cz + D / 2 + 0.02);
    add(g, box(W, 0.05, 0.03, frame), cx, 0.32, cz + D / 2 + 0.02);
    add(g, box(0.05, H - 0.7, 0.03, frame), cx - W / 2 + 0.025, 0.32 + (H - 0.7) / 2, cz + D / 2 + 0.02);
    add(g, box(0.05, H - 0.7, 0.03, frame), cx + W / 2 - 0.025, 0.32 + (H - 0.7) / 2, cz + D / 2 + 0.02);
    add(g, box(W - 0.1, H - 0.72, 0.01, std({ color: 0xdbeafe, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.6 })), cx, 0.32 + (H - 0.7) / 2, cz + D / 2 + 0.02).castShadow = false;
    add(g, box(0.025, 0.55, 0.03, std({ color: 0xf8fafc, metalness: 0.6, roughness: 0.2 })), cx - W / 2 + 0.08, 1.1, cz + D / 2 + 0.05);
    const coolLight = new T.PointLight(0xe0ecff, 0.5, 1.8); coolLight.position.set(cx, 1.1, cz + 0.8); g.add(coolLight);

    // ---------------- KỆ CVS: khung trắng, hông xanh, băng rôn xanh, 4 mâm ----------------
    const kx = -3.72, kz = 0.8, KW = 0.95, KH = 1.3; // kệ CVS 4 mâm, thấp hơn tủ VC (6 mâm)
    const white = std({ color: 0xf8fafc, roughness: 0.4 }), blue = std({ color: 0x0b4ea2, roughness: 0.35, metalness: 0.2 });
    add(g, box(KW, KH, 0.03, white), kx, KH / 2, kz - 0.24);
    add(g, box(0.05, KH, 0.5, blue), kx - KW / 2, KH / 2, kz);
    add(g, box(0.05, KH, 0.5, blue), kx + KW / 2, KH / 2, kz);
    const banner = headTex('cvs_head', ['#1d6fe0', '#0b4ea2'], 'ĐÃ CƠN KHÁT', 'PEPSI • 7UP • STING • MIRINDA', '#ffffff', '#fde047');
    add(g, box(KW + 0.08, 0.34, 0.05, std({ map: banner, emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: 0.25 })), kx, KH + 0.15, kz + 0.1);
    add(g, box(KW, 0.1, 0.5, blue), kx, 0.05, kz);
    const rowsCVS = [ // [cao độ mâm, hàng hoá] – từ trên xuống
      [1.06, [['sting', 'can', 6], ['pepsi', 'can', 6]]],
      [0.8, [['pepsi', 's', 6], ['sevenup', 's', 6]]],
      [0.5, [['teaplus', 'm', 5], ['sting', 'm', 6]]],
      [0.12, [['pepsi', 'l', 3], ['sevenup', 'l', 3], ['mirinda', 'l', 2]]]
    ];
    rowsCVS.forEach(([y, items]) => {
      add(g, box(KW - 0.06, 0.02, 0.46, white), kx, y, kz);
      add(g, box(KW - 0.06, 0.045, 0.01, std({ color: 0x1d4ed8 })), kx, y + 0.02, kz + 0.235);
      fillShelf(g, items, kx - (KW - 0.08) / 2, y + 0.011, kz + 0.16, 3);
    });
    const ring = add(g, new T.Mesh(new T.PlaneGeometry(2.4, 1.25), new T.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.22 })), -3.22, 0.005, 0.85);
    ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
  }

  function buildProps() {
    // xe máy đỗ 2 bên
    const bike = (x, z, ry, color) => {
      const b = new T.Group(), tire = std({ color: 0x111827, roughness: 0.8 }), body = std({ color, metalness: 0.4, roughness: 0.3 });
      [-0.55, 0.55].forEach(dx => { const w = new T.Mesh(new T.TorusGeometry(0.22, 0.06, 8, 18), tire); w.position.set(dx, 0.28, 0); b.add(w); });
      const f = new T.Mesh(new T.BoxGeometry(1.1, 0.24, 0.24), body); f.position.y = 0.52; b.add(f);
      const s = new T.Mesh(new T.BoxGeometry(0.6, 0.1, 0.26), tire); s.position.set(-0.12, 0.7, 0); b.add(s);
      b.position.set(x, 0, z); b.rotation.y = ry; b.traverse(o => { o.castShadow = !LITE; }); root.add(b);
    };
    bike(-5.3, 2.6, 0.5, 0xdc2626); bike(5.9, 2.5, -0.4, 0x334155);
  }

  function setupLights() {
    scene.add(new T.HemisphereLight(0xffffff, 0xb6a990, 0.75));
    const sun = new T.DirectionalLight(0xfff4e0, 0.9);
    sun.position.set(-6, 12, 10); sun.castShadow = !LITE;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
    scene.add(sun);
    [[-1.5, -1.2], [0.5, -1.2], [2.0, -1.0], [0.5, -2.4]].forEach(([x, z]) => { const p = new T.PointLight(0xfff1d6, 0.5, 5.5, 2); p.position.set(x, 2.55, z); scene.add(p); });
  }

  // ======================================================================
  // 6. KHỞI TẠO + CAMERA
  // ======================================================================
  function init(container, opts) {
    LITE = !!(opts && opts.lite);
    mountedEl = container;
    scene = new T.Scene();
    scene.background = new T.Color(0xdde9f7);
    scene.fog = new T.Fog(0xdde9f7, 18, 45);
    const w = container.clientWidth || innerWidth, h = container.clientHeight || innerHeight;
    camera = new T.PerspectiveCamera(42, w / h, 0.05, 120);
    renderer = new T.WebGLRenderer({ antialias: !LITE, powerPreference: LITE ? 'low-power' : 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(LITE ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = T.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    controls = new T.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 1.2; controls.maxDistance = 16;
    controls.addEventListener('start', () => { transitioning = false; });

    root = new T.Group(); beforeG = new T.Group(); afterG = new T.Group(); afterG.visible = false;
    scene.add(root, beforeG, afterG);
    setupLights();
    buildWorld(); buildBackShelves(); buildSachets(); buildCartonTower(); buildLeftRacks();
    buildHotzoneBefore(); buildRightRack(); buildHotzoneAfter(); buildProps();
    flush();

    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(container);
    addEventListener('resize', onResize);
    animate();
  }
  function onResize() {
    if (!mountedEl || !renderer) return;
    const w = mountedEl.clientWidth, h = mountedEl.clientHeight; if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
  }
  function animate() {
    requestAnimationFrame(animate);
    if (!mountedEl || !mountedEl.isConnected || mountedEl.offsetWidth === 0) return; // khung bị ẩn → không render
    if (transitioning) {
      camera.position.lerp(camTargetPos, 0.08); controls.target.lerp(camTargetLook, 0.08);
      if (camera.position.distanceTo(camTargetPos) < 0.02 && controls.target.distanceTo(camTargetLook) < 0.02) transitioning = false;
    }
    controls.update(); renderer.render(scene, camera);
  }
  // Khung hẹp/dọc (cột câu hỏi, điện thoại) → lùi camera để thấy trọn khu vực
  function setCamera(key) {
    const p = PRESETS[key]; if (!p) return;
    camTargetLook.fromArray(p.look); camTargetPos.fromArray(p.pos);
    const k = Math.min(1.6, Math.max(1, 1.45 / (camera ? camera.aspect : 1.78)));
    if (k > 1) camTargetPos.copy(camTargetLook).add(new T.Vector3().fromArray(p.pos).sub(camTargetLook).multiplyScalar(k));
    transitioning = true;
  }
  function setAfter(v) { isAfter = !!v; beforeG.visible = !isAfter; afterG.visible = isAfter; }

  window.PFSScene = {
    mounted: () => !!mountedEl,
    mount: (el, opts) => { if (mountedEl) return; init(el, opts); setCamera('corner'); camera.position.copy(camTargetPos); controls.target.copy(camTargetLook); },
    setAfter, setCamera, isAfter: () => isAfter, presets: Object.keys(PRESETS)
  };
})();
