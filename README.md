# Ayansh's Hoop Academy

A basketball training game for phones and laptops. Each drill is a mini-game that teaches a real basketball skill. After every drill, the game suggests a short practice to try on a real court.

## Drills and levels

Every drill has three levels: **Rookie**, **Pro** and **All-Star**. Each level teaches a new real-court skill. Earn at least 1 star on a level to unlock the next one.

| Drill | Level 1 · Rookie | Level 2 · Pro | Level 3 · All-Star |
|---|---|---|---|
| Shooting Form | B.E.E.F. form and a 45°–60° arc (drag back and release) | A defender closes out: quick release and shooting over the hand, 6-second shot clock | Clutch time: game mix with more threes, 4-second clock, fewer aim dots |
| Dribble Master | Crossover away from a reach-in, arm bar, eyes up (call Coach's fingers) | Traps: two defenders, so use a retreat dribble | Double crossovers, faster reach-ins, quicker eyes-up calls |
| Layup Steps | Right side R-L-UP, left side L-R-UP | Power layup on middle drives: jump stop, two hands | Game speed: all layups mixed, side not announced, no hints |
| Lockdown Defense | Stance, slides, watch the belly button, hand up on shots | Poke steals only when the ball is loose (otherwise it's a reach-in foul) | Change-of-direction drives, faster attacker, no helper marker |
| Smart Passing | Find the open teammate; chest, bounce or overhead pass | Pass fake when the defender reads your eyes | The defense rotates: re-check before you throw, 3-second decisions |
| Coach's Quiz | Rules: travel, double dribble, 3 seconds, triple threat, pivoting | Advanced IQ: pick and roll, give and go, backdoor cuts, help defense, and-ones | — |

Stars raise your rank: Rookie → Starter → Captain → All-Star → MVP → Hall of Famer. Progress is saved in the browser.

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
