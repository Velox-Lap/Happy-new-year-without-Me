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

## Project structure

    .
    ├── index.html
    ├── README.md
    ├── CUSTOMIZATION.md
    ├── package.json
    ├── tests/
    │   ├── countdown.test.js
    │   ├── storage.test.js
    │   └── site-smoke.test.js
    ├── css/
    │   └── main.css
    ├── js/
    │   ├── config.js
    │   ├── countdown.js
    │   ├── main.js
    │   ├── sound.js
    │   └── storage.js
    └── .github/
        └── workflows/
            └── pages.yml

## Run locally

No build step or package installation is required. Open index.html in a modern browser, or serve the folder with any static HTTP server. For example, from the repository root:

    python -m http.server 8000

Then open http://localhost:8000.

Run the dependency-free automated checks with:

    npm test

## Customize

Edit js/config.js to change the recipient, letter, wishes, memories and mission cards. See CUSTOMIZATION.md for examples and the exact fields.

Edit the CSS variables at the top of css/main.css to adjust the visual palette.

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
