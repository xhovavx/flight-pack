# Flight Pack · Travel Mode

An interactive iOS-framed web prototype for **Flight Pack (Travel Mode)**—a moment-paced travel-day streaming experience for North American travelers and families.

**Live prototype: [fp.hovavnuriel.com](https://fp.hovavnuriel.com)**

![Flight Pack Travel Mode Preview](docs/preview.gif)

## Features

- **Zero-Friction Default Trip**: Opens directly into "New York, Spring '26" (LAX → JFK · AA 2847) with Departure, In-Flight, and Arrival queues (Pre-Trip view) for **Hovav**, **Buffy**, and **Leo**.
- **Pre-Trip Queues**: Switch travelers and trip phases (`Departure`, `In-flight`, `Arrival`), preview **Now Playing / Up Next / Later**, swap or add titles, and see why each pick fits the travel moment.
- **On-Trip View (live in-flight)**: Swipe/cycle through the traveler card deck against an atmospheric NYC skyline with live flight telemetry (`Time Left`, `Altitude`, `Speed`, `Outside Temp`, and interactive route milestones).
- **Plan my Travel**: Scan/upload a boarding pass or pick a sample route (`LAX → JFK`, `SFO → ORD`, `YYZ → MIA`, `MIA → CDG`), adjust Departure/In-Flight/Arrival window hours, and toggle or add travelers/kids.
- **Pre-Flight Download Checklist (PDF)**: Export a printable PDF checklist grouped by traveler and trip phase with runtimes and checkboxes.

## Project Structure

- `src/` – React + TypeScript app (components, default trip and catalog data, queue generator, PDF checklist utility).
- `public/` – Static assets: favicon and local media (artwork and preview clips).
- `scripts/` – Node scripts for the media pipeline (artwork fetching, preview clips, media report); run via `npm run media:*`.
- `docs/` – Documentation assets, including the README preview GIF.
- `vercel.json` – Vercel deployment configuration.

## Local Development

```bash
npm install
npm run dev
```

## Build & Vercel Deployment

```bash
npm run build
```

1. Push this repository to GitHub.
2. Import the repository in **Vercel** (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Attach your custom subdomain in **Vercel → Settings → Domains**.

---

Designed and built by [Hovav Nuriel](https://www.hovavnuriel.com), Head of Product Design · [Case study](https://www.hovavnuriel.com/thoughts/flight-pack-rethinking-travel-day-streaming) · [LinkedIn](https://www.linkedin.com/in/hovav/)
