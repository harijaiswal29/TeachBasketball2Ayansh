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

  /* ---------- an athletic figure with real joints (hips, knees, shoulders, elbows) ----------
     Faces +z by default. The player's RIGHT side is -x (like a person looking toward +z). */
  function makePlayer(o) {
    o = o || {};
    const H = o.height || 1.8, s = H / 1.8;
    const skin = new T.MeshStandardMaterial({ color: o.skin || 0x9b6142, roughness: 0.6 });
    const jersey = new T.MeshStandardMaterial({ map: jerseyTexture(o.jersey || "#c8262c", o.num == null ? 23 : o.num), roughness: 0.75 });
    const shorts = new T.MeshStandardMaterial({ color: o.shorts || 0xb01e24, roughness: 0.8 });
    const shoe = new T.MeshStandardMaterial({ color: o.shoe || 0xf4f4f4, roughness: 0.5 });
    const sock = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const hair = new T.MeshStandardMaterial({ color: 0x1b120c, roughness: 0.9 });
    const dark = new T.MeshBasicMaterial({ color: 0x111111 });
    const g = new T.Group();
    const add = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    const SEG = 0.44 * s, FOOT = 0.06 * s, ARM1 = 0.3 * s, ARM2 = 0.3 * s;

    // pelvis: everything above the hips hangs from here
    const pelvis = new T.Group(); g.add(pelvis);
    const upper = new T.Group(); pelvis.add(upper); // bends forward/sideways at the waist
    add(new T.CylinderGeometry(0.19 * s, 0.21 * s, 0.3 * s, 16), shorts, 0, -0.02 * s, 0, pelvis);
    const torso = add(new T.CapsuleGeometry(0.17 * s, 0.32 * s, 6, 16), jersey, 0, 0.32 * s, 0, upper);
    torso.scale.set(1.15, 1, 0.72);
    add(new T.CylinderGeometry(0.05 * s, 0.06 * s, 0.1 * s, 10), skin, 0, 0.61 * s, 0, upper);
    const head = add(new T.SphereGeometry(0.11 * s, 20, 16), skin, 0, 0.75 * s, 0, upper);
    head.scale.set(0.92, 1.05, 1);
    add(new T.SphereGeometry(0.106 * s, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.765 * s, -0.005 * s, upper);
    [-1, 1].forEach((sd) => {
      add(new T.SphereGeometry(0.012 * s, 8, 6), dark, sd * 0.036 * s, 0.765 * s, 0.098 * s, upper); // eyes
      add(new T.SphereGeometry(0.022 * s, 8, 6), skin, sd * 0.1 * s, 0.75 * s, 0, upper); // ears
    });

    function limb(parent, x, y, len1, len2, mat1, mat2, r1, r2, endGeo, endMat, endPos) {
      const j1 = new T.Group(); j1.position.set(x, y, 0); parent.add(j1);
      add(new T.CapsuleGeometry(r1, len1 - r1 * 2, 4, 10), mat1, 0, -len1 / 2, 0, j1);
      const j2 = new T.Group(); j2.position.set(0, -len1, 0); j1.add(j2);
      add(new T.CapsuleGeometry(r2, len2 - r2 * 2, 4, 10), mat2, 0, -len2 / 2, 0, j2);
      const end = add(endGeo, endMat, endPos[0], endPos[1], endPos[2], j2);
      return { j1, j2, end };
    }
    // legs: index 0 = right (-x), 1 = left (+x)
    const legs = [-1, 1].map((sd) => {
      const L = limb(pelvis, 0.1 * s * sd, -0.06 * s, SEG, SEG, skin, skin, 0.08 * s, 0.062 * s,
        new T.BoxGeometry(0.11 * s, 0.085 * s, 0.27 * s), shoe, [0, -SEG - FOOT * 0.3, 0.05 * s]);
      add(new T.CylinderGeometry(0.066 * s, 0.062 * s, 0.12 * s, 10), sock, 0, -SEG + 0.08 * s, 0, L.j2);
      return L;
    });
    const arms = [-1, 1].map((sd) => {
      const A = limb(upper, 0.25 * s * sd, 0.5 * s, ARM1, ARM2, jersey, skin, 0.055 * s, 0.045 * s,
        new T.SphereGeometry(0.052 * s, 10, 8), skin, [0, -ARM2 - 0.03 * s, 0]);
      A.side = sd;
      return A;
    });

    const tmp = new T.Vector3();
    const P = {
      group: g, head, arms, legs, height: H, upper, pelvis,
      // c: crouch 0..1, lean: forward bend (rad), tilt: sideways bend, jump: meters off the floor
      // stride: running phase (rad, 0 = still), strideAmp, spread: feet apart (rad), knee: [right, left] knee lift 0..1
      set(st) {
        st = st || {};
        const c = st.crouch || 0, a = c * 0.95;
        const amp = st.strideAmp == null ? 0.55 : st.strideAmp;
        const run = st.stride ? Math.sin(st.stride) * amp : 0;
        const spread = st.spread || 0.06;
        let hip = 0;
        legs.forEach((L, i) => {
          const sd = i ? 1 : -1;
          const sw = (i ? -run : run);
          let th = -a - Math.max(0, sw) * 0.9 + Math.max(0, -sw) * 0.5; // thigh forward is negative
          let kn = 2 * a + Math.max(0, -sw) * 1.1 + Math.max(0, sw) * 0.3;
          const lift = st.knee ? st.knee[i] || 0 : 0;
          th -= lift * 1.5; kn += lift * 1.6;
          L.j1.rotation.set(th, 0, sd * spread);
          L.j2.rotation.set(kn, 0, 0);
          const ext = Math.cos(spread) * (SEG * Math.cos(th) + SEG * Math.cos(th + kn)) + FOOT;
          if (!lift) hip = Math.max(hip, ext);
        });
        if (!hip) hip = 2 * SEG + FOOT;
        pelvis.position.y = hip + 0.06 * s + (st.jump || 0);
        pelvis.position.x = 0;
        upper.rotation.set((st.lean || 0) + c * 0.35, st.twist || 0, st.tilt || 0);
        // arms default: relaxed at the sides, swinging when running
        arms.forEach((A, i) => {
          const sd = i ? 1 : -1, swing = st.stride ? -(i ? -run : run) * 0.9 : 0;
          A.j1.rotation.set(-0.15 - swing - c * 0.3, 0, sd * 0.12);
          A.j2.rotation.set(-0.35 - (st.stride ? 0.9 : 0), 0, 0);
        });
        if (st.armR) P.arm(0, st.armR);
        if (st.armL) P.arm(1, st.armL);
        g.updateMatrixWorld(true);
      },
      // set an arm by angles: p = raise forward (1.57 straight ahead, 3.1 straight up), r = out to the side, e = elbow bend
      arm(i, a) {
        const A = arms[i];
        A.j1.rotation.set(-(a.p || 0), 0, A.side * (a.r || 0));
        A.j2.rotation.set(-(a.e || 0), 0, 0);
      },
      // point a hand at a spot in the world (simple 2-bone reach)
      reach(i, world) {
        const A = arms[i];
        upper.updateMatrixWorld(true);
        const sh = A.j1.getWorldPosition(new T.Vector3());
        const local = upper.worldToLocal(world.clone()).sub(A.j1.position);
        const dist = local.length(), Lr = ARM1 + ARM2 + 0.04 * s;
        const v = local.normalize();
        const bend = dist < Lr ? 2 * Math.acos(Math.min(1, dist / Lr)) : 0;
        const r = Math.asin(HA.clamp(v.x, -1, 1));
        let p = Math.atan2(-v.z, -v.y);
        p += bend / 2;
        A.j1.rotation.set(p, 0, r);
        A.j2.rotation.set(-bend, 0, 0);
        void sh;
      },
      hand(i) { g.updateMatrixWorld(true); return arms[i].end.getWorldPosition(tmp.clone()); },
      // old simple API (used by the shooting drill): raise 0..1 for each arm, spread to the sides
      pose(raiseL, raiseR, spread) {
        P.set({});
        P.arm(1, { p: Math.PI * 0.95 * raiseL, r: spread || 0 });
        P.arm(0, { p: Math.PI * 0.95 * raiseR, r: spread || 0 });
      },
      handTop() { return P.hand(0); },
    };
    P.set({});
    return P;
  }

  /* text painted on a flat card lying on the floor (footprints, spots) */
  function floorDecal(w, h, paint) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: canvasTex(128, Math.round(128 * h / w), paint), transparent: true, roughness: 0.5, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.004;
    return m;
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
    // graphics quality: starts sharp, and steps down by itself if the phone can't keep up
    const gfx = { level: Math.min(3, (HA.saved && HA.saved.gfx) || 0), acc: 0, n: 0, last: 0 };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [2, 1.5, 1, 1][gfx.level]));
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
    key.castShadow = gfx.level < 3; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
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
    addStand(26, 0, 18.5, Math.PI); // behind half court (seen in the defense drill)
    // courtside barrier boards (advertising-style)
    const boardTex = canvasTex(1024, 64, (g, w, h) => {
      g.fillStyle = "#1b1f3b"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#f26a1b"; g.font = "900 34px 'Arial Black', sans-serif"; g.textBaseline = "middle";
      for (let x = 20; x < w; x += 560) g.fillText("PRACTICE · PLAY · REPEAT", x, h / 2);
    });
    const barrier = new T.MeshStandardMaterial({ map: boardTex, roughness: 0.6 });
    const bar = (w, x, z, r) => { const m = new T.Mesh(new T.BoxGeometry(w, 0.9, 0.1), barrier); m.position.set(x, 0.45, z); m.rotation.y = r; scene.add(m); };
    bar(20, 0, -5.4, 0); bar(20, -9.4, 5, Math.PI / 2); bar(20, 9.4, 5, -Math.PI / 2); bar(20, 0, 15.2, Math.PI);

    const hoop = makeHoop(scene);
    const board = makeScoreboard(scene);

    // the game ball
    const bt = ballTextures();
    const ball = new T.Mesh(new T.SphereGeometry(K.BALL_R, 40, 28), new T.MeshStandardMaterial({ map: bt.color, bumpMap: bt.bump, bumpScale: 0.002, roughness: 0.7 }));
    ball.castShadow = true;
    scene.add(ball);

    let cheer = 0;
    const layers = [];
    const proj = new T.Vector3();
    return {
      T, K, renderer, scene, camera, hoop, board, ball, makePlayer, floorDecal,
      cheer() { cheer = 1; },
      // each drill keeps its own players and props in a layer; only the active drill's layer is shown
      layer() { const g = new T.Group(); scene.add(g); layers.push(g); return g; },
      only(g) { layers.forEach((l) => (l.visible = l === g)); },
      // size the 3D canvas to match the 2D overlay canvas
      fit() { const r = HA.canvas.getBoundingClientRect(); this.resize(Math.round(r.width), Math.round(r.height)); },
      // where a 3D point shows up on the 2D overlay (logical 360x480 coordinates)
      toScreen(v) {
        proj.copy(v).project(camera);
        return { x: (proj.x + 1) / 2 * HA.W, y: (1 - proj.y) / 2 * HA.H, behind: proj.z > 1 };
      },
      resize(w, h) {
        if (!w || !h) return;
        const cur = renderer.getSize(new T.Vector2());
        if (Math.abs(cur.x - w) < 1 && Math.abs(cur.y - h) < 1) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
      },
      gfx,
      render(dt, ballPos) {
        const now = performance.now();
        if (gfx.last && now - gfx.last < 200) { gfx.acc += now - gfx.last; gfx.n++; }
        gfx.last = now;
        if (gfx.n >= 90) { // about 1.5 seconds of play: too slow? lower the quality one step
          const avg = gfx.acc / gfx.n; gfx.acc = 0; gfx.n = 0;
          if (avg > 26 && gfx.level < 3) {
            gfx.level++;
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [2, 1.5, 1, 1][gfx.level]));
            key.castShadow = gfx.level < 3;
            if (HA.saved) { HA.saved.gfx = gfx.level; HA.save(); }
          }
        }
        hoop.updateNet(dt, ballPos);
        if (cheer > 0) { // crowd bounces when you score
          cheer = Math.max(0, cheer - dt * 0.6);
          stands.forEach((m, i) => (m.position.y = 4.2 + Math.abs(Math.sin(performance.now() / 90 + i)) * 0.12 * cheer));
        }
        renderer.render(scene, camera);
      },
    };
  }

  let shared = null;
  HA.arena3d = {
    K, createArena, makePlayer, floorDecal,
    // one arena (one WebGL context) shared by every 3D drill
    get() {
      if (shared) return shared;
      try { shared = createArena(document.getElementById("court3d"), (document.getElementById("player-name") || {}).textContent || ""); }
      catch (e) { shared = null; }
      return shared;
    },
  };
  // Give an existing (2D) drill a 3D view. The drill keeps its rules, buttons and lessons;
  // the view only changes what you see. Falls back to the 2D drawing if 3D can't start.
  HA.make3D = (id, view) => {
    if (!HA.webgl) return;
    const d = HA.drills.find((x) => x.id === id);
    if (!d || !d._v) return;
    const draw2d = d.draw, start2d = d.start, down2d = d.onPointerDown;
    let A = null, layer = null, ok = false, last = 0;
    d.is3D = true;
    d.start = function (level) {
      start2d.call(d, level);
      A = HA.arena3d.get(); ok = !!A;
      if (!ok) { document.body.classList.remove("mode-3d"); return; }
      if (!layer) { layer = A.layer(); view.build(A, layer, d._v); }
      A.only(layer); A.ball.visible = true;
      A.camera.fov = 52; A.camera.updateProjectionMatrix();
      // on a phone, hide the buttons the touch gestures replace (bigger court, less clutter)
      if (HA.touch && view.touchKeep) {
        const box = HA.$("controls"); let shown = 0;
        [...box.children].forEach((el) => {
          const keep = view.touchKeep.includes(((el.firstChild && el.firstChild.textContent) || "").trim());
          el.hidden = !keep; if (keep) shown++;
        });
        box.hidden = shown === 0;
      }
      if (view.start) view.start(A, d._v, level);
      last = performance.now();
    };
    d.draw = function (g) {
      if (!ok) return draw2d.call(d, g);
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      A.fit();
      view.draw(A, d._v, dt, g);
    };
    if (view.pointer) d.onPointerDown = (p) => (ok ? view.pointer(A, d._v, p) : down2d && down2d.call(d, p));
    const move2d = d.onPointerMove, up2d = d.onPointerUp;
    if (view.move) d.onPointerMove = (p) => (ok ? view.move(A, d._v, p) : move2d && move2d.call(d, p));
    if (view.up) d.onPointerUp = (p) => (ok ? view.up(A, d._v, p) : up2d && up2d.call(d, p));
    // touch-gesture instructions replace the button instructions in the lesson card
    if (view.toastPos) d.toastPos = view.toastPos;
    if (view.howto) {
      d.howto = view.howto[0];
      (d.levels || []).forEach((lv, i) => { if (i && view.howto[i]) lv.howto = view.howto[i]; });
    }
    if (view.hint) {
      const s0 = d.start;
      d.start = function (level) { s0.call(d, level); if (ok) HA.$("key-hint").textContent = view.hint; };
    }
  };

  // an animated "ghost finger" that shows a touch gesture: from (x0,y0) to (x1,y1), looping
  HA.fingerHint = (g, x0, y0, x1, y1, t, label) => {
    const k = (t % 1.6) / 1.6, m = Math.min(1, k / 0.7);
    const x = x0 + (x1 - x0) * HA.ease(m), y = y0 + (y1 - y0) * HA.ease(m);
    g.save();
    g.globalAlpha = 0.75 * (k < 0.85 ? 1 : (1 - k) / 0.15);
    if (x0 !== x1 || y0 !== y1) {
      g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 4; g.lineCap = "round"; g.setLineDash([2, 9]);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
    }
    g.fillStyle = "rgba(255,255,255,.9)";
    g.beginPath(); g.arc(x, y, 13 - (m < 1 ? 0 : 3), 0, Math.PI * 2); g.fill();
    g.strokeStyle = HA.colors.warn; g.lineWidth = 3; g.stroke();
    g.restore();
    if (label) HA.tag(g, label, (x0 + x1) / 2, Math.max(y0, y1) + 30, 12, HA.colors.warn);
  };
  // a label with a dark pill behind it, readable on top of the 3D scene
  HA.tag = (g, str, x, y, size, color, bg) => {
    size = size || 13;
    g.font = `900 ${size}px Nunito, sans-serif`;
    const w = g.measureText(str).width + size * 1.1, h = size * 1.75;
    g.fillStyle = bg || "rgba(10,12,26,.72)";
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill();
    HA.text(g, str, x, y + 1, size, color || HA.colors.paper);
  };
  const ease = (k) => k * k * (3 - 2 * k);
  HA.ease = ease;

  // build the arena in the background while you read the menu, so the first drill starts instantly
  setTimeout(() => {
    if (!HA.webgl) return;
    const A = HA.arena3d.get();
    try { if (A) A.renderer.compile(A.scene, A.camera); } catch (e) { /* compiled on first draw instead */ }
  }, 1200);

  HA.webgl = (() => {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
    catch (e) { return false; }
  })();
})();
