/* 3D view for Layup Steps: chase camera behind the player driving to the real hoop,
   footprints appear on the floor, knee-up jump, and the ball kisses the glass. Rules live in drill-layup.js. */
(function () {
  "use strict";
  if (!window.THREE || !HA.make3D) return;
  const T = window.THREE;
  const C = HA.colors;
  const v3 = (x, y, z) => new T.Vector3(x, y, z);
  const SC = 0.028; // 2D court pixels to meters
  const X = (px) => (px - 180) * SC, Z = (py) => (py - 92) * SC;
  let A0, layer0, me, big, path = null;
  const prints = [];
  const st = { pos: null, cam: null, look: null, stride: 0, rep: -1, made: false };

  function build(A, layer) {
    A0 = A; layer0 = layer;
    me = A.makePlayer({ jersey: "#2a6df4", shorts: 0x1d4fc0, num: 7, height: 1.6, skin: 0xb9774f });
    big = A.makePlayer({ jersey: "#e5484d", num: 34, height: 2.08, skin: 0x5e3b26 });
    layer.add(me.group, big.group);
  }

  function footTex(side, n) {
    return (g, w, h) => {
      g.fillStyle = side === "R" ? C.good : C.warn;
      g.beginPath(); g.ellipse(w / 2, h * 0.38, w * 0.36, h * 0.3, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(w / 2, h * 0.78, w * 0.26, h * 0.17, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = C.ink; g.font = "900 " + Math.round(w * 0.42) + "px Nunito, sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(side + n, w / 2, h * 0.4);
    };
  }
  function clearPrints() {
    prints.forEach((m) => { layer0.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); });
    prints.length = 0;
  }
  function syncPrints(S) {
    if (S.prints.length < prints.length) clearPrints();
    while (prints.length < S.prints.length) {
      const p = S.prints[prints.length];
      const m = A0.floorDecal(0.3, 0.5, footTex(p.s, p.n));
      const x = X(p.x), z = Z(p.y);
      m.position.set(x, 0.005, z);
      m.rotation.z = Math.atan2(x, z); // toes point at the rim
      layer0.add(m); prints.push(m);
    }
  }
  function makePath(S) {
    if (path) { layer0.remove(path); path.geometry.dispose(); }
    const sg = S.side === "right" ? 1 : S.side === "left" ? -1 : 0;
    const pts = [v3(X(S.start.x), 0.01, Z(S.start.y)), v3(X(S.gather.x), 0.01, Z(S.gather.y)), v3(X(180 + sg * 22), 0.01, Z(132))];
    path = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0xffffff, dashSize: 0.25, gapSize: 0.2, transparent: true, opacity: 0.55 }));
    path.computeLineDistances();
    layer0.add(path);
  }

  function draw(A, V, dt, g) {
    const S = V.S, sgn = V.sideSign(S.side);
    if (st.rep !== S.rep || !st.pos) { // new rep
      st.rep = S.rep; st.made = false;
      st.pos = v3(X(S.pos.x), 0, Z(S.pos.y));
      clearPrints(); makePath(S);
    }
    syncPrints(S);
    const target = v3(X(S.pos.x), 0, Z(S.pos.y));
    st.pos.lerp(target, Math.min(1, dt * (S.state === "run" ? 30 : 10)));
    const f = v3(-st.pos.x, 0, -st.pos.z).normalize(); // facing the rim
    const right = v3(-f.z, 0, f.x);
    me.group.position.copy(st.pos);
    me.group.rotation.y = Math.atan2(f.x, f.z);

    // the ball and the player's body for each moment of the layup
    let ball, jump = 0, inNet = null;
    const hand = S.side === "left" ? 1 : 0; // arm index: 0 = right, 1 = left
    if (S.state === "run") {
      st.stride += dt * 15;
      const side = sgn || 1, ph = (S.clock * 2.8) % 1, k = ph < 0.5 ? ph / 0.5 : 1 - (ph - 0.5) / 0.5;
      ball = st.pos.clone().addScaledVector(right, side * 0.36).addScaledVector(f, 0.45);
      ball.y = 0.85 + (0.12 - 0.85) * HA.ease(k);
      me.set({ stride: st.stride, strideAmp: 0.65, lean: 0.15 });
      me.reach(side > 0 ? 0 : 1, ball.clone().setY(ball.y + 0.13));
    } else if (S.state === "steps" || S.state === "fail") {
      const lastP = S.prints[S.prints.length - 1];
      const stance = !lastP ? 0 : lastP.s === "R" ? Math.PI / 2 : lastP.s === "L" ? -Math.PI / 2 : 0;
      ball = st.pos.clone().addScaledVector(f, 0.3); ball.y = S.side === "middle" ? 1.1 : 1.05;
      me.set({ stride: stance, strideAmp: 0.5, crouch: lastP && lastP.s === "B" ? 0.55 : 0.2, lean: 0.1, spread: lastP && lastP.s === "B" ? 0.2 : 0.06 });
      me.reach(0, ball.clone().addScaledVector(right, 0.1)); me.reach(1, ball.clone().addScaledVector(right, -0.1));
    } else { // shot and made
      const t = S.state === "shot" ? S.t : 1.1 + S.t;
      jump = Math.sin(Math.min(1, t / 0.75) * Math.PI) * (S.side === "middle" ? 0.45 : 0.6);
      const tt = Math.min(1, t / 1.1);
      const start = st.pos.clone().addScaledVector(f, 0.3); start.y = 1.9 + jump;
      const corner = S.side === "middle" ? v3(0, A.K.RIM_Y + 0.32, 0.08) : v3(sgn * 0.22, A.K.RIM_Y + 0.4, A.K.BOARD_Z + 0.13);
      const top = v3(0, A.K.RIM_Y + 0.08, 0);
      if (tt < 0.5) { ball = start.clone().lerp(corner, HA.ease(tt / 0.5)); ball.y += Math.sin((tt / 0.5) * Math.PI) * 0.25; }
      else if (tt < 0.75) ball = corner.clone().lerp(top, (tt - 0.5) / 0.25);
      else if (t <= 1.1) { ball = top.clone(); ball.y -= ((tt - 0.75) / 0.25) * 0.6; inNet = ball; if (!st.made) { st.made = true; A.hoop.netState.pulse = 1; A.cheer(); } }
      else { // falls through the net and bounces on the floor
        const tf = t - 1.1, h0 = A.K.RIM_Y - 0.6, drop = Math.sqrt((2 * (h0 - 0.12)) / 9.8);
        ball = v3(0, 0, 0.25 + tf * 0.4);
        ball.y = tf < drop ? h0 - 4.9 * tf * tf : 0.12 + 0.7 * Math.abs(Math.sin((tf - drop) * 6)) * Math.exp(-(tf - drop) * 2.5);
      }
      const knee = S.side === "middle" ? null : hand === 0 ? [0, 1] : [1, 0]; // right-hand layup: LEFT knee up
      me.set({ jump, knee: knee && jump > 0.05 ? knee.map((k) => k * Math.min(1, jump / 0.35)) : null, lean: -0.05 });
      if (S.side === "middle") { me.arm(0, { p: 2.7, r: 0.15, e: 0.3 }); me.arm(1, { p: 2.7, r: 0.15, e: 0.3 }); }
      else { me.reach(hand, tt < 0.3 ? ball : corner.clone().lerp(start, 0.45)); me.arm(1 - hand, { p: 0.9, r: 0.4, e: 1.0 }); }
    }
    A.ball.position.copy(ball);
    A.ball.rotation.x -= dt * 8;

    // a big shot-blocker waits under the rim on middle drives
    big.group.visible = S.side === "middle";
    if (big.group.visible) {
      big.group.position.set(0.55, 0, 0.75);
      big.group.rotation.y = Math.atan2(st.pos.x - 0.55, st.pos.z - 0.75);
      const bj = S.state === "shot" ? Math.sin(Math.min(1, S.t / 0.8) * Math.PI) * 0.35 : 0;
      big.set({ crouch: 0.3, jump: bj, armR: { p: 2.5, r: 0.3, e: 0.3 }, armL: { p: 2.5, r: 0.3, e: 0.3 } });
    }

    // chase camera: behind the player, looking at the rim
    const camWant = st.pos.clone().addScaledVector(f, -3.8).addScaledVector(right, sgn ? -sgn * 0.5 : 0.6); camWant.y = 2.6;
    const lookWant = st.pos.clone().lerp(v3(0, 0, 0), 0.5); lookWant.y = 1.7;
    if (!st.cam) { st.cam = camWant.clone(); st.look = lookWant.clone(); }
    st.cam.lerp(camWant, Math.min(1, dt * 4)); st.look.lerp(lookWant, Math.min(1, dt * 4));
    A.camera.position.copy(st.cam); A.camera.lookAt(st.look);
    A.render(dt, inNet);
    hud(A, V, g, sgn);
  }

  function hud(A, V, g, sgn) {
    const S = V.S, L = V.L, W = HA.W;
    const seq = V.SEQ[S.side];
    const showHint = S.rep < L.hints || S.state === "fail";
    g.fillStyle = "rgba(20,24,51,.85)"; g.beginPath(); g.roundRect(14, 414, W - 28, 54, 14); g.fill();
    seq.forEach((stp, i) => {
      const x = 74 + i * 106, done = i < S.step, now = i === S.step && S.state === "steps";
      g.fillStyle = done ? C.good : now ? C.warn : "#2c3470";
      g.beginPath(); g.roundRect(x - 48, 422, 96, 38, 10); g.fill();
      const txt = showHint || done ? V.label(stp).replace("hand", "hand UP") : "?";
      HA.text(g, (i + 1) + ". " + txt, x, 441, 12, done || now ? C.ink : C.paper);
    });
    if (L.announce) HA.tag(g, S.side === "right" ? "RIGHT SIDE ▶" : S.side === "left" ? "◀ LEFT SIDE" : "▲ MIDDLE DRIVE", W / 2, 22, 13, C.warn);
    if (S.state === "steps" && S.t < 0.6) {
      const p = A.toScreen(me.group.position.clone().setY(2.1));
      HA.display(g, "GO!", HA.clamp(p.x, 40, W - 40), HA.clamp(p.y, 60, 380), 30, C.warn);
    }
    if (S.state === "run" && S.rep === 0) HA.tag(g, "Dribbling in... get ready for GO!", W / 2, 390, 12);
    if (S.state === "shot" && S.side !== "middle" && S.t < 0.7) HA.tag(g, (S.side === "right" ? "Left" : "Right") + " knee UP!", W / 2, 390, 12, C.warn);
  }

  HA.make3D("layup", {
    build,
    start() { st.cam = null; st.pos = null; st.rep = -1; },
    draw,
  });
})();
