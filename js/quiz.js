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

  // Level 2: team plays and advanced rules
  const POOL2 = [
    { q: "A teammate stands still to block your defender, and you dribble right past them. What is that called?",
      a: ["A screen (or pick)", "A travel", "A charge", "A box out"], c: 0,
      e: "A screen, also called a pick. Your teammate is like a wall your defender bumps into. Dribble close to the screen, shoulder to hip, so your defender can't sneak through." },
    { q: "In a pick and roll, what does the screener do after you use the screen?",
      a: ["Rolls toward the basket for a pass", "Runs back on defense", "Stands still", "Sits down"], c: 0,
      e: "Rolls to the basket! Now the defense must choose: stop you or stop the roller. Whoever they leave open gets the ball." },
    { q: "You pass to a teammate, then cut hard to the basket and they pass it right back. What's that play?",
      a: ["Give and go", "Double dribble", "Fast break", "Jump ball"], c: 0,
      e: "Give and go! You 'give' the pass, then 'go' to the basket. Defenders often relax after you pass, and that's your moment." },
    { q: "Your defender is overplaying you, standing right in the passing lane. What's a smart cut?",
      a: ["A backdoor cut behind them to the basket", "Stand still and wait", "Run out of bounds", "Ask for a timeout"], c: 0,
      e: "Backdoor cut! If they guard the front door, go out the back. Fake out toward the ball, then sprint behind them to the hoop." },
    { q: "You're on defense, far from the ball, and someone drives to the hoop. What should you do?",
      a: ["Help: slide into the paint to stop the drive", "Stay glued to your player far away", "Watch and hope", "Run to the other end"], c: 0,
      e: "Help defense! Like a neighborhood watch: if a house on your street needs help, you go. Then recover to your own player." },
    { q: "As a help defender, what should you be able to see?",
      a: ["Both the ball AND your player", "Only the ball", "Only your player", "The scoreboard"], c: 0,
      e: "Both! Coaches call it 'ball-you-man'. Point one hand at the ball and one at your player, like two flashlights." },
    { q: "Your team crosses half court, then you dribble back over the half-court line. What's the call?",
      a: ["Backcourt violation", "Traveling", "Nothing", "Three seconds"], c: 0,
      e: "Backcourt violation (over and back). Once your team gets the ball across half court, the back half is lava!" },
    { q: "You score a basket while being fouled. What happens?",
      a: ["The basket counts AND you get 1 free throw", "No basket, 2 free throws", "The basket doesn't count", "Jump ball"], c: 0,
      e: "An 'and-one'! The basket counts, plus one bonus free throw. That's why we finish strong through contact." },
    { q: "A defender sets their feet in your path BEFORE you get there, and you run into them. Usually that's...",
      a: ["An offensive foul (charge) on you", "A foul on the defender", "A travel", "A clean play"], c: 0,
      e: "A charge, an offensive foul. If they were set first, it's your fault. Watch for planted defenders and pull up or pass." },
    { q: "When you inbound the ball from out of bounds, how long do you have to pass it in?",
      a: ["5 seconds", "10 seconds", "1 second", "As long as you want"], c: 0,
      e: "5 seconds! Count it the way the ref does: 1, 2, 3, 4, 5. Have a plan before you get the ball." },
    { q: "It's a 2-on-1 fast break. You have the ball and the one defender runs at you. Best play?",
      a: ["Pass to your open teammate", "Shoot over the defender", "Stop and wait", "Dribble back out"], c: 0,
      e: "Pass! The defender left your teammate wide open. Make the defender commit to you, then pass for an easy layup." },
    { q: "Running at a shooter to defend (a close-out), how should you finish?",
      a: ["Short, choppy steps with a hand up", "Jump and fly past them", "Stop far away", "Turn your back"], c: 0,
      e: "Choppy steps, hand high. Sprint, then shrink your steps like a car braking, so the shooter can't just drive past you." },
    { q: "What's a jab step for?",
      a: ["A quick fake step to see how the defender reacts", "To travel legally", "To stretch", "To call timeout"], c: 0,
      e: "Testing the defender! Jab forward: if they back up, shoot. If they lunge, drive past. Your pivot foot stays down." },
    { q: "What is the 'weak side' of the court?",
      a: ["The side away from the ball", "The side with weaker players", "The bench", "The free-throw line"], c: 0,
      e: "The side away from the ball. Weak-side defenders are the helpers, and weak-side attackers should cut to get open." },
    { q: "Why do good teams 'space the floor'?",
      a: ["So one defender can't guard two players at once", "To rest", "Because it's a rule", "To be closer to the bench"], c: 0,
      e: "If you stand close together, one defender can guard two of you. Spread out, about 4 big steps apart, and the defense is stretched thin." },
    { q: "You get a rebound on defense. What's usually the first thing to do?",
      a: ["Look up the court for an outlet pass", "Dribble with your head down", "Hold it and wait", "Shoot it right away"], c: 0,
      e: "Look up and outlet! A quick pass to a guard starts a fast break before the other team gets back." },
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
    cues: [
      { k: "📏", b: "Rules", s: "Traveling, double dribble, 3 seconds, fouls and free throws." },
      { k: "🧠", b: "Smart play", s: "Triple threat, moving without the ball, pivoting and boxing out." },
      { k: "✅", b: "Learn from every answer", s: "Right or wrong, read Coach's explanation. That's where the learning is." },
    ],
    example: "Knowing the rules is like knowing the rules of the road before you ride a bike in the street. You'll play faster and safer when you don't have to stop and think.",
    howto: "8 multiple-choice questions. Tap an answer, read the explanation, then go to the next question.",
    levels: [
      {},
      {
        levelIntro: "Advanced basketball IQ: team plays, help defense and trickier rules.",
        cues: [
          { k: "🤝", b: "Team plays", s: "Screens, pick and roll, give and go, backdoor cuts." },
          { k: "🛡", b: "Team defense", s: "Help defense, ball-you-man, close-outs, charges." },
          { k: "📏", b: "Trickier rules", s: "Backcourt, and-ones, the 5-second inbound." },
        ],
        example: "Level 1 taught you how to play. Level 2 is like learning chess openings: knowing plays that work again and again, as a team.",
        learned: ["Screens, pick and roll, give and go", "Backdoor cuts and spacing", "Help defense and close-outs", "Backcourt, and-one and inbound rules"],
        homework: [
          "Watch a game and count pick and rolls. Who got open: the dribbler or the roller?",
          "Give and go with a friend: pass, cut hard to the basket, get it back, and lay it up. 10 times.",
          "Ball-you-man: at practice, point one hand at the ball and one at your player whenever you're on help defense.",
        ],
      },
    ],
    startQuiz(level) {
      S.items = HA.shuffle(level === 2 ? POOL2 : POOL).slice(0, QUIZ_LEN);
      S.i = 0; S.right = 0;
      HA.show("quiz");
      render();
    },
  });
})();
