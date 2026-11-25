/* Coach's Quiz: rules and smart-play questions, each answer explained with a simple example. */
(function () {
  "use strict";
  const POOL = [
    { q: "You catch the ball, then take three steps without dribbling. What's the call?",
      a: ["Traveling", "Double dribble", "Foul", "Nothing, that's fine"], c: 0,
      e: "Traveling! Without dribbling you can only pivot on one foot. Think of your pivot foot as glued to the floor like a compass point." },
    { q: "You dribble, stop and hold the ball with both hands, then start dribbling again. What's the call?",
      a: ["Traveling", "Double dribble", "Jump ball", "Good move"], c: 1,
      e: "Double dribble! Once you pick up your dribble, you must pass or shoot. Like a bus: once you get off, you can't get back on." },
    { q: "What is the 'triple threat' position?",
      a: ["Holding the ball ready to shoot, pass OR dribble", "Scoring three 3-pointers", "Three defenders on you", "Jumping three times"], c: 0,
      e: "Triple threat: ball on your hip, knees bent, eyes on the hoop. From here you can shoot, pass or drive, so the defender can't guess." },
    { q: "Your teammate has the ball. What should you do instead of standing still?",
      a: ["Move to get open and show a target hand", "Wait for the ball to come", "Ask the ref for the ball", "Stand next to your teammate"], c: 0,
      e: "Move! Cut to the basket or step into open space and show a target hand. A standing player is easy to guard, like a parked car." },
    { q: "How long can an attacking player stay inside the paint (the lane)?",
      a: ["3 seconds", "10 seconds", "As long as they want", "1 minute"], c: 0,
      e: "3 seconds! Then step out and come back in. Count '1 Mississippi, 2 Mississippi...' in your head." },
    { q: "On a right-side layup, which foot do you jump off?",
      a: ["Left foot", "Right foot", "Both feet", "It doesn't matter"], c: 0,
      e: "Left foot! Right side: right step, left step, jump off the left and shoot with your right hand. The opposite knee goes up." },
    { q: "Where should your eyes be when you shoot?",
      a: ["On the rim", "On the ball", "On the defender", "On the scoreboard"], c: 0,
      e: "On the rim! Just like throwing a paper ball into a bin, you look at the bin, not your hand." },
    { q: "A defender has their hands up high. Which pass is safest?",
      a: ["Bounce pass", "Lob pass over the top", "Overhead pass", "Chest pass at their face"], c: 0,
      e: "Bounce pass! Hands high leaves space low. Bounce it about 2/3 of the way to your teammate." },
    { q: "When you're playing defense, what should you watch to avoid fakes?",
      a: ["The belly button (hips)", "The ball", "Their eyes", "Their shoes"], c: 0,
      e: "The belly button! The ball and head can fake, but a player can only go where their hips go." },
    { q: "Your shot misses. What should you and your teammates do?",
      a: ["Box out and go for the rebound", "Walk back sadly", "Complain to the ref", "Wait to see where it lands"], c: 0,
      e: "Box out! Put your back into your opponent, keep them behind you, then grab the ball. Like guarding your spot in a line." },
    { q: "Which hand should you dribble with when a defender is on your LEFT side?",
      a: ["Right hand", "Left hand", "Both hands", "No hands"], c: 0,
      e: "Right hand! Keep the ball on the side away from the defender and use your body and free arm as a shield." },
    { q: "What does 'Elbow in' mean when you shoot?",
      a: ["Your shooting elbow stays under the ball, pointing at the rim", "Touch your elbow to your knee", "Use your elbow to push the defender", "Bend your elbow as far as possible"], c: 0,
      e: "Elbow under the ball, pointing at the rim, so the ball flies straight. If the elbow sticks out like a chicken wing, the ball goes sideways." },
    { q: "You get fouled while shooting and the shot misses. What happens?",
      a: ["You get free throws", "The other team gets the ball", "Jump ball", "Nothing"], c: 0,
      e: "Free throws! Usually 2 shots (3 if you were shooting a three). That's why a good free-throw routine matters." },
    { q: "What's a good free-throw routine?",
      a: ["The same steps every time: bounces, breath, shoot", "Shoot as fast as possible", "Change it every time", "Close your eyes"], c: 0,
      e: "The same routine every time, like brushing your teeth. For example: 3 bounces, deep breath, eyes on rim, shoot and hold your follow-through." },
    { q: "When you stop moving with the ball, you get to pick a pivot foot. What can you do with it?",
      a: ["Spin around on it while the other foot steps", "Lift it and hop", "Drag it across the floor", "Nothing, stand still"], c: 0,
      e: "Pivot! Keep the ball of that foot on the floor and spin like a door on its hinge. The other foot can step anywhere." },
    { q: "Why do coaches tell you to practice with your weaker hand?",
      a: ["So defenders can't force you to one side", "Because it's a rule", "To rest your strong hand", "It doesn't matter"], c: 0,
      e: "If you can only go right, a defender just blocks the right side. Using both hands makes you twice as hard to guard." },
  ];

  const QUIZ_LEN = 8;
  const S = {};
  const $ = HA.$;

  function render() {
    const item = S.items[S.i];
    $("quiz-progress").textContent = "Question " + (S.i + 1) + " of " + QUIZ_LEN + " · " + S.right + " right";
    $("quiz-q").textContent = item.q;
    const opts = $("quiz-opts");
    opts.innerHTML = "";
    const order = HA.shuffle(item.a.map((t, idx) => ({ t, idx })));
    order.forEach((o) => {
      const b = document.createElement("button");
      b.className = "quiz-opt"; b.type = "button"; b.textContent = o.t;
      b.addEventListener("click", () => answer(o.idx, b, opts));
      opts.appendChild(b);
    });
    $("quiz-explain").hidden = true;
    $("quiz-next").hidden = true;
    S.answered = false;
  }

  function answer(idx, btn, opts) {
    if (S.answered) return;
    S.answered = true;
    HA.unlockAudio();
    const item = S.items[S.i];
    const ok = idx === item.c;
    if (ok) { S.right++; HA.sfx.good(); } else HA.sfx.bad();
    [...opts.children].forEach((b) => {
      if (b.textContent === item.a[item.c]) b.classList.add("right");
    });
    if (!ok) btn.classList.add("wrong");
    const ex = $("quiz-explain");
    ex.textContent = (ok ? "Correct! " : "Not quite. ") + item.e;
    ex.hidden = false;
    $("quiz-next").hidden = false;
    $("quiz-next").textContent = S.i + 1 >= QUIZ_LEN ? "See results" : "Next question";
    $("quiz-next").focus();
  }

  function next() {
    S.i++;
    if (S.i >= QUIZ_LEN) {
      const stars = S.right >= 8 ? 3 : S.right >= 6 ? 2 : S.right >= 4 ? 1 : 0;
      HA.finish({ stars, score: S.right + " of " + QUIZ_LEN + " right", detail: "Basketball IQ makes you better even without the ball." });
      return;
    }
    render();
  }

  HA.$("quiz-next").addEventListener("click", next);

  HA.register({
    id: "quiz",
    isQuiz: true,
    name: "Coach's Quiz",
    skill: "Rules and smart play",
    icon: "🧠",
    learned: ["Traveling and double dribble rules", "Triple threat and pivoting", "Moving without the ball", "Smart choices on offense and defense"],
    homework: [
      "Watch 5 minutes of a real game. Count how many times players use a bounce pass.",
      "Practice triple threat: catch, hold the ball on your hip, then shoot, pass or drive. Do 10 of each.",
      "Pivot practice: hold the ball, pick a pivot foot and spin forward and backward 10 times without lifting it.",
    ],
    startQuiz() {
      S.items = HA.shuffle(POOL).slice(0, QUIZ_LEN);
      S.i = 0; S.right = 0;
      HA.show("quiz");
      render();
    },
  });
})();
