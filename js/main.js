/* Menus, lessons, levels, results and progress. */
(function () {
  "use strict";
  const $ = HA.$;
  const RANKS = [
    { name: "Rookie", at: 0 }, { name: "Starter", at: 4 }, { name: "Captain", at: 10 },
    { name: "All-Star", at: 18 }, { name: "MVP", at: 28 }, { name: "Hall of Famer", at: 40 },
  ];
  const LEVEL_NAMES = ["Rookie", "Pro", "All-Star"];
  const TIPS = [
    "Practice your weaker hand every day. Brush your teeth with it too!",
    "Great players talk on defense. Shout 'Ball!' when you guard the ball.",
    "After you pass, don't stand still. Cut to the basket or move to open space.",
    "Land on two feet after a jump stop, then you get to choose a pivot foot.",
    "Make 10 free throws in a row before you leave practice. Same routine every time.",
    "Box out on every shot: find your player, back into them, then go get the ball.",
    "Sprint back on defense as soon as the other team gets the ball.",
    "Shoot close to the hoop first. Move back only when your form looks good.",
    "Earn at least 1 star on a level to unlock the next one.",
  ];
  let current = null;
  // keep the phone screen from going dark in the middle of a drill
  let wake = null;
  async function keepAwake(on) {
    try {
      if (on && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => (wake = null)); }
      else if (!on && wake) { const w = wake; wake = null; await w.release(); }
    } catch (e) { wake = null; }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && HA.current) keepAwake(true); });
  let level = 1;

  /* ---------- levels and stars ---------- */
  const numLevels = (d) => (d.levels ? d.levels.length : 1);
  const key = (d, lv) => (lv === 1 ? d.id : d.id + ":" + lv); // level 1 keeps the old save key
  const starsFor = (d, lv) => HA.saved.stars[key(d, lv)] || 0;
  const unlocked = (d, lv) => lv === 1 || starsFor(d, lv - 1) >= 1;
  const info = (d, lv) => Object.assign({}, d, (d.levels && d.levels[lv - 1]) || {});
  const highestUnlocked = (d) => { let lv = 1; for (let i = 2; i <= numLevels(d); i++) if (unlocked(d, i)) lv = i; return lv; };
  HA.maxStars = () => HA.drills.reduce((a, d) => a + numLevels(d) * 3, 0);

  function starStr(n) {
    let s = "";
    for (let i = 0; i < 3; i++) s += i < n ? "★" : '<span class="off">★</span>';
    return s;
  }

  function renderHome() {
    const total = HA.totalStars();
    $("star-total").textContent = total;
    let r = 0;
    RANKS.forEach((rk, i) => { if (total >= rk.at) r = i; });
    $("rank-name").textContent = RANKS[r].name;
    const nxt = RANKS[r + 1];
    if (nxt) {
      const need = nxt.at - total;
      $("rank-next").textContent = need + (need === 1 ? " star" : " stars") + " to " + nxt.name;
      $("rank-fill").style.width = Math.round(((total - RANKS[r].at) / (nxt.at - RANKS[r].at)) * 100) + "%";
    } else {
      $("rank-next").textContent = "Top rank. Keep training!";
      $("rank-fill").style.width = "100%";
    }
    const grid = $("drill-grid");
    grid.innerHTML = "";
    HA.drills.forEach((d) => {
      const b = document.createElement("button");
      b.className = "drill-card"; b.type = "button";
      let chips = "";
      for (let lv = 1; lv <= numLevels(d); lv++) {
        const open = unlocked(d, lv);
        chips += '<span class="lv-chip' + (open ? "" : " locked") + '">L' + lv + " " +
          (open ? '<span class="st">' + starStr(starsFor(d, lv)) + "</span>" : "🔒") + "</span>";
      }
      b.innerHTML =
        '<span class="d-icon" aria-hidden="true">' + d.icon + "</span>" +
        '<span class="d-name">' + d.name + "</span>" +
        '<span class="d-skill">' + d.skill + "</span>" +
        '<span class="d-levels">' + chips + "</span>";
      b.setAttribute("aria-label", d.name + ". " + d.skill);
      b.addEventListener("click", () => openLesson(d));
      grid.appendChild(b);
    });
    $("tip-of-day").innerHTML = "<b>Coach's tip:</b> " + TIPS[new Date().getDate() % TIPS.length];
  }

  /* ---------- lesson (coach card + level picker) ---------- */
  function openLesson(d, lv) {
    HA.unlockAudio();
    current = d;
    level = lv || highestUnlocked(d);
    renderLesson();
    HA.show("lesson");
  }

  function renderLesson() {
    const d = current, L = info(d, level);
    $("lesson-title").textContent = d.name;
    $("lesson-icon").textContent = d.icon;

    const pick = $("level-picker");
    pick.innerHTML = "";
    const n = numLevels(d);
    pick.hidden = n < 2;
    pick.style.setProperty("--n", n);
    for (let lv = 1; lv <= n; lv++) {
      const open = unlocked(d, lv);
      const b = document.createElement("button");
      b.type = "button"; b.className = "lv-btn";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", lv === level ? "true" : "false");
      b.disabled = !open;
      b.innerHTML = '<span class="lv-num">Level ' + lv + '</span><span class="lv-name">' + LEVEL_NAMES[lv - 1] + "</span>" +
        (open ? '<span class="lv-st">' + starStr(starsFor(d, lv)) + "</span>" : '<span class="lv-lock">🔒 1★ on L' + (lv - 1) + "</span>");
      b.addEventListener("click", () => { level = lv; renderLesson(); });
      pick.appendChild(b);
    }

    const intro = $("level-intro");
    intro.hidden = !L.levelIntro;
    if (L.levelIntro) intro.innerHTML = "<b>New at Level " + level + ":</b> " + L.levelIntro;

    const ul = $("lesson-cues");
    ul.innerHTML = "";
    L.cues.forEach((c) => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="cue-key"></span><div><b></b><span></span></div>';
      li.querySelector(".cue-key").textContent = c.k;
      li.querySelector("b").textContent = c.b;
      li.querySelector("div span").textContent = c.s;
      ul.appendChild(li);
    });
    $("lesson-example").textContent = L.example;
    $("lesson-howto").textContent = L.howto;
    $("start-btn").textContent = d.isQuiz ? "Start quiz" : "Start Level " + level;
  }

  /* ---------- play ---------- */
  function startDrill() {
    const d = current;
    HA.level = level;
    if (d.isQuiz) { d.startQuiz(level); return; }
    $("hud-drill").textContent = d.name + (numLevels(d) > 1 ? " · L" + level : "");
    HA.hideToast();
    HA.pops = [];
    HA.current = d;
    document.body.classList.toggle("mode-3d", !!d.is3D);
    HA.show("play");
    d.start(level);
    HA.paused = false;
    keepAwake(true);
    requestAnimationFrame(HA.fitCanvas);
  }

  HA.finish = (res) => {
    const d = current, lv = level, L = info(d, lv);
    HA.paused = true;
    const show = () => {
      HA.current = null; keepAwake(false);
      const prev = starsFor(d, lv);
      const wasLocked = lv < numLevels(d) && !unlocked(d, lv + 1);
      if (res.stars > prev) { HA.saved.stars[key(d, lv)] = res.stars; HA.save(); }
      const justUnlocked = wasLocked && unlocked(d, lv + 1);
      const canNext = lv < numLevels(d) && unlocked(d, lv + 1);

      $("res-unlock").hidden = !justUnlocked;
      if (justUnlocked) $("res-unlock").textContent = "Level " + (lv + 1) + " unlocked: " + LEVEL_NAMES[lv] + "!";
      $("res-stars").innerHTML = starStr(res.stars);
      $("res-title").textContent = (res.stars === 3 ? "Superstar!" : res.stars === 2 ? "Great job!" : res.stars === 1 ? "Good start!" : "Keep practicing!");
      $("res-score").textContent = "Level " + lv + " · " + res.score + (res.detail ? " · " + res.detail : "") + (res.stars > prev && prev > 0 ? " · New best!" : "");
      const ul = $("res-learned"); ul.innerHTML = "";
      L.learned.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
      const ol = $("res-homework"); ol.innerHTML = "";
      L.homework.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ol.appendChild(li); });

      const next = $("next-level-btn");
      next.hidden = !canNext;
      next.textContent = "Level " + (lv + 1) + " ▶";
      $("retry-btn").classList.toggle("ghost", canNext);

      HA.show("result");
      if (justUnlocked || res.stars >= 2) HA.sfx.cheer(); else HA.sfx.buzzer();
      renderHome();
    };
    if (d.isQuiz) show(); else { HA.sfx.buzzer(); setTimeout(show, 1100); }
  };

  $("start-btn").addEventListener("click", startDrill);
  $("retry-btn").addEventListener("click", startDrill);
  $("next-level-btn").addEventListener("click", () => openLesson(current, level + 1));
  $("quit-btn").addEventListener("click", () => { HA.current = null; keepAwake(false); HA.show("home"); renderHome(); });
  $("sound-btn").addEventListener("click", HA.toggleSound);
  $("sound-btn").textContent = HA.saved.sound === false ? "🔇" : "🔊";
  document.querySelectorAll("[data-go]").forEach((b) =>
    b.addEventListener("click", () => { HA.current = null; HA.show(b.dataset.go); renderHome(); })
  );

  renderHome();
  HA.show("home");
})();
