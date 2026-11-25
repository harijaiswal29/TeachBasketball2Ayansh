# Ayansh's Hoop Academy

A basketball training game for phones and laptops. Each drill is a mini-game that teaches a real basketball skill. After every drill, the game suggests a short practice to try on a real court.

## Drills

| Drill | What it teaches | How to play |
|---|---|---|
| Shooting Form | B.E.E.F. (Balance, Eyes, Elbow, Follow-through), a 45°–60° arc, power from the legs | Drag back and let go, like a slingshot |
| Dribble Master | Crossover away from the defender, arm bar, dribbling low, eyes up | Left/Right hand buttons, then tap the number of fingers Coach shows |
| Layup Steps | Right side: Right foot, Left foot, Right hand UP. Left side is the mirror. Using the backboard. | Tap the feet and the shooting hand in the right order |
| Lockdown Defense | Stance, sliding without crossing your feet, watching the hips to beat fakes, contesting shots | Drag left/right to stay in front, tap Hand UP on shots |
| Smart Passing | Finding the open teammate; chest, bounce and overhead passes | Tap the open teammate, then pick the pass that beats the defender |
| Coach's Quiz | Rules (travel, double dribble, 3 seconds), triple threat, pivoting, boxing out | Multiple choice, with a simple explanation for every answer |

Each drill gives 0–3 stars. Your total stars raise your rank: Rookie → Starter → Captain → All-Star → MVP. Progress is saved in the browser.

## Play it

There's no build step. It's plain HTML, CSS and JavaScript.

- **On a laptop:** open `index.html` in a browser.
- **On a phone:** host it with GitHub Pages (repo **Settings → Pages → Deploy from a branch**, pick the branch and `/ (root)`), then open the link on the phone. Use "Add to Home Screen" to make it feel like an app.

Keyboard controls are shown under each drill on laptops.

## Files

- `index.html`: the screens (home, lesson, play, results, quiz)
- `css/style.css`: styles
- `js/core.js`: game loop, canvas, input, sound, saving, drawing helpers
- `js/drill-*.js`: one file per drill
- `js/quiz.js`: quiz questions
- `js/main.js`: menus, lessons, results and ranks
