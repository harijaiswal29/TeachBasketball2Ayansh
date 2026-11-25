/* Drill 4: On-ball defense. Slide to stay in front, watch the belly button (ignore fakes), hand up on shots. */
(function () {
  "use strict";
  const C = HA.colors;
  const LEN = 40, A_FEET = 262, D_FEET = 450, SLIDE = 210, MINX = 50, MAXX = 310;
  const S = {};

  function nextAction() {
    const t = S.time;
    const r = Math.random();
    if (r < 0.45) {
      let to = HA.rand(MINX + 10, MAXX - 10);
      if (Math.abs(to - S.ax) < 70) to = S.ax + (to > S.ax ? 90 : -90);
      S.act = { type: "drive", to: HA.clamp(to, MINX, MAXX), speed: t < 12 ? 150 : t < 26 ? 185 : 215 };
    } else if (r < 0.75) {
      S.act = { type: "fake", dir: Math.random() < 0.5 ? -1 : 1, t: 0, dur: 0.75 };
      S.fakes++;
    } else {
      S.act = { type: "shot", t: 0, dur: 1.0, contested: false };
      S.shots++;
    }
  }

  function handUp() {
    if (S.over) return;
    S.hand = 0.5;
    if (S.act && S.act.type === "shot" && !S.act.contested && S.act.t > 0.05) {
      S.act.contested = true; S.contests++;
      HA.sfx.good(); HA.pop("CONTEST!", S.dx, 300, C.good);
      HA.toast("Hand up! A hand in the face makes shots much harder.", "good", 1500);
    }
  }

  function update(dt) {
    if (S.over) return;
    S.time += dt;
    HA.$("hud-time").textContent = Math.ceil(Math.max(0, LEN - S.time)) + "s";

    // attacker
    if (!S.act) { S.idle -= dt; if (S.idle <= 0) nextAction(); }
    S.lean *= Math.pow(0.02, dt);
    if (S.act) {
      const a = S.act;
      if (a.type === "drive") {
        const d = a.to - S.ax, st = a.speed * dt;
        if (Math.abs(d) <= st) { S.ax = a.to; S.act = null; S.idle = HA.rand(0.3, 0.9); }
        else S.ax += Math.sign(d) * st;
        S.lean += (Math.sign(d) * 0.18 - S.lean) * Math.min(1, dt * 8);
      } else if (a.type === "fake") {
        a.t += dt;
        const k = Math.sin(Math.min(1, a.t / a.dur) * Math.PI);
        S.lean = a.dir * 0.55 * k;
        if (a.t >= a.dur) {
          const followed = Math.abs(S.dx - S.ax) > 28 && Math.sign(S.dx - S.ax) === a.dir;
          if (followed) { HA.toast("You bit on the fake! Watch the belly button, not the ball.", "bad", 2200); HA.sfx.bad(); }
          else if (S.fakes <= 3) HA.toast("Didn't fall for the fake. Hips don't lie!", "good", 1500);
          S.act = null; S.idle = HA.rand(0.1, 0.4);
        }
      } else if (a.type === "shot") {
        a.t += dt;
        if (a.t >= a.dur) {
          if (!a.contested) { HA.toast("Open shot! Get your hand UP when they rise to shoot.", "bad", 2000); HA.sfx.bad(); }
          S.act = null; S.idle = HA.rand(0.4, 0.9);
        }
      }
    }

    // defender (you)
    let target = S.dx;
    if (S.drag != null) target = S.drag;
    if (S.keyL) target = S.dx - 100;
    if (S.keyR) target = S.dx + 100;
    const d = HA.clamp(target, MINX, MAXX) - S.dx;
    const step = Math.sign(d) * Math.min(Math.abs(d), SLIDE * dt);
    S.dx += step;
    S.moving = Math.abs(step) > 0.3;
    if (S.moving) S.stride += dt * 14;
    if (S.hand > 0) S.hand -= dt;

    // scoring: are you in front of the hips?
    S.frames += dt;
    const gap = Math.abs(S.dx - S.ax);
    if (gap < 24) S.inFront += dt;
    S.beat = gap > 55;
    if (S.beat && !S.wasBeat) { S.beats++; HA.sfx.whistle(); HA.toast("Beat off the dribble! Slide your feet faster, stay low.", "bad", 1500); }
    S.wasBeat = S.beat;
    const pct = Math.round((S.inFront / Math.max(0.01, S.frames)) * 100);
    HA.$("hud-score").textContent = pct + "% in front";
    if (S.time >= LEN) finish();
  }

  function finish() {
    S.over = true;
    const front = S.inFront / Math.max(0.01, S.frames);
    const contest = S.shots ? S.contests / S.shots : 1;
    const v = front * 0.7 + contest * 0.3;
    const stars = v >= 0.78 ? 3 : v >= 0.6 ? 2 : v >= 0.4 ? 1 : 0;
    HA.finish({ stars, score: Math.round(front * 100) + "% in front", detail: S.contests + " of " + S.shots + " shots contested" });
  }

  function draw(g) {
    HA.drawGym(g, 170);
    // lane lines on the floor
    g.strokeStyle = "rgba(255,253,245,.55)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(40, 480); g.lineTo(110, 170); g.moveTo(320, 480); g.lineTo(250, 170); g.stroke();

    // attacker with upper-body lean (fakes)
    const lean = S.lean;
    const shooting = S.act && S.act.type === "shot";
    const st = shooting ? Math.sin(Math.min(1, S.act.t / S.act.dur) * Math.PI) : 0;
    g.save();
    g.translate(S.ax, A_FEET - st * 18);
    g.transform(1, 0, -lean, 1, 0, 0);
    HA.drawPlayer(g, 0, 0, {
      h: 110, jersey: C.jersey2, num: 23, face: 0.001, crouch: shooting ? 0 : 0.35, legSpread: 12,
      armL: shooting ? Math.PI - 0.35 : -0.5, armR: shooting ? -(Math.PI - 0.35) : 0.5,
    });
    g.restore();
    // ball follows the lean (that's what fools defenders)
    const ballX = S.ax + lean * 95 + (shooting ? 0 : 0);
    const ballY = shooting ? A_FEET - 132 - st * 30 : A_FEET - 52;
    HA.drawBall(g, ballX, ballY, 10, 0);
    // belly button marker (training wheels for the first 12 seconds)
    const markA = HA.clamp(1 - (S.time - 10) / 3, 0, 1);
    if (markA > 0) {
      g.globalAlpha = markA;
      g.strokeStyle = C.warn; g.lineWidth = 3;
      g.beginPath(); g.arc(S.ax, A_FEET - 50, 9, 0, Math.PI * 2); g.stroke();
      HA.text(g, "watch the belly button", S.ax, A_FEET + 14, 11, C.warn);
      g.globalAlpha = 1;
    }
    if (shooting) HA.display(g, "SHOT!", S.ax, A_FEET - 178, 18, C.warn);

    // you (from behind): wide stance, low, active hands
    const step = S.moving ? Math.sin(S.stride) * 5 : 0;
    HA.drawPlayer(g, S.dx, D_FEET, {
      h: 150, back: true, num: 7, crouch: 0.9, legSpread: 22 + step,
      armL: -1.15, armR: S.hand > 0 ? Math.PI - 0.15 : 1.15,
    });
    // gap guide line
    const gap = Math.abs(S.dx - S.ax);
    g.strokeStyle = gap < 24 ? C.good : gap < 55 ? C.warn : C.miss; g.lineWidth = 3; g.setLineDash([6, 6]);
    g.beginPath(); g.moveTo(S.ax, A_FEET + 4); g.lineTo(S.dx, D_FEET - 160); g.stroke(); g.setLineDash([]);

    if (S.time < 4) HA.text(g, "Slide to stay in front of number 23", HA.W / 2, 120, 14, C.paper);
  }

  const drill = {
    id: "defense",
    name: "Lockdown Defense",
    skill: "Stance, slides and contests",
    icon: "🛡️",
    cues: [
      { k: "1", b: "Stance", s: "Feet wider than shoulders, knees bent, back straight. Like sitting in an invisible chair." },
      { k: "2", b: "Slide, don't cross", s: "Step-slide with your feet. Never cross your feet or jump; you'd get beaten." },
      { k: "3", b: "Watch the belly button", s: "The ball, head and shoulders can fake. The hips can't. Guard the belly button." },
      { k: "4", b: "Hand up", s: "When your player rises to shoot, get a hand up in front of the ball (don't hit the arm)." },
    ],
    example: "Defense is like being a goalkeeper who must stay in front of the goal. A good striker fakes with his head and shoulders, but his body can only go where his hips go. Keep your 'goal' (your body) in front of his belly button.",
    howto: "How to play: drag left and right on the court (or hold the Slide buttons / arrow keys) to stay in front of number 23. Tap Hand UP (or Space) when they jump to shoot.",
    learned: ["Defensive stance: wide, low and balanced", "Sliding your feet to stay in front", "Ignoring fakes by watching the hips", "Contesting shots with a hand up"],
    homework: [
      "Wall sit: sit against a wall in your defensive stance for 30 seconds. Do it 3 times.",
      "Lane slides: slide from one side of the paint to the other and back 5 times. Don't let your feet touch!",
      "Mirror game: a friend or parent moves left and right; you slide and copy them, eyes on their belly button.",
    ],
    start() {
      Object.assign(S, { time: 0, ax: 180, dx: 180, lean: 0, act: null, idle: 1.2, drag: null, keyL: false, keyR: false, hand: 0, frames: 0, inFront: 0, beats: 0, wasBeat: false, fakes: 0, shots: 0, contests: 0, over: false, stride: 0 });
      HA.setControls([
        { label: "◀ Slide", keys: ["arrowleft", "a"], down: () => (S.keyL = true), up: () => (S.keyL = false) },
        { label: "Hand UP!", sub: "Space", keys: [" ", "arrowup", "w"], down: handUp },
        { label: "Slide ▶", keys: ["arrowright", "d"], down: () => (S.keyR = true), up: () => (S.keyR = false) },
      ], 3, "Drag on the court, or use ← → and Space");
    },
    update, draw,
    onPointerDown(p) { S.drag = p.x; S.downY = p.y; S.downT = S.time; },
    onPointerMove(p) { if (S.drag != null) S.drag = p.x; },
    onPointerUp(p) {
      // a quick upward flick also counts as "hand up"
      if (S.downY != null && S.downY - p.y > 40 && S.time - S.downT < 0.4) handUp();
      S.drag = null; S.downY = null;
    },
  };
  HA.register(drill);
})();
