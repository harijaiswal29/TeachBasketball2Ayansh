/* Drill 2: Dribbling. Keep the ball away from reach-ins (crossover) and keep your eyes up. */
(function () {
  "use strict";
  const C = HA.colors;
  const PX = 180, FEET = 410, R = 13, LEN = 45;
  const S = {};
  // per level: retreat move vs traps, speed, eyes-up timing, double reach-ins (double crossover)
  const LV = {
    1: { retreat: false, trap: 0, gap: 1, warn: 1, callStart: 10, callTime: 2.6, double: 0 },
    2: { retreat: true, trap: 0.3, gap: 0.9, warn: 0.9, callStart: 8, callTime: 2.3, double: 0 },
    3: { retreat: true, trap: 0.25, gap: 0.78, warn: 0.75, callStart: 5, callTime: 1.9, double: 0.35 },
  };
  let L = LV[1];
  function handFor(side, low) {
    // hand position of the dribbling arm (front view)
    const shoulderY = FEET - 48 - 34;
    const a = side * (low ? 0.75 : 0.5);
    return { x: PX + side * 11 + Math.sin(a) * 30, y: shoulderY + 4 + Math.cos(a) * 30 + (low ? 14 : 0) };
  }

  function schedule() {
    const t = S.time;
    const gap = (t < 12 ? 2.4 : t < 28 ? 1.9 : 1.5) * L.gap;
    S.nextReach = S.time + gap + Math.random() * 0.8;
  }

  function retreat() {
    if (S.over || !L.retreat || S.retreat) return;
    S.retreat = { t: 0 };
    HA.sfx.bounce();
  }

  function setSide(side) {
    if (S.over || S.cross || side === S.side || S.retreat) return;
    S.cross = { from: S.side, to: side, t: 0 };
    HA.sfx.bounce();
  }

  function guess(n) {
    if (S.over || !S.call) return;
    if (n === S.call.n) {
      S.good++; S.eyes++; HA.sfx.good(); HA.pop("EYES UP +1", PX, 70, C.good);
      HA.toast("Eyes up! You saw the coach while dribbling.", "good", 1500);
    } else {
      S.bad++; HA.sfx.bad();
      HA.toast("Coach showed " + S.call.n + ". Peek up more, not at the ball.", "bad", 1800);
    }
    S.call = null; S.nextCall = S.time + 2.5 + Math.random() * 2;
    refreshButtons();
  }

  function refreshButtons() {
    ["n1", "n2", "n3"].forEach((id) => { if (S.btn[id]) S.btn[id].classList.toggle("hot", !!S.call); });
    if (S.btn.l) S.btn.l.classList.toggle("hot", !!(S.reach && S.reach.side === -1 && S.side === -1));
    if (S.btn.r) S.btn.r.classList.toggle("hot", !!(S.reach && S.reach.side === 1 && S.side === 1));
    if (S.btn.back) S.btn.back.classList.toggle("hot", !!(S.reach && S.reach.trap));
  }

  function update(dt) {
    if (S.over) return;
    S.time += dt;
    const left = Math.max(0, LEN - S.time);
    HA.$("hud-time").textContent = Math.ceil(left) + "s";
    HA.$("hud-score").textContent = S.good + " ✓";

    // dribble bounce phase
    const low = !!S.reach;
    const period = low ? 0.34 : 0.46;
    const prev = S.phase;
    S.phase = (S.phase + dt / period) % 1;
    if (S.phase < prev) HA.sfx.bounce();

    if (S.retreat) { S.retreat.t += dt; if (S.retreat.t > 0.9) S.retreat = null; }
    if (S.cross) {
      S.cross.t += dt / 0.28;
      if (S.cross.t >= 1) { S.side = S.cross.to; S.cross = null; refreshButtons(); }
    }

    // defender reach-ins
    if (!S.reach && S.time >= S.nextReach) {
      let side = Math.random() < 0.65 ? S.side : -S.side; // usually reach at the ball
      let warn = (S.time < 15 ? 1.1 : S.time < 30 ? 0.85 : 0.7) * L.warn;
      const trap = S.time > 4 && Math.random() < L.trap;
      if (S.followUp) { side = S.followUp; warn = 0.6; S.followUp = 0; }
      S.reach = { side, t: 0, warn: trap ? warn + 0.15 : warn, hit: false, trap };
      refreshButtons();
    }
    if (S.reach) {
      const r = S.reach;
      r.t += dt;
      if (!r.hit && r.t >= r.warn) {
        r.hit = true;
        const ballSide = S.cross ? S.cross.to : S.side;
        if (r.trap) {
          if (S.retreat) {
            S.good++; S.escapes++; HA.sfx.good(); HA.pop("ESCAPED +1", PX, 260, C.good);
            HA.toast("Retreat dribble! You backed out of the trap and kept the ball.", "good", 1600);
          } else {
            S.bad++; S.steals++; HA.sfx.whistle(); S.flash = 0.4;
            HA.toast(S.cross ? "Trapped! Crossing over goes into the second defender. Retreat dribble out!" : "Trapped! Two defenders: pull the ball back with a retreat dribble.", "bad", 2300);
          }
        } else if (S.retreat && ballSide === r.side) {
          HA.toast("Safe. But for ONE defender, a crossover keeps you attacking.", "", 1500);
        } else if (ballSide === r.side) {
          S.bad++; S.steals++; HA.sfx.whistle();
          HA.toast("Stolen! Switch the ball to the hand AWAY from the defender.", "bad", 2000);
          S.flash = 0.4;
        } else {
          S.good++; HA.sfx.good(); HA.pop("PROTECTED +1", PX, 260, C.good);
          if (S.good < 4 || Math.random() < 0.3) HA.toast(HA.pick(["Ball protected!", "Nice crossover!", "Off-arm up, ball away. Perfect!"]), "good", 1200);
        }
      }
      if (r.t > r.warn + 0.45) {
        S.reach = null; schedule(); refreshButtons();
        // double reach: the defender recovers to the other side, so cross back (double crossover)
        if (!r.trap && L.double && Math.random() < L.double) {
          S.followUp = -r.side; S.nextReach = S.time + 0.1;
          if (!S.toldDouble) { S.toldDouble = true; HA.toast("He's coming back the other way. Cross it back!", "", 1300); }
        }
      }
    }

    // eyes-up coach calls (start after the first 10 seconds)
    if (S.time > L.callStart) {
      if (!S.call && S.time >= S.nextCall) {
        S.call = { n: 1 + Math.floor(Math.random() * 3), t: 0 };
        refreshButtons();
        if (!S.toldEyes) { S.toldEyes = true; HA.toast("Look UP! Tap how many fingers Coach shows.", "", 2200); }
      }
      if (S.call) {
        S.call.t += dt;
        if (S.call.t > L.callTime) {
          S.bad++; HA.sfx.bad();
          HA.toast("Missed the coach's call. Keep your eyes up, feel the ball with your fingertips.", "bad", 2000);
          S.call = null; S.nextCall = S.time + 2.5 + Math.random() * 2; refreshButtons();
        }
      }
    }
    if (S.flash > 0) S.flash -= dt;
    if (S.time >= LEN) finish();
  }

  function finish() {
    S.over = true;
    const total = S.good + S.bad;
    const ratio = total ? S.good / total : 0;
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.65 ? 2 : ratio >= 0.4 ? 1 : 0;
    HA.finish({ stars, score: S.good + " of " + total + " right", detail: S.steals + " steals, " + S.eyes + " eyes-up calls" + (L.retreat ? ", " + S.escapes + " traps escaped" : "") });
  }

  function ballPos() {
    const low = !!S.reach;
    let side = S.side, x, y;
    if (S.cross) {
      // V-shaped crossover: ball goes down to the floor in the middle, then up to the other hand
      const t = S.cross.t;
      const a = handFor(S.cross.from, true), b = handFor(S.cross.to, true);
      x = a.x + (b.x - a.x) * t;
      const floorY = FEET - R;
      y = t < 0.5 ? a.y + R + (floorY - a.y - R) * (t / 0.5) : floorY - (floorY - b.y - R) * ((t - 0.5) / 0.5);
      return { x, y };
    }
    const h = handFor(side, low);
    const top = h.y + R, bot = FEET - R;
    const p = S.phase; // 0 at hand, 0.5 at floor
    const k = p < 0.5 ? p / 0.5 : 1 - (p - 0.5) / 0.5;
    return { x: h.x + side * 2, y: top + (bot - top) * k * k * (3 - 2 * k) };
  }

  function draw(g) {
    HA.drawGym(g, 250);
    // court lane paint on the floor
    g.fillStyle = "rgba(42,109,244,.18)"; g.fillRect(90, 250, 180, 230);
    g.strokeStyle = "rgba(255,253,245,.6)"; g.lineWidth = 3; g.strokeRect(90, 250, 180, 230);

    // coach at the top showing fingers
    g.fillStyle = "rgba(20,24,51,.7)"; g.beginPath(); g.roundRect(110, 18, 140, 110, 14); g.fill();
    HA.drawPlayer(g, 150, 120, { h: 80, jersey: "#3b3f5c", face: 0.001, num: "" });
    HA.text(g, "COACH", 150, 30, 10, C.warn, "center", 900);
    g.fillStyle = S.call ? C.warn : "#2b3060";
    g.beginPath(); g.roundRect(186, 40, 52, 66, 10); g.fill();
    if (S.call) {
      HA.display(g, String(S.call.n), 212, 68, 34, C.ink);
      HA.text(g, "fingers", 212, 96, 10, C.ink, "center", 900);
    } else {
      HA.text(g, "watch", 212, 66, 11, "#8a90c0", "center", 800);
      HA.text(g, "me", 212, 80, 11, "#8a90c0", "center", 800);
    }

    // player (front view) with off-arm bar on the non-ball side
    const ballSide = S.cross ? S.cross.to : S.side;
    const low = !!S.reach;
    const drib = handFor(ballSide, low);
    const armBall = ballSide * (low ? 0.75 : 0.5);
    const armBar = -ballSide * 1.35;
    const back = S.retreat ? Math.sin(Math.min(1, S.retreat.t / 0.9) * Math.PI) : 0;
    g.save();
    g.translate(PX, FEET); g.scale(1 - back * 0.12, 1 - back * 0.12); g.translate(-PX, -FEET + back * 20);
    HA.drawPlayer(g, PX, FEET, {
      h: 120, crouch: low ? 0.8 : 0.45, face: 0.001, num: 7, lookUp: true, legSpread: 16,
      armL: ballSide === -1 ? armBall : armBar,
      armR: ballSide === 1 ? armBall : armBar,
    });
    const b = ballPos();
    HA.drawBall(g, b.x, b.y, R, S.time * 3);
    g.restore();
    if (back > 0.2) HA.text(g, "RETREAT", PX, FEET + 50 - 30, 13, C.warn);
    if (low) HA.text(g, "Defender close: dribble LOW", PX, 200, 13, C.warn);

    // defender reach-in arm
    if (S.reach) {
      const r = S.reach;
      (r.trap ? [-1, 1] : [r.side]).forEach((side) => drawReach(g, r, side));
      if (r.trap && r.t < r.warn) {
        g.globalAlpha = 0.6 + 0.4 * Math.sin(r.t * 20);
        HA.display(g, "TRAP!", PX, 236, 26, C.miss);
        g.globalAlpha = 1;
      }
    }
    if (S.flash > 0) { g.fillStyle = `rgba(229,72,77,${S.flash})`; g.fillRect(0, 0, HA.W, HA.H); }

    // hand label
    HA.text(g, ballSide === -1 ? "Left hand" : "Right hand", PX + ballSide * 70, FEET + 30, 12, C.ink, "center", 900);
    if (S.time < 3.5) HA.text(g, "Keep the ball AWAY from the red hand", PX, 160, 14, C.paper);
  }

  function drawReach(g, r, side) {
    {
      const edgeX = side === 1 ? HA.W + 10 : -10;
      const prog = r.t < r.warn ? (r.t / r.warn) * 0.35 : 0.35 + Math.min(1, (r.t - r.warn) / 0.15) * 0.65;
      const targetX = PX + side * 40;
      const hx = edgeX + (targetX - edgeX) * prog, hy = 370;
      g.strokeStyle = C.jersey2; g.lineWidth = 16; g.lineCap = "round";
      g.beginPath(); g.moveTo(edgeX, 320); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = C.skin; g.beginPath(); g.arc(hx, hy, 10, 0, Math.PI * 2); g.fill();
      if (r.t < r.warn) {
        const ax = side === 1 ? HA.W - 36 : 36;
        g.globalAlpha = 0.6 + 0.4 * Math.sin(r.t * 20);
        HA.display(g, "!", ax, 290, 34, C.miss);
        HA.text(g, "REACH!", ax, 318, 11, C.miss);
        g.globalAlpha = 1;
      }
    }
  }

  const drill = {
    id: "dribble",
    name: "Dribble Master",
    skill: "Crossovers and eyes up",
    toastPos: "mid",
    icon: "⛹️",
    cues: [
      { k: "1", b: "Fingertips, not palm", s: "Push the ball down with your finger pads. Your palm should not slap the ball." },
      { k: "2", b: "Eyes up", s: "Look at the court and your teammates, not the ball. Feel the ball instead." },
      { k: "3", b: "Low and away", s: "Keep the ball at your waist or lower. When a defender is close, dribble lower and harder." },
      { k: "4", b: "Arm bar", s: "Your free arm stays up as a shield. Keep your body between the defender and the ball." },
    ],
    example: "Dribbling is like pushing a spring down with your fingers. Push hard and it comes right back to you. And think of crossing a road: you look up to see cars, not at your feet. Same with dribbling!",
    howto: "How to play: when a red defender hand reaches in, move the ball to the OTHER hand with the Left / Right buttons. After 10 seconds Coach starts holding up fingers: tap 1, 2 or 3 to show you kept your eyes up.",
    learned: ["Crossover to the hand away from the defender", "Protecting the ball with your free arm", "Dribbling low when the defense is close", "Keeping your eyes up while dribbling"],
    homework: [
      "Pound dribble: 30 hard dribbles with your right hand at knee height, then 30 with your left.",
      "Crossover walk: walk the length of the court doing a crossover every 2 steps. Keep it low, below your knees.",
      "Eyes-up game: ask a parent to hold up fingers while you dribble. Shout the number without looking down at the ball.",
    ],
    levels: [
      {},
      {
        levelIntro: "Traps! Sometimes TWO defenders reach in from both sides. Crossing over won't help; use a Retreat dribble.",
        cues: [
          { k: "⬇", b: "Retreat dribble", s: "When trapped, take 2 quick dribbles BACKWARD, still facing forward. Then you have space again." },
          { k: "✋", b: "Never pick it up in a trap", s: "If you stop dribbling, the trap closes like a door. Keep the dribble alive." },
          { k: "↔", b: "One defender? Crossover", s: "Retreat is for two defenders. For one, cross over and keep attacking." },
          { k: "👀", b: "Eyes up, even in trouble", s: "Coach calls start sooner. Look up to find a teammate to pass to." },
        ],
        example: "A trap is like two friends closing a gate on you. You can't squeeze through the middle, so you step back out before the gate shuts, then go around.",
        howto: "How to play: Left / Right for single reach-ins, as before. When you see TRAP! with two red hands, tap Retreat (or ↓). Coach's finger calls start earlier and go faster.",
        learned: ["Retreat dribble to beat a trap", "Keeping your dribble alive under pressure", "Choosing the right move: crossover vs retreat"],
        homework: [
          "Retreat dribble: dribble forward 3 times, then 2 quick dribbles backward. Repeat down the court with each hand.",
          "Two-chair trap: put two chairs close together. Dribble up to them, retreat, then cross over and go around.",
          "Eyes-up retreat: a parent calls 'Trap!' at random. Retreat without looking down.",
        ],
      },
      {
        levelIntro: "Pro speed. Reach-ins come faster, Coach calls start at 5 seconds, and sometimes the defender reaches one side and then the other.",
        cues: [
          { k: "⇄", b: "Double crossover", s: "Cross it over, then cross it right back when the defender recovers. Two quick moves." },
          { k: "⚡", b: "Quick, low crosses", s: "Faster defenders need lower, quicker crossovers, below the knee." },
          { k: "🤚", b: "Both hands equal", s: "At this level you must be just as good with your left hand as your right." },
          { k: "👀", b: "Eyes up the whole time", s: "Coach calls only last a short time now. Keep your head up always." },
        ],
        example: "Like a soccer player doing step-overs: the defender leans one way, you go the other, and if he follows, you switch again. Each move sets up the next.",
        howto: "How to play: everything from Level 2, but faster. After a reach-in, watch for the defender coming right back from the other side, and cross it back.",
        learned: ["Double crossover: chaining moves together", "Quick, low crossovers at speed", "Using both hands equally"],
        homework: [
          "Double cross in place: cross right-to-left and back 20 times, as fast as you can while keeping it low.",
          "Weak-hand day: one whole practice where you only dribble with your weaker hand.",
          "Two-ball dribble: dribble two balls at once for 30 seconds. It trains both hands together.",
        ],
      },
    ],
    start(level) {
      L = LV[level || 1];
      Object.assign(S, { time: 0, phase: 0, side: 1, cross: null, reach: null, call: null, good: 0, bad: 0, steals: 0, eyes: 0, escapes: 0, over: false, flash: 0, toldEyes: false, toldDouble: false, followUp: 0, retreat: null, nextCall: L.callStart + 1 });
      const moves = L.retreat
        ? [
            { id: "l", label: "◀ Left", keys: ["arrowleft", "a"], down: () => setSide(-1), span: 2 },
            { id: "back", label: "Retreat", sub: "↓ / S", keys: ["arrowdown", "s"], down: retreat, span: 2 },
            { id: "r", label: "Right ▶", keys: ["arrowright", "d"], down: () => setSide(1), span: 2 },
          ]
        : [
            { id: "l", label: "◀ Left hand", keys: ["arrowleft", "a"], down: () => setSide(-1), span: 3 },
            { id: "r", label: "Right hand ▶", keys: ["arrowright", "d"], down: () => setSide(1), span: 3 },
          ];
      S.btn = HA.setControls(moves.concat([
        { id: "n1", label: "1", sub: "finger", keys: ["1"], down: () => guess(1), span: 2 },
        { id: "n2", label: "2", sub: "fingers", keys: ["2"], down: () => guess(2), span: 2 },
        { id: "n3", label: "3", sub: "fingers", keys: ["3"], down: () => guess(3), span: 2 },
      ]), 6, "Keyboard: ← → to switch hands" + (L.retreat ? ", ↓ to retreat" : "") + ", 1 2 3 for coach's fingers");
      schedule();
      S.nextReach = 1.8;
    },
    update, draw,
    onPointerDown(p) { setSide(p.x < HA.W / 2 ? -1 : 1); },
  };
  drill._v = { S, get L() { return L; }, LEN, setSide, retreat }; // read by the 3D view
  HA.register(drill);
})();
