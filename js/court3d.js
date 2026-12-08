/* Realistic 3D arena built with three.js. Units are meters, y is up.
   The rim center sits at the origin's x/z, 3.05 m (10 ft) above the floor.
   Court markings follow FIBA sizes: free-throw line 4.6 m from the backboard,
   three-point arc 6.75 m from the rim, lane 4.9 m wide. */
(function () {
  "use strict";
  if (!window.THREE) return;
  const T = window.THREE;

  const K = {
    RIM_Y: 3.05, RIM_R: 0.225, TUBE: 0.01, BALL_R: 0.12,
    BOARD_Z: -0.375, BOARD_W: 1.8, BOARD_BOTTOM: 2.9, BOARD_TOP: 3.95,
    BASELINE_Z: -1.575, FT_Z: 4.225, THREE_R: 6.75, HALF_Z: 12.425, SIDE_X: 7.5,
  };

  function canvasTex(w, h, paint, srgb) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    if (srgb !== false) t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- hardwood floor with painted court lines ---------- */
  function floorTexture(name) {
    const X0 = -8.5, Z0 = -3.6, SPAN = 17, N = 2048, S = N / SPAN;
    const P = (x, z) => [(x - X0) * S, (z - Z0) * S];
    return canvasTex(N, N, (g) => {
      // maple planks running lengthwise
      const pw = 0.057 * S;
      for (let x = 0; x < N; x += pw) {
        let z = -rnd(0, 300);
        while (z < N) {
          const len = rnd(120, 420);
          const l = rnd(58, 70), hue = rnd(30, 36);
          g.fillStyle = `hsl(${hue}, ${rnd(48, 60)}%, ${l}%)`;
          g.fillRect(x, z, pw + 0.6, len);
          g.fillStyle = "rgba(60,30,10,.25)"; g.fillRect(x, z, pw, 1); // board end joint
          z += len;
        }
        g.fillStyle = "rgba(80,45,15,.18)"; g.fillRect(x, 0, 0.8, N); // seam
      }
      // grain streaks
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = `rgba(${rnd(90, 130)},${rnd(50, 70)},20,${rnd(0.03, 0.09)})`;
        g.fillRect(rnd(0, N), rnd(0, N), rnd(0.6, 1.4), rnd(10, 60));
      }
      // stained apron outside the court
      g.fillStyle = "rgba(70,25,10,.55)";
      const [bx] = P(-K.SIDE_X, 0), [ex] = P(K.SIDE_X, 0), [, bz] = P(0, K.BASELINE_Z), [, hz] = P(0, K.HALF_Z);
      g.fillRect(0, 0, N, bz); g.fillRect(0, 0, bx, N); g.fillRect(ex, 0, N - ex, N); g.fillRect(0, hz, N, N - hz);
      // painted lane (the key) and restricted area tint
      const [kx0, kz0] = P(-2.45, K.BASELINE_Z), [kx1, kz1] = P(2.45, K.FT_Z);
      g.fillStyle = "rgba(25,60,160,.82)"; g.fillRect(kx0, kz0, kx1 - kx0, kz1 - kz0);
      // center circle paint
      const [cx, cz] = P(0, K.HALF_Z);
      g.beginPath(); g.arc(cx, cz, 1.8 * S, 0, Math.PI * 2); g.fillStyle = "rgba(25,60,160,.82)"; g.fill();
      // white lines, 5 cm wide
      g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 0.05 * S;
      const line = (a, b, c, d) => { const p = P(a, b), q = P(c, d); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); };
      line(-K.SIDE_X, K.BASELINE_Z, K.SIDE_X, K.BASELINE_Z);
      line(-K.SIDE_X, K.BASELINE_Z, -K.SIDE_X, K.HALF_Z); line(K.SIDE_X, K.BASELINE_Z, K.SIDE_X, K.HALF_Z);
      line(-K.SIDE_X, K.HALF_Z, K.SIDE_X, K.HALF_Z);
      g.strokeRect(kx0, kz0, kx1 - kx0, kz1 - kz0);
      const [fx, fz] = P(0, K.FT_Z);
      g.beginPath(); g.arc(fx, fz, 1.8 * S, 0, Math.PI); g.stroke();
      g.setLineDash([0.35 * S, 0.3 * S]); g.beginPath(); g.arc(fx, fz, 1.8 * S, Math.PI, Math.PI * 2); g.stroke(); g.setLineDash([]);
      // three-point line: straight corners 0.9 m from the sidelines, then the arc
      const zc = Math.sqrt(K.THREE_R * K.THREE_R - 6.6 * 6.6);
      line(-6.6, K.BASELINE_Z, -6.6, zc); line(6.6, K.BASELINE_Z, 6.6, zc);
      const [rx, rz] = P(0, 0), a0 = Math.atan2(zc, 6.6);
      g.beginPath(); g.arc(rx, rz, K.THREE_R * S, a0, Math.PI - a0); g.stroke();
      g.beginPath(); g.arc(rx, rz, 1.25 * S, 0, Math.PI); g.stroke(); // restricted area
      g.beginPath(); g.arc(cx, cz, 1.8 * S, 0, Math.PI * 2); g.stroke();
      // lane hash marks
      [1.75, 2.6, 3.45].forEach((z) => { line(-2.45, z, -2.65, z); line(2.45, z, 2.65, z); });
      // baseline apron lettering
      g.fillStyle = "rgba(255,247,236,.9)";
      g.font = `900 ${0.62 * S}px "Arial Black", Impact, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      const [tx, tz] = P(0, -2.65);
      g.fillText((name || "AYANSH").toUpperCase() + "'S HOOP ACADEMY", tx, tz);
      // floor gloss variation
      const grad = g.createRadialGradient(rx, rz + 4 * S, 1 * S, rx, rz + 4 * S, 10 * S);
      grad.addColorStop(0, "rgba(255,255,255,.07)"); grad.addColorStop(1, "rgba(0,0,0,.08)");
      g.fillStyle = grad; g.fillRect(0, 0, N, N);
    });
  }

  /* ---------- basketball: pebbled orange leather with black channels ---------- */
  function ballTextures() {
    const W = 1024, H = 512;
    const color = canvasTex(W, H, (g) => {
      const img = g.createImageData(W, H), d = img.data;
      for (let j = 0; j < H; j++) {
        const th = (j / H) * Math.PI;
        for (let i = 0; i < W; i++) {
          const ph = (i / W) * Math.PI * 2;
          const x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
          const w = 0.022;
          const seam = Math.abs(x) < w || Math.abs(y) < w || Math.abs(Math.abs(z) - (0.62 + 0.3 * x * x)) < w * 1.1;
          const k = (j * W + i) * 4;
          const peb = Math.random() * 18;
          if (seam) { d[k] = 22 + peb * 0.3; d[k + 1] = 16; d[k + 2] = 14; }
          else { d[k] = 205 - peb; d[k + 1] = 88 - peb * 0.6; d[k + 2] = 32 - peb * 0.4; }
          d[k + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    });
    const bump = canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) { g.fillStyle = Math.random() < 0.5 ? "#9a9a9a" : "#6a6a6a"; g.fillRect(rnd(0, w), rnd(0, h), 1.3, 1.3); }
    }, false);
    return { color, bump };
  }

  /* ---------- crowd in the stands ---------- */
  function crowdTexture() {
    return canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = "#151827"; g.fillRect(0, 0, w, h);
      const rows = 9, rh = h / rows;
      const shirts = ["#f26a1b", "#f26a1b", "#2a6df4", "#ffffff", "#1b1f3b", "#e5484d", "#ffc83d", "#22b39f", "#9aa0b8"];
      const skins = ["#f1c7a5", "#d9a37c", "#b9774f", "#8d5a3b", "#5e3b26"];
      for (let r = 0; r < rows; r++) {
        g.fillStyle = r % 2 ? "#1d2133" : "#222740"; g.fillRect(0, r * rh, w, rh); // seat rows
        for (let x = rnd(0, 10); x < w; x += rnd(22, 34)) {
          if (Math.random() < 0.12) continue; // empty seat
          const y = r * rh + rh * 0.95, sx = x + rnd(-3, 3);
          g.fillStyle = HA.pick(shirts);
          g.beginPath(); g.roundRect(sx - 10, y - rh * 0.55, 20, rh * 0.55, 6); g.fill();
          g.fillStyle = HA.pick(skins);
          g.beginPath(); g.arc(sx, y - rh * 0.68, 6.5, 0, Math.PI * 2); g.fill();
          if (Math.random() < 0.15) { g.fillStyle = HA.pick(skins); g.fillRect(sx + 7, y - rh * 1.05, 4, rh * 0.45); } // raised arm
        }
      }
    });
  }

  function jerseyTexture(color, num) {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.95)"; g.font = "900 120px 'Arial Black', Impact, sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(String(num), w * 0.25, h * 0.55); g.fillText(String(num), w * 0.75, h * 0.55);
      g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(0, 8, w, 6);
    });
  }

  /* ---------- a simple athletic figure built from capsules ---------- */
  function makePlayer(o) {
    o = o || {};
    const H = o.height || 1.8, s = H / 1.8;
    const skin = new T.MeshStandardMaterial({ color: o.skin || 0x9b6142, roughness: 0.6 });
    const jersey = new T.MeshStandardMaterial({ map: jerseyTexture(o.jersey || "#c8262c", o.num || 23), roughness: 0.75 });
    const shorts = new T.MeshStandardMaterial({ color: o.shorts || 0xb01e24, roughness: 0.8 });
    const shoe = new T.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 });
    const hair = new T.MeshStandardMaterial({ color: 0x1b120c, roughness: 0.9 });
    const g = new T.Group();
    const add = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; (parent || g).add(m); return m; };
    const legs = [];
    [-1, 1].forEach((side) => {
      const hip = new T.Group(); hip.position.set(0.11 * s * side, 0.92 * s, 0); g.add(hip);
      add(new T.CapsuleGeometry(0.075 * s, 0.68 * s, 4, 10), skin, 0, -0.44 * s, 0, hip);
      add(new T.BoxGeometry(0.12 * s, 0.09 * s, 0.28 * s), shoe, 0, -0.86 * s, 0.05 * s, hip);
      legs.push(hip);
    });
    add(new T.CylinderGeometry(0.2 * s, 0.22 * s, 0.3 * s, 16), shorts, 0, 0.88 * s, 0);
    const torso = add(new T.CapsuleGeometry(0.18 * s, 0.34 * s, 6, 16), jersey, 0, 1.24 * s, 0);
    torso.scale.set(1.15, 1, 0.75);
    add(new T.CylinderGeometry(0.05 * s, 0.06 * s, 0.1 * s, 10), skin, 0, 1.53 * s, 0);
    const head = add(new T.SphereGeometry(0.11 * s, 20, 16), skin, 0, 1.66 * s, 0);
    add(new T.SphereGeometry(0.113 * s, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), hair, 0, 1.67 * s, 0);
    const arms = [];
    [-1, 1].forEach((side) => {
      const sh = new T.Group(); sh.position.set(0.27 * s * side, 1.45 * s, 0); g.add(sh);
      add(new T.CapsuleGeometry(0.05 * s, 0.56 * s, 4, 10), skin, 0, -0.32 * s, 0, sh);
      add(new T.SphereGeometry(0.055 * s, 10, 8), skin, 0, -0.66 * s, 0, sh);
      arms.push(sh);
    });
    return {
      group: g, head, arms, legs, height: H,
      // raise: 0 = arms down, 1 = straight up. spread: arms out to the sides
      pose(raiseL, raiseR, spread) {
        arms[0].rotation.set(-Math.PI * 0.95 * raiseL, 0, -(spread || 0));
        arms[1].rotation.set(-Math.PI * 0.95 * raiseR, 0, spread || 0);
      },
      handTop() { // world position of the right hand (for contests)
        const v = new T.Vector3(0, -0.66 * s, 0);
        return arms[1].localToWorld(v);
      },
    };
  }

  /* ---------- the hoop: stanchion, glass backboard, rim and a moving net ---------- */
  function makeHoop(scene) {
    const pad = new T.MeshStandardMaterial({ color: 0x1d3f9e, roughness: 0.7 });
    const steel = new T.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.4, metalness: 0.6 });
    const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const box = (w, h, d, mat, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
    // padded base and pole behind the baseline
    box(1.1, 1.3, 1.6, pad, 0, 0.65, -3.3);
    box(0.22, 3.0, 0.22, steel, 0, 2.6, -3.0);
    box(0.16, 0.16, 2.55, steel, 0, 3.75, -1.7);
    box(0.12, 0.7, 0.12, steel, 0, 3.4, -0.5);
    // glass backboard with white frame and shooter's square
    const bw = K.BOARD_W, bh = K.BOARD_TOP - K.BOARD_BOTTOM, by = (K.BOARD_TOP + K.BOARD_BOTTOM) / 2, bz = K.BOARD_Z - 0.015;
    const glass = new T.Mesh(new T.BoxGeometry(bw, bh, 0.03), new T.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false }));
    glass.position.set(0, by, bz); scene.add(glass);
    const fz = K.BOARD_Z + 0.002, t = 0.05;
    box(bw, t, 0.01, white, 0, K.BOARD_TOP - t / 2, fz); box(bw, t, 0.01, white, 0, K.BOARD_BOTTOM + t / 2, fz);
    box(t, bh, 0.01, white, -bw / 2 + t / 2, by, fz); box(t, bh, 0.01, white, bw / 2 - t / 2, by, fz);
    const sq = 0.05, sw = 0.59, sh = 0.45, sy = K.RIM_Y + sh / 2;
    box(sw, sq, 0.01, white, 0, K.RIM_Y + sh - sq / 2, fz); box(sw, sq, 0.01, white, 0, K.RIM_Y + sq / 2, fz);
    box(sq, sh, 0.01, white, -sw / 2 + sq / 2, sy, fz); box(sq, sh, 0.01, white, sw / 2 - sq / 2, sy, fz);
    box(bw + 0.06, 0.12, 0.08, pad, 0, K.BOARD_BOTTOM - 0.04, K.BOARD_Z - 0.03); // bottom pad
    // rim and bracket
    const rimMat = new T.MeshStandardMaterial({ color: 0xe0471a, roughness: 0.35, metalness: 0.55 });
    const rim = new T.Mesh(new T.TorusGeometry(K.RIM_R, K.TUBE, 10, 48), rimMat);
    rim.rotation.x = Math.PI / 2; rim.position.set(0, K.RIM_Y, 0); rim.castShadow = true; scene.add(rim);
    box(0.14, 0.03, 0.17, rimMat, 0, K.RIM_Y - 0.01, K.BOARD_Z + 0.08);

    // net: 12 strands x 6 rings in a diamond weave
    const NS = 12, NR = 6, DEPTH = 0.42;
    const base = [];
    for (let j = 0; j < NR; j++) {
      const k = j / (NR - 1), r = K.RIM_R - k * 0.1;
      for (let i = 0; i < NS; i++) {
        const a = ((i + (j % 2) * 0.5) / NS) * Math.PI * 2;
        base.push(new T.Vector3(Math.cos(a) * r, K.RIM_Y - k * DEPTH, Math.sin(a) * r));
      }
    }
    const idx = [];
    for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NS; i++) {
      const a = j * NS + i, b1 = (j + 1) * NS + i, b2 = (j + 1) * NS + ((i + (j % 2 ? 1 : -1) + NS) % NS);
      idx.push(a, b1, a, b2);
    }
    const pos = new Float32Array(base.length * 3);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const net = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    scene.add(net);
    const off = base.map(() => new T.Vector3());
    const netState = { pulse: 0, t: 0 };
    function updateNet(dt, ball) {
      netState.t += dt; netState.pulse = Math.max(0, netState.pulse - dt * 1.2);
      for (let n = 0; n < base.length; n++) {
        const b = base[n], o = off[n], depth = (K.RIM_Y - b.y) / DEPTH;
        let tx = 0, ty = 0, tz = 0;
        if (ball) { // the ball pushes the net outward as it drops through
          const dx = b.x - ball.x, dy = b.y - ball.y, dz = b.z - ball.z, d = Math.hypot(dx, dy, dz);
          if (d < K.BALL_R + 0.05 && d > 0) { const push = (K.BALL_R + 0.05 - d); tx = dx / d * push * 1.6; tz = dz / d * push * 1.6; ty = -push * 0.8; }
        }
        const sway = Math.sin(netState.t * 18 + n) * 0.025 * netState.pulse * depth;
        o.x += (tx + sway - o.x) * Math.min(1, dt * 14);
        o.y += (ty - netState.pulse * 0.08 * depth - o.y) * Math.min(1, dt * 14);
        o.z += (tz + sway - o.z) * Math.min(1, dt * 14);
        pos[n * 3] = b.x + o.x; pos[n * 3 + 1] = b.y + o.y; pos[n * 3 + 2] = b.z + o.z;
      }
      geo.attributes.position.needsUpdate = true;
    }
    updateNet(0.016, null);
    return { rim, net, netState, updateNet };
  }

  /* ---------- scoreboard (jumbotron) ---------- */
  function makeScoreboard(scene) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    const mat = new T.MeshBasicMaterial({ map: tex });
    const m = new T.Mesh(new T.BoxGeometry(5.2, 2.6, 0.4), [new T.MeshStandardMaterial({ color: 0x111 }), new T.MeshStandardMaterial({ color: 0x111 }), new T.MeshStandardMaterial({ color: 0x111 }), new T.MeshStandardMaterial({ color: 0x111 }), mat, new T.MeshStandardMaterial({ color: 0x111 })]);
    m.position.set(0, 8.4, -10.5); scene.add(m);
    function set(lines) {
      const g = c.getContext("2d");
      g.fillStyle = "#05060c"; g.fillRect(0, 0, 512, 256);
      g.strokeStyle = "#f26a1b"; g.lineWidth = 6; g.strokeRect(6, 6, 500, 244);
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#ffc83d"; g.font = "900 34px 'Arial Black', sans-serif"; g.fillText(lines[0], 256, 52);
      g.fillStyle = "#ff3b2f"; g.font = "900 96px 'Courier New', monospace"; g.fillText(lines[1], 256, 140);
      g.fillStyle = "#ffffff"; g.font = "700 30px 'Arial', sans-serif"; g.fillText(lines[2], 256, 212);
      tex.needsUpdate = true;
    }
    set(["HOME", "0", "WELCOME"]);
    return { set };
  }

  /* ---------- whole arena ---------- */
  function createArena(canvas, name) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    scene.background = new T.Color(0x0b0d1a);
    scene.fog = new T.Fog(0x0b0d1a, 18, 42);

    const camera = new T.PerspectiveCamera(52, 3 / 4, 0.05, 80);

    // lights: warm arena fill plus strong spotlights over the court
    scene.add(new T.HemisphereLight(0xfff1dc, 0x3a2a1a, 0.55));
    const key = new T.SpotLight(0xffffff, 1.6, 40, Math.PI / 5, 0.5, 1.2);
    key.position.set(1.5, 13, 3.5); key.target.position.set(0, 0, 1.5);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
    key.shadow.camera.near = 4; key.shadow.camera.far = 25;
    scene.add(key, key.target);
    [[-6, 12, 8], [6, 12, 8], [0, 12, -2]].forEach(([x, y, z]) => {
      const s = new T.SpotLight(0xfff4e6, 0.7, 40, Math.PI / 4, 0.6, 1.3);
      s.position.set(x, y, z); s.target.position.set(x * 0.3, 0, z * 0.5 + 2);
      scene.add(s, s.target);
    });
    // light fixtures in the ceiling
    const lamp = new T.MeshBasicMaterial({ color: 0xfff6e0 });
    for (let x = -9; x <= 9; x += 4.5) for (let z = -6; z <= 14; z += 5) {
      const m = new T.Mesh(new T.BoxGeometry(1.2, 0.1, 0.5), lamp); m.position.set(x, 14, z); scene.add(m);
    }

    // floor
    const floor = new T.Mesh(new T.PlaneGeometry(17, 17), new T.MeshStandardMaterial({ map: floorTexture(name), roughness: 0.42, metalness: 0.02 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -3.6 + 8.5); floor.receiveShadow = true;
    scene.add(floor);
    const outer = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x1a1c26, roughness: 0.9 }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.005; scene.add(outer);

    // stands on three sides, sloped back like real bleachers
    const crowdMat = new T.MeshStandardMaterial({ map: crowdTexture(), roughness: 0.9 });
    const stands = [];
    const addStand = (w, x, z, rotY) => {
      const g = new T.Group();
      const m = new T.Mesh(new T.PlaneGeometry(w, 9), crowdMat);
      m.rotation.x = -0.6; m.position.set(0, 4.2, 0);
      g.add(m); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g); stands.push(m);
    };
    addStand(26, 0, -9, 0);
    addStand(30, -12, 5, Math.PI / 2);
    addStand(30, 12, 5, -Math.PI / 2);
    // courtside barrier boards (advertising-style)
    const boardTex = canvasTex(1024, 64, (g, w, h) => {
      g.fillStyle = "#1b1f3b"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#f26a1b"; g.font = "900 40px 'Arial Black', sans-serif"; g.textBaseline = "middle";
      for (let x = 10; x < w; x += 340) g.fillText("PRACTICE · PLAY · REPEAT", x, h / 2);
    });
    const barrier = new T.MeshStandardMaterial({ map: boardTex, roughness: 0.6 });
    const bar = (w, x, z, r) => { const m = new T.Mesh(new T.BoxGeometry(w, 0.9, 0.1), barrier); m.position.set(x, 0.45, z); m.rotation.y = r; scene.add(m); };
    bar(20, 0, -5.4, 0); bar(20, -9.4, 5, Math.PI / 2); bar(20, 9.4, 5, -Math.PI / 2);

    const hoop = makeHoop(scene);
    const board = makeScoreboard(scene);

    // the game ball
    const bt = ballTextures();
    const ball = new T.Mesh(new T.SphereGeometry(K.BALL_R, 40, 28), new T.MeshStandardMaterial({ map: bt.color, bumpMap: bt.bump, bumpScale: 0.002, roughness: 0.7 }));
    ball.castShadow = true;
    scene.add(ball);

    let cheer = 0;
    return {
      T, K, renderer, scene, camera, hoop, board, ball, makePlayer,
      cheer() { cheer = 1; },
      resize(w, h) {
        if (!w || !h) return;
        const cur = renderer.getSize(new T.Vector2());
        if (Math.abs(cur.x - w) < 1 && Math.abs(cur.y - h) < 1) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
      },
      render(dt, ballPos) {
        hoop.updateNet(dt, ballPos);
        if (cheer > 0) { // crowd bounces when you score
          cheer = Math.max(0, cheer - dt * 0.6);
          stands.forEach((m, i) => (m.position.y = 4.2 + Math.abs(Math.sin(performance.now() / 90 + i)) * 0.12 * cheer));
        }
        renderer.render(scene, camera);
      },
    };
  }

  HA.arena3d = { K, createArena, makePlayer };
  HA.webgl = (() => {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
    catch (e) { return false; }
  })();
})();
