/* Drill 4: On-ball defense. Slide to stay in front, watch the belly button (ignore fakes), hand up on shots. */
(function () {
  "use strict";
  const C = HA.colors;
  const LEN = 40, A_FEET = 262, D_FEET = 450, SLIDE = 210, MINX = 50, MAXX = 310;
  const S = {};
  // per level: loose-ball steals, change-of-direction drives, speed, belly-button helper time
  const LV = {
    1: { loose: 0, crossDrive: 0, speed: 1, marker: 10, slide: 210 },
    2: { loose: 0.2, crossDrive: 0, speed: 1.08, marker: 3, slide: 222 },
    3: { loose: 0.18, crossDrive: 0.45, speed: 1.2, marker: -5, slide: 245 },
  };
  let L = LV[1];

  function nextAction() {
    const t = S.time;
    let r = Math.random();
    if (L.loose && r < L.loose) {
      // careless dribble: ball held out away from the body. That's the time to poke it!
      S.act = { type: "loose", side: Math.random() < 0.5 ? -1 : 1, t: 0, dur: 1.1, stolen: false };
      S.looses++;
      return;
    }
    r = Math.random();
    if (r < 0.45) {
      let to = HA.rand(MINX + 10, MAXX - 10);
      if (Math.abs(to - S.ax) < 70) to = S.ax + (to > S.ax ? 90 : -90);
      to = HA.clamp(to, MINX, MAXX);
      const speed = (t < 12 ? 150 : t < 26 ? 185 : 215) * L.speed;
      // change of direction: start one way, then cut back the other way
      const cross = L.crossDrive && Math.random() < L.crossDrive;
      const back = HA.clamp(S.ax - (to - S.ax) * 0.8, MINX, MAXX);
      S.act = cross
        ? { type: "drive", to: S.ax + (to - S.ax) * 0.5, then: back, speed }
        : { type: "drive", to, speed };
    } else if (r < 0.75) {
      S.act = { type: "fake", dir: Math.random() < 0.5 ? -1 : 1, t: 0, dur: 0.75 };
      S.fakes++;
    } else {
      S.act = { type: "shot", t: 0, dur: 1.0, contested: false };
      S.shots++;
    }
  }

  function poke() {
    if (S.over || S.poke > 0) return;
    S.poke = 0.35;
    const a = S.act;
    const close = Math.abs(S.dx - S.ax) < 45;
    if (a && a.type === "loose" && !a.stolen && close) {
      a.stolen = true; S.steals++;
      HA.sfx.good(); HA.pop("STEAL!", S.ax, 200, C.good);
      HA.toast("Steal! You poked it when the ball was away from his body.", "good", 1700);
      S.act = null; S.idle = 0.8;
    } else if (a && a.type === "loose" && !close) {
      HA.sfx.bad(); HA.toast("Too far away to poke. Stay in front first, then strike.", "bad", 1600);
    } else {
      S.fouls++; HA.sfx.whistle(); S.flash = 0.3;
      HA.toast("Reach-in foul! Only poke when the ball is LOOSE, away from his body.", "bad", 2000);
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
        if (Math.abs(d) <= st) {
          S.ax = a.to;
          if (a.then != null) { a.to = a.then; a.then = null; a.speed *= 1.15; } // cut back
          else { S.act = null; S.idle = HA.rand(0.3, 0.9); }
        }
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
      } else if (a.type === "loose") {
        a.t += dt;
        if (a.t >= a.dur) {
          if (S.looses <= 2) HA.toast("That ball was loose! Next time tap Poke to steal it.", "", 1700);
          S.act = null; S.idle = HA.rand(0.2, 0.5);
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
    const step = Math.sign(d) * Math.min(Math.abs(d), L.slide * dt);
    S.dx += step;
    S.moving = Math.abs(step) > 0.3;
    if (S.moving) S.stride += dt * 14;
    if (S.hand > 0) S.hand -= dt;
    if (S.poke > 0) S.poke -= dt;
    if (S.flash > 0) S.flash -= dt;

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
    let v = front * 0.7 + contest * 0.3;
    if (L.loose) {
      const steal = S.looses ? S.steals / S.looses : 1;
      v = front * 0.6 + contest * 0.2 + steal * 0.2 - S.fouls * 0.05;
    }
    const stars = v >= 0.78 ? 3 : v >= 0.6 ? 2 : v >= 0.4 ? 1 : 0;
    HA.finish({
      stars, score: Math.round(front * 100) + "% in front",
      detail: S.contests + " of " + S.shots + " shots contested" + (L.loose ? ", " + S.steals + " steals, " + S.fouls + " fouls" : ""),
    });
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
    const loose = S.act && S.act.type === "loose";
    const ballX = loose ? S.ax + S.act.side * 46 : S.ax + lean * 95;
    const ballY = shooting ? A_FEET - 132 - st * 30 : loose ? A_FEET - 30 + Math.abs(Math.sin(S.act.t * 9)) * 22 : A_FEET - 52;
    if (loose) {
      g.strokeStyle = C.warn; g.lineWidth = 3; g.globalAlpha = 0.5 + 0.5 * Math.sin(S.act.t * 14);
      g.beginPath(); g.arc(ballX, ballY, 17, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
      HA.text(g, "LOOSE!", ballX, ballY - 26, 11, C.warn);
    }
    HA.drawBall(g, ballX, ballY, 10, 0);
    // belly button marker (training wheels for the first 12 seconds)
    const markA = HA.clamp(1 - (S.time - L.marker) / 3, 0, 1);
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
      armL: S.poke > 0 ? -0.35 : -1.15, armR: S.hand > 0 ? Math.PI - 0.15 : 1.15,
    });
    if (S.flash > 0) { g.fillStyle = `rgba(229,72,77,${S.flash})`; g.fillRect(0, 0, HA.W, HA.H); }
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
    levels: [
      {},
      {
        levelIntro: "Steals! Sometimes number 23 gets careless and holds the ball out away from his body. That's your moment to Poke it away.",
        cues: [
          { k: "👆", b: "Poke up, not down", s: "Flick at the ball with your hand coming UP from below. Swiping down usually hits the arm: foul!" },
          { k: "⏳", b: "Be patient", s: "Only poke when the ball is loose and away from his body. Reaching at a protected ball is a foul." },
          { k: "🛡", b: "Defense first", s: "Stay in front FIRST. A steal attempt that lets him drive past isn't worth it." },
          { k: "👀", b: "Belly button, no helper", s: "The yellow belly-button marker disappears after 3 seconds now." },
        ],
        example: "It's like a cat watching a mouse: it doesn't pounce every second. It waits, stays close, and strikes only when the mouse makes a mistake.",
        howto: "How to play: slide and contest like Level 1. When you see LOOSE! around the ball, tap Poke (or ↓) while you're in front of him. Poking at other times is a reach-in foul.",
        learned: ["Poking the ball when it's loose", "Avoiding reach-in fouls", "Staying in front first, stealing second"],
        homework: [
          "Poke drill: a parent dribbles slowly. Stay in stance and poke the ball only when it bounces away from their body.",
          "Hands-up slides: slide across the lane with one hand high and one hand low (the 'poke hand').",
          "Count your fouls: in your next game, try to get steals with ZERO reach-in fouls.",
        ],
      },
      {
        levelIntro: "Change of direction. Number 23 drives one way, then cuts back the other way. He's faster now, and there's no belly-button helper at all.",
        cues: [
          { k: "⇄", b: "Drop step", s: "When he cuts back, swing your back foot open (a drop step) and slide the other way. Don't cross your feet." },
          { k: "🎯", b: "Hips, hips, hips", s: "The cut-back starts in his hips. Watch them and you'll react a little sooner." },
          { k: "📏", b: "Give a little space", s: "Stand about an arm's length away. Too close and he blows past you when he changes direction." },
          { k: "🦵", b: "Stay low the whole time", s: "If you stand up tall, you're slow to change direction. Low = quick." },
        ],
        example: "Like a soccer goalkeeper facing a penalty: the shooter fakes one way and kicks the other. The keeper who stays low and balanced can still push off and dive the other way.",
        howto: "How to play: same controls as Level 2, but drives can switch direction halfway, he's quicker, and there's no helper marker.",
        learned: ["Drop step to change direction", "Reading the hips to react early", "Keeping an arm's-length cushion", "Staying low and balanced"],
        homework: [
          "Zig-zag slides: slide diagonally from sideline to lane line, drop step, and slide back the other way the length of the court.",
          "Reaction slides: a parent points left or right at random. React and slide 3 steps as fast as you can.",
          "Defensive conditioning: 30 seconds of stance slides, 30 seconds rest, 5 times.",
        ],
      },
    ],
    start(level) {
      L = LV[level || 1];
      Object.assign(S, { time: 0, ax: 180, dx: 180, lean: 0, act: null, idle: 1.2, drag: null, keyL: false, keyR: false, hand: 0, poke: 0, flash: 0, frames: 0, inFront: 0, beats: 0, wasBeat: false, fakes: 0, shots: 0, contests: 0, looses: 0, steals: 0, fouls: 0, over: false, stride: 0 });
      const btns = [
        { label: "◀ Slide", keys: ["arrowleft", "a"], down: () => (S.keyL = true), up: () => (S.keyL = false) },
        { label: "Hand UP!", sub: "Space", keys: [" ", "arrowup", "w"], down: handUp },
        L.loose && { label: "Poke", sub: "↓ / S", keys: ["arrowdown", "s"], down: poke },
        { label: "Slide ▶", keys: ["arrowright", "d"], down: () => (S.keyR = true), up: () => (S.keyR = false) },
      ].filter(Boolean);
      HA.setControls(btns, btns.length, "Drag on the court, or use ← → and Space" + (L.loose ? ", ↓ to poke" : ""));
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
  drill._v = { S, get L() { return L; }, LEN, MINX, MAXX, handUp, poke }; // read by the 3D view
  HA.register(drill);
})();
