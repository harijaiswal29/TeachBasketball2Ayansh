/* Drill 5: Passing. Find the open teammate, then pick the right pass for the defender in the lane. */
(function () {
  "use strict";
  const C = HA.colors;
  const REPS = 10, ME = { x: 180, y: 452 };
  // per level: pass-fake reps (defender reading your eyes), decision time, defense rotations
  const LV = {
    1: { fake: 0, limit: 5, rotate: 0 },
    2: { fake: 0.3, limit: 4, rotate: 0 },
    3: { fake: 0.25, limit: 3.2, rotate: 0.35 },
  };
  let LVL = LV[1];
  const MATES = [{ x: 62, y: 215 }, { x: 180, y: 175 }, { x: 298, y: 215 }];
  const S = {};
  const PASS = {
    chest: { name: "Chest pass", when: "the lane is open" },
    bounce: { name: "Bounce pass", when: "the defender's hands are HIGH" },
    overhead: { name: "Overhead pass", when: "the defender's hands are LOW" },
  };

  function newRep() {
    S.open = Math.floor(Math.random() * 3);
    // early reps teach each case once, then random
    const order = ["chest", "bounce", "overhead"];
    S.needFake = false; S.faked = false; S.fakeT = 0; S.rotated = false;
    if (LVL.fake && (S.rep === 0 || (S.rep >= 2 && Math.random() < LVL.fake))) {
      S.needFake = true; S.answer = "chest"; // after the fake, the lane opens for a chest pass
    } else {
      S.answer = LVL.fake ? HA.pick(order) : S.rep < 3 ? order[S.rep] : HA.pick(order);
    }
    S.rotateAt = LVL.rotate && !S.needFake && Math.random() < LVL.rotate ? 0.8 : 0;
    placeLane();
    S.target = null; S.state = "look"; S.t = 0; S.ball = null;
    HA.$("hud-time").textContent = "Pass " + (S.rep + 1) + "/" + REPS;
    setPassButtons(false);
  }

  function placeLane() {
    const m = MATES[S.open];
    if (S.answer === "chest" && !S.needFake) {
      // help defender is far from the lane
      const side = m.x < 180 ? 1 : m.x > 180 ? -1 : HA.pick([-1, 1]);
      S.lane = { x: 180 + side * 105, y: 330, hands: "low" };
    } else {
      // help defender steps into the passing lane, at about the middle
      const y0 = ME.y - 100, y1 = m.y - 50, t = (y0 - 280) / (y0 - y1);
      S.lane = { x: ME.x + (m.x - ME.x) * t, y: 318, hands: S.needFake ? "eyes" : S.answer === "bounce" ? "high" : "low" };
    }
    S.lane.x0 = S.lane.x;
  }

  function fakePass() {
    if (S.over || S.state !== "pick") return;
    if (S.needFake && !S.faked) {
      S.faked = true; S.fakeT = 0; HA.sfx.tick();
      HA.toast("He bit on the fake! The lane is open. Pass it!", "good", 1500);
    } else {
      HA.toast("No fake needed here. Read the defender's hands and pass.", "", 1500);
    }
  }

  function setPassButtons(on) {
    ["chest", "bounce", "overhead", "fake"].forEach((k) => { if (S.btn[k]) { S.btn[k].disabled = !on; S.btn[k].classList.toggle("hot", on); } });
  }

  function chooseMate(i) {
    if (S.over || S.state !== "look") return;
    if (i === S.open) {
      S.target = i; S.state = "pick"; HA.sfx.tick();
      setPassButtons(true);
      if (S.rep < 3) HA.toast("Good eyes! Now: which pass beats that defender?", "", 1800);
    } else {
      S.wrongLook++; HA.sfx.bad();
      HA.toast("Covered! Look for the teammate with a hand up as a target.", "bad", 1700);
    }
  }

  function throwPass(type) {
    if (S.over || S.state !== "pick") return;
    S.state = "fly"; S.t = 0; S.type = type;
    S.ok = type === S.answer && !(S.needFake && !S.faked);
    setPassButtons(false);
    S.ball = { type };
  }

  function update(dt) {
    if (S.over) return;
    S.t += dt; S.clock += dt;
    if (S.faked) S.fakeT += dt;
    // level 3: the defense rotates after you pick a teammate, so check again before you throw
    if (S.state === "pick" && S.rotateAt && !S.rotated && S.t > S.rotateAt) {
      S.rotated = true;
      S.open = HA.pick([0, 1, 2].filter((i) => i !== S.open));
      placeLane(); S.target = null; S.state = "look"; S.t = Math.max(0, S.t - 1.5);
      setPassButtons(false); HA.sfx.whistle();
      HA.toast("The defense rotated! Your teammate got covered. Find the NEW open player.", "bad", 2000);
    }
    if ((S.state === "look" || S.state === "pick") && S.t > LVL.limit) {
      S.state = "after"; S.t = 0; S.misses++;
      HA.sfx.whistle(); HA.toast("Too slow, the defense recovered. Decide fast: see it, pass it!", "bad", 2200);
      setPassButtons(false);
    } else if (S.state === "fly") {
      const dur = S.type === "overhead" ? 0.75 : 0.55;
      if (!S.ok && S.t >= dur * 0.5) {
        S.state = "after"; S.t = 0; S.misses++; HA.sfx.bad();
        let msg;
        if (S.needFake && !S.faked) msg = "Intercepted! He was reading your eyes. Pass fake first, THEN pass.";
        else if (S.answer === "chest") msg = "The lane was open! Use a quick chest pass, it's the fastest.";
        else if (S.answer === "bounce") msg = "Deflected! Hands were HIGH, so go UNDER them with a bounce pass.";
        else msg = "Deflected! Hands were LOW, so go OVER them with an overhead pass.";
        HA.toast(msg, "bad", 2800);
      } else if (S.t >= dur) {
        S.state = "after"; S.t = 0; S.good++; HA.sfx.good();
        HA.pop("+1", MATES[S.target].x, MATES[S.target].y - 90, C.good);
        HA.toast(PASS[S.answer].name + "! Right choice when " + PASS[S.answer].when + ".", "good", 2000);
        HA.$("hud-score").textContent = S.good + " ✓";
      }
    } else if (S.state === "after" && S.t > 1.9) {
      S.rep++;
      if (S.rep >= REPS) return finish();
      newRep();
    }
  }

  function finish() {
    S.over = true;
    const stars = S.good >= 9 ? 3 : S.good >= 7 ? 2 : S.good >= 5 ? 1 : 0;
    HA.finish({ stars, score: S.good + " of " + REPS + " passes", detail: "Open lane: chest. Hands high: bounce. Hands low: overhead." });
  }

  function ballPath(t) {
    // t from 0..1 along the pass; returns {x,y,r}
    const m = MATES[S.target];
    const a = { x: ME.x + 4, y: ME.y - (S.type === "overhead" ? 150 : 95) }, b = { x: m.x, y: m.y - 55 };
    let x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, r = 10 - t * 3;
    if (S.type === "bounce") {
      const bounceAt = 2 / 3, floorAtB = m.y + 6;
      const fy = a.y + 120 + (floorAtB - a.y - 120) * bounceAt; // floor point under 2/3 of the way
      if (t < bounceAt) y = a.y + (fy - a.y) * (t / bounceAt);
      else y = fy + (b.y - fy) * ((t - bounceAt) / (1 - bounceAt));
    } else if (S.type === "overhead") {
      y -= Math.sin(t * Math.PI) * 60;
    }
    return { x, y, r };
  }

  function draw(g) {
    HA.drawGym(g, 120);
    g.strokeStyle = "rgba(255,253,245,.55)"; g.lineWidth = 3;
    g.beginPath(); g.arc(180, 120, 260, 0.15, Math.PI - 0.15); g.stroke();

    // teammates and their defenders
    MATES.forEach((m, i) => {
      const open = i === S.open;
      if (!open) HA.drawPlayer(g, m.x + (m.x < 180 ? 18 : -18) + (i === 1 ? 20 : 0), m.y + 22, { h: 88, jersey: C.jersey2, face: 0.001, back: true, armL: -1.1, armR: 1.1, crouch: 0.6, legSpread: 14 });
      const p = HA.drawPlayer(g, m.x, m.y, {
        h: 88, jersey: C.jersey, num: [3, 11, 24][i], face: 0.001, lookUp: false,
        armR: open ? Math.PI - 0.25 : 0.2, armL: -0.2,
      });
      if (open && S.state !== "after") {
        g.strokeStyle = C.warn; g.lineWidth = 3;
        g.beginPath(); g.arc(p.hands.r.x, p.hands.r.y, 9 + Math.sin(S.clock * 8) * 2, 0, Math.PI * 2); g.stroke();
        HA.text(g, "OPEN!", m.x, m.y - 108, 12, C.warn);
      }
      if (S.target === i) {
        g.strokeStyle = C.good; g.lineWidth = 3; g.setLineDash([6, 6]);
        g.beginPath(); g.moveTo(ME.x, ME.y - 100); g.lineTo(m.x, m.y - 50); g.stroke(); g.setLineDash([]);
      }
    });

    // lane (help) defender
    const L = S.lane;
    const jumped = S.faked ? Math.min(1, S.fakeT / 0.3) : 0;
    const high = L.hands === "high" || jumped > 0;
    let defX = L.x0 + (L.x0 < 180 ? -1 : 1) * 75 * jumped; // bites on the fake and leaves the lane
    if (S.state === "fly" && !S.ok) defX = L.x; // stays to deflect
    HA.drawPlayer(g, defX, L.y, {
      h: 104, jersey: C.jersey2, num: 5, face: 0.001, crouch: high ? 0.1 : 0.7, legSpread: 14,
      armL: high ? -(Math.PI - 0.25) : -0.9, armR: high ? Math.PI - 0.25 : 0.9,
    });
    if (S.state === "pick" || S.state === "look") {
      const lbl = L.hands === "eyes" ? (S.faked ? "fooled!" : "reading your eyes") : high ? "hands HIGH" : (S.answer === "chest" ? "not in the lane" : "hands LOW");
      HA.text(g, lbl, defX, L.y + 16, 11, C.ink, "center", 900);
      if (L.hands === "eyes" && !S.faked) HA.text(g, "👀", defX, L.y - 118, 16, C.ink);
    }

    // you, from behind, holding the ball
    const stepping = S.state === "fly" ? 1 : 0;
    const overhead = S.state === "fly" && S.type === "overhead";
    HA.drawPlayer(g, ME.x, ME.y, {
      h: 130, back: true, num: 7, crouch: 0.4, legSpread: 12 + stepping * 10,
      armL: overhead ? -(Math.PI - 0.3) : -2.3, armR: overhead ? Math.PI - 0.3 : 2.3,
    });
    if (S.state === "look" || S.state === "pick") HA.drawBall(g, ME.x, ME.y - 95, 11, 0);
    if (S.state === "fly" || (S.state === "after" && S.ball)) {
      const dur = S.type === "overhead" ? 0.75 : 0.55;
      let t = S.state === "fly" ? Math.min(1, S.t / dur) : 1;
      if (!S.ok) {
        // deflection: ball stops at the defender and pops away
        const p0 = ballPath(Math.min(t, 0.5));
        if (S.state === "after") { p0.x += S.t * 140 * (defX > 180 ? 1 : -1); p0.y += S.t * 160; }
        HA.drawBall(g, p0.x, p0.y, p0.r, S.clock * 10);
      } else {
        const p = ballPath(t);
        HA.drawBall(g, p.x, p.y, p.r, S.clock * 10);
      }
    }
    if (S.type === "bounce" && S.state === "fly" && S.target != null) {
      const m = MATES[S.target];
      const bx = ME.x + (m.x - ME.x) * (2 / 3), by = ballPath(2 / 3).y + 8;
      g.strokeStyle = "rgba(27,31,59,.5)"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(bx, by, 10, 4, 0, 0, Math.PI * 2); g.stroke();
    }

    const prompt = S.state === "look" ? "1. Tap the OPEN teammate" : S.state === "pick" ? "2. Pick the right pass" : "";
    if (prompt) {
      g.fillStyle = "rgba(20,24,51,.8)"; g.beginPath(); g.roundRect(70, 12, 220, 32, 10); g.fill();
      HA.text(g, prompt, 180, 28, 14, C.paper);
    }
  }

  const drill = {
    id: "passing",
    name: "Smart Passing",
    skill: "Chest, bounce and overhead",
    toastPos: "bottom",
    icon: "🤝",
    cues: [
      { k: "C", b: "Chest pass", s: "Open lane? Ball at your chest, step toward your teammate, push and finish with thumbs pointing DOWN." },
      { k: "B", b: "Bounce pass", s: "Defender's hands HIGH? Bounce it about 2/3 of the way, so it bounces up to your teammate's waist." },
      { k: "O", b: "Overhead pass", s: "Defender's hands LOW, or need to go over? Ball above your forehead, step and snap it over." },
      { k: "👀", b: "Find the target hand", s: "Pass to the teammate who is open and shows a hand as a target." },
    ],
    example: "Passing is like delivering a letter. The chest pass is the express mail: straight and fast when the road is clear. If a wall (high hands) blocks the top, slide it under the door with a bounce pass. If the wall is low, throw it over the top with an overhead pass.",
    howto: "How to play: first tap the teammate with the raised target hand (or use ← ↑ →). Then choose the pass that beats the red helper defender: chest, bounce or overhead (keys 1, 2, 3).",
    learned: ["Finding the open teammate", "Chest pass when the lane is open", "Bounce pass under high hands", "Overhead pass over low hands"],
    homework: [
      "Wall passes: stand 3 big steps from a wall. 20 chest passes, 20 bounce passes, 20 overhead passes. Step toward the wall each time.",
      "Thumbs-down check: after each chest pass, look at your hands. Thumbs should point down, palms out.",
      "Monkey in the middle: play with two friends. The middle player holds hands high or low; you pick the pass that beats them.",
    ],
    levels: [
      {},
      {
        levelIntro: "The pass fake. Some defenders watch your EYES and jump into the lane. Fake a pass first to move them, then make the real pass.",
        cues: [
          { k: "🎭", b: "Sell the fake", s: "Show the ball like you're really passing: step and push, but keep hold of it." },
          { k: "👀", b: "Look away", s: "Good passers don't stare at their target. Look one way, pass the other." },
          { k: "⚡", b: "Then pass quickly", s: "Once the defender jumps, the lane is open for a moment. Pass fast with a chest pass." },
          { k: "⏱", b: "Faster decisions", s: "You get 4 seconds now instead of 5." },
        ],
        example: "It's like pretending to throw a ball for a dog. The dog runs off, and now you can toss it wherever you want. Defenders who read your eyes are the dog!",
        howto: "How to play: when the red defender shows 👀 'reading your eyes', tap the open teammate, then tap Fake (key 4), then Chest. For other defenders, pick the pass as in Level 1.",
        learned: ["Pass fakes to move a defender", "Not staring at your target", "Passing quickly once the lane opens"],
        homework: [
          "Mirror fakes: in front of a mirror, practice a pass fake: step, push, then pull the ball back to your chest. 15 times.",
          "Look-away passes: play catch with a parent while looking at a different spot. Can you still hit their hands?",
          "Fake-then-pass: with a friend in the middle, fake high, then bounce pass under. Then fake low, pass over.",
        ],
      },
      {
        levelIntro: "Read and react. The defense ROTATES: after you pick a teammate, he might get covered and a different player comes open. Only 3 seconds to decide.",
        cues: [
          { k: "🔄", b: "Check before you throw", s: "Defenses move. Take one last look as you start the pass. Is your teammate still open?" },
          { k: "⚡", b: "Pass on time", s: "The faster you pass, the less time the defense has to rotate." },
          { k: "🧭", b: "Know where everyone is", s: "Before you even catch the ball, peek to see where your teammates are." },
          { k: "🤝", b: "Hit the target hand", s: "Throw to the hand your teammate shows, away from their defender." },
        ],
        example: "Like crossing a busy road: you look, decide, and look again before you step, because a car might have turned the corner. Passing is the same: look, decide, check, throw.",
        howto: "How to play: everything from Level 2, with a 3-second clock. If the defense rotates, the toast tells you and you need to find the new open teammate quickly.",
        learned: ["Re-checking the defense before passing", "Quick decisions under a time limit", "Knowing where teammates are before you catch"],
        homework: [
          "Call-out passing: a parent shouts a name or color just before you pass. Pass to whoever was called.",
          "Pre-catch peek: in your next practice, look over your shoulder before every catch.",
          "3-second rule: in pickup games, try to pass, shoot or drive within 3 seconds of catching.",
        ],
      },
    ],
    start(level) {
      LVL = LV[level || 1];
      Object.assign(S, { rep: 0, good: 0, misses: 0, wrongLook: 0, over: false, clock: 0, target: null });
      const fakeBtn = LVL.fake ? [{ id: "fake", label: "Fake", sub: "key 4", keys: ["4", "f"], down: fakePass }] : [];
      S.btn = HA.setControls([
        { id: "chest", label: "Chest", sub: "key 1", keys: ["1"], down: () => throwPass("chest") },
        { id: "bounce", label: "Bounce", sub: "key 2", keys: ["2"], down: () => throwPass("bounce") },
        { id: "overhead", label: "Overhead", sub: "key 3", keys: ["3"], down: () => throwPass("overhead") },
      ].concat(fakeBtn), LVL.fake ? 4 : 3, "Tap a teammate (or ← ↑ →), then pick a pass (1, 2, 3" + (LVL.fake ? ", 4 = fake" : "") + ")");
      HA.$("hud-score").textContent = "0 ✓";
      newRep();
    },
    update, draw,
    onPointerDown(p) {
      MATES.forEach((m, i) => { if (Math.abs(p.x - m.x) < 40 && p.y > m.y - 110 && p.y < m.y + 10) chooseMate(i); });
    },
    onKey(k, down) {
      if (!down) return;
      if (k === "ArrowLeft") chooseMate(0);
      if (k === "ArrowUp") chooseMate(1);
      if (k === "ArrowRight") chooseMate(2);
    },
  };
  drill._v = { S, get L() { return LVL; }, MATES, ME, chooseMate, throwPass, fakePass }; // read by the 3D view
  HA.register(drill);
})();
