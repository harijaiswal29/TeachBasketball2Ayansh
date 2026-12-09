/* 3D view for Lockdown Defense: camera behind you in your stance, number 23 attacks you
   at the top of the key. Rules live in drill-defense.js. */
(function () {
  "use strict";
  if (!window.THREE || !HA.make3D) return;
  const T = window.THREE;
  const C = HA.colors;
  const v3 = (x, y, z) => new T.Vector3(x, y, z);
  const AZ = 7.7, DZ = 6.25;
  const X = (px) => -(px - 180) / 55; // the camera looks away from the hoop, so screen-right is -x
  let me, att;
  const st = { cam: null, look: null, prevAx: 180, aStride: 0, phase: 0, flyFrom: null };

  function build(A, layer) {
    me = A.makePlayer({ jersey: "#2a6df4", shorts: 0x1d4fc0, num: 7, height: 1.6, skin: 0xb9774f });
    att = A.makePlayer({ jersey: "#e5484d", num: 23, height: 1.75, skin: 0x7a4a30 });
    att.group.rotation.y = Math.PI; // attacks the hoop (-z)
    layer.add(me.group, att.group);
  }

  function draw(A, V, dt, g) {
    const S = V.S, L = V.L;
    const ax = X(S.ax), dx = X(S.dx);
    const a = S.act;
    const shooting = a && a.type === "shot", loose = a && a.type === "loose";
    const movingA = Math.abs(S.ax - st.prevAx) > 0.2; st.prevAx = S.ax;
    if (movingA) st.aStride += dt * 13;
    st.phase = (st.phase + dt / (loose ? 0.32 : 0.45)) % 1;

    // attacker: crouched dribbler, leans on fakes, rises to shoot
    const sk = shooting ? Math.sin(Math.min(1, a.t / a.dur) * Math.PI) : 0;
    att.group.position.set(ax, 0, AZ);
    att.set({ crouch: shooting ? 0.1 : 0.4, lean: 0.15, tilt: -S.lean * 0.6, jump: sk * 0.45, stride: movingA ? st.aStride : 0, strideAmp: 0.4, spread: 0.12 });
    let ball;
    const k = st.phase < 0.5 ? st.phase / 0.5 : 1 - (st.phase - 0.5) / 0.5;
    if (shooting) {
      const rel = a.t / a.dur;
      ball = v3(ax, 2.3 + sk * 0.45, AZ - 0.15);
      att.reach(0, ball.clone().add(v3(0.1, -0.05, 0))); att.reach(1, ball.clone().add(v3(-0.1, -0.05, 0)));
      if (rel > 0.5) { // released: the ball flies over your head toward the hoop behind you
        const f = (rel - 0.5) / 0.5;
        ball = v3(ax * (1 - f), 2.3 + sk * 0.45 + 3.2 * f - 1.2 * f * f, AZ - 0.15 - 6.5 * f);
        att.arm(0, { p: 2.9, r: 0.1, e: 0.1 }); att.arm(1, { p: 2.6, r: 0.2, e: 0.4 });
      }
    } else if (loose) {
      const side = a.side; // loose ball held out wide: steal chance!
      ball = v3(ax - side * 0.62, 0.12 + (0.75 - 0.12) * (1 - HA.ease(k)), AZ - 0.25);
      att.reach(side > 0 ? 1 : 0, ball.clone().setY(Math.max(ball.y + 0.13, 0.6)));
      att.arm(side > 0 ? 0 : 1, { p: 0.4, r: 0.3, e: 0.6 });
    } else {
      const bx = ax + 0.36 - S.lean * 0.9;
      ball = v3(bx, 0.12 + (0.78 - 0.12) * (1 - HA.ease(k)), AZ - 0.28);
      att.reach(0, ball.clone().setY(Math.max(ball.y + 0.13, 0.62)));
      att.arm(1, { p: 1.0, r: 0.5, e: 0.8 }); // arm bar
    }
    A.ball.position.copy(ball);
    A.ball.rotation.x += dt * 9;

    // you: wide, low stance; slide steps; hand up; poke
    me.group.position.set(dx, 0, DZ);
    me.group.rotation.y = 0;
    const slide = S.moving ? Math.sin(S.stride) : 0;
    me.set({ crouch: 0.8, spread: 0.32 + slide * 0.1, lean: 0.1 });
    me.arm(0, S.hand > 0 ? { p: 2.95, r: 0.05, e: 0.05 } : { p: 0.75, r: 0.85, e: 0.5 });
    if (S.poke > 0) me.reach(1, ball.clone()); else me.arm(1, { p: 0.75, r: 0.85, e: 0.5 });

    // camera behind you, low enough to feel the stance
    const camWant = v3(dx * 0.5 + ax * 0.2 - 0.85, 2.75, DZ - 3.4), lookWant = v3((dx + ax) * 0.45 - 0.25, 0.85, AZ + 1.2);
    if (!st.cam) { st.cam = camWant.clone(); st.look = lookWant.clone(); }
    st.cam.lerp(camWant, Math.min(1, dt * 5)); st.look.lerp(lookWant, Math.min(1, dt * 5));
    A.camera.position.copy(st.cam); A.camera.lookAt(st.look);
    A.render(dt, null);

    st.ball = ball.clone();
    hud(A, V, g, ball);
  }

  function hud(A, V, g, ball) {
    const S = V.S, L = V.L, W = HA.W, a = S.act;
    const belly = A.toScreen(att.group.position.clone().setY(att.pelvis.position.y + 0.15));
    const mine = A.toScreen(me.group.position.clone().setY(1.0));
    const gap = Math.abs(S.dx - S.ax);
    g.strokeStyle = gap < 24 ? C.good : gap < 55 ? C.warn : C.miss; g.lineWidth = 3; g.setLineDash([6, 6]);
    g.beginPath(); g.moveTo(belly.x, belly.y); g.lineTo(mine.x, mine.y); g.stroke(); g.setLineDash([]);
    const markA = HA.clamp(1 - (S.time - L.marker) / 3, 0, 1);
    if (markA > 0) {
      g.globalAlpha = markA;
      g.strokeStyle = C.warn; g.lineWidth = 3;
      g.beginPath(); g.arc(belly.x, belly.y, 9, 0, Math.PI * 2); g.stroke();
      HA.tag(g, "watch the belly button", belly.x, belly.y + 24, 11, C.warn);
      g.globalAlpha = 1;
    }
    if (a && a.type === "loose") {
      const b = A.toScreen(ball);
      g.strokeStyle = C.warn; g.lineWidth = 3; g.globalAlpha = 0.5 + 0.5 * Math.sin(a.t * 14);
      g.beginPath(); g.arc(b.x, b.y, 14, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
      HA.tag(g, "LOOSE! Poke it", b.x, b.y - 26, 11, C.warn);
    }
    if (a && a.type === "shot" && a.t / a.dur < 0.6) {
      const h = A.toScreen(att.group.position.clone().setY(2.6));
      HA.display(g, "SHOT!", h.x, Math.max(40, h.y - 20), 22, C.warn);
    }
    HA.tag(g, gap < 24 ? "IN FRONT ✓" : gap < 55 ? "slide!" : "BEAT!", W / 2, 458, 12, gap < 24 ? C.good : gap < 55 ? C.warn : C.miss);
    if (S.time < 4) HA.tag(g, "Slide to stay in front of number 23", W / 2, 22, 13);
    // show the gestures in the first seconds: drag = slide your feet, swipe up = hand up
    if (S.time < 4) HA.fingerHint(g, 130, 400, 230, 400, S.time, "Drag left / right to slide");
    else if (S.time < 7 && !st.usedHand) HA.fingerHint(g, 180, 420, 180, 330, S.time, "Swipe UP = hand up on a shot");
    if (a && a.type === "loose" && S.looses <= 2) { const b = A.toScreen(ball); HA.fingerHint(g, b.x, b.y, b.x, b.y, a.t * 2); }
    if (S.flash > 0) { g.fillStyle = `rgba(229,72,77,${S.flash})`; g.fillRect(0, 0, W, HA.H); }
  }

  // touch: your finger moves your feet (drag anywhere, the player slides with it),
  // a quick swipe UP throws your hand up, and tapping the ball pokes at it
  let gst = null;
  function pointer(A, V, p) {
    gst = { x: p.x, y: p.y, dx0: V.S.dx, t: performance.now(), moved: false, up: false };
  }
  function move(A, V, p) {
    if (!gst) return;
    const ddx = p.x - gst.x, ddy = p.y - gst.y;
    if (!gst.up && -ddy > 45 && -ddy > Math.abs(ddx) * 1.5 && performance.now() - gst.t < 450) { gst.up = true; st.usedHand = true; V.handUp(); return; }
    if (Math.abs(ddx) > 6) gst.moved = true;
    if (gst.moved && !gst.up) V.S.drag = HA.clamp(gst.dx0 + ddx * 1.5, V.MINX, V.MAXX);
  }
  function up(A, V, p) {
    if (gst && !gst.moved && !gst.up && st.ball) {
      const b = A.toScreen(st.ball);
      if (Math.hypot(p.x - b.x, p.y - b.y) < 46) V.poke(); // reached for the ball
    }
    V.S.drag = null; gst = null;
  }

  HA.make3D("defense", {
    build,
    start() { st.cam = null; st.prevAx = 180; st.usedHand = false; },
    draw, pointer, move, up,
    touchKeep: [], // on phones these buttons stay; gestures do the rest
    hint: "Drag to slide your feet · swipe UP = hand up · tap the ball = poke (keys: ← → Space ↓)",
    howto: [
      "How to play: your finger is your feet. Drag left and right anywhere on the court to slide and stay in front of number 23's belly button. When he jumps to shoot, quickly swipe UP to throw your hand up.",
      "How to play: slide and contest like Level 1. When he holds the ball out LOOSE, away from his body, tap the ball to poke it away. Tapping it when it's protected is a reach-in foul!",
      "How to play: same moves as Level 2, but drives can change direction and he's faster. Keep your eyes on the belly button.",
    ],
  });
})();
