# Vrindavan Dash

A portrait and landscape 2.5D endless runner built with local Three.js modules and browser JavaScript. No build step, API keys, external fonts or runtime CDNs are required.

## Play locally

Serve `dist/` through an HTTP static server, for example:

```sh
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080. Opening `index.html` as a local file will not load ES modules correctly.

## Controls

- Phone/tablet: swipe left/right to dodge, up to jump, down to slide.
- Computer: arrow keys or WASD; Space jumps. Mouse drags also work.
- P or Escape pauses/resumes; 1/2/3 activates the corresponding purchased bag power.
- F or Settings → Screen fit toggles fullscreen where supported.
- Switching tabs or losing window focus pauses the run.

## Features

Three environments, endless and mission runs, a danav stealing the mala introduction, six coin-unlockable characters, garage purchases, shield/magnet/glide pickups, visible power timers, original synthesized music and effects, achievements and local saves. Directional on-screen buttons have been removed; consumable bag buttons remain.

## Performance

Local assets, compressed WebP material atlas, capped device pixel ratio, adaptive quality, bounded obstacle pools and hidden-tab render suspension. Menus, HUD, camera and scrolling dialogs adapt to portrait, landscape, tablet and desktop dimensions. The WebP atlas is 502,272 bytes versus the original 3,285,536-byte PNG (85% smaller); this measures asset bytes, not a guaranteed device load time.

## Verification

```sh
npm test
npm run check
```

Tests cover input gestures, camera projection, character geometry, run rules, inventory purchases, wallet settlement, progression and audio scheduling. Real-device/browser visual QA and Android wrapper testing are still required before a commercial launch. No universal FPS or loading-time guarantee is claimed.

## Deployment

Publish the contents of `dist/` with any HTTPS static host. Preserve ES module MIME types and relative asset paths. Serve HTML with revalidation; use versioned filenames before applying immutable asset caching. No backend is required.

A WebView wrapper must enable JavaScript, WebGL, DOM storage, user-gesture audio and proper lifecycle pause/resume. Fullscreen availability depends on its host. Android packaging and Play Store submission are separate from this web source release.

## Save and security boundaries

Wallet, character ownership, achievements and settings are stored on this browser/device. This is not a server-authoritative economy: it does not offer cross-device synchronization, tamper-proof purchases, real-money transactions or competitive anti-cheat. Never place service tokens in client files.

## Assets

The renderer combines a 3D track and perspective camera with 2D character poses, illustrated scenery, obstacles, pickups and interface sprites. The WebP atlases in `dist/assets` contain generated artwork. Classic Krishna also has a GLB fallback. Three.js and its loaders retain their upstream license under `dist/vendor/`.

## Responsive display update

Fullscreen is in **Settings → Screen fit** (or F on a keyboard), with capability detection and an honest fallback when the browser/WebView controls fullscreen. There is no floating bottom fullscreen button. The playfield follows viewport resize, orientation, safe areas and browser-bar changes. UI scales up on large screens; highly unusual aspect ratios use a centered, undistorted playfield with themed margins. GPU rendering has a pixel/dimension budget independent of CSS screen size, including 4K/8K displays. Automated viewport tests cover 280px phones, tablets, desktop, ultrawide and extreme ratios; they do not replace real hardware testing.

## Browser captures

[Menu](docs/Art-Menu.png) · [Vrindavan Gali](docs/Art-Game.png) · [Yamuna Ghat](docs/Art-festival.png) · [Kadamba Forest](docs/Art-radha.png)

Captured from the WebGL game in Chromium at 390 × 844 with a controlled frame clock. The last two screenshots use forced stage distances, outfits and object placement to inspect the artwork. They do not demonstrate gameplay progression or device performance.
