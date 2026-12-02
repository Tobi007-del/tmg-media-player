# TMG Media Player

> The browser's `controls` attribute, but actually good. A plug-based, reactive HTML5 media player.

[![License](https://img.shields.io/badge/license-TMG%20Fair--Code%20v1.0-blue.svg)](LICENSE.md)
[![NPM Version](https://img.shields.io/npm/v/tmg-media-player.svg)](https://www.npmjs.com/package/tmg-media-player)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/tmg-media-player)](https://bundlephobia.com/package/tmg-media-player)
[![GitHub](https://img.shields.io/badge/github-100000?style=for-the-badge&logo=github)](https://github.com/Tobi007-del/tmg-media-player)

[Live Demo](https://tmg-video-player.vercel.app) | [Showcase](https://tobi007-del.github.io/tmg-media-player) | [Report Bug](https://github.com/Tobi007-del/tmg-media-player/issues) | [Discussions](https://github.com/Tobi007-del/tmg-media-player/discussions)

<p align="center">
  <img src="assets/images/showcase/hero-player.png" alt="TMG Media Player running Big Buck Bunny HLS at 1080p" width="100%" />
</p>

---

## Table of Contents

- [TMG Media Player](#tmg-media-player)
  - [Table of Contents](#table-of-contents)
  - [The Pitch](#the-pitch)
  - [Getting Started](#getting-started)
  - [HTML Configuration](#html-configuration)
  - [JavaScript Configuration](#javascript-configuration)
  - [Theming](#theming)
  - [Lifecycle \& Events](#lifecycle--events)
  - [Browser Support](#browser-support)
  - [License \& Commercial Use](#license--commercial-use)
  - [Author](#author)
  - [Acknowledgments](#acknowledgments)
  - [Star History](#star-history)

---

## The Pitch

You already have this:

```html
<video controls src="movie.mp4"></video>
```

Add one script tag and change **3 characters**:

```html
<script src="https://cdn.jsdelivr.net/npm/tmg-media-player@latest" defer></script>

<video tmgcontrols src="movie.mp4"></video>
```

That's the whole install. No bundler. No `npm install`. No framework.

What you get out of the box:

- **Fullscreen, Theater, Picture-in-Picture, Miniplayer** (all modes, all wired)
- **Timeline scrubbing** with hover preview thumbnails
- **30+ Actions with keyboard shortcuts** that match YouTube conventions and more
- **Touch & wheel gestures** for volume, brightness, and scrubbing
- **Captions** with full WebVTT support: live font, size, color, opacity, and edge-style customization
- **Playlist management** with auto-next countdowns
- **HLS / DASH / YouTube / Vimeo** with source auto-detection, no extra config
- **Media Session API** for OS-level controls on mobile & desktop
- **Screen capture** to image, allowing save and share
- **AI & Voice commands** that are fully configurable per action along with an AI Copilot 
- **Settings persistence** via any storage using sia-reactor adapters
- **100% accessible** with full ARIA, keyboard-first, focus-managed interactions, and much more...

The browser's native `controls` are a blunt tool. TMG is the upgrade.

### Visual Tour

|         Multi-Tech Playlist (MP4, HLS, DASH, YouTube, Vimeo, Audio)          |                   Modular Settings & Reactive Ambience                    |
| :--------------------------------------------------------------------------: | :-----------------------------------------------------------------------: |
| ![Multi-Tech Playlist Drawer](assets/images/showcase/playlist-multitech.png) | ![Settings Panel and Ambience](assets/images/showcase/settings-panel.png) |

|                  Adaptive HLS / DASH Quality Selection                   |                     Clean Full Control Bar                      |
| :----------------------------------------------------------------------: | :-------------------------------------------------------------: |
| ![Adaptive HLS Quality Selector](assets/images/showcase/quality-hls.png) | ![Hero Player Controls](assets/images/showcase/hero-player.png) |

---

## Getting Started

### CDN (Zero Setup)

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <script src="https://cdn.jsdelivr.net/npm/tmg-media-player@latest" defer></script>
  </head>
  <body>
    <video tmgcontrols src="movie.mp4" poster="poster.jpg"></video>
  </body>
</html>
```

### npm

```bash
npm install tmg-media-player
```

```js
import "tmg-media-player";
```

The script self-initializes. Any `<video tmgcontrols>` or `<audio tmgcontrols>` on the page is picked up automatically.

---

## HTML Configuration

The fastest way to configure is directly on the element using `tmg--` attributes. The convention maps to a nested config object where double dashes (`--`) are path separators and single dashes (`-`) are word separators within a key.

```
tmg--settings--overlay--behavior--value="persistent"
     └── settings └── overlay └── behavior └── value
```

### Common Attributes

```html
<!-- Video title shown in the player UI and OS media controls -->
<video tmgcontrols
  tmg--media--settings--metadata--title="Justice League Teaser"
  tmg--media--settings--metadata--artist="Warner Bros."
  src="movie.mp4"
  poster="poster.jpg">

  <!-- Native <track> elements work exactly as-is -->
  <track default kind="subtitles" srclang="en" src="subtitles.vtt" label="English" />
  <track kind="chapters" srclang="en" src="chapters.vtt" />
</video>
```

```html
<!-- Timeline hover preview thumbnails, $ is replaced by the frame number -->
<video tmgcontrols
  tmg--settings--control-panel--timeline--previews--address="previews/frame$.jpg"
  tmg--settings--control-panel--timeline--previews--spf="10"
  src="movie.mp4">
</video>
```

```html
<!-- Overlay behavior: "auto" hides on play, "persistent" always shows -->
<video tmgcontrols
  tmg--settings--overlay--behavior--value="auto"
  src="movie.mp4">
</video>
```

```html
<!-- Rearrange or trim the control panel layout -->
<video tmgcontrols
  tmg--settings--control-panel--bottom[2]="playPause,volume,timeAndDuration,spacer,captions,settings,fullscreen"
  src="movie.mp4">
</video>
```

```html
<!-- Load an entire JSON config file or a JSON string -->
<video tmg="./player-config.json" src="movie.mp4"></video> 
<video tmg='{"settings":{"overlay":{"behavior":{"value":"persistent"}}}}' src="movie.mp4"></video>
```

```html
<!-- Debug mode -->
<video tmgcontrols tmg--dev-mode="true" src="movie.mp4"></video>
```

---

## JavaScript Configuration

For programmatic control, use `tmg.Player`. The API covers three operations: attach, configure, and detach.

```js
const player = new tmg.Player();

player.configure({
  settings: {
    controlPanel: {
      timeline: {
        previews: { address: "previews/frame$.jpg", spf: 10 }, // or { address: "preview/frame-sprite.jpg", cols: 5, rows: 5 }
        tooltip: true,
      },
    },
    overlay: { behavior: { value: "auto" } },
    errors: {
      2: "Network dropped. Check your connection.",
      4: "This format isn't supported by your browser.",
    },
  },
});

// Attach to any video or audio element
await player.attach(document.querySelector("video"));

// Detach and restore the element to its original state
player.detach();
```

`player.configure()` can be called multiple times before `attach()`. Configs are deep-merged, last write wins per key. The same shape accepted by `configure()` is also accepted as a JSON file via `tmg="config.json"` on the element.

---

### Playlists

Pass a `playlist` array in your config. Each entry is a media item with its own source, metadata, and tracks:

```js
const player = new tmg.Player();

player.configure({
  playlist: [
    {
      src: "episode-1.mp4",
      media: {
        intent: {
          poster: "ep1-poster.jpg",
        },
        settings: {
          metadata: {
            title: "Episode 1: Pilot",
            artist: "TMG Studios",
            artwork: [{ src: "ep1-poster.jpg" }],
          },
        },
      },
      tracks: [
        { default: true, kind: "subtitles", srclang: "en", src: "ep1-en.vtt", label: "English" },
      ],
    },
    {
      src: "episode-2.mp4",
      media: {
        settings: { metadata: { title: "Episode 2: The Return" } },
      },
    },
  ],
});

await player.attach(document.querySelector("video"));
```

Playlists support shuffle, loop, ads, and per-item start/end times.

---

### Ads

Integrate VAST ad tags seamlessly using the `ads.rolls` array. You can schedule pre-rolls, mid-rolls, and post-rolls using exact times (in seconds) or percentages:

```js
const player = new tmg.Player();

player.configure({
  ads: {
    rolls: [
      {
        time: 0, // Pre-roll
        url: "https://pubads.g.doubleclick.net/gampad/ads?...output=vast",
        badge: "Advertisement",
        "media.settings.metadata.artist": "Sponsored Brand",
        "media.settings.metadata.links.title": "https://brand.com/"
      },
      {
        time: "50%", // Mid-roll at 50%
        url: "https://pubads.g.doubleclick.net/gampad/ads?...output=vast"
      },
      {
        time: -5, // Post-roll 5 seconds before the end
        url: "https://pubads.g.doubleclick.net/gampad/ads?...output=vast"
      }
    ]
  }
});

await player.attach(document.querySelector("video"));
```

---

## Theming

Override CSS variables on any ancestor element, or globally on `:root`:

```css
:root {
  --tmg-media-brand-color: #e63946;        /* Accent color for timeline, buttons, and highlights */
  --tmg-media-font-family: "Inter", sans-serif;
  --tmg-media-background: #0a0a0a;
  --tmg-media-theme-color: #1a1a1a;        /* Controls surface background */
}
```

Or pass CSS values as config:

```js
player.configure({
  settings: {
    css: {
      brandColor: "#e63946",
      fontFamily: "'Inter', sans-serif",
    },
  },
});
```

Or via HTML attribute:

```html
<video tmgcontrols tmg--settings--css--brand-color="#e63946" src="movie.mp4"></video>
```

---

## Lifecycle & Events

Because TMG loads techs and plugins asynchronously, you should wait for the controller to be fully initialized before interacting with it programmatically. 

The controller avoids flooding the DOM with events (that's what the Reactor is for!). Instead, it only fires a few critical lifecycle events on the media element, which correspond directly to the internal `ctlr.state.readyState` ladder:

- `tmgcreate` (ReadyState 0): The controller is attached, but plugins are not yet connected.
- `tmginit` (ReadyState 1): All DOM elements are mounted, but reactive listeners are deferred.
- **`tmgwire`** (ReadyState 2): Reactive listeners are wired and active. **The controller is now fully safe to use.**
- `tmgplay` (ReadyState 3): Fired the first time the user interacts or plays the media.
- `tmgdestroy`: Fired when the controller is destroyed and cleans up its memory.

```javascript
video.addEventListener("tmgwire", (e) => {
  const ctlr = e.detail.instance; // The payload contains the controller instance!
  console.log("TMG is wired and ready!");
  
  ctlr.config; // your configurations now live here and are fully reactive
  ctlr.media; // media is extracted from the build to live here standalone
  ctlr.media.intent.volume = 50; // Safe to use the reactor now
});
```

---

### The S.I.A. Architecture (State & Intent)

TMG Media Player is not just a bunch of UI components mutating a `<video>` tag. It is a proof of concept for [sia-reactor](https://github.com/Tobi007-del/sia-reactor), a high-performance programmable data engine.

Every piece of data flows through a transactional pipeline divided strictly into **State** (the factual truth) and **Intent** (a request to change the truth).

You do not write to the player's state. You write to its **Intent**.

```js
const { media } = video.tmgPlayer.controller;

video.play(); // ❌ WRONG: Do not touch the video directly

media.intent.paused = false; // ✅ RIGHT: Request a change through Intent
```

When you dispatch an Intent, the active Media Tech (e.g. HTML5 Video, YouTube, HLS) or a higher-power plugin intercepts it, validates it, performs the necessary asynchronous operations, and finally updates the **State** to confirm the change when the video events fire.

### The Media Contract

The `ctlr.media` object is the unified API for interacting with the player, regardless of what video format or tech is currently loaded. It is divided into 4 reactive spheres:

1. **`intent`** - Volatile properties you write to when you want something to happen (`media.intent.paused = false`, `media.intent.volume = 50`).
2. **`state`** - The active, confirmed truth of the player (`media.state.paused`, `media.state.currentTime`).
3. **`status`** - Read-only facts derived directly from the media element.
4. **`settings`** - Writable configurations that affect the player's underlying behavior (also handled as Intents).

Because S.I.A. intercepts changes *before* they settle, plugins can effortlessly reject, modify, or clamp intents. For example, if you send `media.intent.volume = 200`, the Volume plug intercepts it with a setter and clamps the final state down to `100` before the UI ever renders it.

> **Note:** For the full list of supported properties across all spheres, always refer directly to the source of truth: [`contract.d.ts`](https://github.com/Tobi007-del/tmg-media-player/blob/main/src/ts/types/contract.d.ts) (for the `.media` object) and [`schema-reference.d.ts`](https://github.com/Tobi007-del/tmg-media-player/blob/main/assets/scripts/schema-reference.d.ts) (for `.config` and `.state`).

### Using the Reactor (State Router)

TMG exposes the raw power of [sia-reactor](https://github.com/Tobi007-del/sia-reactor) directly to the outside world. You can observe, watch, or intercept state easily.

```js
const { media } = video.tmgPlayer.controller;

// Watch fires immediately with current value, and on every change
media.watch("state.paused", (paused) => console.log(paused ? "Video is paused" : "Video is playing"));

// Intercept memory writes (Mediator phase)
media.set("intent.volume", (val) =>  Math.min(val, 50));

// Reject or Claim an intent (Capture phase)
media.on("intent.paused", (e) => !e.value && !userHasPremium && e.reject(), { capture: true }); // Cancel the intent completely
```

### For React Developers

Because TMG is built on S.I.A., syncing its state with React is entirely decoupled from the DOM. You don't need to listen to messy HTML5 `<video>` events or worry about race conditions. 

`sia-reactor` ships with a native React adapter that provides hooks like `useSelector` and `usePath` for concurrent-safe, surgically precise re-renders.

```jsx
import { useReactor } from "sia-reactor/adapters/react";

function PlayButton({ ctlr }) {
  const media = useReactor(ctlr.media); // Subscribes directly to the underlying S.I.A reactor state using an autotracking proxy

  return (
    <button onClick={() => (media.intent.paused = !media.state.paused)}>
      {media.state.paused ? "Play" : "Pause"}
    </button>
  );
}
```

For more advanced selector logic across multiple paths, you can use `useSelector(ctlr.media, () => ...)` or read the full [documentation](https://github.com/Tobi007-del/sia-reactor).

### The Plug Registry & Custom Extensions

TMG is infinitely extensible. Features like Volume, Playback Rate, Captions, and even the core Control Panel are just **Plugs**. 

You can add your own custom logic by writing a Plug and registering it before the player initializes. Reference [`BasePlug`](https://github.com/Tobi007-del/tmg-media-player/blob/main/src/ts/plugs/base/index.ts) for more info.

```ts
import { BasePlug, PlugRegistry } from "tmg-media-player";

class MyCustomPlug extends BasePlug {
  public static readonly plugName = "custom";
  public static readonly isMain = false; // main live on `config` root otherwise `settings` branch
  public static readonly BUILD = {}; // your build will be attached to default config at registration
  
  public override wire() {
    // Ctlr Media Listeners
    this.media.on("state.currentTime", (e) => e.value > 60 && console.log("Past 1 minute!"), { signal: this.signal }); // Automatically cleans up when destroyed
    // Post Wiring
    super.wire(); // registers menu if applicable
  }
}

PlugRegistry.register(MyCustomPlug);
```

You can access any running plug dynamically from the controller to access its internal APIs:

```js
// Access the underlying Captions plug
const captionsPlug = controller.plug("settings.captions"); // paths are the map keys and this isn't main hence the `settings.` prefix
captionsPlug.settings.css.currentCaptionsY = "50px"; 
```

The system uses dedicated registries (`PlugRegistry`, `ComponentRegistry`, `TechRegistry`, `MenuRegistry`, `WidgetRegistry`, `IconRegistry`) so you can inject or rip out entire chunks of the player architecture effortlessly. For a deep dive on how to structure Plugs, Pins, Components, Menus, Widgets, and Techs, refer to our [Architecture documentation on GitHub](https://github.com/Tobi007-del/tmg-media-player/blob/main/.agents/AGENTS.md).

### UI & Icon Animations

If you decide to replace the default icons with your own custom SVGs (via the `IconRegistry`) and it detects that your SVGs share the same underlying structure (the same sequence of drawing commands), **it will automatically interpolate them** during state changes (e.g. Play to Pause, Enter to Exit Fullscreen).

---

## Browser Support

| Browser       | Support                     |
| ------------- | --------------------------- |
| Chrome 90+    | ✅ Full                      |
| Edge 90+      | ✅ Full                      |
| Firefox 88+   | ✅ Full                      |
| Safari 14+    | ⚠️ Partial (no Document PiP) |
| Mobile Chrome | ✅ Full                      |
| Mobile Safari | ⚠️ Partial                   |

---

## License & Commercial Use

TMG Media Player is dual-licensed under the [TMG Fair-Code License v1.0](LICENSE.md) and paid [TMG Commercial Licenses](COMMERCIAL.md).

* **Free Tier ($0):** Free for personal projects, students, accredited educational institutions, registered non-profits, non-commercial OSI-approved open-source deployments, and commercial organizations with **under $100,000 USD** in annual gross revenue (preceding 12 months) and **under $100,000 USD** in total cumulative external funding raised (including venture capital, angel investment, debt financing, or grants). Indie paid apps and paywalled sites under those caps are included, provided the Software is not used in a competing video hosting, streaming infrastructure, or player SDK service.
* **Commercial Licenses:** Required for organizations at or above $100,000 USD in annual gross revenue or total cumulative external funding raised, competing video platforms or SDKs, or teams needing white-label rights and priority support. Commercial plans start at **$499/year**; see [COMMERCIAL.md](COMMERCIAL.md) for tiers and purchasing details.
* **4-Year MIT Sunset Guarantee:** Every released version automatically converts to the standard **MIT License** four (4) years after its initial npm or GitHub release date.

---

## Author

- Architect & Developer: [Oketade Oluwatobiloba (Tobi007-del)](https://github.com/Tobi007-del)
- Project: [tmg-media-player](https://github.com/Tobi007-del/tmg-media-player)

---

## Acknowledgments

Built as the media engine for [The Movie Garden](https://tobi007-del.github.io/TMG.com/) initiative. Powered internally by [sia-reactor](https://github.com/Tobi007-del/sia-reactor), a high-performance State & Intent Architecture engine that makes the entire plug system reactive, transactional, and infinitely extensible.

---

## Star History

If this is useful, a star means a lot ⭐

[![Star History Chart](https://api.star-history.com/svg?repos=Tobi007-del/tmg-media-player&type=Date)](https://github.com/Tobi007-del/tmg-media-player)

**[⬆ Back to Top](#tmg-media-player)**
