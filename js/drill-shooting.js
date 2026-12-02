/* Drill 1: Shooting form (B.E.E.F.) and arc. Pull back and release, like a slingshot. */
(function () {
  "use strict";
  const C = HA.colors;
  const FLOOR = 420, RIM_Y = 190, RIM_F = 272, RIM_B = 322, BOARD_X = 328, BOARD_TOP = 112, BOARD_BOT = 200;
  const R = 12, GRAV = 900, K = 4.6, VMAX = 1150;
  let ASSIST = 60;
  const SPOTS = [
    { name: "Close shot", x: 185, pts: 2 }, { name: "Close shot", x: 180, pts: 2 },
    { name: "Elbow", x: 155, pts: 2 }, { name: "Elbow", x: 150, pts: 2 },
    { name: "Free throw", x: 120, pts: 1 }, { name: "Free throw", x: 120, pts: 1 },
    { name: "Wing", x: 85, pts: 2 }, { name: "Wing", x: 80, pts: 2 },
    { name: "Three pointer", x: 42, pts: 3 }, { name: "Three pointer", x: 42, pts: 3 },
  ];
  const BEEF = [
    "B = Balance: feet apart, knees bent",
    "E = Eyes on the rim, not the ball",
    "E = Elbow in, under the ball",
    "F = Follow through: hand in the cookie jar",
  ];

  // Level 3 uses a game-like mix with more long shots
  const SPOTS3 = [
    { name: "Wing", x: 85, pts: 2 }, { name: "Three pointer", x: 42, pts: 3 },
    { name: "Elbow", x: 150, pts: 2 }, { name: "Three pointer", x: 48, pts: 3 },
    { name: "Free throw", x: 120, pts: 1 }, { name: "Close shot", x: 180, pts: 2 },
    { name: "Three pointer", x: 40, pts: 3 }, { name: "Wing", x: 80, pts: 2 },
    { name: "Free throw", x: 120, pts: 1 }, { name: "Game winner!", x: 44, pts: 3 },
  ];
  // per-level settings: defender closes out, shot clock, aim help
  const LV = {
    1: { defender: false, clock: 0, close: 0, dots: 10, assist: 60, spots: SPOTS, stars: [4, 6, 8] },
    2: { defender: true, clock: 6, close: 3.2, dots: 7, assist: 60, spots: SPOTS, stars: [3, 5, 7] },
    3: { defender: true, clock: 4, close: 2.0, dots: 4, assist: 45, spots: SPOTS3, stars: [3, 5, 7] },
  };
  const HAND_R = 11;

  const S = {};
  let L = LV[1];

  // defender's contesting hand (he faces the shooter, left arm up)
  function defHand() {
    const jump = S.defJump > 0 ? Math.sin(Math.min(1, S.defJump / 0.5) * Math.PI) * 44 : 0;
    const shoulderY = FLOOR - jump - 82;
    return { x: S.defX - 11 + Math.sin(-(Math.PI - 0.25)) * 30, y: shoulderY + 4 + Math.cos(Math.PI - 0.25) * 30, jump };
  }

  function handPos(sx, crouch) {
    const hipY = FLOOR - (48 - crouch * 14);
    const shoulderY = hipY - 34;
    const a = Math.PI - 0.4;
    return { x: sx + 11 + Math.sin(a) * 30, y: shoulderY + 4 + Math.cos(a) * 30 - 12 };
  }

  function newShot() {
    const spot = L.spots[S.round];
    S.spot = spot;
    S.state = "aim";
    S.crouch = 0; S.jump = 0; S.follow = 0;
    S.aimFrom = null; S.aimTo = null;
    const h = handPos(spot.x, 0);
    S.ball = { x: h.x, y: h.y, vx: 0, vy: 0, rot: 0 };
    S.rimTouched = false; S.board = false; S.cross = null; S.bounces = 0; S.t = 0; S.made = false;
    S.net = 0; S.aimT = 0; S.defJump = 0; S.blocked = false; S.violation = false;
    S.defX0 = Math.min(262, spot.x + 118); S.defX1 = Math.min(252, spot.x + 64); S.defX = S.defX0;
    HA.$("hud-time").textContent = "Shot " + (S.round + 1) + "/" + L.spots.length;
  }

  function launch() {
    const dx = S.aimFrom.x - S.aimTo.x, dy = S.aimFrom.y - S.aimTo.y;
    let vx = dx * K, vy = dy * K;
    const sp = Math.hypot(vx, vy);
    if (sp < 150) { S.aimFrom = null; S.crouch = 0; return; }
    if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp; }
    S.ball.vx = vx; S.ball.vy = vy;
    S.angle = Math.atan2(-vy, vx) * 180 / Math.PI;
    S.state = "fly"; S.jump = 0.001; S.follow = 1; S.crouch = 0;
    if (L.defender) S.defJump = 0.001;
    S.aimFrom = null;
  }

  function collideRim(px, py) {
    const b = S.ball, dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), min = R + 2;
    if (d < min && d > 0) {
      const nx = dx / d, ny = dy / d;
      b.x = px + nx * min; b.y = py + ny * min;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny;
        if (!S.rimTouched || Math.abs(vn) > 120) HA.sfx.rim();
        S.rimTouched = true;
      }
    }
  }

  function arcNote() {
    const a = S.angle;
    if (a < 38) return { txt: "Flat shot (" + Math.round(a) + "°). Shoot UP, like throwing over a tall friend.", good: false };
    if (a > 66) return { txt: "Very high rainbow (" + Math.round(a) + "°). A little lower is easier to control.", good: false };
    if (a >= 45 && a <= 60) return { txt: "Perfect arc (" + Math.round(a) + "°)!", good: true };
    return { txt: "Good arc (" + Math.round(a) + "°).", good: false };
  }

  function resolve() {
    S.state = "done"; S.t = 0;
    const arc = arcNote();
    const spot = S.spot;
    if (S.made) {
      S.makes++;
      let pts = spot.pts, extra = [];
      if (!S.rimTouched && !S.board) { pts += 1; extra.push("SWISH +1"); S.swishes++; }
      if (arc.good) { pts += 1; extra.push("Arc +1"); }
      if (L.defender && S.aimT < 1.6) { pts += 1; extra.push("Quick release +1"); }
      S.score += pts;
      HA.pop("+" + pts, RIM_F + 25, RIM_Y - 30, C.good);
      HA.sfx.swish(); setTimeout(HA.sfx.good, 120);
      HA.toast((extra.length ? extra.join("  ") + ". " : "Bucket! ") + arc.txt, "good", 2400);
    } else {
      HA.sfx.bad();
      let why;
      if (S.cross == null) why = "Short! Power comes from your LEGS. Bend your knees more (pull back further).";
      else if (S.cross < RIM_F + 6) why = "Just short. Bend those knees and follow through.";
      else if (S.cross > RIM_B - 6) why = "Too long. Softer touch, like tossing an egg to a friend.";
      else why = "Rattled out! So close. Keep the same form.";
      if (!arc.good && S.angle < 38) why = arc.txt;
      if (S.blocked) {
        S.blocks++;
        why = S.aimT > L.close * 0.7
          ? "Blocked! You waited too long and he closed out. Catch, set and shoot quickly."
          : "Blocked! Shoot HIGHER over the hand: get your arc above 50°.";
      }
      if (S.violation) why = "Shot clock! Have your feet and hands ready BEFORE the catch, then shoot in one smooth motion.";
      HA.toast(why, "bad", 2800);
    }
    HA.$("hud-score").textContent = S.score + " pts";
  }

  function update(dt) {
    S.clock += dt;
    if (S.state === "aim") {
      S.cueTimer += dt;
      S.aimT += dt;
      if (L.defender) S.defX = S.defX0 + (S.defX1 - S.defX0) * Math.min(1, S.aimT / L.close);
      if (L.clock && S.aimT >= L.clock) {
        S.violation = true; S.aimFrom = null; S.crouch = 0; S.angle = 50;
        HA.sfx.buzzer(); resolve();
      }
    } else if (S.state === "fly") {
      S.t += dt;
      if (S.jump > 0) { S.jump += dt; if (S.jump > 0.5) S.jump = 0; }
      const b = S.ball, steps = 4;
      for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        const prevY = b.y;
        b.vy += GRAV * h; b.x += b.vx * h; b.y += b.vy * h;
        b.rot += b.vx * h * 0.03;
        // crossing rim height going down
        if (prevY < RIM_Y && b.y >= RIM_Y && b.vy > 0) {
          if (S.cross == null || (b.x > RIM_F - 40 && b.x < RIM_B + 10)) S.cross = b.x;
          if (b.x > RIM_F + 2 && b.x < RIM_B - 2 && !S.made) { S.made = true; S.net = 1; }
        }
        // gentle funnel: a ball dropping near the rim gets steered toward the middle (kid-friendly)
        if (b.vy > 0 && b.y > RIM_Y - 70 && b.y < RIM_Y + 2 && b.x > RIM_F - 22 && b.x < RIM_B + 12) {
          const mid = (RIM_F + RIM_B) / 2;
          b.vx += (mid - b.x) * (L.assist != null ? L.assist : ASSIST) * h;
          b.vx *= 1 - Math.min(0.5, 4 * h);
        }
        collideRim(RIM_F, RIM_Y); collideRim(RIM_B, RIM_Y);
        // defender's hand can block flat or slow shots
        if (L.defender && !S.blocked && S.t < 0.6) {
          const hd = defHand();
          if (Math.hypot(b.x - hd.x, b.y - hd.y) < R + HAND_R) {
            S.blocked = true; HA.sfx.bad();
            b.vx = -Math.abs(b.vx) * 0.35 - 60; b.vy = Math.abs(b.vy) * 0.2 + 80;
          }
        }
        // backboard (front face)
        if (b.vx > 0 && b.x + R > BOARD_X && b.x < BOARD_X + 8 && b.y > BOARD_TOP && b.y < BOARD_BOT) {
          b.x = BOARD_X - R; b.vx = -b.vx * 0.55; S.board = true; HA.sfx.bounce();
        }
        if (b.y + R > FLOOR) {
          b.y = FLOOR - R; b.vy = -Math.abs(b.vy) * 0.55; b.vx *= 0.8; S.bounces++;
          if (Math.abs(b.vy) > 60) HA.sfx.bounce();
        }
      }
      if (S.made && S.t > 0.25 && b.y > RIM_Y + 40) resolve();
      else if (!S.made && (S.bounces >= 2 || b.x < -40 || b.x > 420 || S.t > 4)) resolve();
    } else if (S.state === "done") {
      S.t += dt;
      const b = S.ball;
      b.vy += GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y + R > FLOOR) { b.y = FLOOR - R; b.vy = -Math.abs(b.vy) * 0.5; b.vx *= 0.85; }
      if (S.t > 1.6) {
        S.round++;
        if (S.round >= L.spots.length) return finish();
        newShot();
      }
    }
    if (S.net > 0) S.net = Math.max(0, S.net - dt * 1.6);
    if (S.follow > 0 && S.state !== "aim") S.follow = Math.max(0, S.follow - dt * 0.8);
    if (S.defJump > 0) { S.defJump += dt; if (S.defJump > 0.5) S.defJump = 0; }
  }

  function finish() {
    S.state = "over";
    const t = L.stars;
    const stars = S.makes >= t[2] ? 3 : S.makes >= t[1] ? 2 : S.makes >= t[0] ? 1 : 0;
    HA.finish({
      stars, score: S.score + " points",
      detail: S.makes + " of " + L.spots.length + " made, " + S.swishes + " swishes" + (L.defender ? ", " + S.blocks + " blocked" : ""),
    });
  }

  function drawHoop(g) {
    // pole and arm
    g.fillStyle = "#596080"; g.fillRect(346, BOARD_TOP + 20, 8, FLOOR - BOARD_TOP - 20);
    g.fillRect(BOARD_X + 6, BOARD_TOP + 40, 18, 6);
    // backboard (side view: thin slab) with glass hint
    g.fillStyle = "rgba(220,235,255,.85)"; g.fillRect(BOARD_X, BOARD_TOP, 7, BOARD_BOT - BOARD_TOP + 10);
    g.strokeStyle = C.ink; g.lineWidth = 1.5; g.strokeRect(BOARD_X, BOARD_TOP, 7, BOARD_BOT - BOARD_TOP + 10);
    // rim bracket
    g.strokeStyle = C.ball; g.lineWidth = 4;
    g.beginPath(); g.moveTo(RIM_F, RIM_Y); g.lineTo(BOARD_X, RIM_Y); g.stroke();
    // net
    const sway = Math.sin(S.clock * 30) * 4 * S.net;
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1.5;
    const bot = RIM_Y + 34 + S.net * 8;
    for (let i = 0; i <= 4; i++) {
      const tx = RIM_F + (RIM_B - RIM_F) * i / 4, bx = RIM_F + 8 + (RIM_B - RIM_F - 16) * i / 4 + sway;
      g.beginPath(); g.moveTo(tx, RIM_Y); g.lineTo(bx, bot); g.stroke();
    }
    for (let j = 1; j <= 3; j++) {
      const y = RIM_Y + (bot - RIM_Y) * j / 3, inset = 8 * j / 3;
      g.beginPath(); g.moveTo(RIM_F + inset + sway * j / 3, y); g.lineTo(RIM_B - inset + sway * j / 3, y); g.stroke();
    }
    // rim front lip
    g.fillStyle = C.ball;
    g.beginPath(); g.arc(RIM_F, RIM_Y, 3, 0, Math.PI * 2); g.arc(RIM_B, RIM_Y, 3, 0, Math.PI * 2); g.fill();
  }

  function draw(g) {
    HA.drawGym(g, 300);
    // floor markings: three-point line and free throw line spots
    g.fillStyle = "rgba(255,253,245,.65)";
    g.fillRect(60, FLOOR + 2, 3, 30); g.fillRect(138, FLOOR + 2, 3, 30);
    HA.text(g, "3PT", 61, FLOOR + 44, 10, C.line, "center", 800);
    HA.text(g, "FT", 139, FLOOR + 44, 10, C.line, "center", 800);

    drawHoop(g);

    const sx = S.spot.x;
    const jumpY = S.jump > 0 ? Math.sin((S.jump / 0.5) * Math.PI) * 22 : 0;
    const armR = S.state === "aim" ? Math.PI - 0.4 : Math.PI - 0.55 + (1 - S.follow) * 0.3;
    HA.drawPlayer(g, sx, FLOOR - jumpY, {
      crouch: S.crouch, armR, armL: Math.PI - 0.9, num: 7, face: 1, lookUp: true,
      legSpread: 9,
    });
    // follow-through wrist flick ("gooseneck")
    if (S.state !== "aim" && S.follow > 0.2) {
      const hp = handPos(sx, 0);
      g.strokeStyle = C.warn; g.lineWidth = 2; g.globalAlpha = S.follow;
      g.beginPath(); g.arc(hp.x + 6, hp.y - 2 - jumpY, 9, -1.2, 0.6); g.stroke();
      g.globalAlpha = 1;
    }

    if (L.defender) {
      const hd = defHand();
      HA.drawPlayer(g, S.defX, FLOOR - hd.jump, {
        h: 120, jersey: C.jersey2, num: 23, face: -1, crouch: S.state === "aim" ? 0.3 : 0,
        armL: -(Math.PI - 0.25), armR: S.state === "aim" ? 0.9 : Math.PI - 0.6, legSpread: 11,
      });
      if (S.round === 0 && S.state === "aim" && S.aimT < 2.5) HA.text(g, "Closing out!", S.defX, FLOOR - 150, 12, C.miss);
    }

    // aiming guide
    if (S.state === "aim" && S.aimFrom && S.aimTo) {
      const dx = S.aimFrom.x - S.aimTo.x, dy = S.aimFrom.y - S.aimTo.y;
      let vx = dx * K, vy = dy * K; const sp = Math.hypot(vx, vy);
      if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp; }
      const b = S.ball;
      g.fillStyle = "rgba(255,255,255,.85)";
      for (let i = 1; i <= L.dots; i++) {
        const t = i * 0.035;
        const x = b.x + vx * t, y = b.y + vy * t + 0.5 * GRAV * t * t;
        g.beginPath(); g.arc(x, y, 3.4 - i * 0.2, 0, Math.PI * 2); g.fill();
      }
      // power meter
      const p = Math.min(1, Math.hypot(vx, vy) / VMAX);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(12, 370, 12, 90);
      g.fillStyle = p > 0.9 ? C.miss : C.good; g.fillRect(12, 460 - 90 * p, 12, 90 * p);
      HA.text(g, "POWER", 18, 362, 9, C.line, "center", 900);
      const ang = Math.atan2(-vy, vx) * 180 / Math.PI;
      HA.text(g, Math.round(ang) + "°", b.x, b.y - 26, 13, ang >= 45 && ang <= 60 ? C.good : C.warn);
    }

    HA.drawBall(g, S.ball.x, S.ball.y - (S.state === "aim" ? 0 : 0), R, S.ball.rot);
    // front rim drawn over ball when ball is behind it (passing through)
    if (S.made && S.ball.y > RIM_Y - 4 && S.ball.y < RIM_Y + 30) {
      g.strokeStyle = C.ball; g.lineWidth = 4; g.beginPath(); g.moveTo(RIM_F, RIM_Y); g.lineTo(RIM_B, RIM_Y); g.stroke();
    }

    // top banner: spot + BEEF cue
    g.fillStyle = "rgba(20,24,51,.75)"; g.fillRect(0, 0, HA.W, 64);
    HA.display(g, S.spot.name.toUpperCase(), HA.W / 2, 20, 16, C.warn);
    HA.text(g, L.defender ? "Quick release, shoot over the hand" : BEEF[S.round % 4], HA.W / 2, 46, 13, C.paper, "center", 800);
    if (L.clock && S.state === "aim") {
      const left = Math.max(0, L.clock - S.aimT);
      g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, 64, HA.W, 6);
      g.fillStyle = left < 1.5 ? C.miss : C.warn; g.fillRect(0, 64, HA.W * (left / L.clock), 6);
      HA.display(g, left.toFixed(1), HA.W - 30, 88, 16, left < 1.5 ? C.miss : C.warn);
      HA.text(g, "SHOT CLOCK", HA.W - 30, 104, 8, C.paper);
    }
    if (S.state === "aim" && !S.aimFrom && S.round === 0) {
      HA.text(g, "Drag DOWN and LEFT, then let go", HA.W / 2, 250, 15, C.paper);
      HA.text(g, "Further pull = more knee bend = more power", HA.W / 2, 272, 12, C.paper, "center", 700);
    }
  }

  const drill = {
    id: "shooting",
    name: "Shooting Form",
    skill: "B.E.E.F. and a high arc",
    toastPos: "bottom",
    icon: "🎯",
    cues: [
      { k: "B", b: "Balance", s: "Feet shoulder-width apart, knees bent, shooting foot a little ahead." },
      { k: "E", b: "Eyes", s: "Lock your eyes on the front of the rim. Don't watch the ball fly." },
      { k: "E", b: "Elbow", s: "Keep your shooting elbow under the ball, pointing at the hoop, not sticking out." },
      { k: "F", b: "Follow through", s: "Snap your wrist and hold it, fingers pointing down into the hoop." },
    ],
    example: "Shooting is like throwing a ball over a tall friend into a bucket behind him. You throw UP so it drops DOWN into the bucket. Then freeze your hand like you're reaching into a cookie jar on a high shelf.",
    howto: "How to play: drag backwards from anywhere on the court (down and to the left), then let go to shoot. The further you pull, the deeper you bend your knees. Aim for an arc between 45° and 60°.",
    learned: ["B.E.E.F. shooting form", "Shooting with a high arc (45° to 60°)", "Power comes from your legs, not your arms", "Following through every shot"],
    homework: [
      "Form shooting: stand 1 step from the hoop and make 10 shots with ONLY your shooting hand. Hold your follow-through until the ball lands.",
      "Take 1 step back after every 5 makes. Keep the same form.",
      "Lie on your back and shoot the ball straight up to the ceiling 20 times. If it comes straight back to your hands, your elbow is in!",
    ],
    levels: [
      {},
      {
        levelIntro: "A defender runs at you (a close-out) and jumps with a hand up. You have a 6-second shot clock.",
        cues: [
          { k: "⚡", b: "Quick release", s: "Be ready BEFORE you catch: knees bent, hands up as a target. Catch and shoot in one motion." },
          { k: "↑", b: "Shoot over the hand", s: "A flat shot hits the defender's hand. A high arc (50° or more) floats over it." },
          { k: "👀", b: "Eyes stay on the rim", s: "Don't look at the defender's hand. Look through it to the rim." },
          { k: "F", b: "Same follow-through", s: "Even with a hand in your face, hold your follow-through." },
        ],
        example: "It's like tossing a paper ball into a bin while your little brother jumps in front of you. If you throw it flat, he swats it. If you throw it quick and high, it sails over his hands.",
        howto: "How to play: same drag-and-release shot. Number 23 runs at you while the shot clock counts down. Shoot early for a Quick release bonus, and shoot high so the hand can't block it.",
        learned: ["Quick release: shooting before the defender arrives", "Higher arc to shoot over a contest", "Keeping your eyes on the rim under pressure"],
        homework: [
          "Catch-and-shoot: have a parent pass to you. Be in your shot stance before the ball arrives. Shoot within 1 second. 15 shots.",
          "Hand-in-face: ask a parent to hold a hand up (not touching) while you shoot close shots. Eyes on the rim! 10 makes.",
          "Arc check: shoot 10 shots that go higher than the top of the backboard square.",
        ],
      },
      {
        levelIntro: "Clutch time: a game-like mix with more threes, a 4-second shot clock, a faster close-out and less aiming help.",
        cues: [
          { k: "🔁", b: "Same routine every time", s: "Big shots use the SAME form as easy ones. Don't change anything when it matters." },
          { k: "🧠", b: "Trust muscle memory", s: "Fewer aim dots now. Your body remembers how much power each spot needs." },
          { k: "🦵", b: "Legs for long shots", s: "For threes, bend lower and use your legs. Don't push harder with your arms." },
          { k: "😮‍💨", b: "Breathe", s: "Before a big shot, one deep breath. Calm body, smooth shot." },
        ],
        example: "Think of riding a bike. At first you think about every pedal. After lots of practice your legs just know. Shooting is the same: practice the same form so many times that in a big moment your body does it by itself.",
        howto: "How to play: 10 game shots, ending with a game winner. The shot clock is 4 seconds and the defender closes out fast. Only a few aim dots, so remember how hard each spot needs.",
        learned: ["Same shooting routine under pressure", "Using your legs for long shots", "Trusting muscle memory with less help"],
        homework: [
          "Around the world: shoot from 5 spots around the hoop. You must make one from each spot before moving on.",
          "Pressure free throws: make 2 in a row before you can leave practice. Same routine every time.",
          "Countdown game: say '3, 2, 1' and shoot before you reach 1, like a buzzer beater. 10 shots.",
        ],
      },
    ],
    start(level) {
      L = LV[level || 1];
      Object.assign(S, { round: 0, score: 0, makes: 0, swishes: 0, blocks: 0, clock: 0, cueTimer: 0 });
      HA.setControls([], 1, "Mouse or finger: drag back and release to shoot");
      HA.$("hud-score").textContent = "0 pts";
      newShot();
      HA.toast(L.defender ? "A defender will close out on you. Shoot quick and high!" : "Bend your knees, eyes on the rim, and let it fly!", "", 2600);
    },
    update, draw,
    onPointerDown(p) { if (S.state === "aim") { S.aimFrom = p; S.aimTo = p; } },
    onPointerMove(p) {
      if (S.state === "aim" && S.aimFrom) {
        S.aimTo = p;
        const pull = Math.hypot(S.aimFrom.x - p.x, S.aimFrom.y - p.y);
        S.crouch = HA.clamp(pull / (VMAX / K), 0, 1);
        const h = handPos(S.spot.x, S.crouch);
        S.ball.x = h.x; S.ball.y = h.y;
      }
    },
    onPointerUp(p) { if (S.state === "aim" && S.aimFrom) { S.aimTo = p; launch(); } },
  };
  drill._dbg = { S, launch, update, newShot, setAssist: (v) => (ASSIST = v) };
  HA.register(drill);
})();
