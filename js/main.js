/* Menus, lessons, results and progress. */
(function () {
  "use strict";
  const $ = HA.$;
  const RANKS = [
    { name: "Rookie", at: 0 }, { name: "Starter", at: 4 }, { name: "Captain", at: 8 },
    { name: "All-Star", at: 12 }, { name: "MVP", at: 16 },
  ];
  const TIPS = [
    "Practice your weaker hand every day. Brush your teeth with it too!",
    "Great players talk on defense. Shout 'Ball!' when you guard the ball.",
    "After you pass, don't stand still. Cut to the basket or move to open space.",
    "Land on two feet after a jump stop, then you get to choose a pivot foot.",
    "Make 10 free throws in a row before you leave practice. Same routine every time.",
    "Box out on every shot: find your player, back into them, then go get the ball.",
    "Sprint back on defense as soon as the other team gets the ball.",
    "Shoot close to the hoop first. Move back only when your form looks good.",
  ];
  let current = null;

  function renderHome() {
    const total = HA.totalStars();
    $("star-total").textContent = total;
    let r = 0;
    RANKS.forEach((rk, i) => { if (total >= rk.at) r = i; });
    $("rank-name").textContent = RANKS[r].name;
    const nxt = RANKS[r + 1];
    if (nxt) {
      $("rank-next").textContent = (nxt.at - total) + " stars to " + nxt.name;
      $("rank-fill").style.width = Math.round(((total - RANKS[r].at) / (nxt.at - RANKS[r].at)) * 100) + "%";
    } else {
      $("rank-next").textContent = "Top rank. Keep training!";
      $("rank-fill").style.width = "100%";
    }
    const grid = $("drill-grid");
    grid.innerHTML = "";
    HA.drills.forEach((d) => {
      const st = HA.saved.stars[d.id] || 0;
      const b = document.createElement("button");
      b.className = "drill-card"; b.type = "button";
      b.innerHTML =
        '<span class="d-icon" aria-hidden="true">' + d.icon + "</span>" +
        '<span class="d-name">' + d.name + "</span>" +
        '<span class="d-skill">' + d.skill + "</span>" +
        '<span class="d-stars" aria-label="' + st + ' of 3 stars">' + starStr(st) + "</span>";
      b.addEventListener("click", () => openLesson(d));
      grid.appendChild(b);
    });
    $("tip-of-day").innerHTML = "<b>Coach's tip:</b> " + TIPS[new Date().getDate() % TIPS.length];
  }

  function starStr(n) {
    let s = "";
    for (let i = 0; i < 3; i++) s += i < n ? "★" : '<span class="off">★</span>';
    return s;
  }

  function openLesson(d) {
    HA.unlockAudio();
    current = d;
    if (d.isQuiz) { d.startQuiz(); return; }
    $("lesson-title").textContent = d.name;
    $("lesson-icon").textContent = d.icon;
    const ul = $("lesson-cues");
    ul.innerHTML = "";
    d.cues.forEach((c) => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="cue-key">' + c.k + "</span><div><b></b><span></span></div>";
      li.querySelector("b").textContent = c.b;
      li.querySelector("div span").textContent = c.s;
      ul.appendChild(li);
    });
    $("lesson-example").textContent = d.example;
    $("lesson-howto").textContent = d.howto;
    HA.show("lesson");
  }

  function startDrill(d) {
    current = d;
    $("hud-drill").textContent = d.name;
    HA.hideToast();
    HA.pops = [];
    HA.current = d;
    HA.show("play");
    d.start();
    HA.paused = false;
    requestAnimationFrame(HA.fitCanvas);
  }

  HA.finish = (res) => {
    const d = current;
    HA.paused = true;
    const show = () => {
      HA.current = null;
      const prev = HA.saved.stars[d.id] || 0;
      if (res.stars > prev) { HA.saved.stars[d.id] = res.stars; HA.save(); }
      $("res-stars").innerHTML = starStr(res.stars);
      $("res-title").textContent = res.stars === 3 ? "Superstar!" : res.stars === 2 ? "Great job!" : res.stars === 1 ? "Good start!" : "Keep practicing!";
      $("res-score").textContent = res.score + (res.detail ? " · " + res.detail : "") + (res.stars > prev && prev > 0 ? " · New best!" : "");
      const ul = $("res-learned"); ul.innerHTML = "";
      d.learned.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
      const ol = $("res-homework"); ol.innerHTML = "";
      d.homework.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ol.appendChild(li); });
      HA.show("result");
      if (res.stars >= 2) HA.sfx.cheer(); else HA.sfx.buzzer();
      renderHome();
    };
    if (d.isQuiz) show(); else { HA.sfx.buzzer(); setTimeout(show, 1100); }
  };

  $("start-btn").addEventListener("click", () => startDrill(current));
  $("retry-btn").addEventListener("click", () => (current.isQuiz ? current.startQuiz() : startDrill(current)));
  $("quit-btn").addEventListener("click", () => { HA.current = null; HA.show("home"); renderHome(); });
  $("sound-btn").addEventListener("click", HA.toggleSound);
  $("sound-btn").textContent = HA.saved.sound === false ? "🔇" : "🔊";
  document.querySelectorAll("[data-go]").forEach((b) =>
    b.addEventListener("click", () => { HA.current = null; HA.show(b.dataset.go); renderHome(); })
  );

  renderHome();
  HA.show("home");
})();
