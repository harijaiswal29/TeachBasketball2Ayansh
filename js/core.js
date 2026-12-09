/* Hoop Academy core: screens, canvas, input, sound, storage, drawing helpers. */
(function () {
  "use strict";

  const HA = (window.HA = {});
  // older iPhones (iOS 15 and below) don't have roundRect on canvas yet
  if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.max(0, Math.min(typeof r === "number" ? r : (r && r[0]) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
      return this;
    };
  }
  // phones and tablets: touch gestures replace most buttons
  HA.touch = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  HA.W = 360;
  HA.H = 480;
  HA.drills = [];
  HA.register = (d) => HA.drills.push(d);

  const $ = (id) => document.getElementById(id);
  HA.$ = $;

  /* ---------------- storage ---------------- */
  const KEY = "hoop-academy-v1";
  let saved = { stars: {}, best: {} };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) saved = Object.assign(saved, JSON.parse(raw));
  } catch (e) { /* storage unavailable: play without saving */ }
  HA.save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };
  HA.saved = saved;
  HA.totalStars = () => Object.values(saved.stars).reduce((a, b) => a + b, 0);

  /* ---------------- sound ---------------- */
  let actx = null;
  let soundOn = saved.sound !== false;
  function ac() {
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
    }
    if (actx && actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!soundOn) return;
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), gn = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    gn.gain.setValueAtTime(vol || 0.2, a.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(gn); gn.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  }
  function noise(dur, vol, hp) {
    if (!soundOn) return;
    const a = ac(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp || 2000;
    const gn = a.createGain(); gn.gain.value = vol || 0.2;
    src.connect(f); f.connect(gn); gn.connect(a.destination); src.start();
  }
  HA.sfx = {
    bounce: () => tone(140, 0.12, "sine", 0.35, 60),
    swish: () => noise(0.35, 0.25, 3000),
    rim: () => { tone(520, 0.18, "triangle", 0.15); tone(780, 0.12, "triangle", 0.08); },
    good: () => { tone(660, 0.1, "square", 0.08); setTimeout(() => tone(880, 0.15, "square", 0.08), 90); },
    bad: () => tone(200, 0.25, "sawtooth", 0.08, 120),
    whistle: () => tone(2300, 0.3, "sine", 0.12, 2100),
    buzzer: () => tone(180, 0.6, "square", 0.1),
    tick: () => tone(1000, 0.04, "square", 0.04),
    cheer: () => { noise(0.8, 0.12, 900); tone(523, 0.12, "square", 0.06); setTimeout(() => tone(659, 0.12, "square", 0.06), 120); setTimeout(() => tone(784, 0.25, "square", 0.06), 240); },
  };
  // a little buzz on phones that support it (Android), so you can FEEL the bounce, the make, the whistle
  const BUZZ = { bounce: 6, tick: 10, good: 25, swish: [20, 40, 20], bad: 60, whistle: 90, cheer: [30, 50, 30] };
  Object.keys(BUZZ).forEach((k) => {
    const play = HA.sfx[k];
    HA.sfx[k] = (...args) => {
      if (soundOn && HA.current && navigator.vibrate) { try { navigator.vibrate(BUZZ[k]); } catch (e) { /* not allowed yet */ } }
      return play(...args);
    };
  });
  HA.unlockAudio = ac;
  HA.toggleSound = () => {
    soundOn = !soundOn; saved.sound = soundOn; HA.save();
    $("sound-btn").textContent = soundOn ? "🔊" : "🔇";
  };

  /* ---------------- screens ---------------- */
  const screens = ["home", "lesson", "play", "result", "quiz"];
  HA.show = (id) => {
    screens.forEach((s) => ($(s).hidden = s !== id));
    window.scrollTo(0, 0);
    if (id === "play") HA.fitCanvas();
  };

  /* ---------------- canvas ---------------- */
  const canvas = $("court");
  const g = canvas.getContext("2d");
  HA.canvas = canvas;
  HA.g = g;
  let dpr = 1;
  HA.fitCanvas = () => {
    const wrap = $("canvas-wrap");
    const stage = $("stage");
    const wide = window.innerWidth >= 760;
    const avail = wide
      ? window.innerHeight - stage.getBoundingClientRect().top - 24
      : window.innerHeight - stage.getBoundingClientRect().top - ($("controls").offsetHeight + 46);
    const maxW = Math.max(220, Math.min(stage.clientWidth, (avail * HA.W) / HA.H));
    wrap.style.width = maxW + "px";
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const scale = (maxW / HA.W) * dpr;
    canvas.width = Math.round(HA.W * scale);
    canvas.height = Math.round(HA.H * scale);
    HA.scale = scale;
  };
  window.addEventListener("resize", () => { if (!$("play").hidden) HA.fitCanvas(); });

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * HA.W, y: ((e.clientY - r.top) / r.height) * HA.H, id: e.pointerId };
  }
  canvas.addEventListener("pointerdown", (e) => {
    ac(); try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    const d = HA.current; if (d && d.onPointerDown) d.onPointerDown(toLogical(e));
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    const d = HA.current; if (d && d.onPointerMove) d.onPointerMove(toLogical(e));
  });
  const up = (e) => { const d = HA.current; if (d && d.onPointerUp) d.onPointerUp(toLogical(e)); };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  /* ---------------- keyboard ---------------- */
  const keyMap = {};
  window.addEventListener("keydown", (e) => {
    if ($("play").hidden || !HA.current) return;
    const b = keyMap[e.key.toLowerCase()];
    if (b) { e.preventDefault(); if (!e.repeat) b.press(); }
    else if (HA.current.onKey) HA.current.onKey(e.key, true);
  });
  window.addEventListener("keyup", (e) => {
    if ($("play").hidden || !HA.current) return;
    const b = keyMap[e.key.toLowerCase()];
    if (b) { e.preventDefault(); b.release(); }
    else if (HA.current.onKey) HA.current.onKey(e.key, false);
  });

  /* ---------------- on-screen controls ---------------- */
  // buttons: [{label, sub, keys:["arrowleft","a"], down(), up(), id}]
  HA.setControls = (buttons, cols, hint) => {
    const box = $("controls");
    box.innerHTML = "";
    box.style.setProperty("--cols", cols || buttons.length || 1);
    Object.keys(keyMap).forEach((k) => delete keyMap[k]);
    const made = {};
    buttons.forEach((b) => {
      const el = document.createElement("button");
      el.className = "ctrl";
      el.type = "button";
      if (b.span) el.style.gridColumn = "span " + b.span;
      el.innerHTML = b.label + (b.sub ? "<small>" + b.sub + "</small>" : "");
      let held = false;
      const press = () => { if (el.disabled || held) return; held = true; ac(); el.classList.add("pressed"); b.down && b.down(); };
      const release = () => { if (!held) return; held = false; el.classList.remove("pressed"); b.up && b.up(); };
      el.addEventListener("pointerdown", (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (err) {} press(); });
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); press(); setTimeout(release, 120); } });
      (b.keys || []).forEach((k) => (keyMap[k] = { press, release }));
      box.appendChild(el);
      if (b.id) made[b.id] = el;
    });
    $("key-hint").textContent = hint || "";
    box.hidden = buttons.length === 0;
    return made;
  };

  /* ---------------- toast ---------------- */
  let toastTimer = 0;
  HA.toast = (msg, kind, ms) => {
    const t = $("toast");
    t.textContent = msg;
    t.className = "toast" + (kind ? " " + kind : "") + (HA.current && HA.current.toastPos ? " pos-" + HA.current.toastPos : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hide"), ms || 2200);
  };
  HA.hideToast = () => $("toast").classList.add("hide");

  /* ---------------- game loop ---------------- */
  let last = 0;
  function frame(t) {
    const dt = Math.min(0.033, (t - last) / 1000 || 0);
    last = t;
    const d = HA.current;
    if (d && !$("play").hidden) {
      if (!HA.paused) d.update(dt);
      g.setTransform(HA.scale || 1, 0, 0, HA.scale || 1, 0, 0);
      g.clearRect(0, 0, HA.W, HA.H);
      d.draw(g);
      HA.drawPops(g, HA.paused ? 0 : dt);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------------- drawing helpers ---------------- */
  HA.colors = {
    navy: "#141833", navy2: "#1f2550", ink: "#1b1f3b", paper: "#fff7ec",
    maple: "#d39a5c", mapleDark: "#a86c35", ball: "#f26a1b", ballDark: "#b8480a",
    good: "#22b39f", warn: "#ffc83d", miss: "#e5484d", line: "#fffdf5",
    jersey: "#2a6df4", jersey2: "#e5484d", skin: "#b9774f", hair: "#2b1a12",
  };
  const C = HA.colors;

  // gym backdrop: wall above floorY, maple floor below
  HA.drawGym = (g, floorY) => {
    const wall = g.createLinearGradient(0, 0, 0, floorY);
    wall.addColorStop(0, "#10142c"); wall.addColorStop(1, "#262d63");
    g.fillStyle = wall; g.fillRect(0, 0, HA.W, floorY);
    // banner stripes on the wall
    g.fillStyle = "rgba(255,255,255,.04)";
    for (let x = 0; x < HA.W; x += 60) g.fillRect(x, 0, 30, floorY);
    const fl = g.createLinearGradient(0, floorY, 0, HA.H);
    fl.addColorStop(0, C.mapleDark); fl.addColorStop(1, C.maple);
    g.fillStyle = fl; g.fillRect(0, floorY, HA.W, HA.H - floorY);
    g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 1;
    for (let y = floorY + 8; y < HA.H; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(HA.W, y); g.stroke(); }
  };

  HA.drawBall = (g, x, y, r, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    g.fillStyle = C.ball; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = Math.max(1.2, r / 9);
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke();
    g.beginPath(); g.arc(-r * 1.25, 0, r * 0.9, -0.85, 0.85); g.stroke();
    g.beginPath(); g.arc(r * 1.25, 0, r * 0.9, Math.PI - 0.85, Math.PI + 0.85); g.stroke();
    g.restore();
  };

  // Cartoon player standing at (x, feetY). opts: {h, jersey, num, crouch, armL, armR, face:1|-1, legSpread, label}
  // arm angles in radians measured from straight down, positive = toward facing side.
  HA.drawPlayer = (g, x, feetY, o) => {
    o = o || {};
    const h = o.h || 120, s = h / 120;
    const crouch = o.crouch || 0; // 0..1
    const face = o.face || 1;
    const hipY = feetY - (48 - crouch * 14) * s;
    const shoulderY = hipY - 34 * s;
    const headY = shoulderY - 15 * s;
    const spread = (o.legSpread != null ? o.legSpread : 10) * s;
    g.save();
    g.lineCap = "round"; g.lineJoin = "round";
    // legs
    g.strokeStyle = C.skin; g.lineWidth = 7 * s;
    const kneeOut = crouch * 8 * s;
    g.beginPath(); g.moveTo(x - 5 * s, hipY); g.lineTo(x - spread / 2 - kneeOut, (hipY + feetY) / 2); g.lineTo(x - spread, feetY - 3 * s); g.stroke();
    g.beginPath(); g.moveTo(x + 5 * s, hipY); g.lineTo(x + spread / 2 + kneeOut, (hipY + feetY) / 2); g.lineTo(x + spread, feetY - 3 * s); g.stroke();
    // shoes
    g.fillStyle = "#fff";
    g.beginPath(); g.ellipse(x - spread + face * 2 * s, feetY - 2 * s, 7 * s, 3.5 * s, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x + spread + face * 2 * s, feetY - 2 * s, 7 * s, 3.5 * s, 0, 0, Math.PI * 2); g.fill();
    // shorts
    g.fillStyle = o.shorts || C.ink;
    g.beginPath(); g.roundRect(x - 13 * s, hipY - 6 * s, 26 * s, 16 * s, 4 * s); g.fill();
    // arms (drawn behind jersey edge)
    const arm = (side, ang) => {
      const sx = x + side * 11 * s, sy = shoulderY + 4 * s;
      const len = 30 * s;
      const a = ang == null ? 0.15 * side : ang;
      const ex = sx + Math.sin(a) * len * 0.5, ey = sy + Math.cos(a) * len * 0.5;
      const hx = sx + Math.sin(a) * len, hy = sy + Math.cos(a) * len;
      g.strokeStyle = C.skin; g.lineWidth = 6 * s;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = C.skin; g.beginPath(); g.arc(hx, hy, 4 * s, 0, Math.PI * 2); g.fill();
      return { x: hx, y: hy };
    };
    const hands = {};
    hands.l = arm(-1, o.armL);
    // jersey
    g.fillStyle = o.jersey || C.jersey;
    g.beginPath(); g.roundRect(x - 13 * s, shoulderY, 26 * s, 36 * s, 6 * s); g.fill();
    g.fillStyle = "rgba(255,255,255,.9)";
    g.font = `900 ${13 * s}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    if (o.num != null) g.fillText(String(o.num), x, shoulderY + 17 * s);
    hands.r = arm(1, o.armR);
    // head
    g.fillStyle = C.skin; g.beginPath(); g.arc(x, headY, 11 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = o.hair || C.hair; g.beginPath(); g.arc(x, headY - 3 * s, 11 * s, Math.PI, 0); g.fill();
    if (o.back) { // seen from behind: all hair, no face
      g.fillStyle = o.hair || C.hair; g.beginPath(); g.arc(x, headY, 11 * s, 0, Math.PI * 2); g.fill();
      g.restore();
      return { hands, headY, shoulderY, hipY };
    }
    // eyes look toward face direction (or up when lookUp)
    g.fillStyle = C.ink;
    const ex = face * 3 * s, ey = o.lookUp ? -3 * s : 0;
    g.beginPath(); g.arc(x - 4 * s + ex, headY + 1 * s + ey, 1.6 * s, 0, Math.PI * 2); g.arc(x + 4 * s + ex, headY + 1 * s + ey, 1.6 * s, 0, Math.PI * 2); g.fill();
    if (o.label) {
      g.fillStyle = C.paper; g.font = `800 ${11}px Nunito, sans-serif`;
      g.fillText(o.label, x, headY - 22 * s);
    }
    g.restore();
    return { hands, headY, shoulderY, hipY };
  };

  HA.text = (g, str, x, y, size, color, align, weight) => {
    g.fillStyle = color || C.paper;
    g.font = `${weight || 900} ${size || 16}px Nunito, sans-serif`;
    g.textAlign = align || "center"; g.textBaseline = "middle";
    g.fillText(str, x, y);
  };
  HA.display = (g, str, x, y, size, color) => {
    g.fillStyle = color || C.paper;
    g.font = `400 ${size || 24}px "Bowlby One", "Arial Black", sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(str, x, y);
  };

  // floating "+1" style popups
  HA.pops = [];
  HA.pop = (txt, x, y, color) => HA.pops.push({ txt, x, y, color: color || C.warn, t: 0 });
  HA.drawPops = (g, dt) => {
    HA.pops = HA.pops.filter((p) => (p.t += dt) < 1);
    HA.pops.forEach((p) => {
      g.globalAlpha = 1 - p.t;
      HA.display(g, p.txt, p.x, p.y - p.t * 40, 20, p.color);
      g.globalAlpha = 1;
    });
  };

  HA.rand = (a, b) => a + Math.random() * (b - a);
  HA.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  HA.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  HA.shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
})();
