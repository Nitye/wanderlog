# 🧭 Wanderlog

A tiny personal app for a weekly-ish hobby: pick a country, learn about it, and
log it on a globe. Each country you study gets coloured in — and the colour
reflects **how long you spent** on it. No login, all data stays in your browser.

Built with Vite + React, deployed to GitHub Pages.

*Built with Claude as an AI pair-programmer.*

## How it works

- A real, draggable globe (D3 orthographic projection — country outlines only,
  not a space render). It auto-spins; drag to rotate, click a country to open it.
  The spin always turns about the true pole: if you've tilted the globe, the axis
  eases back upright while the spin continues.
- **Pick a country** three ways:
  - **🎲 Random** suggests one you haven't done — *approve* it (**✓ Wandered**) or
    **🎲 Reroll**. You're never hard-locked into the suggestion.
  - **🔍 Search** to jump straight to a specific country (e.g. start with Uruguay).
    On narrow screens this is a button that expands into a field.
  - Click it on the globe, or pick it from the progress/checklist lists.
  Picking from a list **rotates the globe** to bring that country into view.
- Hit **🧭 Wandered** to start a study session (it records the start date and marks
  the country in-progress with a dashed outline). Fill in capital, language(s),
  currency, population, region, a **history** paragraph and free **notes** as you go.
- Hit **✓ Logged** when you're done. It stamps the finish date and colours the
  country by **duration** — quick studies are teal/green, longer ones warm through
  yellow to deep red. Both dates are editable, so you can log whatever span you like.

## Panels

- **Progress** (top-left, collapsible): each continent with a done/total fraction
  and bar. Tap one to drill into a submenu of the countries you've touched there.
- **Full checklist**: click the "X / 241 logged" stat to see every country grouped
  by continent, each with ✓ (logged), – (in progress) or ☐ (not yet). Filterable.

## Backing up / moving between devices

Data lives in your browser (`localStorage`). Use the header buttons:

- **⬇ Export** downloads a `wanderlog-YYYY-MM-DD.json` file.
- **⬆ Import** loads one back.

To keep a durable copy in this repo, export the JSON and commit it. To restore,
import that file.

## Run locally

```bash
npm install
npm run dev
```

Open the printed URL (note the `/wanderlog/` path).

## Deploy to GitHub Pages

1. Create a repo named **`wanderlog`** (the `base` in `vite.config.js` must match
   the repo name — change both if you rename).
2. Push this folder, then:

```bash
npm run deploy
```

That builds and pushes `dist/` to the `gh-pages` branch. Enable Pages → branch
`gh-pages` in repo settings; the app goes live at
`https://<you>.github.io/wanderlog/`.

## Data / libraries

- Country shapes: [world-atlas](https://github.com/topojson/world-atlas) 50m
  (241 countries), served from `public/countries-50m.json`.
- Names & flags: `i18n-iso-countries`; continents: `countries-list`.
