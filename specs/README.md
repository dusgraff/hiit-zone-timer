# Specs

The authoritative description of HIIT Zone Timer as it currently stands: what it does, how it's built, and how the project itself is run. If the specs and anything else disagree, the specs win. They change through the ADR process described below. Why each decision was made is recorded in the ADRs these specs link to.

## The project

A browser-based tool for pacing heart-rate-driven HIIT workouts, planned to run in Chrome on Android and read live heart rate from a Polar monitor. The working outline is in the root [CLAUDE.md](../CLAUDE.md).

The app's architecture is specified: hosting, the single page, screens and navigation, the Bluetooth connection, screen sleep, and data and storage. The fitness profiles and heart rate zones are specified, and so are the workouts: heart-rate-gated phase timers, the pre-programmed interval workouts and the easy ride, the workout screens, sounds and vibration, and the recovery score with its stored history.

## Reading order

Read these in order to go through the specs like a book.

1. [adr-structure.md](adr-structure.md) — where decisions live: the `specs-ADRs/` folders, how ADRs are named and dated, their lifecycle, and the link rules.
2. [adr-process.md](adr-process.md) — how a decision gets made: from draft through spec update and code, statuses, supersession, loose ends, the ADR template, and how specs are organized.
3. [app-architecture.md](app-architecture.md) — how the app is built and hosted: GitHub Pages from `docs/`, the single page, cache busting, screens and menu, the guided flow, the look (colors), Bluetooth connection and dropped-connection handling, screen sleep, data and storage (only the score history is stored), prototype pages.
4. [profiles.md](profiles.md) — the heart rate zone model (Zones 0–5) and the three fixed fitness profiles (Sedentary, Average, Athletic) with their bpm ranges, and how to use them.
5. [workouts.md](workouts.md) — running a workout: phases and heart-rate-gated timers, the five interval workouts and the 30 min Zone 2 easy ride, the Select workout and Running workout screens, sounds, vibration and the below-target alarm, and the recovery score (T30), its history chart and the recording download.
