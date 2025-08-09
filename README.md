# Aether Shift — Premium PWA Arcade

A minimalist, high‑gloss arcade game that runs smoothly on mobile and desktop. Works offline, installable as an app (PWA), no ads, no trackers.

## Game Rules
1. **Move** with WASD/Arrow keys (desktop) or drag on the canvas (mobile joystick).
2. **Collect _Shards_** for points. Chain pickups to increase **Combo**.
3. **Avoid _Sentries_** (red orbs). Colliding reduces combo and time.
4. **Aether Shift**: slows time for 3s. Cooldown: 10s.
5. **Timer** starts at 60s. Shards +1.5s, hits −3s. Max time 120s.
6. **Best Score** persists locally on your device.

## Install & Run (Web)
- Unzip and host the folder (e.g., `python -m http.server 8000`), then open `http://localhost:8000`.
- Click **Install** to add to your home screen / desktop.
- Fully offline after first load.

## One‑Click Publish (Free)
- Create a GitHub repo and push the folder.
- Enable **GitHub Pages** (root). Your PWA is live.
- Or drag‑drop the folder into **Netlify** or **Vercel** dashboard.

## Make an Android APK (PWA → APK)
> Produces a Play‑Store‑ready APK/AAB wrapping your PWA.

### Option A — Bubblewrap (Trusted Web Activity)
1. Install Node LTS. `npm i -g @bubblewrap/cli`
2. Run: `bubblewrap init --manifest=https://YOUR_DOMAIN/manifest.webmanifest`
3. Answer prompts, then `bubblewrap build` → generates **.apk** / **.aab**.
4. Sign & upload to Play Console.

### Option B — Capacitor (Local, no hosted site needed)
1. `npm init -y && npm i @capacitor/core @capacitor/cli`
2. `npx cap init "Aether Shift" com.yourname.aether`
3. Copy this folder into your project `www/`.
4. `npx cap add android`
5. `npx cap copy android && npx cap open android`
6. Build from Android Studio (Release APK).

> Tip: set `android:usesCleartextTraffic="true"` only if serving over HTTP during dev.

## Performance Notes
- Canvas fixed internal size for consistent feel.
- Particle system & spawn rates scale with time.
- WebAudio tones (no asset downloads).
- Service Worker caches everything for instant loads.

## Brand Credit
Footer shows: **by nirnay joshi** as requested.
