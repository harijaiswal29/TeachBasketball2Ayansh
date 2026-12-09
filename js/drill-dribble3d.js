/* 3D view for Dribble Master: over-the-shoulder camera, a real defender reaching in,
   and Coach on the side of the court holding up fingers. Rules live in drill-dribble.js. */
(function () {
  "use strict";
  if (!window.THREE || !HA.make3D) return;
  const T = window.THREE;
  const C = HA.colors;
  const v3 = (x, y, z) => new T.Vector3(x, y, z);
  let me, d1, d2, coach;
  const BASE_Z = 7.4, R = 0.12;
  const st = { meZ: BASE_Z, cam: null, look: null };

  function build(A, layer) {
    me = A.makePlayer({ jersey: "#2a6df4", shorts: 0x1d4fc0, num: 7, height: 1.6, skin: 0xb9774f });
    me.group.rotation.y = Math.PI; // faces the hoop (-z)
    d1 = A.makePlayer({ jersey: "#e5484d", num: 23, height: 1.72, skin: 0x7a4a30 });
    d2 = A.makePlayer({ jersey: "#e5484d", num: 4, height: 1.68, skin: 0xd9a37c });
    coach = A.makePlayer({ jersey: "#3b3f5c", shorts: 0x2a2d40, num: "", height: 1.85, skin: 0x8d5a3b, shoe: 0x222222 });
    coach.group.position.set(3.4, 0, 3.4);
    coach.group.rotation.y = Math.atan2(0 - 3.4, BASE_Z - 3.4);
    layer.add(me.group, d1.group, d2.group, coach.group);
  }

  // where the dribbling hand is (my right is +x because I face -z)
  function hand(V, side, low) { return v3(side * 0.34, low ? 0.68 : 0.9, st.meZ - 0.3); }

  function ballPos(V) {
    const S = V.S, low = !!S.reach;
    if (S.cross) {
      const t = S.cross.t, a = hand(V, S.cross.from, true), b = hand(V, S.cross.to, true);
      const x = a.x + (b.x - a.x) * t;
      const y = t < 0.5 ? a.y - 0.1 + (R - a.y + 0.1) * HA.ease(t / 0.5) : R + (b.y - 0.1 - R) * HA.ease((t - 0.5) / 0.5);
      return v3(x, y, a.z - Math.sin(t * Math.PI) * 0.25);
    }
    const h = hand(V, S.side, low), top = h.y - 0.1;
    const p = S.phase, k = p < 0.5 ? p / 0.5 : 1 - (p - 0.5) / 0.5;
    return v3(h.x, top + (R - top) * HA.ease(k), h.z - k * 0.06);
  }

  function reachProg(r) { return r.t < r.warn ? (r.t / r.warn) * 0.35 : 0.35 + Math.min(1, (r.t - r.warn) / 0.15) * 0.65; }

  function poseDefender(P, x, side, r, ball) {
    const z = st.meZ - 1.35;
    const prog = r ? reachProg(r) : 0;
    P.group.position.set(x + side * 0.22 * prog, 0, z + prog * 0.25);
    P.group.rotation.y = 0;
    P.set({ crouch: 0.5, spread: 0.22, lean: 0.1 + prog * 0.3, armR: { p: 0.9, r: 0.6, e: 0.3 }, armL: { p: 0.9, r: 0.6, e: 0.3 } });
    if (r) {
      // reach toward the side the ball was on; his left hand is on my right (+x)
      const idx = side > 0 ? 1 : 0;
      const from = v3(x + side * 0.3, 1.05, z + 0.25), to = v3(side * 0.42, 0.72, st.meZ - 0.3);
      P.reach(idx, from.lerp(to, prog));
    }
    void ball;
  }

  function draw(A, V, dt, g) {
    const S = V.S, L = V.L;
    const back = S.retreat ? Math.sin(Math.min(1, S.retreat.t / 0.9) * Math.PI) : 0;
    st.meZ = BASE_Z + back * 1.1;
    const low = !!S.reach;
    const ballSide = S.cross ? S.cross.to : S.side;

    // camera over my shoulder, looking at the defender and the hoop
    const camWant = v3(0.25, 2.05, st.meZ + 2.7), lookWant = v3(0, 0.95, st.meZ - 2.4);
    if (!st.cam) { st.cam = camWant.clone(); st.look = lookWant.clone(); }
    st.cam.lerp(camWant, Math.min(1, dt * 6)); st.look.lerp(lookWant, Math.min(1, dt * 6));
    A.camera.position.copy(st.cam); A.camera.lookAt(st.look);

    // me: low stance, arm bar up on the side away from the ball
    const b = ballPos(V);
    A.ball.position.copy(b);
    A.ball.rotation.x += dt * 9;
    me.group.position.set(0, 0, st.meZ);
    const ballIdx = ballSide > 0 ? 0 : 1, barIdx = 1 - ballIdx;
    me.set({ crouch: low ? 0.75 : 0.45, spread: 0.2, lean: 0.12, stride: back > 0.05 ? S.time * 16 : 0, strideAmp: 0.25 });
    me.arm(barIdx, { p: 1.2, r: 0.55, e: 0.7 });
    const h = hand(V, ballSide, low);
    me.reach(ballIdx, v3(b.x, Math.max(b.y + 0.13, h.y - 0.22), b.z));

    // defenders: one normally, two in a trap
    const r = S.reach;
    if (r && r.trap) {
      d2.group.visible = true;
      poseDefender(d1, -0.75, -1, r); poseDefender(d2, 0.75, 1, r);
    } else {
      d2.group.visible = false;
      poseDefender(d1, 0, r ? r.side : 0, r);
    }

    // coach: arm up while showing fingers
    coach.set({ armR: S.call ? { p: 2.6, r: 0.25, e: 0.2 } : { p: 0.2, r: 0.1, e: 1.6 }, armL: { p: 0.2, r: 0.1, e: 1.6 } });

    if (st.swipe > 0) st.swipe = Math.max(0, st.swipe - dt * 2.5);
    A.render(dt, null);
    hud(A, V, g, back, low, ballSide);
  }

  function hud(A, V, g, back, low, ballSide) {
    const S = V.S, W = HA.W;
    // coach's finger card, floating by his raised hand
    const cp = A.toScreen(coach.group.position.clone().add(v3(0, 2.45, 0)));
    const cx = HA.clamp(cp.x, 44, W - 44), cy = HA.clamp(cp.y, 60, 200);
    g.fillStyle = S.call ? C.warn : "rgba(20,24,51,.8)";
    g.beginPath(); g.roundRect(cx - 30, cy - 34, 60, 68, 12); g.fill();
    if (S.call) {
      HA.display(g, String(S.call.n), cx, cy - 6, 32, C.ink);
      HA.text(g, S.call.n === 1 ? "finger" : "fingers", cx, cy + 22, 10, C.ink, "center", 900);
    } else {
      HA.text(g, "COACH", cx, cy - 8, 10, C.warn, "center", 900);
      HA.text(g, "watch me", cx, cy + 10, 10, "#aab0dd", "center", 800);
    }

    const r = S.reach;
    if (r && r.t < r.warn) {
      g.globalAlpha = 0.6 + 0.4 * Math.sin(r.t * 20);
      (r.trap ? [-1, 1] : [r.side]).forEach((side) => {
        const ax = side === 1 ? W - 34 : 34;
        HA.display(g, "!", ax, 250, 34, C.miss);
        HA.tag(g, "REACH!", ax, 282, 10, C.miss);
      });
      if (r.trap) HA.display(g, "TRAP!", W / 2, 120, 28, C.miss);
      g.globalAlpha = 1;
    }
    if (back > 0.2) HA.tag(g, "RETREAT", W / 2, 330, 13, C.warn);
    if (low) HA.tag(g, "Defender close: dribble LOW", W / 2, 22, 12, C.warn);
    else if (S.time < 3.5) HA.tag(g, "Keep the ball AWAY from the red hand", W / 2, 22, 12);
    // first seconds: show the crossover swipe
    if (S.time < 5) HA.fingerHint(g, 250, 300, 110, 300, S.time, "Swipe to cross the ball over");
    else if (V.L.retreat && S.time < 8 && !st.toldBack) HA.fingerHint(g, 180, 250, 180, 330, S.time, "Swipe DOWN = retreat");
    if (st.swipe > 0) { g.globalAlpha = st.swipe; HA.display(g, st.swipeTxt, W / 2, 200, 30, C.warn); g.globalAlpha = 1; }
    HA.tag(g, ballSide === -1 ? "◀ Left hand" : "Right hand ▶", W / 2 + ballSide * 92, 458, 12, C.paper);
    if (S.flash > 0) { g.fillStyle = `rgba(229,72,77,${S.flash})`; g.fillRect(0, 0, W, HA.H); }
  }

  // touch: swipe the way you want the ball to go (crossover), swipe down to pull it back (retreat)
  let gst = null;
  function pointer(A, V, p) { gst = { x: p.x, y: p.y, done: false }; }
  function move(A, V, p) {
    if (!gst || gst.done) return;
    const dx = p.x - gst.x, dy = p.y - gst.y;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) { const s = dx > 0 ? 1 : -1; if (s !== V.S.side) { V.setSide(s); cue(s > 0 ? "▶ CROSS" : "CROSS ◀"); } gst.done = true; }
    else if (dy > 30 && dy > Math.abs(dx) && V.L.retreat) { V.retreat(); cue("▼ RETREAT"); st.toldBack = true; gst.done = true; }
  }
  function up(A, V, p) {
    if (gst && !gst.done) { const s = p.x < HA.W / 2 ? -1 : 1; if (s !== V.S.side) { V.setSide(s); cue(s > 0 ? "▶ CROSS" : "CROSS ◀"); } }
    gst = null;
  }
  function cue(t) { st.swipe = 1; st.swipeTxt = t; }

  HA.make3D("dribble", {
    build,
    start() { st.cam = null; st.meZ = BASE_Z; st.swipe = 0; st.toldBack = false; },
    draw, pointer, move, up,
    touchKeep: ["1", "2", "3"], // on phones these buttons stay; gestures do the rest
    hint: "Swipe left / right to cross over" + " · swipe down to retreat · 1 2 3 for Coach's fingers (keys: ← → ↓ 1 2 3)",
    howto: [
      "How to play: you dribble automatically. When a red defender hand reaches for the ball, SWIPE the other way to cross the ball over to your other hand (or tap that side). After 10 seconds Coach holds up fingers: look up and tap 1, 2 or 3.",
      "How to play: swipe left / right for single reach-ins. When TWO red hands trap you, swipe DOWN to pull the ball back with a retreat dribble. Coach's finger calls start earlier.",
      "How to play: everything from Level 2, but faster. After a reach-in, watch for the defender coming right back from the other side, and swipe it back (double crossover).",
    ],
  });
})();
