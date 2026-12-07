# Reclock: my 66-day Life Reset

A personal web app to reset two things: **my clock** (sleep early, wake early) and **my direction** (stay present, take one next step each day).
No accounts and no server. All data lives in the phone's browser storage.

## Files
| File | What it is |
|---|---|
| `index.html` | App shell |
| `app.js` | All logic: onboarding, Today, Progress, Direction, Settings |
| `styles.css` | Look and feel |
| `manifest.webmanifest`, `sw.js`, `icon*` | Lets it install to the home screen and work offline |

## Commitments (edit them in Settings)
- 🌙 Sleep early: log your bedtime; it counts if you're within 15 min of the target
- 🌅 Wake up early: log your wake time (tap **Now** when you get up)
- 🚶 Exercise or walk 30 min
- 📵 No social media / phone under 1h
- 💧 No junk food + 2.5 L water
- 🧭 Present + next: write what you're focused on now, and one concrete next step

## Goals and tasks
- **Goals tab:** add as many goals as you like (e.g. "Get fit", "Learn SQL"). Each gets its own task list and a progress bar.
- **Add tasks** to a goal, with an optional due date. Tasks due today (or overdue) show up on **Today** under *Tasks for today*, where you tick them off.
- **💡 Suggest tasks:** gives 4 concrete task ideas matched to the goal's name (fitness, sleep, food, career, learning, money, mind, people, side projects, home). Tap ＋ to add one; tap again for more.
- The daily "Next" note on Today can be added as a task to any goal.
- Old "next steps" from earlier versions move into a **General** goal automatically.

## Run it on your Mac
```bash
python3 -m http.server 8766 --directory "$HOME/Documents/Life Reset"
```
Then open http://localhost:8766.

## Put it on your iPhone
iOS only installs a web app (with offline support) from an **https** address. Pick one:
1. **GitHub Pages (free and permanent).** Push this folder to a repo, turn on Pages, then open the URL in Safari → Share → **Add to Home Screen**.
2. **Netlify Drop.** Drag this folder onto app.netlify.com/drop, then open the URL in Safari → Add to Home Screen.
3. **Same Wi-Fi, quick test.** Run the server above with `--bind 0.0.0.0`, then open `http://<your-mac-ip>:8766` on the phone. It works but won't run offline.

## Backups
Data is stored per browser. Use **Settings → Export backup** every week or two. **Import backup** restores it, for example on a new phone.
