/* Cảnh 3D "Tạp Hóa Thu Hà" – tách từ file gốc của BTC, dùng chung cho Audience & BTC.
   API: PFSScene.mount(container,{lite}) · setAfter(bool) · setCamera(key) · isAfter() */
(function(){
    const texCache = {};

    function getSignboardTexture() {
      if (texCache.signboard) return texCache.signboard;
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 256;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#f4efe6';
      ctx.fillRect(0, 0, 1024, 256);
      ctx.strokeStyle = '#d6cfc2';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 1016, 248);

      ctx.font = '900 88px Inter, Arial, sans-serif';
      ctx.textBaseline = 'middle';
      const t1 = 'TẠP HÓA ';
      const t2 = 'THU HÀ';
      const w1 = ctx.measureText(t1).width;
      const w2 = ctx.measureText(t2).width;
      const sx = (1024 - (w1 + w2)) / 2;

      ctx.fillStyle = '#0d2b61';
      ctx.fillText(t1, sx, 102);
      ctx.fillStyle = '#754822';
      ctx.fillText(t2, sx + w1, 102);

      ctx.font = '800 30px Inter, Arial, sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.fillText('BÁNH KẸO • NƯỚC GIẢI KHÁT • ĐỒ GIA DỤNG', 512, 174);

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 8;
      texCache.signboard = tex;
      return tex;
    }

    function getCartonTexture(brand) {
      if (texCache['carton_' + brand]) return texCache['carton_' + brand];
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');

      const specs = {
        vinamilk: { bg: '#0055a5', stripe: '#38bdf8', fg: '#ffffff', sub: '#bae6fd', title: 'Vinamilk', desc: '100% SỮA TƯƠI • 48 HỘP' },
        th_milk:  { bg: '#f8fafc', stripe: '#0284c7', fg: '#0369a1', sub: '#0f172a', title: 'TH true MILK', desc: 'SỮA TƯƠI SẠCH • 48 HỘP' },
        coca:     { bg: '#dc2626', stripe: '#991b1b', fg: '#ffffff', sub: '#fecaca', title: 'Coca-Cola', desc: 'ORIGINAL TASTE • 24 LON' },
        milo:     { bg: '#15803d', stripe: '#facc15', fg: '#ffffff', sub: '#fef08a', title: 'MILO', desc: 'NĂNG LƯỢNG BỀN BỈ • 48 HỘP' },
        pepsi:    { bg: '#004B93', stripe: '#ef4444', fg: '#ffffff', sub: '#bae6fd', title: 'PEPSI', desc: 'SẢNG KHOÁI • 24 LON' },
        fanta:    { bg: '#ea580c', stripe: '#facc15', fg: '#ffffff', sub: '#fef08a', title: 'FANTA', desc: 'HƯƠNG CAM • 24 LON' },
        sprite:   { bg: '#16a34a', stripe: '#facc15', fg: '#ffffff', sub: '#dcfce7', title: 'Sprite', desc: 'HƯƠNG CHANH TỰ NHIÊN' },
        sevenup:  { bg: '#22c55e', stripe: '#fde047', fg: '#ffffff', sub: '#fef9c3', title: '7UP', desc: 'CHANH TƯƠI MÁT LẠNH' },
        chocopie: { bg: '#991b1b', stripe: '#f59e0b', fg: '#ffffff', sub: '#fde68a', title: 'ChocoPie', desc: 'ORION • TÌNH CẢM ĐONG ĐẦY' },
        cosy:     { bg: '#b91c1c', stripe: '#fde047', fg: '#fde047', sub: '#ffffff', title: 'COSY', desc: 'BÁNH QUY BƠ THƠM NGON' },
        haohao:   { bg: '#d97706', stripe: '#ec4899', fg: '#ffffff', sub: '#fef3c7', title: 'Hảo Hảo', desc: 'MÌ TÔM CHUA CAY • 30 GÓI' },
        omachi:   { bg: '#b45309', stripe: '#dc2626', fg: '#fef08a', sub: '#ffffff', title: 'Omachi', desc: 'MÌ KHOAI TÂY • XỐT BÒ HẦM' }
      };

      const s = specs[brand] || specs.pepsi;
      ctx.fillStyle = s.bg;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = s.stripe;
      ctx.fillRect(0, 0, 512, 26);
      ctx.fillRect(0, 230, 512, 26);

      ctx.fillStyle = s.fg;
      ctx.font = '900 68px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.title, 256, 114);

      ctx.fillStyle = s.sub;
      ctx.font = '800 24px Inter, Arial, sans-serif';
      ctx.fillText(s.desc, 256, 178);

      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 504, 248);

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      texCache['carton_' + brand] = tex;
      return tex;
    }

    function getNoodleTexture(variant) {
      if (texCache['noodle_' + variant]) return texCache['noodle_' + variant];
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');

      const map = {
        haohao_pink: { bg: '#ec4899', oval: '#fde047', fg: '#be185d', title: 'Hảo Hảo', sub: 'TÔM CHUA CAY' },
        bamien:      { bg: '#dc2626', oval: '#facc15', fg: '#991b1b', title: '3 MIỀN', sub: 'MÌ TÔM CHUA CAY' },
        omachi:      { bg: '#f59e0b', oval: '#b91c1c', fg: '#ffffff', title: 'Omachi', sub: 'XỐT BÒ HẦM' },
        poca:        { bg: '#dc2626', oval: '#1d4ed8', fg: '#fde047', title: 'Poca', sub: 'SNACK KHOAI TÂY' },
        lays:        { bg: '#facc15', oval: '#dc2626', fg: '#ffffff', title: "Lay's", sub: 'KHOAI TÂY TỰ NHIÊN' },
        oishi:       { bg: '#16a34a', oval: '#fde047', fg: '#14532d', title: 'Oishi', sub: 'SNACK BẮP NGỌT' },
        oishi_red:   { bg: '#ea580c', oval: '#ffffff', fg: '#dc2626', title: 'Oishi', sub: 'SNACK TÔM CAY' }
      };
      const cfg = map[variant] || map.haohao_pink;

      ctx.fillStyle = cfg.bg;
      ctx.fillRect(0, 0, 256, 256);
      // Top & bottom crimped seal bands
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, 0, 256, 18);
      ctx.fillRect(0, 238, 256, 18);

      ctx.fillStyle = cfg.oval;
      ctx.beginPath();
      ctx.ellipse(128, 108, 106, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = cfg.fg;
      ctx.font = '900 44px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.title, 128, 122);

      // Golden chip/noodle graphic accent at bottom
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(128, 198, 72, 24, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.font = '800 17px Inter, Arial, sans-serif';
      ctx.fillText(cfg.sub, 128, 204);

      const tex = new THREE.CanvasTexture(c);
      texCache['noodle_' + variant] = tex;
      return tex;
    }

    function getHouseholdLabelTexture(brand) {
      if (texCache['hh_' + brand]) return texCache['hh_' + brand];
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');

      if (brand === 'sunlight') {
        ctx.fillStyle = '#84cc16';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(128, 118, 98, 62, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        ctx.font = '900 42px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Sunlight', 128, 126);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 20px Inter, Arial, sans-serif';
        ctx.fillText('NƯỚC RỬA CHÉN', 128, 212);
      } else if (brand === 'cif') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(128, 115, 86, 62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 58px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Cif', 128, 134);
        ctx.fillStyle = '#15803d';
        ctx.font = '800 20px Inter, Arial, sans-serif';
        ctx.fillText('KEM TẨY ĐA NĂNG', 128, 212);
      } else if (brand === 'comfort_pink') {
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(128, 122, 102, 54, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#be185d';
        ctx.font = '900 38px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Comfort', 128, 132);
        ctx.fillStyle = '#fdf2f8';
        ctx.font = '800 19px Inter, Arial, sans-serif';
        ctx.fillText('NƯỚC XẢ VẢI', 128, 212);
      } else if (brand === 'comfort_blue') {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(128, 122, 102, 54, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e3a8a';
        ctx.font = '900 38px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Comfort', 128, 132);
        ctx.fillStyle = '#dbeafe';
        ctx.font = '800 19px Inter, Arial, sans-serif';
        ctx.fillText('NƯỚC XẢ VẢI', 128, 212);
      } else {
        // Sunlight yellow refill pouch
        ctx.fillStyle = '#facc15';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(128, 118, 94, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 36px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Sunlight', 128, 128);
        ctx.fillStyle = '#713f12';
        ctx.font = '800 19px Inter, Arial, sans-serif';
        ctx.fillText('TÚI TIẾT KIỆM', 128, 212);
      }

      const tex = new THREE.CanvasTexture(c);
      texCache['hh_' + brand] = tex;
      return tex;
    }

    function getCondimentLabelTexture(brand) {
      if (texCache['cond_' + brand]) return texCache['cond_' + brand];
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      if (brand === 'namngu') {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = '#991b1b';
        ctx.font = '900 34px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NAM NGƯ', 128, 56);
        ctx.fillStyle = '#78350f';
        ctx.font = '800 20px Inter, Arial, sans-serif';
        ctx.fillText('NƯỚC MẮM', 128, 96);
      } else if (brand === 'chinsu') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = '#dc2626';
        ctx.font = '900 36px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CHIN-SU', 128, 56);
        ctx.fillStyle = '#b91c1c';
        ctx.font = '800 20px Inter, Arial, sans-serif';
        ctx.fillText('TƯƠNG ỚT', 128, 96);
      } else {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = '#1e293b';
        ctx.font = '900 32px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('XÌ DẦU', 128, 56);
        ctx.fillStyle = '#991b1b';
        ctx.font = '800 20px Inter, Arial, sans-serif';
        ctx.fillText('NƯỚC TƯƠNG', 128, 96);
      }
      const tex = new THREE.CanvasTexture(c);
      texCache['cond_' + brand] = tex;
      return tex;
    }

    function getMeshBasketTexture(hexColor) {
      if (texCache['basket_' + hexColor]) return texCache['basket_' + hexColor];
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = hexColor;
      ctx.fillRect(0, 0, 256, 128);
      // Solid top rim & bottom band
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 0, 256, 16);
      // Woven lattice holes
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      for (let y = 24; y < 114; y += 16) {
        for (let x = 10; x < 246; x += 18) {
          ctx.fillRect(x, y, 10, 10);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      texCache['basket_' + hexColor] = tex;
      return tex;
    }

    function getBottleLabelTexture(sku) {
      if (texCache['sku_' + sku]) return texCache['sku_' + sku];
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');

      const map = {
        pepsi:    { bg: '#004B93', fg: '#ffffff', text: 'PEPSI' },
        sevenup:  { bg: '#16a34a', fg: '#ffffff', text: '7UP' },
        sting_red:{ bg: '#dc2626', fg: '#fde047', text: 'STING' },
        teaplus:  { bg: '#84cc16', fg: '#1a2e05', text: 'TEA+' },
        aquafina: { bg: '#0284c7', fg: '#ffffff', text: 'AQUAFINA' },
        mirinda:  { bg: '#f97316', fg: '#ffffff', text: 'MIRINDA' },
        coca:     { bg: '#dc2626', fg: '#ffffff', text: 'Coca-Cola' },
        fanta:    { bg: '#ea580c', fg: '#ffffff', text: 'FANTA' },
        sprite:   { bg: '#15803d', fg: '#ffffff', text: 'Sprite' },
        lavie:    { bg: '#0ea5e9', fg: '#ffffff', text: 'LaVie' },
        neptune:  { bg: '#facc15', fg: '#b91c1c', text: 'Neptune' },
        namngu:   { bg: '#7f1d1d', fg: '#fde047', text: 'NAM NGƯ' },
        chinsu:   { bg: '#dc2626', fg: '#ffffff', text: 'CHIN-SU' },
        sunlight: { bg: '#eab308', fg: '#15803d', text: 'Sunlight' },
        cif:      { bg: '#16a34a', fg: '#ffffff', text: 'Cif' },
        comfort:  { bg: '#ec4899', fg: '#ffffff', text: 'Comfort' },
        ongtho:   { bg: '#fef3c7', fg: '#b91c1c', text: 'ÔNG THỌ' }
      };
      const cfg = map[sku] || map.pepsi;
      ctx.fillStyle = cfg.bg;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = cfg.fg;
      ctx.font = '900 38px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.text, 128, 64);

      const tex = new THREE.CanvasTexture(c);
      texCache['sku_' + sku] = tex;
      return tex;
    }

    function getSachetStripTexture(brand) {
      if (texCache['strip_' + brand]) return texCache['strip_' + brand];
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 512;
      const ctx = c.getContext('2d');
      const styles = {
        downy:   { bg: '#0284c7', fg: '#ffffff', label: 'Downy' },
        comfort: { bg: '#38bdf8', fg: '#0f172a', label: 'Comfort' },
        omo:     { bg: '#dc2626', fg: '#fde047', label: 'OMO' },
        sunsilk: { bg: '#ec4899', fg: '#ffffff', label: 'Sunsilk' },
        clear:   { bg: '#1d4ed8', fg: '#ffffff', label: 'CLEAR' },
        snack:   { bg: '#f97316', fg: '#fef08a', label: 'Oishi' }
      };
      const st = styles[brand] || styles.downy;
      ctx.fillStyle = st.bg;
      ctx.fillRect(0, 0, 128, 512);
      for (let i = 0; i < 6; i++) {
        const y = i * 85;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(8, y + 6, 112, 74);
        ctx.fillStyle = st.fg;
        ctx.font = '900 22px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(st.label, 64, y + 48);
      }
      const tex = new THREE.CanvasTexture(c);
      texCache['strip_' + brand] = tex;
      return tex;
    }

    function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius, color) {
      let rot = (Math.PI / 2) * 3;
      let x = cx;
      let y = cy;
      const step = Math.PI / spikes;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;
        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
      }
      ctx.lineTo(cx, cy - outerRadius);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    function createTileTexture(baseColor, lineColor, cols, rows) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 3;
      for (let x = 0; x <= 512; x += 512 / cols) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      for (let y = 0; y <= 512; y += 512 / rows) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function createCoolerHeaderTexture() {
      if (texCache.coolerHeader) return texCache.coolerHeader;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(0, '#004B93');
      g.addColorStop(1, '#0284c7');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PEPSI • STING • TEA+', 256, 56);
      ctx.fillStyle = '#fde047';
      ctx.font = '800 20px Inter, Arial, sans-serif';
      ctx.fillText('VSC COOLER • PURITY & FULL CHARGE', 256, 98);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      texCache.coolerHeader = tex;
      return tex;
    }

    function createCvsHeaderTexture() {
      if (texCache.cvsHeader) return texCache.cvsHeader;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0b2559';
      ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 110, 512, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 42px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ĐẦU KỆ CVS • HERO SKU', 256, 62);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      texCache.cvsHeader = tex;
      return tex;
    }

    function getCoolerHeaderTexture() {
      return createCoolerHeaderTexture();
    }

    function getCvsHeaderTexture() {
      return createCvsHeaderTexture();
    }
    let scene, camera, renderer, controls;
    let hotzoneAfterGroup, hotzoneBeforeGroup;
    let isPfsInstalled = false;
    let selectedAnswer = null;

    // Camera transition state
    let camTargetPos = new THREE.Vector3(-4.8, 2.5, 8.2);
    let camTargetLook = new THREE.Vector3(0.3, 1.55, 0.4);
    let isTransitioningCam = false;

    const CAMERA_PRESETS = {
      corner:  { pos: new THREE.Vector3(-4.8, 2.5, 8.2), look: new THREE.Vector3(0.3, 1.55, 0.4) },
      cartons: { pos: new THREE.Vector3(0.1, 1.75, 3.6), look: new THREE.Vector3(0.0, 1.35, -0.3) },
      noodles: { pos: new THREE.Vector3(-3.4, 1.65, 4.3), look: new THREE.Vector3(-2.1, 1.1, 1.1) },
      hotzone: { pos: new THREE.Vector3(2.4, 1.75, 4.4), look: new THREE.Vector3(1.3, 1.2, 1.35) }
    };

    let mountedEl = null;
    function init3DScene(container, opts) {
      opts = opts || {};
      const lite = !!opts.lite;
      mountedEl = container;
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xdbeafe);
      scene.fog = new THREE.FogExp2(0xdbeafe, 0.022);
      const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
      camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
      camera.position.copy(camTargetPos);
      renderer = new THREE.WebGLRenderer({ antialias: !lite, powerPreference: lite ? 'low-power' : 'high-performance' });
      renderer.setSize(w, h);
      renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !lite;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      container.appendChild(renderer.domElement);
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.target.copy(camTargetLook);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.minDistance = 2.0;
      controls.maxDistance = 18.0;
      controls.addEventListener('start', () => { isTransitioningCam = false; });
      setupLights();
      buildEnvironment();
      buildShopArchitecture();
      buildCartonTower();
      buildHangingSachets();
      buildNoodleAndGroceryRacks();
      buildBeforeHotzoneItems();
      buildPfsHotzoneEquipment();
      buildMotorbikesAndProps();
      if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(container);
      window.addEventListener('resize', onResize);
      animate();
    }
    function setupLights() {
      const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.85);
      hemi.position.set(0, 15, 0);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xfffbeb, 0.95);
      sun.position.set(-8, 14, 10);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 35;
      const d = 10;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      scene.add(sun);

      // Warm interior shop light
      const shopLight = new THREE.PointLight(0xfef3c7, 0.9, 9);
      shopLight.position.set(0.3, 2.7, -0.4);
      scene.add(shopLight);
    }

    function buildEnvironment() {
      // Asphalt road
      const roadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(45, 45), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.receiveShadow = true;
      scene.add(road);

      // Dashed road markings
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      for (let x = -16; x <= 16; x += 2.6) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.12), lineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(x, 0.005, 5.6);
        scene.add(dash);
      }

      // Corner Sidewalk Pavement
      const tileTex = createTileTexture('#cbd5e1', '#94a3b8', 12, 12);
      tileTex.repeat.set(6, 6);
      const sidewalkMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.8 });
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.14, 9.5), sidewalkMat);
      sidewalk.position.set(-0.5, 0.07, -0.5);
      sidewalk.receiveShadow = true;
      scene.add(sidewalk);

      // Curb edges
      const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
      const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.15, 0.18), curbMat);
      frontCurb.position.set(-0.5, 0.075, 4.25);
      scene.add(frontCurb);
    }

    function buildShopArchitecture() {
      const building = new THREE.Group();

      // Main corner building body
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.85 });
      const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
      const awningMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65, side: THREE.DoubleSide });

      // Interior shop shell & tiled floor
      const floorMat = new THREE.MeshStandardMaterial({
        map: createTileTexture('#e2e8f0', '#94a3b8', 8, 8),
        roughness: 0.5
      });
      const shopFloor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 3.8), floorMat);
      shopFloor.position.set(0.3, 0.17, -1.1);
      shopFloor.receiveShadow = true;
      building.add(shopFloor);

      // Back & side interior walls
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.8, 0.2), wallMat);
      backWall.position.set(0.3, 2.04, -2.9);
      backWall.receiveShadow = true;
      building.add(backWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 4.0), wallMat);
      rightWall.position.set(3.2, 2.04, -1.0);
      rightWall.receiveShadow = true;
      building.add(rightWall);

      // Left corner wing structure
      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.8, 4.1), wallMat);
      leftWing.position.set(-3.6, 2.04, -1.15);
      leftWing.castShadow = true;
      leftWing.receiveShadow = true;
      building.add(leftWing);

      // Left corner glass door & windows
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.45,
        roughness: 0.1,
        metalness: 0.3
      });
      const sideDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.25, 1.15), darkFrameMat);
      sideDoorFrame.position.set(-2.38, 1.28, -0.15);
      const sideDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 1.0), glassMat);
      sideDoorGlass.position.set(-2.38, 1.28, -0.15);
      building.add(sideDoorFrame, sideDoorGlass);

      // Upper facade & Main Signboard: TẠP HÓA THU HÀ
      const upperHeader = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.1, 0.3), wallMat);
      upperHeader.position.set(-0.75, 3.35, 0.72);
      upperHeader.castShadow = true;
      building.add(upperHeader);

      const signMat = new THREE.MeshStandardMaterial({ map: getSignboardTexture(), roughness: 0.35 });
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 0.08), signMat);
      signBoard.position.set(0.35, 3.02, 0.88);
      signBoard.castShadow = true;
      building.add(signBoard);

      // Dark side fascia panels next to signboard
      const leftFascia = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.08), darkFrameMat);
      leftFascia.position.set(-2.48, 3.02, 0.88);
      const rightFascia = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.08), darkFrameMat);
      rightFascia.position.set(2.95, 3.02, 0.88);
      building.add(leftFascia, rightFascia);

      // Navy Blue Retractable Front Awning
      const frontAwning = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.05, 1.25), awningMat);
      frontAwning.position.set(0.25, 3.45, 1.42);
      frontAwning.rotation.x = 0.22;
      frontAwning.castShadow = true;
      building.add(frontAwning);

      // Left Side Navy Awning
      const leftAwning = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 3.9), awningMat);
      leftAwning.position.set(-5.25, 3.15, -1.1);
      leftAwning.rotation.z = -0.22;
      leftAwning.castShadow = true;
      building.add(leftAwning);

      // Checkout counter with POS screen & QR payment stand inside right
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, 0.62), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
      counter.position.set(1.85, 0.61, -0.55);
      building.add(counter);

      // POS monitor & QR stand on counter
      const posScreen = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.04), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      posScreen.position.set(2.05, 1.22, -0.45);
      posScreen.rotation.y = -0.3;
      const qrStand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.02), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      qrStand.position.set(1.65, 1.16, -0.42);
      building.add(posScreen, qrStand);

      scene.add(building);
    }

    // ============================================================================
    // 3. PRODUCT DISPLAYS: VINAMILK, TH, COCA, PEPSI, MILO, CHOCOPIE, COSY
    // ============================================================================
    function createCartonBox(brand, w = 0.44, h = 0.25, d = 0.34) {
      const tex = getCartonTexture(brand);
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
      const sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    function buildCartonTower() {
      const tower = new THREE.Group();
      // Exact carton stacks matching image_99636d.png
      const columns = [
        { x: -0.78, brands: ['coca', 'coca', 'coca', 'th_milk', 'vinamilk'] },
        { x: -0.31, brands: ['pepsi', 'pepsi', 'pepsi', 'pepsi', 'pepsi'] },
        { x: 0.16,  brands: ['sevenup', 'sprite', 'pepsi', 'pepsi', 'sevenup', 'milo'] },
        { x: 0.63,  brands: ['fanta', 'fanta', 'fanta', 'fanta', 'fanta'] },
        { x: 1.10,  brands: ['cosy', 'cosy', 'cosy', 'chocopie', 'chocopie'] }
      ];

      columns.forEach(col => {
        col.brands.forEach((b, idx) => {
          const box = createCartonBox(b, 0.45, 0.25, 0.34);
          box.position.set(col.x, 0.16 + 0.125 + idx * 0.252, -0.35);
          tower.add(box);
        });
      });

      // Floor 1.5L PET bottle rows in front of carton tower (Coca-Cola, Pepsi, Sprite, Fanta)
      const petSkus = ['coca', 'coca', 'pepsi', 'pepsi', 'sprite', 'sprite', 'fanta', 'coca', 'pepsi', 'sprite'];
      petSkus.forEach((sku, i) => {
        const bottle = createPetBottle(sku, 0.052, 0.34);
        bottle.position.set(-1.35 + i * 0.145, 0.16, 0.02);
        tower.add(bottle);
      });

      // Back steel supermarket shelves behind carton tower
      const backShelf = new THREE.Group();
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 });
      for (let sy = 0.35; sy <= 1.75; sy += 0.35) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 0.4), frameMat);
        board.position.set(0.3, sy, -0.95);
        backShelf.add(board);

        for (let ix = 0; ix < 16; ix++) {
          const skuList = ['pepsi', 'sevenup', 'sting_red', 'teaplus', 'coca', 'fanta', 'sprite', 'neptune'];
          const item = createPetBottle(skuList[(ix + Math.round(sy * 10)) % skuList.length], 0.042, 0.22);
          item.position.set(-1.65 + ix * 0.25, sy + 0.015, -0.9);
          backShelf.add(item);
        }
      }
      tower.add(backShelf);
      scene.add(tower);
    }

    function createPetBottle(sku, radius, height) {
      const g = new THREE.Group();
      const colors = {
        pepsi: 0x0f172a,
        sevenup: 0x16a34a,
        sting_red: 0xdc2626,
        teaplus: 0xd97706,
        aquafina: 0xbae6fd,
        mirinda: 0xf97316,
        coca: 0x1e1b18,
        fanta: 0xf97316,
        sprite: 0x16a34a,
        lavie: 0xe0f2fe,
        neptune: 0xfde047,
        namngu: 0x7f1d1d,
        chinsu: 0xdc2626,
        sunlight: 0xfacc15,
        cif: 0x22c55e,
        comfort: 0xf472b6,
        ongtho: 0xfef3c7
      };
      const bodyMat = new THREE.MeshStandardMaterial({
        color: colors[sku] || 0x1d4ed8,
        roughness: 0.22,
        metalness: 0.1
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height * 0.78, 12), bodyMat);
      body.position.y = height * 0.39;
      body.castShadow = true;

      const labelMat = new THREE.MeshStandardMaterial({ map: getBottleLabelTexture(sku), roughness: 0.35 });
      const label = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, height * 0.42, 12), labelMat);
      label.position.y = height * 0.42;

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.45, height * 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      cap.position.y = height * 0.85;

      g.add(body, label, cap);
      return g;
    }

    // ============================================================================
    // 4. HANGING SACHET STRIPS (DOWNY, COMFORT, OMO, SUNSILK, CLEAR, OISHI)
    // ============================================================================
    function buildHangingSachets() {
      const hangers = new THREE.Group();
      const brands = ['downy', 'comfort', 'omo', 'sunsilk', 'clear', 'snack'];

      // Overhead curtain of hanging sachet strips across entrance (3 tiers matching image_9a4790.png)
      for (let col = 0; col < 24; col++) {
        const x = -1.85 + col * 0.195;
        const mat = new THREE.MeshStandardMaterial({ map: getSachetStripTexture(brands[col % brands.length]), roughness: 0.4 });
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.88, 0.025), mat);
        strip.position.set(x, 1.98, 0.64);
        strip.castShadow = true;
        hangers.add(strip);
      }

      // Secondary hanging strips on left side pillar
      for (let col = 0; col < 5; col++) {
        const mat = new THREE.MeshStandardMaterial({ map: getSachetStripTexture(col % 2 === 0 ? 'snack' : 'omo'), roughness: 0.4 });
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.78, 0.025), mat);
        strip.position.set(-2.22 + col * 0.19, 1.82, 0.85);
        strip.castShadow = true;
        hangers.add(strip);
      }

      scene.add(hangers);
    }

    // ============================================================================
    // 5. NOODLE & COOKING OIL STAINLESS RACKS + LAVIE, HAO HAO & OMACHI CARTONS
    // ============================================================================
    function buildNoodleAndGroceryRacks() {
      const group = new THREE.Group();
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });

      // Two tiered stainless steel racks on left sidewalk matching image_99636d.png
      const racks = [
        { x: -3.15, z: 1.45, w: 1.35, h: 0.88, d: 0.62, shelves: 2 },
        { x: -1.85, z: 1.15, w: 1.35, h: 1.22, d: 0.62, shelves: 3 }
      ];

      racks.forEach((r, rIdx) => {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, r.h, 8), steelMat);
          post.position.set(r.x + dx * (r.w / 2 - 0.02), 0.15 + r.h / 2, r.z + dz * (r.d / 2 - 0.02));
          group.add(post);
        });

        for (let s = 0; s < r.shelves; s++) {
          const sy = 0.25 + s * (r.h / r.shelves);
          const tray = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.025, r.d), steelMat);
          tray.position.set(r.x, sy, r.z);
          tray.castShadow = true;
          tray.receiveShadow = true;
          group.add(tray);

          const cols = 7;
          for (let c = 0; c < cols; c++) {
            const px = r.x - r.w / 2 + 0.12 + c * ((r.w - 0.24) / (cols - 1));
            if (rIdx === 1 && s === 2) {
              // Top shelf: Neptune Cooking Oil (left) & Nam Ngu / Chin-su sauces (right)
              const sku = c < 3 ? 'neptune' : (c < 5 ? 'namngu' : 'chinsu');
              const b = createPetBottle(sku, c < 3 ? 0.062 : 0.042, c < 3 ? 0.30 : 0.24);
              b.position.set(px, sy + 0.012, r.z + 0.08);
              group.add(b);
            } else if (rIdx === 1 && s === 0) {
              // Bottom shelf: Coca-Cola, Fanta, Sprite, LaVie bottles
              const skus = ['coca', 'coca', 'fanta', 'fanta', 'sprite', 'lavie', 'lavie'];
              const b = createPetBottle(skus[c % skus.length], 0.046, 0.25);
              b.position.set(px, sy + 0.012, r.z + 0.12);
              group.add(b);
            } else {
              // Noodle packs & cup noodles (Hao Hao, 3 Mien, Omachi)
              const variants = ['haohao_pink', 'bamien', 'omachi', 'haohao_pink'];
              const packMat = new THREE.MeshStandardMaterial({ map: getNoodleTexture(variants[(c + s) % variants.length]), roughness: 0.4 });
              const pack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.22), packMat);
              pack.position.set(px, sy + 0.09, r.z + 0.08);
              pack.castShadow = true;
              group.add(pack);
            }
          }
        }
      });

      // Shrink-wrapped LaVie water bottle bundles on far left
      for (let wy = 0; wy < 2; wy++) {
        const laviePack = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.32, 0.36),
          new THREE.MeshStandardMaterial({ map: getBottleLabelTexture('lavie'), transparent: true, opacity: 0.88, roughness: 0.2 })
        );
        laviePack.position.set(-4.08, 0.31 + wy * 0.32, 1.55);
        laviePack.castShadow = true;
        group.add(laviePack);
      }

      // Stacked Hao Hao & Omachi noodle cartons next to stainless rack
      const omachiBox = createCartonBox('omachi', 0.44, 0.26, 0.34);
      omachiBox.position.set(-0.92, 0.28, 1.25);
      const haohaoBox = createCartonBox('haohao', 0.44, 0.26, 0.34);
      haohaoBox.position.set(-0.92, 0.54, 1.25);
      group.add(omachiBox, haohaoBox);

      scene.add(group);
    }

    // ============================================================================
    // 6. HOT-ZONE BEFORE (POCA TABLE, RED LAY'S/SUNLIGHT RACK, RICE & ONG THO)
    // ============================================================================
    function createBaggedBread(w = 0.24, h = 0.26, d = 0.22, bunRows = 3) {
      const g = new THREE.Group();
      const breadMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78 });
      const crustTopMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });

      // Golden baked bread buns stacked inside
      for (let r = 0; r < bunRows; r++) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(w * 0.38, 12, 10), r % 2 === 0 ? breadMat : crustTopMat);
        bun.scale.set(1.05, 0.52, 0.95);
        bun.position.set(0, 0.04 + r * (h * 0.24), 0);
        bun.castShadow = true;
        g.add(bun);
      }

      // Clear crinkled poly bag wrapper + tied bunny-ear top knot
      const bagMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.34,
        roughness: 0.15,
        metalness: 0.05
      });
      const bagBody = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.82, d), bagMat);
      bagBody.position.y = h * 0.41;
      g.add(bagBody);

      const bagKnot = new THREE.Mesh(new THREE.ConeGeometry(w * 0.22, h * 0.24, 8), bagMat);
      bagKnot.position.y = h * 0.92;
      g.add(bagKnot);

      return g;
    }

    function createSnackBag(variant, w = 0.17, h = 0.25, d = 0.09) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: getNoodleTexture(variant),
        roughness: 0.28,
        metalness: 0.12
      });
      // Puffed pillow-bag silhouette using scaled cylinder so it looks like a real chip pouch, not a rigid box
      const geo = new THREE.CylinderGeometry(w * 0.5, w * 0.5, h, 14, 1);
      geo.scale(1.0, 1.0, d / w);
      const pouch = new THREE.Mesh(geo, mat);
      pouch.position.y = h * 0.5;
      pouch.castShadow = true;
      g.add(pouch);
      return g;
    }

    function createDetergentJug(brand, w = 0.16, h = 0.30, d = 0.12) {
      const g = new THREE.Group();
      const bodyColors = {
        sunlight: 0x84cc16,
        cif: 0xf8fafc,
        comfort_pink: 0xf472b6,
        comfort_blue: 0x1d4ed8
      };
      const capColors = {
        sunlight: 0xfacc15,
        cif: 0x16a34a,
        comfort_pink: 0xdb2777,
        comfort_blue: 0x1e3a8a
      };
      const bodyMat = new THREE.MeshStandardMaterial({
        color: bodyColors[brand] || 0x84cc16,
        roughness: 0.32
      });
      const labelMat = new THREE.MeshStandardMaterial({
        map: getHouseholdLabelTexture(brand),
        roughness: 0.3
      });

      // Main flattened jug body
      const mainBody = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, h * 0.78, d), bodyMat);
      mainBody.position.set(-w * 0.08, h * 0.39, 0);
      mainBody.castShadow = true;
      g.add(mainBody);

      // Front product brand sticker
      const sticker = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, h * 0.62), labelMat);
      sticker.position.set(-w * 0.08, h * 0.40, d * 0.505);
      g.add(sticker);

      // Side molded carry handle (distinct detergent/softener jug shape!)
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h * 0.46, d * 0.55), bodyMat);
      handleBar.position.set(w * 0.36, h * 0.46, 0);
      const handleTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, h * 0.1, d * 0.55), bodyMat);
      handleTop.position.set(w * 0.28, h * 0.68, 0);
      const handleBot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, h * 0.1, d * 0.55), bodyMat);
      handleBot.position.set(w * 0.28, h * 0.24, 0);
      g.add(handleBar, handleTop, handleBot);

      // Screw cap on top
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(w * 0.16, w * 0.18, h * 0.14, 12),
        new THREE.MeshStandardMaterial({ color: capColors[brand] || 0xfacc15, roughness: 0.4 })
      );
      cap.position.set(-w * 0.1, h * 0.85, 0);
      g.add(cap);

      return g;
    }

    function createRefillPouch(brand, w = 0.15, h = 0.23, d = 0.08) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: getHouseholdLabelTexture(brand),
        roughness: 0.3
      });
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      pouch.position.y = h * 0.5;
      pouch.castShadow = true;
      // Angled corner nozzle spout
      const spout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.016, 0.04, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      spout.position.set(w * 0.32, h + 0.015, 0);
      spout.rotation.z = -0.45;
      g.add(pouch, spout);
      return g;
    }

    function createCondimentBottle(brand) {
      const g = new THREE.Group();
      const isChili = brand === 'chinsu';
      const liquidMat = new THREE.MeshStandardMaterial({
        color: isChili ? 0xb91c1c : 0x271308, // Rich chili red or dark soy/fish sauce brown
        roughness: 0.2
      });
      // Lower cylindrical body
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.14, 12), liquidMat);
      lower.position.y = 0.07;
      lower.castShadow = true;
      // Long tapered slender neck (characteristic of fish sauce / soy sauce / chili sauce bottles)
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.035, 0.10, 12), liquidMat);
      neck.position.y = 0.19;
      // Bright yellow or red flip cap
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.028, 10),
        new THREE.MeshStandardMaterial({ color: isChili ? 0xfacc15 : 0xdc2626 })
      );
      cap.position.y = 0.252;
      // Label wrap
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0385, 0.0385, 0.085, 12),
        new THREE.MeshStandardMaterial({ map: getCondimentLabelTexture(brand), roughness: 0.35 })
      );
      label.position.y = 0.075;
      g.add(lower, neck, cap, label);
      return g;
    }

    function createMeshBasket(w, h, d, hexColor) {
      const mat = new THREE.MeshStandardMaterial({
        map: getMeshBasketTexture(hexColor),
        roughness: 0.45
      });
      const basket = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      basket.castShadow = true;
      basket.receiveShadow = true;
      return basket;
    }

    function buildBeforeHotzoneItems() {
      hotzoneBeforeGroup = new THREE.Group();
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.28 });

      // 1. Stainless Steel Display Table in Front-Right Hot-zone (matching image_99d40b.png)
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.04, 0.88), steelMat);
      tableTop.position.set(0.95, 0.72, 1.42);
      tableTop.castShadow = true;
      hotzoneBeforeGroup.add(tableTop);

      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.58, 0.04), steelMat);
        leg.position.set(0.95 + dx * 0.98, 0.43, 1.42 + dz * 0.38);
        hotzoneBeforeGroup.add(leg);
      });

      // Left end of table: 2 Stacks of Clear Bagged Hamburger/Sweet Bread Buns (no basket)
      for (let s = 0; s < 2; s++) {
        const breadStack = createBaggedBread(0.25, 0.30, 0.25, 4);
        breadStack.position.set(0.06 + s * 0.27, 0.74, 1.54);
        hotzoneBeforeGroup.add(breadStack);
      }

      // 5 Mesh Baskets across the table top:
      // Basket 1 (Red): Puffed Poca potato chip bags
      // Basket 2 (Cream): Puffed Poca bags & bread
      // Basket 3 (Light Yellow), Basket 4 (Blue), Basket 5 (Red): Bagged Golden Bread Loaves
      const tableBaskets = [
        { x: 0.62, color: '#dc2626', content: 'poca' },
        { x: 1.00, color: '#fef3c7', content: 'poca_bread' },
        { x: 1.36, color: '#fef08a', content: 'bread' },
        { x: 1.66, color: '#2563eb', content: 'bread' },
        { x: 1.94, color: '#ef4444', content: 'bread' }
      ];

      tableBaskets.forEach(tb => {
        const bMesh = createMeshBasket(0.32, 0.16, 0.38, tb.color);
        bMesh.position.set(tb.x, 0.82, 1.46);
        hotzoneBeforeGroup.add(bMesh);

        if (tb.content === 'poca') {
          for (let p = 0; p < 2; p++) {
            const bag = createSnackBag('poca', 0.16, 0.24, 0.09);
            bag.position.set(tb.x - 0.06 + p * 0.12, 0.86, 1.48 - p * 0.06);
            bag.rotation.x = -0.18;
            hotzoneBeforeGroup.add(bag);
          }
        } else if (tb.content === 'poca_bread') {
          const bag = createSnackBag('poca', 0.16, 0.24, 0.09);
          bag.position.set(tb.x - 0.05, 0.86, 1.48);
          bag.rotation.x = -0.15;
          const br = createBaggedBread(0.20, 0.24, 0.20, 3);
          br.position.set(tb.x + 0.05, 0.86, 1.42);
          hotzoneBeforeGroup.add(bag, br);
        } else {
          const br = createBaggedBread(0.24, 0.28, 0.24, 3);
          br.position.set(tb.x, 0.86, 1.45);
          hotzoneBeforeGroup.add(br);
        }
      });

      // Under-table black crate + cream basket with pastries & low stool with red/green baskets
      const blackCrate = createMeshBasket(0.54, 0.26, 0.42, '#1e293b');
      blackCrate.position.set(0.34, 0.27, 1.56);
      const creamSubBasket = createMeshBasket(0.50, 0.13, 0.38, '#fef3c7');
      creamSubBasket.position.set(0.34, 0.46, 1.56);
      const subBread = createBaggedBread(0.34, 0.18, 0.24, 2);
      subBread.position.set(0.34, 0.49, 1.56);
      hotzoneBeforeGroup.add(blackCrate, creamSubBasket, subBread);

      const redFloorBasket = createMeshBasket(0.30, 0.15, 0.30, '#dc2626');
      redFloorBasket.position.set(0.76, 0.44, 1.52);
      const greenSubBasket = createMeshBasket(0.28, 0.15, 0.28, '#16a34a');
      greenSubBasket.position.set(1.04, 0.44, 1.52);
      hotzoneBeforeGroup.add(redFloorBasket, greenSubBasket);

      // Tall Pink & Green Floor Baskets filled with Bagged Bread Loaves
      const pinkFloorBasket = createMeshBasket(0.36, 0.36, 0.36, '#f472b6');
      pinkFloorBasket.position.set(1.36, 0.32, 1.68);
      const pinkBread = createBaggedBread(0.28, 0.32, 0.28, 3);
      pinkBread.position.set(1.36, 0.38, 1.68);

      const greenFloorBasket = createMeshBasket(0.38, 0.34, 0.38, '#4ade80');
      greenFloorBasket.position.set(1.78, 0.31, 1.68);
      const greenBread = createBaggedBread(0.30, 0.32, 0.30, 3);
      greenBread.position.set(1.78, 0.38, 1.68);
      hotzoneBeforeGroup.add(pinkFloorBasket, pinkBread, greenFloorBasket, greenBread);

      // 2. Right Red Wire Rack (Matching image_99d3d0.png: Lay's/Oishi, Sauces, Refill Pouches, Sunlight/Cif/Comfort Jugs)
      const redWireMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.45, roughness: 0.35 });
      const chromeWireMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 });
      const rx = 2.65, rz = 1.38;

      // Red tubular posts + caster wheels
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.62, 8), redWireMat);
        post.position.set(rx + dx * 0.48, 0.98, rz + dz * 0.24);
        hotzoneBeforeGroup.add(post);

        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 10), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(rx + dx * 0.46, 0.175, rz + dz * 0.22);
        hotzoneBeforeGroup.add(wheel);
      });

      const redShelves = [
        { y: 0.23, type: 'jugs' },
        { y: 0.63, type: 'pouches' },
        { y: 1.02, type: 'condiments' },
        { y: 1.40, type: 'snacks' }
      ];

      redShelves.forEach(sh => {
        // Chrome wire basket tray + front guard rail
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.02, 0.48), chromeWireMat);
        board.position.set(rx, sh.y, rz);
        const frontRail = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.015), chromeWireMat);
        frontRail.position.set(rx, sh.y + 0.04, rz + 0.24);
        hotzoneBeforeGroup.add(board, frontRail);

        if (sh.type === 'snacks') {
          // Top Shelf: Puffed yellow Lay's bags (left), red/orange Oishi bags (center), green Oishi bag (right)
          const snackTypes = ['lays', 'lays', 'oishi_red', 'oishi', 'oishi'];
          for (let c = 0; c < snackTypes.length; c++) {
            const bag = createSnackBag(snackTypes[c], 0.16, 0.24, 0.085);
            bag.position.set(rx - 0.36 + c * 0.18, sh.y + 0.02, rz + 0.04);
            bag.rotation.y = (c - 2) * 0.06;
            hotzoneBeforeGroup.add(bag);
          }
        } else if (sh.type === 'condiments') {
          // Second Shelf: Nam Ngu fish sauce, Chin-su chili sauce & soy sauce bottles
          const condTypes = ['namngu', 'chinsu', 'soy', 'namngu', 'chinsu', 'soy', 'namngu'];
          for (let c = 0; c < condTypes.length; c++) {
            const bot = createCondimentBottle(condTypes[c]);
            bot.position.set(rx - 0.38 + c * 0.125, sh.y + 0.015, rz + 0.04);
            hotzoneBeforeGroup.add(bot);
          }
        } else if (sh.type === 'pouches') {
          // Third Shelf: Sunlight / Comfort / Cif refill pouches
          const pouchTypes = ['sunlight_refill', 'comfort_blue', 'comfort_pink', 'cif'];
          for (let c = 0; c < pouchTypes.length; c++) {
            const pouch = createRefillPouch(pouchTypes[c], 0.16, 0.22, 0.08);
            pouch.position.set(rx - 0.33 + c * 0.21, sh.y + 0.015, rz + 0.04);
            hotzoneBeforeGroup.add(pouch);
          }
        } else if (sh.type === 'jugs') {
          // Bottom Shelf: Handled jugs of Sunlight, Cif & Comfort (pink & blue)
          const jugTypes = ['sunlight', 'cif', 'comfort_pink', 'comfort_blue'];
          for (let c = 0; c < jugTypes.length; c++) {
            const jug = createDetergentJug(jugTypes[c], 0.18, 0.30, 0.12);
            jug.position.set(rx - 0.33 + c * 0.21, sh.y + 0.015, rz + 0.05);
            hotzoneBeforeGroup.add(jug);
          }
        }
      });

      // Two tiered stainless steel racks on left sidewalk matching image_9a4790.png
      const racks = [
        { x: -3.22, z: 1.48, w: 1.42, h: 0.92, d: 0.64, shelves: 2 },
        { x: -1.82, z: 1.18, w: 1.45, h: 1.28, d: 0.64, shelves: 3 }
      ];

      racks.forEach((r, rIdx) => {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, r.h, 8), steelMat);
          post.position.set(r.x + dx * (r.w / 2 - 0.02), 0.15 + r.h / 2, r.z + dz * (r.d / 2 - 0.02));
          hotzoneBeforeGroup.add(post);

          // Caster wheels under stainless steel racks
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.024, 10), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(r.x + dx * (r.w / 2 - 0.02), 0.165, r.z + dz * (r.d / 2 - 0.02));
          hotzoneBeforeGroup.add(wheel);
        });

        for (let s = 0; s < r.shelves; s++) {
          const sy = 0.26 + s * (r.h / r.shelves);
          const tray = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.025, r.d), steelMat);
          tray.position.set(r.x, sy, r.z);
          tray.castShadow = true;
          tray.receiveShadow = true;
          hotzoneBeforeGroup.add(tray);

          const cols = 8;
          for (let c = 0; c < cols; c++) {
            const px = r.x - r.w / 2 + 0.11 + c * ((r.w - 0.22) / (cols - 1));
            if (rIdx === 1 && s === 2) {
              // Top shelf: Neptune Cooking Oil (left) & Nam Ngu / Chin-su sauces (right)
              if (c < 4) {
                const b = createPetBottle('neptune', 0.058, 0.30);
                b.position.set(px, sy + 0.012, r.z + 0.08);
                hotzoneBeforeGroup.add(b);
              } else {
                const cond = createCondimentBottle(c % 2 === 0 ? 'chinsu' : 'namngu');
                cond.position.set(px, sy + 0.012, r.z + 0.10);
                hotzoneBeforeGroup.add(cond);
              }
            } else if (rIdx === 1 && s === 0) {
              // Bottom shelf: Coca-Cola, Fanta, Sprite, LaVie bottles
              const skus = ['coca', 'coca', 'fanta', 'fanta', 'sprite', 'sprite', 'lavie', 'lavie'];
              const b = createPetBottle(skus[c % skus.length], 0.045, 0.25);
              b.position.set(px, sy + 0.012, r.z + 0.12);
              hotzoneBeforeGroup.add(b);
            } else {
              // Noodle packs & cup noodles (Hao Hao, 3 Mien, Omachi)
              const variants = ['haohao_pink', 'bamien', 'omachi', 'haohao_pink'];
              const packMat = new THREE.MeshStandardMaterial({ map: getNoodleTexture(variants[(c + s) % variants.length]), roughness: 0.4 });
              const pack = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.16, 0.22), packMat);
              pack.position.set(px, sy + 0.09, r.z + 0.08);
              pack.castShadow = true;
              hotzoneBeforeGroup.add(pack);
            }
          }
        }
      });

      // Shrink-wrapped LaVie water bottle bundles on far left (2x2 stack matching image_9a4790.png)
      for (let wy = 0; wy < 2; wy++) {
        for (let wz = 0; wz < 2; wz++) {
          const laviePack = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.32, 0.34),
            new THREE.MeshStandardMaterial({ map: getBottleLabelTexture('lavie'), transparent: true, opacity: 0.88, roughness: 0.2 })
          );
          laviePack.position.set(-4.12, 0.31 + wy * 0.32, 1.38 + wz * 0.35);
          laviePack.castShadow = true;
          hotzoneBeforeGroup.add(laviePack);
        }
      }

      // Rice sacks & Ong Tho condensed milk tower behind red rack
      const riceMat = new THREE.MeshStandardMaterial({ color: 0xd6bc9c, roughness: 0.9 });
      for (let sy = 0; sy < 3; sy++) {
        const sack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.42), riceMat);
        sack.position.set(2.85, 1.85 + sy * 0.19, 0.72);
        hotzoneBeforeGroup.add(sack);
      }
      for (let col = 0; col < 3; col++) {
        for (let row = 0; row < 4; row++) {
          const can = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.055, 0.12, 12),
            new THREE.MeshStandardMaterial({ map: getBottleLabelTexture('ongtho') })
          );
          can.position.set(2.1 + col * 0.13, 1.82 + row * 0.125, 0.75);
          hotzoneBeforeGroup.add(can);
        }
      }

      // Secondary detail props: parked motorbikes on outer flanks
      addMotorbike(-4.95, 0.14, 2.55, 0.45, 0xdc2626);
      addMotorbike(3.65, 0.14, 2.45, -0.35, 0x334155);

      scene.add(hotzoneBeforeGroup);
    }

    function buildPfsHotzoneEquipment() {
      hotzoneAfterGroup = new THREE.Group();
      hotzoneAfterGroup.visible = false;

      // A. PEPSI VSC GLASS-DOOR COOLER (Tủ Lạnh Chuyên Dụng) in Hot-zone <= 3m
      const cooler = new THREE.Group();
      const blueBody = new THREE.MeshStandardMaterial({ color: 0x004B93, roughness: 0.3, metalness: 0.2 });
      const darkInterior = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.02, 0.78), blueBody);
      cabinet.position.set(0.85, 1.16, 1.35);
      cabinet.castShadow = true;
      cooler.add(cabinet);

      const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.56, 0.08), darkInterior);
      cavity.position.set(0.85, 1.05, 1.72);
      cooler.add(cavity);

      // Illuminated Cooler Header Sign
      const headerMat = new THREE.MeshStandardMaterial({
        map: getCoolerHeaderTexture(),
        emissive: 0xffffff,
        emissiveMap: getCoolerHeaderTexture(),
        emissiveIntensity: 0.35
      });
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.04), headerMat);
      header.position.set(0.85, 1.98, 1.74);
      cooler.add(header);

      // 4 Shelves inside VSC Cooler (Purity & Full Charge: 100% SPVB Hero SKUs, 8 wide)
      const coolerRows = ['pepsi', 'sting_red', 'teaplus', 'sevenup'];
      coolerRows.forEach((sku, rIdx) => {
        const sy = 0.42 + rIdx * 0.38;
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        shelf.position.set(0.85, sy, 1.5);
        cooler.add(shelf);

        for (let c = 0; c < 8; c++) {
          const b = createPetBottle(sku, 0.036, 0.24);
          b.position.set(0.52 + c * 0.092, sy + 0.01, 1.64);
          cooler.add(b);
        }
      });

      // Glass door reflection overlay
      const doorGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 1.58, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.4 })
      );
      doorGlass.position.set(0.85, 1.05, 1.76);
      cooler.add(doorGlass);

      hotzoneAfterGroup.add(cooler);

      // B. BRANDED CVS RACK (Đầu Kệ CVS Chuẩn 2026: >=36 facings, >=3 shelves, >=8 SS wide)
      const cvs = new THREE.Group();
      const navyFrame = new THREE.MeshStandardMaterial({ color: 0x0b2559, roughness: 0.35, metalness: 0.3 });

      const rackBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 0.52), navyFrame);
      rackBody.position.set(1.95, 0.98, 1.38);
      rackBody.castShadow = true;
      cvs.add(rackBody);

      const cvsHeaderMat = new THREE.MeshStandardMaterial({
        map: getCvsHeaderTexture(),
        emissive: 0xffffff,
        emissiveMap: getCvsHeaderTexture(),
        emissiveIntensity: 0.25
      });
      const cvsHeader = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.25, 0.04), cvsHeaderMat);
      cvsHeader.position.set(1.95, 1.72, 1.64);
      cvs.add(cvsHeader);

      // 4 Full-Charge Shelves (4 shelves x 9 facings = 36 facings >= 36 standard)
      const cvsSkus = ['pepsi', 'sevenup', 'sting_red', 'mirinda'];
      cvsSkus.forEach((sku, sIdx) => {
        const sy = 0.32 + sIdx * 0.33;
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.025, 0.46), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        tray.position.set(1.95, sy, 1.44);
        cvs.add(tray);

        for (let c = 0; c < 9; c++) {
          const item = createPetBottle(sku, 0.038, 0.22);
          item.position.set(1.57 + c * 0.095, sy + 0.012, 1.56);
          cvs.add(item);
        }
      });

      hotzoneAfterGroup.add(cvs);

      // Hot-Zone 3m Floor Indicator Ring
      const hzPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 1.15),
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      hzPlane.rotation.x = -Math.PI / 2;
      hzPlane.position.set(1.4, 0.145, 1.42);
      hotzoneAfterGroup.add(hzPlane);

      scene.add(hotzoneAfterGroup);
    }

    function buildMotorbikesAndProps() {
      // Utility pole & electrical meter boxes on far right sidewalk
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 5.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
      );
      pole.position.set(4.15, 2.6, 1.35);
      pole.castShadow = true;
      scene.add(pole);

      const meterBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.48, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
      );
      meterBox.position.set(4.15, 2.35, 1.52);
      scene.add(meterBox);
    }

    function addMotorbike(x, y, z, rotY, colorHex) {
      const bike = new THREE.Group();
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
      const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.4, roughness: 0.3 });

      const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 18), tireMat);
      w1.position.set(-0.55, 0.3, 0);
      const w2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 18), tireMat);
      w2.position.set(0.55, 0.3, 0);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 0.24), bodyMat);
      frame.position.set(0, 0.56, 0);
      frame.castShadow = true;

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.26), tireMat);
      seat.position.set(-0.12, 0.74, 0);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
      handle.rotation.x = Math.PI / 2;
      handle.position.set(0.45, 0.95, 0);

      bike.add(w1, w2, frame, seat, handle);
      bike.position.set(x, y, z);
      bike.rotation.y = rotY;
      scene.add(bike);
    }
    function setCameraPreset(key) {
      const preset = CAMERA_PRESETS[key];
      if (!preset) return;
      camTargetPos.copy(preset.pos);
      camTargetLook.copy(preset.look);
      isTransitioningCam = true;

      document.querySelectorAll('.cam-btn').forEach(btn => {
        btn.className = 'cam-btn hover:bg-slate-200/80 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-xl transition-all cursor-pointer';
      });
      const activeBtn = document.getElementById('cam-' + key);
      if (activeBtn) {
        activeBtn.className = 'cam-btn bg-[#0066cc] text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-xs';
      }
    }

    function onResize() {
      if (!camera || !renderer || !mountedEl) return;
      const w = mountedEl.clientWidth, h = mountedEl.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    function animate() {
      requestAnimationFrame(animate);
      if (!mountedEl || mountedEl.offsetParent === null && getComputedStyle(mountedEl).position !== 'fixed') return; // ẩn thì không render
      if (isTransitioningCam && camera && controls) {
        camera.position.lerp(camTargetPos, 0.08);
        controls.target.lerp(camTargetLook, 0.08);
        if (camera.position.distanceTo(camTargetPos) < 0.03 && controls.target.distanceTo(camTargetLook) < 0.03) isTransitioningCam = false;
      }
      controls.update();
      renderer.render(scene, camera);
    }
    function setAfter(installed) {
      isPfsInstalled = !!installed;
      if (hotzoneBeforeGroup) hotzoneBeforeGroup.visible = !isPfsInstalled;
      if (hotzoneAfterGroup) hotzoneAfterGroup.visible = isPfsInstalled;
    }
    // Khung hình hẹp/dọc (cột câu hỏi, điện thoại) → lùi camera ra để vẫn thấy trọn khu vực
    function setCameraFit(key) {
      setCameraPreset(key);
      const aspect = camera ? camera.aspect : 1.78;
      const k = Math.min(1.6, Math.max(1, 1.45 / aspect));
      if (k > 1) { const off = camTargetPos.clone().sub(camTargetLook).multiplyScalar(k); camTargetPos.copy(camTargetLook).add(off); }
    }
    window.PFSScene = {
      mounted: () => !!mountedEl,
      mount: (el, opts) => { if (!mountedEl) { init3DScene(el, opts); setCameraFit('corner'); camera.position.copy(camTargetPos); } },
      setAfter, setCamera: setCameraFit, isAfter: () => isPfsInstalled,
      presets: Object.keys(CAMERA_PRESETS)
    };
})();
