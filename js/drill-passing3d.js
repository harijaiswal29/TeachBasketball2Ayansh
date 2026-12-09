/* 3D view for Smart Passing: camera behind you at the top of the key, three teammates
   with their defenders, and a help defender in the passing lane. Tap the open teammate
   on the court. Rules live in drill-passing.js. */
(function () {
  "use strict";
  if (!window.THREE || !HA.make3D) return;
  const T = window.THREE;
  const C = HA.colors;
  const v3 = (x, y, z) => new T.Vector3(x, y, z);
  const ME = v3(0, 0, 8.6);
  const SPOTS = [v3(-3.1, 0, 4.4), v3(0, 0, 3.4), v3(3.1, 0, 4.4)];
  const NUMS = [3, 11, 24];
  let me, help, mates = [], guards = [];
  const st = { cam: null, look: null, helpPos: null };

  function build(A, layer) {
    me = A.makePlayer({ jersey: "#2a6df4", shorts: 0x1d4fc0, num: 7, height: 1.6, skin: 0xb9774f });
    me.group.position.copy(ME); me.group.rotation.y = Math.PI;
    help = A.makePlayer({ jersey: "#e5484d", num: 5, height: 1.8, skin: 0x8d5a3b });
    const skins = [0x5e3b26, 0xd9a37c, 0x9b6142];
    mates = SPOTS.map((p, i) => {
      const m = A.makePlayer({ jersey: "#2a6df4", shorts: 0x1d4fc0, num: NUMS[i], height: 1.7, skin: skins[i] });
      m.group.position.copy(p); m.group.rotation.y = Math.atan2(ME.x - p.x, ME.z - p.z);
      return m;
    });
    guards = SPOTS.map((p, i) => A.makePlayer({ jersey: "#e5484d", num: [12, 30, 8][i], height: 1.75, skin: skins[(i + 1) % 3] }));
    layer.add(me.group, help.group, ...mates.map((m) => m.group), ...guards.map((m) => m.group));
  }

  const toMe = (p) => v3(ME.x - p.x, 0, ME.z - p.z).normalize();
  function catchPoint(i) { return SPOTS[i].clone().addScaledVector(toMe(SPOTS[i]), 0.4).setY(1.2); }

  function ballPath(V, t) {
    const S = V.S, a = S.type === "overhead" ? v3(0, 2.15, ME.z - 0.1) : v3(0, 1.2, ME.z - 0.35);
    const b = catchPoint(S.target);
    const p = a.clone().lerp(b, t);
    if (S.type === "bounce") {
      const at = 2 / 3;
      p.y = t < at ? a.y + (0.12 - a.y) * (t / at) : 0.12 + (b.y - 0.12) * ((t - at) / (1 - at));
    } else if (S.type === "overhead") p.y += Math.sin(t * Math.PI) * 0.7;
    else p.y += Math.sin(t * Math.PI) * 0.12;
    return p;
  }

  function draw(A, V, dt, g) {
    const S = V.S;
    // teammates: the open one calls for the ball with a target hand
    mates.forEach((m, i) => {
      const open = i === S.open && S.state !== "after";
      const catching = S.state === "fly" && S.target === i && S.ok;
      m.set({ crouch: 0.25 });
      if (catching) { const c = catchPoint(i); m.reach(0, c.clone().add(v3(0.12, 0, 0))); m.reach(1, c.clone().add(v3(-0.12, 0, 0))); }
      else if (open) m.arm(1, { p: 2.7, r: 0.35, e: 0.25 });
      // covered teammates have a defender right on them
      const gd = guards[i];
      gd.group.visible = i !== S.open;
      if (gd.group.visible) {
        const p = SPOTS[i].clone().addScaledVector(toMe(SPOTS[i]), 0.85).add(v3(i === 1 ? 0.35 : 0, 0, 0));
        gd.group.position.copy(p); gd.group.rotation.y = Math.atan2(ME.x - p.x, ME.z - p.z);
        gd.set({ crouch: 0.55, spread: 0.25, armR: { p: 1.0, r: 1.0, e: 0.2 }, armL: { p: 1.0, r: 1.0, e: 0.2 } });
      }
    });

    // help defender in (or out of) the passing lane
    const Ln = S.lane, side = Ln.x0 < 180 ? -1 : 1;
    const m = SPOTS[S.open];
    const blocked = !(S.answer === "chest" && !S.needFake);
    const base = blocked ? ME.clone().lerp(m, 0.45) : v3(side * 2.5, 0, 6.3);
    const jumped = S.faked ? Math.min(1, S.fakeT / 0.3) : 0;
    let pos = base.clone().add(v3(side * 1.6 * jumped, 0, 0));
    if (S.state === "fly" && !S.ok) pos = base;
    if (!st.helpPos) st.helpPos = pos.clone();
    st.helpPos.lerp(pos, Math.min(1, dt * 8));
    help.group.position.copy(st.helpPos);
    help.group.rotation.y = Math.atan2(ME.x - st.helpPos.x, ME.z - st.helpPos.z);
    const high = Ln.hands === "high" || jumped > 0;
    const hop = jumped > 0 ? Math.sin(Math.min(1, S.fakeT / 0.5) * Math.PI) * 0.35 : 0;
    if (high) help.set({ crouch: 0.15, jump: hop, armR: { p: 2.85, r: 0.25, e: 0.1 }, armL: { p: 2.85, r: 0.25, e: 0.1 } });
    else if (Ln.hands === "eyes") help.set({ crouch: 0.4, armR: { p: 1.3, r: 0.7, e: 0.3 }, armL: { p: 1.3, r: 0.7, e: 0.3 } });
    else help.set({ crouch: 0.65, spread: 0.25, armR: { p: 0.55, r: 0.9, e: 0.2 }, armL: { p: 0.55, r: 0.9, e: 0.2 } });

    // you and the ball
    let ball;
    const flying = S.state === "fly" || (S.state === "after" && S.ball);
    if (flying) {
      const dur = S.type === "overhead" ? 0.75 : 0.55;
      const t = S.state === "fly" ? Math.min(1, S.t / dur) : 1;
      if (!S.ok) { // deflected at the defender, pops away and bounces
        ball = ballPath(V, Math.min(t, 0.5));
        if (S.state === "after") {
          const tt = S.t;
          ball.x += tt * 2.4 * (st.helpPos.x >= 0 ? 1 : -1);
          ball.y = Math.max(0.12, ball.y + 2 * tt - 4.9 * tt * tt);
          if (ball.y <= 0.12) ball.y = 0.12 + Math.abs(Math.sin(tt * 7)) * 0.4 * Math.exp(-tt * 2);
        }
      } else ball = ballPath(V, t);
    } else ball = v3(0, 1.15, ME.z - 0.38);
    A.ball.position.copy(ball);
    if (flying) A.ball.rotation.x -= dt * 10;
    const throwing = S.state === "fly" && S.t < 0.35;
    me.set({ crouch: 0.3, stride: throwing ? Math.PI / 2 : 0, strideAmp: 0.45, lean: throwing ? 0.15 : 0 });
    if (!flying) { me.reach(0, ball.clone().add(v3(0.12, 0, 0))); me.reach(1, ball.clone().add(v3(-0.12, 0, 0))); }
    else if (S.type === "overhead") { me.arm(0, { p: 2.3, r: 0.1, e: 0.1 }); me.arm(1, { p: 2.3, r: 0.1, e: 0.1 }); }
    else { const tgt = S.target != null ? catchPoint(S.target) : v3(0, 1.2, 4); me.reach(0, tgt); me.reach(1, tgt); }

    // camera behind you, high enough to see all three teammates
    const camWant = v3(0, 5.0, ME.z + 3.5), lookWant = v3(0, 0.55, 4.7);
    if (!st.cam) { st.cam = camWant.clone(); st.look = lookWant.clone(); }
    st.cam.lerp(camWant, Math.min(1, dt * 5)); st.look.lerp(lookWant, Math.min(1, dt * 5));
    A.camera.position.copy(st.cam); A.camera.lookAt(st.look);
    A.render(dt, null);
    hud(A, V, g, high);
  }

  function hud(A, V, g, high) {
    const S = V.S, W = HA.W, Ln = S.lane;
    mates.forEach((m, i) => {
      const open = i === S.open && S.state !== "after";
      const head = A.toScreen(SPOTS[i].clone().setY(2.05));
      if (open) {
        const hp = A.toScreen(m.hand(1));
        g.strokeStyle = C.warn; g.lineWidth = 3;
        g.beginPath(); g.arc(hp.x, hp.y, 9 + Math.sin(S.clock * 8) * 2, 0, Math.PI * 2); g.stroke();
        HA.tag(g, "OPEN!", HA.clamp(head.x, 36, W - 36), head.y - 24, 11, C.warn);
      }
    });
    if (S.state === "pick" && S.target != null) targets(A, V, g);
    if (S.state === "pick" || S.state === "look") {
      const feet = A.toScreen(help.group.position.clone()), top = A.toScreen(help.group.position.clone().setY(2.3));
      const lbl = Ln.hands === "eyes" ? (S.faked ? "fooled!" : "👀 reading your eyes") : high ? "hands HIGH" : (S.answer === "chest" ? "not in the lane" : "hands LOW");
      HA.tag(g, lbl, feet.x, feet.y + 14, 11, high || Ln.hands === "eyes" ? C.warn : C.paper);
      void top;
    }
    const prompt = S.state === "look" ? "1. Tap the OPEN teammate" : S.state === "pick" ? "2. Drag the ball where the pass should go" : "";
    if (prompt) HA.tag(g, prompt, W / 2, 24, 14, C.paper);
  }

  // the three places a pass can go: over the hands, to the chest, or off the floor
  function marks(A, V) {
    const i = V.S.target, me0 = v3(0, 1.15, ME.z - 0.38);
    return [
      { type: "overhead", icon: "⬆", name: "OVER the hands", p: A.toScreen(SPOTS[i].clone().setY(2.6)) },
      { type: "chest", icon: "●", name: "CHEST", p: A.toScreen(catchPoint(i)) },
      { type: "bounce", icon: "⬇", name: "BOUNCE here", p: A.toScreen(me0.clone().lerp(SPOTS[i], 2 / 3).setY(0.02)) },
    ];
  }
  function nearest(A, V, x, y, max) {
    let best = null, bd = max;
    marks(A, V).forEach((m) => { const d = Math.hypot(x - m.p.x, y - m.p.y); if (d < bd) { bd = d; best = m; } });
    return best;
  }
  const ballScreen = (A) => A.toScreen(v3(0, 1.15, ME.z - 0.38));

  function targets(A, V, g) {
    const S = V.S, dr = st.drag, hot = dr && dr.moved ? nearest(A, V, dr.x, dr.y, 70) : null;
    marks(A, V).forEach((m) => {
      const on = hot && hot.type === m.type;
      g.fillStyle = on ? C.good : "rgba(10,12,26,.6)";
      g.strokeStyle = on ? "#fff" : C.warn; g.lineWidth = 3;
      g.beginPath(); g.arc(m.p.x, m.p.y, on ? 19 : 15, 0, Math.PI * 2); g.fill(); g.stroke();
      HA.text(g, m.icon, m.p.x, m.p.y + 1, 13, on ? C.ink : C.warn);
      HA.tag(g, m.name, HA.clamp(m.p.x, 58, HA.W - 58), m.p.y + (m.type === "overhead" ? -28 : 28), 10, on ? C.good : C.paper);
    });
    const b = ballScreen(A);
    if (dr && dr.moved) {
      g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.setLineDash([5, 7]);
      g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(dr.x, dr.y); g.stroke(); g.setLineDash([]);
      HA.drawBall(g, dr.x, dr.y, 11, 0);
    } else {
      if (S.rep === 0) { const m = marks(A, V).find((q) => q.type === S.answer); HA.fingerHint(g, b.x, b.y, m.p.x, m.p.y, S.t); }
      if (V.L.fake && S.needFake && !S.faked) HA.tag(g, "Tap the ball to FAKE first", b.x, b.y - 40, 11, C.warn);
    }
  }

  // touch: tap the open teammate, then drag the ball to a target (or tap a target); tap the ball to pass-fake
  function pointer(A, V, p) {
    const S = V.S;
    if (S.state === "pick") { st.drag = { x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false }; return; }
    let best = -1, bd = 1e9;
    SPOTS.forEach((sp, i) => {
      const a = A.toScreen(sp.clone().setY(1.1));
      const d = Math.hypot((p.x - a.x) * 1.0, (p.y - a.y) * 0.6);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0 && bd < 70) V.chooseMate(best);
  }
  function move(A, V, p) {
    const dr = st.drag; if (!dr) return;
    dr.x = p.x; dr.y = p.y;
    if (Math.hypot(p.x - dr.x0, p.y - dr.y0) > 15) dr.moved = true;
  }
  function up(A, V, p) {
    const dr = st.drag; st.drag = null;
    if (!dr || V.S.state !== "pick") return;
    if (!dr.moved) {
      const b = ballScreen(A);
      if (Math.hypot(p.x - b.x, p.y - b.y) < 40) return V.fakePass(); // a tap on the ball = pump fake
      const m = nearest(A, V, p.x, p.y, 34);
      if (m) V.throwPass(m.type);
      return;
    }
    const m = nearest(A, V, p.x, p.y, 70);
    if (m) V.throwPass(m.type);
    else HA.toast("Drop the ball on a target: over the hands, chest, or the bounce spot.", "", 1600);
  }

  HA.make3D("passing", {
    build,
    start(A) { st.cam = null; st.helpPos = null; A.camera.fov = 64; A.camera.updateProjectionMatrix(); },
    draw, pointer, move, up,
    touchKeep: [], // on phones these buttons stay; gestures do the rest
    toastPos: "top", // keep messages away from the ball you drag
    hint: "Tap the open teammate, then drag the ball to the target: over, chest or bounce (keys: ← ↑ → then 1 2 3)",
    howto: [
      "How to play: first tap the teammate with a hand up (that's where your eyes go). Then drag the ball to where the pass should go: straight to his CHEST, OVER the defender's hands, or to the BOUNCE spot on the floor. Read the defender's hands to choose.",
      "How to play: when the red defender shows 👀 'reading your eyes', tap the ball to pass-fake first. He jumps, the lane opens, then drag the ball for a chest pass.",
      "How to play: everything from Level 2, with a 3-second clock. If the defense rotates, find the NEW open teammate quickly and tap him before you pass.",
    ],
  });
})();
