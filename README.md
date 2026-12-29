# NEW YEAR.EXE 2027

**A personal interactive New Year experience for หย่งหยี**  
Created by **VELOX** · Version 1.0.0

> A New Chapter. The Same Person I Want Beside Me.

A cinematic, technology-inspired digital gift built with HTML, CSS and Vanilla JavaScript. It is designed as one connected experience: system initialization, a live Bangkok countdown, a memory archive, personal wishes, a digital letter, a future mission board, a small constellation interaction and a final transmission.

## Live experience

**Live production site:** https://new-year-exe-2027.vercel.app/

The Vercel project is linked to this GitHub repository and deploys from the main branch. New commits are published automatically after Vercel finishes its build.

GitHub Pages is also supported as an optional second host. To enable it, set **Settings → Pages → Build and deployment → Source → GitHub Actions**. Then open **Actions → Validate and Deploy NEW YEAR.EXE → Run workflow** and enable the **deploy_pages** input. The default push workflow validates the source without attempting a Pages publish.

## Features

- Boot sequence with skip and reduced-motion support.
- Live Bangkok clock and countdown to **1 January 2027, 00:00 Asia/Bangkok**.
- Celebration Mode after the target time, with a replayable particle burst.
- Memory Archive driven by js/config.js; the initial archive is intentionally empty rather than inventing personal memories.
- Six expandable personal wishes.
- A digital letter with typewriter reveal and a show-all control.
- Mission checklist persisted locally in the visitor's browser.
- Three-star constellation surprise.
- Optional Web Audio interface tones; sound is off until the visitor enables it.
- Responsive layouts, keyboard focus states and prefers-reduced-motion handling.
- No account, backend, analytics, API key or third-party data storage.
- Detachable New Year 2027 banner with a compact Bangkok countdown.
- Optional, pointer-safe gold particle and mini-firework intro (maximum 3 seconds, once per browser).
- Bottom-corner festival theme switch; its on/off preference and banner dismissal are remembered in localStorage.
- Festival styles and behavior are isolated in css/new-year-2027.css and js/new-year-theme.js.

## Project structure

    .
    ├── index.html
    ├── README.md
    ├── CUSTOMIZATION.md
    ├── package.json
    ├── tests/
    │   ├── countdown.test.js
    │   ├── storage.test.js
    │   ├── site-smoke.test.js
    │   └── new-year-theme.test.js
    ├── effects/
    │   └── ascii-gift-box.html
    ├── third-party/
    │   └── ASCII-3D-Python-LICENSE.txt
    ├── css/
    │   ├── main.css
    │   └── new-year-2027.css
    ├── js/
    │   ├── config.js
    │   ├── countdown.js
    │   ├── main.js
    │   ├── new-year-theme.js
    │   ├── sound.js
    │   └── storage.js
    └── .github/
        └── workflows/
            └── pages.yml

## Design system

The site retains its original Cinematic Midnight identity. Shared CSS custom properties define the supporting-text contrast color, spacing scale, control radius, motion timing, tap target size and z-index layers. The original blue/cyan palette remains primary; champagne gold is reserved for the seasonal layer.

Reveal animations are progressive enhancements: content stays visible unless the Intersection Observer is available and the runtime explicitly enables reveal motion. Reduced-motion users receive the non-animated presentation.

## Quality checks

Run `npm test` for the dependency-free regression suite. GitHub Actions validates JavaScript syntax and tests on pushes to `main` and pull requests targeting `main`. This automated suite does not replace real-device visual checks, assistive-technology testing or Lighthouse measurements.

## Run locally

No build step or package installation is required. Open index.html in a modern browser, or serve the folder with any static HTTP server. For example, from the repository root:

    python -m http.server 8000

Then open http://localhost:8000.

Run the dependency-free automated checks with:

    npm test

## Customize

Edit js/config.js to change the recipient, letter, wishes, memories and mission cards. See CUSTOMIZATION.md for examples and the exact fields.

Edit the CSS variables at the top of css/main.css to adjust the visual palette.

## Integrated 3D ASCII gift

The Surprise section includes an optional 3D ASCII gift-box animation adapted from [Nzsqh/Ascii-3D-Python](https://github.com/Nzsqh/Ascii-3D-Python), specifically the browser-native `gift-box/Nzsqh.html` example.

- The animation loads only after the visitor selects **OPEN THE 3D GIFT**.
- It runs in a sandboxed iframe with no same-origin access and no external runtime dependencies.
- The gift-box palette is tuned to the site's midnight, cyan and champagne-gold identity.
- Rendering is capped at 24 FPS, stops while the iframe document is hidden, and starts paused when `prefers-reduced-motion` is enabled.
- The frame includes Pause, Replay and browser-supported video export controls.
- Closing the gift unloads the iframe to stop its animation loop.
- No Python runtime, NumPy, Pillow, backend or external API is needed on the deployed website.

The upstream MIT license is retained in `third-party/ASCII-3D-Python-LICENSE.txt`. The effect's source header and on-page credit identify the original repository and author. The browser integration is an adapted version, not an unmodified copy.

## Privacy and browser storage

The website has no backend and does not transmit mission status. Mission checkmarks are stored in the visitor's own browser via localStorage. No personal memories or letter data are submitted to a service. The page requests its selected typefaces from Google Fonts; remove the font links in index.html to use the system-font fallbacks only.

## Time model

The target instant is configured as 2026-12-31T17:00:00.000Z, which is midnight at UTC+7 on 1 January 2027. The countdown uses the device clock to calculate the remaining time and displays the live clock in Asia/Bangkok. No fixed countdown duration is hardcoded.

## Accessibility notes

- All interactive elements are native links or buttons.
- The mobile navigation exposes its open/closed state.
- The letter and countdown provide live status text.
- Particle animation and reveal movement are disabled or reduced when the operating system requests reduced motion.
- Sound is opt-in and never required to use the site.

## License

This is a personal digital-gift project. No external images or copyrighted music are included.


## Optional New Year 2027 festival layer

The seasonal decoration is isolated from the core site:

- HTML hooks: the commented blocks marked \`NEW YEAR 2027 FESTIVAL MODULE\` in \`index.html\`.
- Styles: \`css/new-year-2027.css\`.
- Behavior: \`js/new-year-theme.js\`.
- Tests: \`tests/new-year-theme.test.js\`.

The top banner can be dismissed with its close button. The bottom-right switch enables or disables the seasonal layer. The theme preference, banner dismissal and one-time intro status are stored separately in localStorage.

The falling gold particles and small fireworks are rendered on a dedicated canvas with \`pointer-events: none\` and z-index 30. They run for at most three seconds on the first visit where the theme is enabled, then the canvas is cleared. The effect is skipped when \`prefers-reduced-motion: reduce\` is enabled.

### Remove the seasonal layer after the holiday

1. Remove the \`<link>\` to \`./css/new-year-2027.css\` from the document head.
2. Remove the HTML blocks marked \`NEW YEAR 2027 FESTIVAL MODULE\` (banner, effects canvas, theme switch).
3. Remove the \`<script type="module">\` reference to \`./js/new-year-theme.js\`.
4. Delete \`css/new-year-2027.css\` and \`js/new-year-theme.js\` if you no longer need the module.
5. Optionally clear the three \`ny27-*\` localStorage keys in browsers where the site was previously opened.

The existing \`css/main.css\`, \`js/main.js\`, countdown, letter, memories, navigation and all original site controls are not replaced by this module.


## Python-generated 3D heart artwork

The Surprise section also contains a separate 9:16 heart visual generated from the supplied Python program.

- Source: `tools/heart_art/render_heart.py`.
- Runtime dependencies: Python 3.11, NumPy and Pygame (pinned in `tools/heart_art/requirements.txt`).
- GitHub Actions runs the script headlessly and commits `assets/heart-3d-languages.png`; Vercel then serves that static PNG.
- The visitor's browser only downloads and displays the image. It does not run Python, Pygame or NumPy.
- The original `diamondart.dev` visual signature is retained in the generated artwork and identified in the page credit.
- Run locally with `python tools/heart_art/render_heart.py --output assets/heart-3d-languages.png`. Add `--render-only` to skip opening the desktop preview window.

The Python image is a still frame at the supplied fixed rotation angle. The separate ASCII gift remains the interactive browser animation.


## Realtime Python Lab

The Surprise section now links to a separate **Python Lab** page. Its browser UI connects to a Python 3.11 backend over WebSocket and displays continuously rendered 3D heart frames. The existing static Python-generated artwork and ASCII gift remain unchanged.

Backend source: `services/python-lab/`.

- FastAPI WebSocket endpoint streams JPEG frames from a NumPy/Pillow 3D renderer.
- The runtime is a fixed renderer with bounded parameters, not an arbitrary Python code runner.
- The service limits concurrent streams and accepts WebSocket connections only from configured website origins.
- Deploy the backend separately using `services/python-lab/render.yaml`; Vercel continues serving the static website.
- After the backend is deployed, set the service HTTPS origin in the `data-api-base` attribute on `python-lab.html`. The page converts HTTPS to WSS for the live stream.
- Local setup and deployment details are in `services/python-lab/README.md`.

The Python Lab button is available in the Surprise reveal. The backend URL is intentionally left unconfigured until the separate service has actually been deployed; the website will report this state rather than pretending a live runtime is connected.


### Original Python heart in the live runtime

The realtime Python Lab now reuses the original `tools/heart_art/render_heart.py` engine. Its Pygame `Painter` is initialized once in headless SDL mode; the backend updates `Painter.yaw` for each frame and streams the resulting 540 × 960 image over WebSocket. This keeps the original multilingual text surface, lighting, sparkle and glow treatment instead of substituting a separate heart design.
