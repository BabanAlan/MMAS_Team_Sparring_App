# Project memory

## Product intent & audience

- Team-sparring scoring application for combat sports/martial arts competitions
- Converted from a browser-based Vite/React app to a Windows desktop application via Electron
- Audience: tournament organizers, judges, and scoreboard operators running on Windows PCs

## Brand personality & voice

- UI is in Russian; user communicates in Russian
- Practical, competition-grade tool — functional and reliable over decorative

## Visual design & UX direction

- Two-team scoring interface with blue and red sides
- Separate scoreboard window opened from main control panel (Electron BrowserWindow, not browser popup)
- Live score synchronization between control window and scoreboard window via Electron IPC
- Excel export of results (direct file download to Downloads folder, no browser dialogs)
- Uses Tailwind CSS, Lucide React icons, React hooks per template constraints

## Decisions, constraints & rationale

- **Electron chosen** as the wrapper to turn Vite/React into a real Windows .exe — standard approach for desktop packaging
- **electron-builder with NSIS target** produces a Windows installer with desktop/Start Menu shortcuts; output in `release/`
- **Electron IPC** replaces browser `window.open` popups for the scoreboard — enables real-time multi-window updates
- **Vite `base` path set** so built HTML loads assets correctly via `file://` protocol in Electron
- **Build scripts**: `npm run electron:build` (production installer), `npm run electron:dev` (development)
- `.bolt/prompt` contains authoritative global instructions (beautiful production designs, JSX/Tailwind/Lucide defaults, Unsplash stock photos) — referenced, not duplicated here

## Open questions & assumptions

- No app icon or branding assets mentioned yet — likely using Electron default
- macOS/Linux builds not configured; only Windows NSIS target set
- No auto-update mechanism configured
- Data persistence strategy between sessions unclear (localStorage vs. file-based)