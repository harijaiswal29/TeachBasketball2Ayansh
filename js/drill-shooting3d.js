/* Realistic 3D shooting: first-person view on a regulation court with real physics.
   Swipe UP toward the hoop like your real shooting motion: a longer swipe means more legs (power),
   a straight swipe keeps your elbow in, and letting go releases the shot. */
(function () {
  "use strict";
  if (!window.THREE || !HA.arena3d || !HA.webgl) return; // keeps the 2D drill as a fallback
  const T = window.THREE;
  const K = HA.arena3d.K;
  const C = HA.colors;
  const G = 9.81, EYE = 1.45;
  const VMIN = 5, VMAX = 10.5, PULL = 230; // swipe length (logical px) for full power
  const R = K.BALL_R;

  const sp = (name, d, ang, pts) => ({ name, d, ang, pts });
  const SPOTS1 = [
    sp("Close shot", 1.8, 0, 2), sp("Close shot", 1.8, 30, 2), sp("Mid-range", 3.4, -35, 2), sp("Mid-range", 3.4, 35, 2),
    sp("Free throw", K.FT_Z, 0, 1), sp("Free throw", K.FT_Z, 0, 1), sp("Wing", 5.2, -45, 2), sp("Wing", 5.2, 45, 2),
    sp("Three pointer", 7.0, 0, 3), sp("Three pointer", 7.0, -40, 3),
  ];
  const SPOTS3 = [
    sp("Wing", 5.2, 45, 2), sp("Three pointer", 7.0, -45, 3), sp("Mid-range", 3.4, 20, 2), sp("Corner three", 6.85, -77, 3),
    sp("Free throw", K.FT_Z, 0, 1), sp("Close shot", 1.8, -20, 2), sp("Three pointer", 7.0, 10, 3), sp("Wing", 5.2, -50, 2),
    sp("Free throw", K.FT_Z, 0, 1), sp("Game winner!", 7.0, 0, 3),
  ];
  const LV = {
    1: { defender: false, clock: 0, close: 0, assist: 0.65, band: true, guide: true, spots: SPOTS1, stars: [4, 6, 8] },
    2: { defender: true, clock: 6, close: 3.4, assist: 0.5, band: true, guide: false, spots: SPOTS1, stars: [3, 5, 7] },
    3: { defender: true, clock: 4, close: 2.6, assist: 0.35, band: false, guide: false, spots: SPOTS3, stars: [3, 5, 7] },
  };
  const BEEF = ["B = Balance: feet apart, knees bent", "E = Eyes on the front of the rim", "E = Elbow in, under the ball", "F = Follow through: hold your wrist"];

  let A = null, L = LV[1], defender = null, hands = null;
  const S = {};
  const v3 = (x, y, z) => new T.Vector3(x, y, z);

  /* ---------- sounds (synthesized, no files needed) ---------- */
  function ctx() { return HA.saved.sound === false ? null : HA.unlockAudio(); }
  function noiseBuf(a, dur) {
    const b = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function noise(dur, type, f0, f1, vol, attack) {
    const a = ctx(); if (!a) return;
    const src = a.createBufferSource(); src.buffer = noiseBuf(a, dur);
    const f = a.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, a.currentTime);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, a.currentTime + dur);
    const gn = a.createGain(); gn.gain.setValueAtTime(0.0001, a.currentTime);
    gn.gain.exponentialRampToValueAtTime(vol, a.currentTime + (attack || 0.01));
    gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    src.connect(f); f.connect(gn); gn.connect(a.destination); src.start();
  }
  const snd = {
    bounce(v) { // ball on hardwood: low thump plus a slap
      const a = ctx(); if (!a) return; const vol = Math.min(0.5, 0.08 + v * 0.06);
      const o = a.createOscillator(), gn = a.createGain();
      o.frequency.setValueAtTime(110, a.currentTime); o.frequency.exponentialRampToValueAtTime(48, a.currentTime + 0.12);
      gn.gain.setValueAtTime(vol, a.currentTime); gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.16);
      o.connect(gn); gn.connect(a.destination); o.start(); o.stop(a.currentTime + 0.2);
      noise(0.05, "bandpass", 1800, 0, vol * 0.5);
    },
    rim(v) { // metallic clang: inharmonic partials
      const a = ctx(); if (!a) return; const vol = Math.min(0.22, 0.04 + v * 0.03);
      [523, 1170, 1987, 2740].forEach((f, i) => {
        const o = a.createOscillator(), gn = a.createGain(); o.type = "sine"; o.frequency.value = f * (0.98 + Math.random() * 0.04);
        gn.gain.setValueAtTime(vol / (i + 1), a.currentTime); gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.5 - i * 0.08);
        o.connect(gn); gn.connect(a.destination); o.start(); o.stop(a.currentTime + 0.55);
      });
    },
    board() { noise(0.12, "lowpass", 900, 300, 0.35); },
    swish() { noise(0.4, "bandpass", 5200, 2500, 0.28, 0.04); },
    cheer() { noise(1.8, "bandpass", 900, 1300, 0.22, 0.25); noise(1.4, "bandpass", 2200, 1600, 0.08, 0.3); },
    aww() { noise(1.0, "bandpass", 700, 300, 0.12, 0.15); },
    squeak() { const a = ctx(); if (!a) return; const o = a.createOscillator(), gn = a.createGain(); o.frequency.setValueAtTime(2400, a.currentTime); o.frequency.linearRampToValueAtTime(3300, a.currentTime + 0.08); gn.gain.setValueAtTime(0.05, a.currentTime); gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.1); o.connect(gn); gn.connect(a.destination); o.start(); o.stop(a.currentTime + 0.12); },
    slap() { noise(0.09, "highpass", 1500, 0, 0.4); },
  };

  /* ---------- setup ---------- */
  let layer = null;
  function ensureArena() {
    if (!A) A = HA.arena3d.get();
    if (!A) return false;
    if (!layer) {
      layer = A.layer();
      defender = A.makePlayer({ jersey: "#c8262c", num: 23, height: 1.85, skin: 0x7a4a30 });
      defender.group.visible = false; layer.add(defender.group);
      const skin = new T.MeshStandardMaterial({ color: 0xb9774f, roughness: 0.6 });
      hands = [0, 1].map(() => { const m = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), skin); m.scale.set(0.9, 0.55, 1.5); layer.add(m); return m; });
    }
    A.only(layer);
    A.ball.visible = true;
    A.camera.fov = 52; A.camera.updateProjectionMatrix();
    return true;
  }

  function spotPos(s) { const a = (s.ang * Math.PI) / 180; return { x: Math.sin(a) * s.d, z: Math.cos(a) * s.d }; }
  function feet(m) { return Math.round(m * 3.281); }

  // horizontal distance a 52-degree shot at speed v travels before dropping to height h above release
  // (the far root, so the ball is coming DOWN into the rim)
  function rangeFor(v, h, th) {
    const c = Math.cos(th), a = G / (2 * v * v * c * c), tn = Math.tan(th), disc = tn * tn - 4 * a * h;
    return disc < 0 ? 0 : (tn + Math.sqrt(disc)) / (2 * a);
  }
  function idealSpeed(D, h, th) {
    const c = Math.cos(th), den = 2 * c * c * (D * Math.tan(th) - h);
    return den <= 0 ? VMAX : Math.sqrt((G * D * D) / den);
  }

  function newShot() {
    const s = L.spots[S.round];
    S.spot = s; S.pos = spotPos(s);
    const d = Math.hypot(S.pos.x, S.pos.z);
    S.fwd = { x: -S.pos.x / d, z: -S.pos.z / d };
    S.right = { x: -S.fwd.z, z: S.fwd.x };
    S.state = "aim"; S.crouch = 0; S.jump = 0; S.aimT = 0; S.down = null; S.cur = null;
    S.rim = false; S.boardHit = false; S.bounces = 0; S.t = 0; S.made = false; S.cross = null; S.blocked = false; S.violation = false;
    S.vel = v3(0, 0, 0); S.look = v3(0, 2.55, 0);
    S.hasDef = L.defender && s.d >= 3 && s.name !== "Free throw"; // nobody guards you on a free throw
    S.defD0 = Math.min(2.8, d - 0.6); S.defD1 = Math.min(1.25, d - 0.6); S.defD = S.defD0; S.defJump = 0;
    // ideal power for this spot (from the set point when you jump)
    const rel = releasePoint(1), D = Math.hypot(rel.x, rel.z), h = K.RIM_Y - rel.y;
    // a good arc: the 'easiest' angle (needs the least power) plus a little extra height.
    // Close shots go up steeply, long shots flatter (about 50 degrees) just like real players.
    S.theta = Math.PI / 4 + Math.atan2(h, D) / 2 + (4 * Math.PI) / 180;
    S.vIdeal = idealSpeed(D, h, S.theta);
    S.pStar = (S.vIdeal - VMIN) / (VMAX - VMIN);
    const dv = 0.02, dD = rangeFor(S.vIdeal + dv, h, S.theta) - rangeFor(S.vIdeal, h, S.theta);
    S.tolP = Math.max(0.014, (0.09 / Math.max(0.01, dD / dv)) / (VMAX - VMIN) / (1 - L.assist));
    // the rim and glass forgive a slightly long shot more than a short one, so aim the zone a touch long
    S.vIdeal += 0.75 * S.tolP * (VMAX - VMIN) * (1 - L.assist);
    S.pStar = (S.vIdeal - VMIN) / (VMAX - VMIN);
    S.tolP *= 1.15;
    S.label = s.name === "Free throw" ? "FREE THROW · 15 FT LINE" : s.name.toUpperCase() + " · " + s.d.toFixed(1) + " M (" + feet(s.d) + " FT)";
    HA.$("hud-time").textContent = "Shot " + (S.round + 1) + "/" + L.spots.length;
    A.board.set([(HA.$("player-name").textContent || "HOME").toUpperCase(), String(S.score), S.makes + " / " + S.round + " MADE"]);
  }

  // where you see the ball while aiming: low in front of your chest (bottom of the screen)
  function holdPoint(crouch, jump) {
    const eye = EYE - crouch * 0.18 + jump;
    const fwd = 0.62, up = -0.4 + crouch * 0.06, side = 0.03;
    return v3(S.pos.x + S.fwd.x * fwd + S.right.x * side, eye + up, S.pos.z + S.fwd.z * fwd + S.right.z * side);
  }
  // the set point: where the ball leaves your hand, just above your forehead at the top of your jump
  function releasePoint() {
    const y = EYE + 0.14 + 0.12;
    return v3(S.pos.x + S.fwd.x * 0.3 + S.right.x * 0.1, y, S.pos.z + S.fwd.z * 0.3 + S.right.z * 0.1);
  }

  function pullAmount() {
    if (!S.down || !S.cur) return { p: 0, dx: 0 };
    return { p: HA.clamp((S.down.y - S.cur.y) / PULL, 0, 1), dx: S.cur.x - S.down.x };
  }

  function launch() {
    const { p, dx } = pullAmount();
    S.down = null;
    if (p < 0.06) { S.crouch = 0; return; } // just a tap
    const rel = releasePoint(1);
    // contested shots are less accurate (realistic!)
    const c = S.hasDef ? HA.clamp((1.6 - S.defD) / 0.6, 0, 1) : 0;
    const vRaw = VMIN + p * (VMAX - VMIN);
    let v = vRaw + (S.vIdeal - vRaw) * L.assist + (Math.random() - 0.5) * 0.8 * c;
    let yaw = dx * 0.0028 * (1 - L.assist) + (Math.random() - 0.5) * 0.1 * c;
    // aim from the release point toward the rim center
    const D = Math.hypot(rel.x, rel.z), dir = { x: -rel.x / D, z: -rel.z / D }, rr = { x: -dir.z, z: dir.x };
    const hx = dir.x * Math.cos(yaw) + rr.x * Math.sin(yaw), hz = dir.z * Math.cos(yaw) + rr.z * Math.sin(yaw);
    const th = S.theta;
    S.vel.set(hx * v * Math.cos(th), v * Math.sin(th), hz * v * Math.cos(th));
    S.ballPos = rel.clone();
    S.lastP = p; S.lastYaw = yaw; S.contested = c;
    S.spinAxis = v3(rr.x, 0, rr.z);
    S.state = "fly"; S.t = 0; S.jump = 0.001;
    if (S.hasDef) S.defJump = 0.15; // he reacts to your shooting motion, so he's already rising
  }

  /* ---------- physics ---------- */
  // the defender's raised hand: up high, a little in front of him, in line with your shooting hand
  function defJumpH() { return S.defJump > 0 ? Math.sin((S.defJump / 0.6) * Math.PI) * 0.45 : 0; }
  function contestHand() {
    const d = S.defD - 0.15;
    return v3(S.pos.x + S.fwd.x * d + S.right.x * 0.1, defender.height + 0.32 + defJumpH(), S.pos.z + S.fwd.z * d + S.right.z * 0.1);
  }

  function collideRim(b, vel) {
    const dxz = Math.hypot(b.x, b.z);
    const px = dxz > 1e-6 ? (b.x / dxz) * K.RIM_R : K.RIM_R, pz = dxz > 1e-6 ? (b.z / dxz) * K.RIM_R : 0;
    const dx = b.x - px, dy = b.y - K.RIM_Y, dz = b.z - pz, d = Math.hypot(dx, dy, dz), min = R + K.TUBE;
    if (d < min && d > 0) {
      const nx = dx / d, ny = dy / d, nz = dz / d;
      b.set(px + nx * min, K.RIM_Y + ny * min, pz + nz * min);
      const vn = vel.x * nx + vel.y * ny + vel.z * nz;
      if (vn < 0) {
        vel.x -= 1.55 * vn * nx; vel.y -= 1.55 * vn * ny; vel.z -= 1.55 * vn * nz;
        vel.multiplyScalar(0.9); // backspin softens the bounce: shooter's touch
        if (Math.abs(vn) > 0.4) snd.rim(Math.abs(vn));
        S.rim = true;
      }
    }
  }

  function step(h) {
    const b = S.ballPos, vel = S.vel;
    const prevY = b.y;
    vel.y -= G * h;
    b.addScaledVector(vel, h);
    // through the rim from above = made basket
    if (prevY > K.RIM_Y && b.y <= K.RIM_Y && vel.y < 0) {
      const r = Math.hypot(b.x, b.z);
      if (!S.cross || r < 0.6) S.cross = { x: b.x, z: b.z, r };
      if (r < K.RIM_R - 0.03 && !S.made) { S.made = true; A.hoop.netState.pulse = 1; }
    }
    // the net slows the ball as it drops through
    if (S.made && b.y < K.RIM_Y && b.y > K.RIM_Y - 0.45 && Math.hypot(b.x, b.z) < K.RIM_R + 0.05) {
      vel.multiplyScalar(1 - 2.2 * h); vel.x -= b.x * 18 * h; vel.z -= b.z * 18 * h;
    }
    collideRim(b, vel);
    // glass backboard
    if (vel.z < 0 && b.z - R < K.BOARD_Z && b.z > K.BOARD_Z - 0.12 && Math.abs(b.x) < K.BOARD_W / 2 && b.y > K.BOARD_BOTTOM && b.y < K.BOARD_TOP) {
      b.z = K.BOARD_Z + R; vel.z = -vel.z * 0.62; vel.x *= 0.9; vel.y *= 0.92; S.boardHit = true; snd.board();
    }
    // defender's contesting hand
    if (S.hasDef && !S.blocked && S.t < 0.6) {
      const hp = contestHand();
      if (hp.distanceTo(b) < R + 0.14) {
        S.blocked = true; snd.slap();
        vel.set(-vel.x * 0.25 + S.right.x * 0.8, -1.2, -vel.z * 0.25 + S.right.z * 0.8);
      }
    }
    // hardwood floor
    if (b.y < R) {
      b.y = R;
      if (vel.y < 0) { if (-vel.y > 0.6) snd.bounce(-vel.y); vel.y = -vel.y * 0.76; S.bounces++; }
      vel.x *= 0.92; vel.z *= 0.92;
    }
  }

  function resolve() {
    S.state = "done"; S.t = 0; S.shots++;
    const s = S.spot;
    if (S.made) {
      S.makes++;
      let pts = s.pts; const extra = [];
      if (!S.rim && !S.boardHit) { pts += 1; extra.push("SWISH +1"); S.swishes++; }
      if (S.hasDef && S.aimT < 1.6) { pts += 1; extra.push("Quick release +1"); }
      S.score += pts;
      snd.swish(); setTimeout(snd.cheer, 120); A.cheer();
      HA.pop("+" + pts, 180, 150, C.good);
      HA.toast((extra.length ? extra.join("  ") + ". " : HA.pick(["Bucket!", "Nothing but net!", "Money!"]) + " ") +
        (S.boardHit ? "Bank shot off the glass." : "Same power from this spot next time."), "good", 2400);
    } else {
      snd.aww();
      let why;
      const cr = S.cross;
      if (S.violation) why = "Shot clock! Be ready before the catch, then shoot in one smooth motion.";
      else if (S.blocked) why = S.aimT > L.close * 0.7 ? "Blocked! You waited too long. Shoot before the defender arrives." : "Blocked! Get your shot off quicker, from a high set point.";
      else if (!cr) why = "Way short! Power comes from your LEGS. Swipe longer to bend your knees more.";
      else {
        const along = cr.x * -S.fwd.x + cr.z * -S.fwd.z; // + means past the rim (long)
        const side = cr.x * S.right.x + cr.z * S.right.z; // + means to the right
        if (Math.abs(side) > 0.13) why = "Missed " + (side > 0 ? "RIGHT" : "LEFT") + ". Swipe straight up: elbow in, under the ball.";
        else if (along > 0.12) why = "Too long. A little less power. Watch your meter mark from that shot.";
        else if (along < -0.12) why = "Short. Bend your knees a bit more for more power.";
        else why = "In and out! So close. Same form, tiny adjustment.";
        if (!S.rim && !S.boardHit && cr.r > 0.6) why = "Air ball! " + why;
      }
      if (S.contested > 0.3 && !S.blocked && !S.violation) why += " (Contested shots are harder. Shoot earlier!)";
      HA.toast(why, "bad", 3000);
    }
    HA.$("hud-score").textContent = S.score + " pts";
    A.board.set([(HA.$("player-name").textContent || "HOME").toUpperCase(), String(S.score), S.makes + " / " + S.shots + " MADE"]);
  }

  function update(dt) {
    S.dt = dt; S.clock += dt;
    if (S.state === "aim") {
      S.aimT += dt;
      const { p } = pullAmount();
      S.crouch += ((S.down ? p : 0) - S.crouch) * Math.min(1, dt * 14);
      if (S.hasDef) {
        const prev = S.defD;
        S.defD = S.defD0 + (S.defD1 - S.defD0) * Math.min(1, S.aimT / L.close);
        if (prev - S.defD > 0.004 && Math.random() < 0.05) snd.squeak();
      }
      if (L.clock && S.aimT >= L.clock) {
        S.violation = true; S.down = null; S.crouch = 0; HA.sfx.buzzer();
        S.ballPos = holdPoint(0, 0); S.vel.set(0, -0.5, 0); resolve();
      }
    } else if (S.state === "fly" || S.state === "done") {
      S.t += dt;
      const n = 8;
      for (let i = 0; i < n; i++) step(dt / n);
      if (S.spinAxis) A.ball.rotateOnWorldAxis(S.spinAxis, -dt * 14);
      if (S.state === "fly") {
        if (S.made && S.ballPos.y < K.RIM_Y - 0.5) resolve();
        else if (!S.made && (S.bounces >= 1 || S.t > 4.5)) resolve();
      } else if (S.t > 2.0) {
        S.round++;
        if (S.round >= L.spots.length) return finish();
        newShot();
      }
    }
    if (S.jump > 0) { S.jump += dt; if (S.jump > 0.55) S.jump = 0; }
    if (S.defJump > 0) { S.defJump += dt; if (S.defJump > 0.6) S.defJump = 0; }
  }

  function finish() {
    S.state = "over";
    const t = L.stars, m = S.makes;
    const stars = m >= t[2] ? 3 : m >= t[1] ? 2 : m >= t[0] ? 1 : 0;
    HA.finish({ stars, score: S.score + " points", detail: m + " of " + L.spots.length + " made, " + S.swishes + " swishes" });
  }

  /* ---------- drawing: 3D scene + 2D HUD on top ---------- */
  function draw(g) {
    if (!A || !S.pos) return;
    A.fit();
    const jumpH = S.jump > 0 ? Math.sin((S.jump / 0.55) * Math.PI) * 0.16 : 0;
    const eye = EYE - S.crouch * 0.18 + jumpH;
    A.camera.position.set(S.pos.x - S.fwd.x * 0.05, eye, S.pos.z - S.fwd.z * 0.05);
    // look at the rim; follow the ball a little while it's in the air
    const want = S.state === "aim" || !S.ballPos ? v3(0, 2.55, 0) : v3(S.ballPos.x * 0.35, 2.55 + (S.ballPos.y - 2.55) * 0.25, S.ballPos.z * 0.35);
    S.look.lerp(want, Math.min(1, (S.dt || 0.016) * 4));
    A.camera.lookAt(S.look);

    if (S.state === "aim") {
      // the ball sits at the bottom of your view, in your hands (placed relative to your eyes)
      A.camera.updateMatrixWorld();
      const { dx } = pullAmount();
      const sway = HA.clamp(dx / 600, -0.06, 0.06);
      A.ball.position.copy(A.camera.localToWorld(v3(0.03 + sway, -0.27 + S.crouch * 0.1, -0.85)));
      hands.forEach((m, i) => {
        const side = i ? 1 : -1;
        m.visible = true;
        m.position.copy(A.camera.localToWorld(v3(0.03 + sway + 0.125 * side, -0.32 + S.crouch * 0.1, -0.82)));
        m.lookAt(A.camera.position);
      });
    } else {
      A.ball.position.copy(S.ballPos);
      hands.forEach((m) => (m.visible = false));
    }

    defender.group.visible = !!S.hasDef && S.state !== "over";
    if (S.hasDef) {
      const dj = defJumpH();
      defender.group.position.set(S.pos.x + S.fwd.x * S.defD, dj, S.pos.z + S.fwd.z * S.defD);
      defender.group.rotation.y = Math.atan2(-S.fwd.x, -S.fwd.z);
      const close = HA.clamp(1 - (S.defD - S.defD1) / Math.max(0.01, S.defD0 - S.defD1), 0, 1);
      defender.pose(dj > 0 ? 0.95 : 0.25 + close * 0.4, dj > 0 ? 1 : 0.5 + close * 0.5, 0.25);
    }
    const inNet = S.ballPos && S.ballPos.y < K.RIM_Y + 0.15 && S.ballPos.y > K.RIM_Y - 0.6 && Math.hypot(S.ballPos.x, S.ballPos.z) < 0.4;
    A.render(S.dt || 0.016, inNet ? S.ballPos : null);
    drawHud(g);
  }

  function drawHud(g) {
    const W = HA.W;
    g.fillStyle = "rgba(10,12,26,.62)"; g.fillRect(0, 0, W, 54);
    HA.display(g, S.label, W / 2, 18, 13, C.warn);
    HA.text(g, S.hasDef ? "Quick release: shoot before he arrives" : BEEF[S.round % 4], W / 2, 40, 12, C.paper, "center", 800);

    // power meter: right edge
    const x = W - 30, top = 110, h = 250;
    const { p, dx } = pullAmount();
    g.fillStyle = "rgba(10,12,26,.6)"; g.beginPath(); g.roundRect(x - 8, top - 8, 32, h + 16, 10); g.fill();
    if (L.band) {
      const y0 = top + h * (1 - (S.pStar + S.tolP)), y1 = top + h * (1 - (S.pStar - S.tolP));
      g.fillStyle = "rgba(34,179,159,.85)"; g.fillRect(x - 4, y0, 24, Math.max(3, y1 - y0));
    }
    const fillP = S.state === "aim" ? p : S.lastP || 0;
    g.fillStyle = S.state === "aim" ? C.ball : "rgba(242,106,27,.45)";
    g.fillRect(x, top + h * (1 - fillP), 16, h * fillP);
    if (S.lastP != null) { g.fillStyle = "#fff"; g.fillRect(x - 6, top + h * (1 - S.lastP) - 1, 28, 2); }
    HA.text(g, "POWER", x + 8, top - 18, 9, C.paper);
    if (S.lastP != null) HA.text(g, "last", x - 18, top + h * (1 - S.lastP), 8, C.paper, "center", 800);

    // straightness guide (level 1): your swipe should go straight up
    if (L.guide && S.state === "aim" && S.down) {
      const off = HA.clamp(dx, -60, 60);
      g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W / 2 - 70, 452); g.lineTo(W / 2 + 70, 452); g.stroke();
      g.fillStyle = Math.abs(off) < 12 ? C.good : C.warn;
      g.beginPath(); g.arc(W / 2 + off, 452, 7, 0, Math.PI * 2); g.fill();
      HA.text(g, Math.abs(off) < 12 ? "straight: elbow in" : off > 0 ? "aiming right" : "aiming left", W / 2, 470, 11, C.paper);
    }
    // shot clock
    if (L.clock && S.state === "aim") {
      const left = Math.max(0, L.clock - S.aimT);
      g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 54, W, 6);
      g.fillStyle = left < 1.5 ? C.miss : C.warn; g.fillRect(0, 54, W * (left / L.clock), 6);
      HA.display(g, left.toFixed(1), 34, 84, 18, left < 1.5 ? C.miss : C.warn);
      HA.text(g, "SHOT CLOCK", 34, 102, 8, C.paper);
    }
    if (S.state === "aim" && !S.down && S.round === 0 && S.aimT < 6) {
      HA.fingerHint(g, 180, 400, 180, 400 - (S.pStar || 0.5) * PULL, S.aimT);
      HA.tag(g, "Swipe UP from the ball toward the hoop", 165, 300, 13);
      HA.tag(g, L.band ? "let go when the bar is in the green" : "longer swipe = more power", 165, 326, 12, C.warn);
    }
  }

  /* ---------- the drill ---------- */
  const idx = HA.drills.findIndex((d) => d.id === "shooting");
  const old = idx >= 0 ? HA.drills[idx] : null;
  const lvOld = (old && old.levels) || [{}, {}, {}];

  const drill = {
    id: "shooting",
    is3D: true,
    name: "Shooting Form",
    skill: "Real 3D court · B.E.E.F.",
    toastPos: "bottom",
    icon: "🎯",
    cues: [
      { k: "B", b: "Balance", s: "Feet shoulder-width apart, knees bent, shooting foot a little ahead." },
      { k: "E", b: "Eyes", s: "Lock your eyes on the front of the rim, not on the ball." },
      { k: "E", b: "Elbow", s: "Elbow under the ball, pointing at the hoop. In the game: swipe STRAIGHT up." },
      { k: "F", b: "Follow through", s: "Snap your wrist so the ball spins backward, and hold it like a hand in a cookie jar." },
    ],
    example: "Shooting is like tossing a paper ball into a bin across the room. Each distance needs its own amount of push, and you only learn it by doing it again and again. That's muscle memory!",
    howto: "How to play: you see the real hoop through your own eyes: 10 ft high, real distances. Put your finger on the ball and swipe UP toward the hoop, just like your shooting motion. A longer swipe uses more legs (more power), so let go when the power bar is in the green zone. Swipe straight (elbow in) to shoot straight. The white 'last' mark shows your last shot's power, so adjust from it.",
    learned: (old && old.learned) || [],
    homework: (old && old.homework) || [],
    levels: [
      {},
      Object.assign({}, lvOld[1], {
        levelIntro: "A defender (number 23) runs at you and jumps to contest. 6-second shot clock. The closer he gets, the less accurate your shot, just like real basketball.",
        howto: "How to play: same swipe-up shot. Shoot BEFORE number 23 gets close: a quick release earns a bonus point, and if you wait too long he can block it.",
      }),
      Object.assign({}, lvOld[2], {
        levelIntro: "Clutch time: game spots including a corner three, a 4-second shot clock, less aiming help, and NO green zone. Trust your muscle memory.",
        howto: "How to play: 10 game shots ending with a game winner. There's no green zone, only your 'last' mark. Remember how much power each distance needed.",
      }),
    ],
    start(level) {
      if (!ensureArena()) { HA.toast("3D isn't available on this device.", "bad", 3000); return; }
      L = LV[level || 1];
      Object.assign(S, { round: 0, score: 0, makes: 0, shots: 0, swishes: 0, clock: 0, lastP: null, ballPos: null, spinAxis: null, dt: 0.016 });
      HA.setControls([], 1, "Swipe UP toward the hoop. Longer swipe = more power. Straight swipe = straight shot.");
      HA.$("hud-score").textContent = "0 pts";
      newShot();
      HA.toast(L.defender ? "Number 23 is coming. Shoot quickly!" : "You're on the court. Eyes on the rim!", "", 2400);
    },
    update, draw,
    onPointerDown(p) { if (S.state === "aim") { S.down = p; S.cur = p; HA.unlockAudio(); } },
    onPointerMove(p) { if (S.state === "aim" && S.down) S.cur = p; },
    onPointerUp(p) { if (S.state === "aim" && S.down) { S.cur = p; launch(); } },
  };
  drill._dbg = { S, launch, update, newShot, idealSpeed, pullAmount, get L() { return L; } };

  if (idx >= 0) HA.drills[idx] = drill; else HA.drills.unshift(drill);
})();
