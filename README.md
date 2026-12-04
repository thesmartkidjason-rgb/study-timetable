# Study Timetable — HKU / CUHK / UST

An interactive, adjustable weekly study timetable with satisfying 3D click buttons and built-in click sounds, designed for **iPhone, iPad, and desktop** via **GitHub Pages**.

## Features
- **Pre-loaded with your weekly schedule** (Sunday–Saturday themes, subjects, and break-time notes).
- **Satisfying Click Finish Buttons**: Tactile 3D push buttons with synthesized Web Audio API click sounds (**Mechanical Click**, **Bubble Pop**, **Crisp Bell**, **Soft Tactile**) — works 100% offline with no audio file lag!
- **Fully Adjustable**:
  - Edit your goal banner, Name, Year, day themes (`數學日`, `英文日`, `BAFS & Econ 日`, `Physics 日`), and notes directly.
  - Add, edit, recolor, reorder, move between days, or delete any task.
  - Adjust grid row count (4–16 rows) or toggle Compact Rows.
- **Random Break-Time Picker (`🎲 Random Pick`)** for your `休息時可做，可因應心情隨機切換 :)` notes!
- **iPhone & iPad Friendly PWA**:
  - Automatic **Day Focus View** on iPhone and full **7-Day Week Grid** on iPad/desktop (switchable anytime).
  - Works offline and installs to your Home Screen like a native app.
  - Export/Import backup JSON in **Settings** to transfer your custom timetable between iPhone and iPad.

---

## How to Publish on GitHub Pages (2 Minutes)

### Option A: Upload directly on GitHub.com (No terminal needed)
1. Go to [github.com/new](https://github.com/new) and create a new **Public** repository (for example, `study-timetable`).
2. On the new repository page, click **uploading an existing file**.
3. Drag and drop all files from this folder (`index.html`, `styles.css`, `sound.js`, `app.js`, `manifest.json`, `sw.js`, `.nojekyll`, `README.md`, and the `icons/` folder) into GitHub, then click **Commit changes**.
4. Open **Settings → Pages** in your repository.
5. Under **Build and deployment → Branch**, select **`main`** and **`/ (root)`**, then click **Save**.
6. Wait ~1 minute and open your live link:
   `https://<your-github-username>.github.io/study-timetable/`

### Option B: Push from Terminal
```bash
git remote add origin https://github.com/<your-github-username>/study-timetable.git
git branch -M main
git push -u origin main
```
Then enable **Settings → Pages → Branch: `main` / `(root)`**.

---

## How to Use on iPhone & iPad
1. Open your GitHub Pages URL in **Safari** on your iPhone or iPad.
2. Tap the **Share** button (square with an arrow pointing up).
3. Tap **Add to Home Screen** → **Add**.
4. Launch **Study Timetable** from your Home Screen!
   > **Tip:** Make sure your iPhone's physical Silent/Ring switch is **not muted** so you can hear the click sounds.
