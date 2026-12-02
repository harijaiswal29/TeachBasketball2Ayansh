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
- **On a phone:** open **https://harijaiswal29.github.io/TeachBasketball2Ayansh/** once GitHub Pages is turned on (see below). Then add it to the home screen so it opens full-screen like an app:
  - iPhone/iPad (Safari): Share button → **Add to Home Screen**
  - Android (Chrome): ⋮ menu → **Add to Home screen** (or **Install app**)

### Turning on GitHub Pages (one time)

1. Open https://github.com/harijaiswal29/TeachBasketball2Ayansh/settings/pages
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Under **Branch**, pick `claude/relaxed-clarke-jub5v7` and `/ (root)`, then **Save**.
4. Wait 1–2 minutes. The page shows "Your site is live at …".

Every push to that branch updates the site automatically.

Keyboard controls are shown under each drill on laptops.

## Files

- `index.html`: the screens (home, lesson, play, results, quiz)
- `css/style.css`: styles
- `js/core.js`: game loop, canvas, input, sound, saving, drawing helpers
- `js/drill-*.js`: one file per drill
- `js/quiz.js`: quiz questions
- `js/main.js`: menus, lessons, results and ranks
