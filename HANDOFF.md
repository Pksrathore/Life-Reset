# Handoff: continue Reclock on the personal PC

Status as of 2 Dec 2026: the app is **built and tested** (phone-sized browser) but **not committed, pushed or deployed**.
Target repo: **https://github.com/Pksrathore/Albatross** (personal account `Pksrathore`).

---

## 1. What's in this folder

| File | Purpose |
|---|---|
| `index.html` | App shell + bottom tab bar |
| `app.js` | All logic: onboarding, Today, Progress, Direction, Settings, backup |
| `styles.css` | Dark "sunrise" theme, mobile-first |
| `manifest.webmanifest` | Lets iPhone/Android install it to the home screen |
| `sw.js` | Service worker: works offline after first open |
| `icon.svg`, `icon-180.png`, `icon-512.png` | App icons |
| `README.md` | Feature summary and phone-install options |
| `.gitignore` | Ignores `.DS_Store` and `.claude/` |
| `HANDOFF.md` | This file |

No build step, no dependencies. Plain HTML/CSS/JS.

## 2. What the app does (for context)

- **Goal:** a 66-day reset of my **clock** (sleep early, wake early) and my **direction** (stay present, one next step daily).
- **Default commitments** (editable in Settings):
  🌙 Sleep early (bedtime target 22:30) · 🌅 Wake up early (06:00) · 🚶 Exercise/walk 30 min ·
  📵 No social / phone < 1h · 💧 No junk + 2.5 L water · 🧭 "Present + next" daily note
- Sleep/wake are logged as times; they count as kept within **15 min** of target. A bedtime after midnight counts as late.
- **Tabs:** Today (check-ins, ring, tasks due today, past-day editing) · Goals (goals → tasks with due dates, 💡 task suggestions) · Progress (streak, % kept, weekly bars, bed/wake trend line, 66-day map) · Direction (north star, why, next-steps list, daily log) · Settings (edit commitments, export/import backup, new round, erase).
- **Added 20 Dec 2026:** Gym + Meals tabs, Today's plan timeline, trigger tasks, calendar reminders (`reminders.ics`) and in-app alerts; schedule data in `schedule.js`. Tabs are now Today · Gym · Meals · Goals · More (Progress, Direction, Settings). Cache `reclock-v3`.
- **Added 7 Dec 2026:** Goals tab. Service worker cache bumped to `reclock-v2`.
- **Data:** stored only in the browser's `localStorage` under key `reclock.v1`. Nothing is sent anywhere.

---

## 3. Steps on the personal PC

### 3a. Copy the files
Copy `Life Reset.zip` (or the whole `Life Reset` folder) to the personal PC and unzip it. The zip contains no `.git` folder; you start a fresh repo below.

### 3b. Check it runs locally
```bash
cd "Life Reset"
python3 -m http.server 8766
```
Open http://localhost:8766. Onboarding should appear. Stop the server with Ctrl+C.

### 3c. Make sure GitHub is logged in as Pksrathore
```bash
gh auth status
```
If it isn't:
```bash
gh auth login --hostname github.com --git-protocol https --web
```

### 3d. Make sure the repo exists
If `https://github.com/Pksrathore/Albatross` doesn't exist yet:
```bash
gh repo create Pksrathore/Albatross --public
```
Note: GitHub Pages on a **free** account needs the repo to be **public**. A private repo needs GitHub Pro, or deploy to Netlify instead (step 3g).

### 3e. Commit and push
```bash
git init -b main
git config user.name "Pksrathore"
git config user.email "<your personal email or the GitHub noreply email>"
git add -A
git commit -m "Add Reclock: personal 66-day life reset web app"
git remote add origin https://github.com/Pksrathore/Albatross.git
git push -u origin main
```
If Albatross already has commits (for example a README), pull first:
`git pull origin main --allow-unrelated-histories`, then push.

> If Albatross is meant to hold other projects too, put the app in a subfolder (for example `life-reset/`). The Pages URL then becomes `…/Albatross/life-reset/`. All paths in the app are relative, so it works from a subfolder unchanged.

### 3f. Turn on GitHub Pages
```bash
gh api -X POST repos/Pksrathore/Albatross/pages -f "source[branch]=main" -f "source[path]=/"
```
Or use the web UI: repo → Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
After 1–2 minutes the app is live at:
**https://pksrathore.github.io/Albatross/**
Check the build status with `gh api repos/Pksrathore/Albatross/pages`.

### 3g. Alternative: Netlify (works even if the repo stays private)
Drag the `Life Reset` folder onto https://app.netlify.com/drop. You get an https URL straight away.

### 3h. Install on the iPhone
1. Open the Pages (or Netlify) URL in **Safari**.
2. Tap Share → **Add to Home Screen** → Add.
3. Open it from the home screen. It runs full-screen and works offline.
4. Complete onboarding: name, bedtime/wake targets, start date, north star.

---

## 4. Things to remember

- **Backups:** data lives only in that phone's Safari storage. Use Settings → **Export backup** every week or two. Clearing Safari website data erases it.
- **Updating the app later:** edit files, commit, push. Pages redeploys and the phone picks up changes the next time the app opens online (the service worker fetches the network first). If an update doesn't show, bump `CACHE` in `sw.js` (`reclock-v1` → `reclock-v2`).
- **Public URL:** a Pages site is public, so anyone with the link can open the app. Your check-ins still stay only on your phone.

## 5. Ideas for later (not built yet)
- Daily reminder notifications (iOS supports web push for home-screen apps from iOS 16.4; this needs a push service).
- Weekly review screen (every Sunday: what worked, what to change, next week's 3 steps).
- Optional sync across devices (for example a private GitHub Gist or a small backend).
- Per-commitment custom targets (for example a step count or a screen-time number) instead of tick-only.
