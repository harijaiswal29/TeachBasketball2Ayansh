/* Drill 3: Layup footwork (top-down view). Right side: R foot, L foot, R hand. Left side: mirror. */
(function () {
  "use strict";
  const C = HA.colors;
  const RIM = { x: 180, y: 92 }, REPS = 8, HINT_REPS = 3;
  const S = {};

  const SEQ = {
    right: [{ t: "foot", s: "R" }, { t: "foot", s: "L" }, { t: "hand", s: "R" }],
    left: [{ t: "foot", s: "L" }, { t: "foot", s: "R" }, { t: "hand", s: "L" }],
  };
  const label = (st) => (st.s === "R" ? "Right " : "Left ") + st.t;

  function newRep() {
    S.side = S.rep === 0 ? "right" : S.rep === 1 ? "left" : Math.random() < 0.5 ? "right" : "left";
    const sgn = S.side === "right" ? 1 : -1;
    S.start = { x: 180 + sgn * 125, y: 400 };
    S.gather = { x: 180 + sgn * 62, y: 215 };
    S.pos = { x: S.start.x, y: S.start.y };
    S.step = 0; S.prints = []; S.state = "run"; S.t = 0; S.window = 0;
    S.shot = null;
    HA.$("hud-time").textContent = "Rep " + (S.rep + 1) + "/" + REPS;
    HA.toast((S.side === "right" ? "RIGHT" : "LEFT") + " side layup" + (S.rep >= HINT_REPS ? ". From memory now!" : ""), "", 1400);
  }

  function input(type, side) {
    if (S.over) return;
    if (S.state === "run") return; // still dribbling in: wait for GO!
    if (S.state !== "steps") return;
    const want = SEQ[S.side][S.step];
    if (want.t === type && want.s === side) {
      HA.sfx.tick();
      const sgn = S.side === "right" ? 1 : -1;
      if (type === "foot") {
        // each step moves the player toward the rim; feet land slightly left/right of the path
        const k = (S.step + 1) / 2.4;
        const nx = S.gather.x + (RIM.x + sgn * 22 - S.gather.x) * k;
        const ny = S.gather.y + (RIM.y + 40 - S.gather.y) * k;
        S.pos = { x: nx, y: ny };
        S.prints.push({ x: nx + (side === "R" ? 7 : -7), y: ny + 10, s: side, n: S.step + 1 });
        S.step++;
      } else {
        S.state = "shot"; S.t = 0;
        S.shot = { from: { x: S.pos.x + sgn * 6, y: S.pos.y - 10 }, side };
        S.step++;
      }
    } else {
      const right = SEQ[S.side].map(label).join(", ");
      fail("Oops, " + label({ t: type, s: side }).toLowerCase() + " was not next. " + (S.side === "right" ? "Right" : "Left") + " side: " + right + "!");
    }
  }

  function fail(msg) {
    S.state = "fail"; S.t = 0; S.misses++;
    HA.sfx.bad();
    HA.toast(msg, "bad", 3000);
  }

  function update(dt) {
    if (S.over) return;
    S.t += dt; S.clock += dt;
    if (S.state === "run") {
      const k = Math.min(1, S.t / 1.1);
      S.pos.x = S.start.x + (S.gather.x - S.start.x) * k;
      S.pos.y = S.start.y + (S.gather.y - S.start.y) * k;
      if (k >= 1) { S.state = "steps"; S.t = 0; HA.sfx.whistle(); }
    } else if (S.state === "steps") {
      if (S.t > 3.2) fail("Too slow! Layup steps go quick: 1, 2, UP!");
    } else if (S.state === "shot") {
      if (S.t > 1.1) {
        S.state = "made"; S.t = 0; S.makes++;
        HA.sfx.swish(); setTimeout(HA.sfx.good, 100);
        HA.pop("+2", RIM.x, RIM.y + 30, C.good);
        HA.toast(HA.pick(["Off the glass and in!", "Perfect footwork!", "Knee up, soft touch. Bucket!"]), "good", 1500);
        HA.$("hud-score").textContent = S.makes + " ✓";
      }
    } else if (S.state === "made" || S.state === "fail") {
      if (S.t > (S.state === "fail" ? 2.6 : 1.4)) {
        S.rep++;
        if (S.rep >= REPS) return finish();
        newRep();
      }
    }
  }

  function finish() {
    S.over = true;
    const stars = S.makes >= 8 ? 3 : S.makes >= 6 ? 2 : S.makes >= 4 ? 1 : 0;
    HA.finish({ stars, score: S.makes + " of " + REPS + " layups", detail: "Right side: R-L-UP. Left side: L-R-UP." });
  }

  function drawCourt(g) {
    g.fillStyle = C.maple; g.fillRect(0, 0, HA.W, HA.H);
    g.strokeStyle = "rgba(0,0,0,.07)"; g.lineWidth = 1;
    for (let x = 6; x < HA.W; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, HA.H); g.stroke(); }
    // paint
    g.fillStyle = "rgba(42,109,244,.28)"; g.fillRect(126, 60, 108, 190);
    g.strokeStyle = C.line; g.lineWidth = 3;
    g.strokeRect(126, 60, 108, 190);
    g.beginPath(); g.moveTo(0, 60); g.lineTo(HA.W, 60); g.stroke();
    g.beginPath(); g.arc(180, 250, 54, 0, Math.PI); g.stroke();
    g.setLineDash([8, 8]); g.beginPath(); g.arc(180, 250, 54, Math.PI, 0); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(180, 92, 230, 0.1, Math.PI - 0.1); g.stroke();
    // backboard + square (seen from above it's a line; we show the square as a label strip)
    g.fillStyle = "#e9f1ff"; g.fillRect(148, 70, 64, 5);
    g.fillStyle = C.miss; g.fillRect(168, 70, 24, 5);
    g.strokeStyle = C.ball; g.lineWidth = 3; g.beginPath(); g.arc(RIM.x, RIM.y, 14, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1;
    g.beginPath(); g.arc(RIM.x, RIM.y, 10, 0, Math.PI * 2); g.stroke();
  }

  function drawTopPlayer(g, x, y, dribbleSide, jumping) {
    const sc = jumping ? 1.18 : 1;
    g.save(); g.translate(x, y); g.scale(sc, sc);
    g.fillStyle = "rgba(0,0,0,.18)"; g.beginPath(); g.ellipse(0, 6, 20, 10, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.jersey; g.beginPath(); g.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.skin; g.beginPath(); g.arc(-18, 2, 4.5, 0, Math.PI * 2); g.arc(18, 2, 4.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.hair; g.beginPath(); g.arc(0, -1, 8, 0, Math.PI * 2); g.fill();
    g.restore();
    if (dribbleSide) HA.drawBall(g, x + dribbleSide * 24 * sc, y + 8, 7, S.clock * 6);
  }

  function draw(g) {
    drawCourt(g);
    const sgn = S.side === "right" ? 1 : -1;
    // footprints
    S.prints.forEach((p) => {
      g.fillStyle = p.s === "R" ? C.good : C.warn;
      g.beginPath(); g.ellipse(p.x, p.y, 6, 10, 0, 0, Math.PI * 2); g.fill();
      HA.text(g, p.s, p.x, p.y, 10, C.ink);
      HA.text(g, String(p.n), p.x + (p.s === "R" ? 13 : -13), p.y, 11, C.ink);
    });
    // approach path
    g.setLineDash([4, 6]); g.strokeStyle = "rgba(27,31,59,.35)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(S.start.x, S.start.y); g.lineTo(S.gather.x, S.gather.y); g.lineTo(RIM.x + sgn * 22, RIM.y + 40); g.stroke();
    g.setLineDash([]);

    const jumping = S.state === "shot" || S.state === "made";
    const dribble = S.state === "run" ? sgn : 0;
    drawTopPlayer(g, S.pos.x, S.pos.y, dribble, jumping && S.t < 0.6);

    // ball flight to the top corner of the square, then into the rim
    if (S.shot && (S.state === "shot" || S.state === "made")) {
      const tt = S.state === "made" ? 1 : Math.min(1, S.t / 1.1);
      const corner = { x: 180 + sgn * 12, y: 73 };
      let bx, by, br;
      if (tt < 0.6) {
        const k = tt / 0.6;
        bx = S.shot.from.x + (corner.x - S.shot.from.x) * k;
        by = S.shot.from.y + (corner.y - S.shot.from.y) * k;
        br = 8 + Math.sin(k * Math.PI) * 6;
      } else {
        const k = (tt - 0.6) / 0.4;
        bx = corner.x + (RIM.x - corner.x) * k; by = corner.y + (RIM.y - corner.y) * k; br = 8 - k * 2;
      }
      HA.drawBall(g, bx, by, br, S.clock * 8);
      if (tt < 0.65) {
        g.strokeStyle = C.warn; g.lineWidth = 2;
        g.beginPath(); g.arc(corner.x, corner.y, 9, 0, Math.PI * 2); g.stroke();
      }
    }

    // sequence strip at the bottom
    const seq = SEQ[S.side];
    const showHint = S.rep < HINT_REPS || S.state === "fail";
    g.fillStyle = "rgba(20,24,51,.85)"; g.beginPath(); g.roundRect(14, 414, HA.W - 28, 54, 14); g.fill();
    seq.forEach((st, i) => {
      const x = 74 + i * 106, done = i < S.step, now = i === S.step && S.state === "steps";
      g.fillStyle = done ? C.good : now ? C.warn : "#2c3470";
      g.beginPath(); g.roundRect(x - 48, 422, 96, 38, 10); g.fill();
      const txt = showHint || done ? label(st).replace("hand", "hand UP") : "?";
      HA.text(g, (i + 1) + ". " + txt, x, 441, 12, done || now ? C.ink : C.paper);
    });
    HA.display(g, S.side === "right" ? "RIGHT SIDE" : "LEFT SIDE", sgn > 0 ? 290 : 70, 300, 14, C.ink);
    if (S.state === "steps" && S.t < 0.6) HA.display(g, "GO!", S.pos.x, S.pos.y - 40, 26, C.ink);
  }

  const drill = {
    id: "layup",
    name: "Layup Steps",
    skill: "1, 2, UP footwork",
    toastPos: "mid",
    icon: "🏃",
    cues: [
      { k: "R", b: "Right side: Right, Left, UP", s: "Last dribble, step RIGHT foot, then LEFT foot and jump. Shoot with your RIGHT hand." },
      { k: "L", b: "Left side: Left, Right, UP", s: "The mirror: LEFT foot, RIGHT foot and jump. Shoot with your LEFT hand." },
      { k: "↑", b: "Knee up", s: "Lift the knee on your shooting-hand side as you jump, like you're climbing a high stair." },
      { k: "□", b: "Use the glass", s: "Kiss the ball off the top corner of the small square on the backboard." },
    ],
    example: "A layup is like jumping up to ring a doorbell that's a bit too high. Two quick steps, push off one foot, lift your knee, and reach up with one hand to gently 'place' the ball on the top corner of the square.",
    howto: "How to play: your player dribbles in automatically. When you see GO!, tap the steps in order: feet first, then the shooting hand. The first 3 reps show you the answer, then do it from memory.",
    learned: ["Right-side layup: Right foot, Left foot, Right hand", "Left-side layup: Left foot, Right foot, Left hand", "Jumping off the opposite foot to your shooting hand", "Banking off the top corner of the square"],
    homework: [
      "No-ball walk-through: say 'right, left, UP' out loud and walk the steps 10 times on each side.",
      "One-step layups: start with your left foot forward close to the hoop (right side), step and jump. Make 10.",
      "Full speed: dribble from the wing and finish 10 layups on each side. Left side with your left hand, even if it feels weird!",
    ],
    start() {
      Object.assign(S, { rep: 0, makes: 0, misses: 0, over: false, clock: 0 });
      HA.setControls([
        { label: "Left foot", sub: "key A", keys: ["a"], down: () => input("foot", "L") },
        { label: "Right foot", sub: "key D", keys: ["d"], down: () => input("foot", "R") },
        { label: "Left hand UP", sub: "key Q", keys: ["q"], down: () => input("hand", "L") },
        { label: "Right hand UP", sub: "key E", keys: ["e"], down: () => input("hand", "R") },
      ], 2, "Keyboard: A / D for feet, Q / E for the shooting hand");
      HA.$("hud-score").textContent = "0 ✓";
      newRep();
    },
    update, draw,
  };
  HA.register(drill);
})();
