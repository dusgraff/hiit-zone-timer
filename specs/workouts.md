# Workouts

What a workout is, how its heart-rate-gated timers run, the pre-programmed workouts, the Select workout and Running workout screens, the sounds and vibration, and the recovery score. How the app is laid out and connects is in [app-architecture.md](app-architecture.md); the zones and profiles that targets come from are in [profiles.md](profiles.md).

Decided in [ADR 2026-11-06-e](../specs-ADRs/archive/2026/11/2026-11-06-e-running-a-workout.md), with the pre-programmed workouts, the warm-up's alarm rules and the removal of the cool-down by [ADR 2026-12-09-a](../specs-ADRs/archive/2026/12/2026-12-09-a-workout-tuning.md), the recovery score, its history and the recording download by [ADR 2026-12-09-c](../specs-ADRs/archive/2026/12/2026-12-09-c-recovery-score.md), and the easy ride and the kind prefix on workout names by [ADR 2026-12-09-d](../specs-ADRs/archive/2026/12/2026-12-09-d-easy-ride-workout.md).

## Phases

A workout is one of two kinds. Each phase has a duration and a target zone.

- **Intervals:** a warm-up, then a work/recovery cycle repeated a set number of times. There's no separate cool-down: the last recovery serves as one.
- **Steady ride:** a single **Ride** phase, with no warm-up, cycles or cool-down. Getting up to the target from rest is the warm-up ([ADR 2026-12-09-d](../specs-ADRs/archive/2026/12/2026-12-09-d-easy-ride-workout.md)).

- **Targets are zones, not bpm.** A phase's target is its zone's minimum bpm on the active profile. One workout definition works on every profile; a harder profile makes the same workout harder.

## Timers

A phase's timer counts down only while heart rate is at or above its target. This holds for every phase.

- **Waiting to start.** When a phase begins, its timer doesn't run until heart rate reaches the target. From rest, the warm-up waits for heart rate to climb to its target; a work phase waits for heart rate to climb from the recovery level to the work target.
- **Pausing.** If heart rate drops below the target, the timer stops and holds its remaining time. It resumes when heart rate is back at or above the target.
- **Phase change.** When the timer reaches zero, the next phase starts right away. After a work phase, heart rate is well above the recovery target, so recovery usually counts from its first second.
- **End.** When the last phase's timer runs out (the last recovery, or the Ride), the workout is complete.
- **Above the target.** Heart rate above the target always counts. In a Ride, being above the target zone also sounds the alarm, but the timer keeps counting ([below-target alarm](#below-target-alarm)).
- **Longer than listed.** Time below target doesn't count, so a workout takes longer than its nominal length. Heart rate lags effort by about 20–60 s, so short work phases in particular run well past their nominal 30 s.

### No heart rate

While there's no usable reading (during a reconnect attempt, or when the strap reports no skin contact), the timer pauses as if below target. The below-target alarm doesn't sound. If the connection is lost for good, the workout ends and the app goes to Monitor ([dropped connection](app-architecture.md#dropped-connection)).

### Leaving and returning

- **Leaving mid-way.** Going to any other screen during a workout, by the menu or the back button, ends the workout with no confirmation, and the wake lock is released. Restarting is Select workout, then the workout.
- **No workout running.** If the Running workout screen is opened when no workout is running (the forward button after one has ended or been left, or a typed URL), the app goes to Select workout instead.

## Pre-programmed workouts

Six workouts, defined in `docs/js/workouts.js`, listed with the steady ride first: five interval workouts ([ADR 2026-12-09-a](../specs-ADRs/archive/2026/12/2026-12-09-a-workout-tuning.md)) and one steady ride ([ADR 2026-12-09-d](../specs-ADRs/archive/2026/12/2026-12-09-d-easy-ride-workout.md)). Changing them means editing that file and pushing.

### Interval workouts

An interval workout is defined by two things: how many work/recovery cycles it has, and its work target zone. Everything else is the same in every interval workout:

| Phase | Duration | Target |
|---|---|---|
| Warm-up | 1:00 | Zone 1 |
| Work | 0:30 | The workout's work zone |
| Recovery | 1:00 | Zone 1 |

The interval workouts, in order (after the steady ride):

| Workout | Work/recovery cycles | Work zone | Nominal length |
|---|---|---|---|
| HIIT · 3 cycles · Zone 4 | 3 | Zone 4 | 5:30 |
| HIIT · 5 cycles · Zone 4 | 5 | Zone 4 | 8:30 |
| HIIT · 8 cycles · Zone 4 | 8 | Zone 4 | 13:00 |
| HIIT · 13 cycles · Zone 4 | 13 | Zone 4 | 20:30 |
| HIIT · 21 cycles · Zone 4 | 21 | Zone 4 | 32:30 |

- **Cycle counts** follow the Fibonacci sequence.
- **Names** start with "HIIT", then give the cycle count and the work zone, for example "HIIT · 3 cycles · Zone 4" ([ADR 2026-12-09-d](../specs-ADRs/archive/2026/12/2026-12-09-d-easy-ride-workout.md)).
- **Nominal length** is the warm-up plus the cycles, with every timer counting from its first second. A cycle is 1:30. Real workouts run longer (see [Timers](#timers)).
- **Harder workouts** are added as more entries with a Zone 5 work zone, for example "HIIT · 8 cycles · Zone 5". The other phases' targets stay the same.

### Steady rides

A steady ride is defined by its Ride phase's duration and target zone. Steady rides are listed first, at the top of the list.

| Workout | Ride phase | Target | Nominal length |
|---|---|---|---|
| Ride · 30 min · Zone 2 | 30:00 | Zone 2 | 30:00 |

- **For easy days:** time in Zone 2 between HIIT days.
- **Names** start with "Ride", then give the length and the target zone, for example "Ride · 30 min · Zone 2".
- **More steady rides** (for example "Ride · 45 min · Zone 2") are one more entry each.

## Select workout screen

Select workout needs a connection and a profile. Whenever it's opened (from the menu, the Select workout button or the back button):

- **No device connected:** the app goes to Monitor.
- **Connected, no profile selected:** the app goes to Select profile.
- **Connected with a profile:** the screen lists the workouts as buttons, in the order above. Tapping one opens the Running workout screen and starts it; there's no separate start step.

## Running workout screen

From top to bottom:

- **Progress bar** across the top, one segment per phase: light blue for warm-up and Ride, red for work, yellow for recovery. Each segment's width is proportional to its phase's duration. A dot moves along the bar as counted time passes, so it stands still while the timer is paused.
- **Phase and cycle,** for example "Work 3 of 10". A Ride shows just "Ride".
- **Phase timer,** large: the time left in the phase.
- **Heart rate,** in three parts:
  - **Current:** live bpm and the zone it's in, for example "128 bpm" and "Zone 3 — Moderate".
  - **Heart rate bar,** on a fixed scale for the whole workout: the full bar is the work phase's target bpm plus 20% (for example 132 → 158); a steady ride uses its Ride target the same way. A green diamond marks the current phase's target and moves when the phase changes. The fill runs from the left edge to the current heart rate, capped at the full bar: red below the diamond, green at or above it. In a Ride the fill is also red above the target zone, so it agrees with the alarm.
  - **Target:** the phase's target in the same format, for example "132 bpm" and "Zone 4 — Hard".
- **Timer state,** shown when it applies:
  - "Waiting for Zone 4" (with the phase's target zone) before heart rate first reaches the target in a phase.
  - "Paused — below target" after it drops back out.
  - "Paused — no heart rate" while there's no usable reading.
  - "Above Zone 2 — ease off" (with the Ride's target zone) in a Ride, while heart rate is above the target zone after first reaching it. The timer keeps counting.
- **End screen.** When the workout completes, the screen shows, from top to bottom:
  - "Workout complete" with the total time (clock time, including time spent below target).
  - The [recovery score](#recovery-score) and the history chart (not for a steady ride).
  - A **Download recording** button (secondary style).
  - A button back to Select workout.

The wake lock is held while a workout runs ([screen sleep](app-architecture.md#screen-sleep-and-foreground-use)).

## Sounds and vibration

Cues let the user follow the workout without watching the screen. Sounds are generated in code with the Web Audio API (no sound files); vibration uses `navigator.vibrate()`.

| Event | Sound | Vibration |
|---|---|---|
| Phase timer ran out (next phase starts) | Two quick rising beeps ("beep-BEEP") | Two short pulses |
| Below-target alarm (rules below) | A short (about 0.5 s), low buzz, distinctly "wrong" | One long buzz |
| Workout complete | Celebration fanfare (below) | Three quick pulses, then one longer buzz with the final chord |
| Any button or menu item tap, anywhere in the app | A short, subtle click | None |

- **Workout complete fanfare.** A short, original chiptune-style "level clear", about 1.5 s, not copied from any existing tune: four quick notes (about 0.1 s each) climbing a major chord, C–E–G–high C, in a retro square-wave tone; a pause of about 0.1 s; then a bright three-note major chord held for about 0.8 s with a slight wobble, fading out.
- **Audio unlock.** Chrome only allows sound after a tap on the page; the first button tap (normally Connect) covers it.
- **Volume.** Sounds play at the phone's media volume.

### Below-target alarm

The alarm applies to work, recovery and Ride phases. The warm-up never sounds it ([ADR 2026-12-09-a](../specs-ADRs/archive/2026/12/2026-12-09-a-workout-tuning.md)), and it never sounds while there's no reading. The app keeps the last several seconds of heart rate readings, including those from just before the workout started, so it can tell whether heart rate is climbing.

- **Before reaching the target in a phase** ("Waiting for …"): no alarm in the phase's first 5 s. After that, no alarm while heart rate is climbing toward the target; the alarm sounds only when it stalls or falls.
- **After reaching the target, then dropping below it** ("Paused — below target"): the alarm sounds immediately, whether or not heart rate is climbing. Recovery usually starts above its target, so this rule applies there from the first second.
- **Repeat:** while the conditions hold, the alarm repeats every 1 s.
- **Climbing** means the smoothed heart rate rose by at least 2 bpm over the last 5 s, so normal 1–2 bpm jitter doesn't count.

The 5 s grace, 1 s repeat and 2 bpm / 5 s climbing threshold are starting values, to be tuned on the bike.

#### In a Ride

A Ride keeps heart rate inside its target zone, so the alarm guards both edges, with a simpler rule ([ADR 2026-12-09-d](../specs-ADRs/archive/2026/12/2026-12-09-d-easy-ride-workout.md)):

- **Before first reaching the target** ("Waiting for …"): no alarm at all, however long it takes, climbing or not.
- **After that, below the target zone** ("Paused — below target"): the alarm sounds immediately and repeats every 1 s. The timer pauses.
- **After that, above the target zone** ("Above Zone 2 — ease off"): the same alarm, immediately, repeating every 1 s. The timer keeps counting.
- **Boundary jitter** at a zone edge may make the alarm chirp on and off. Accepted for now; to be tuned on the bike if it's annoying.

## Recovery score

A fitness measure of how fast heart rate comes down after hard effort, shown on the end screen ([ADR 2026-12-09-c](../specs-ADRs/archive/2026/12/2026-12-09-c-recovery-score.md)). It's worked out from the whole recording, with no knowledge of the phases, so it doesn't depend on when the user pushed or eased off.

### Recording

- **Every heart rate reading during a workout is kept** in memory with its arrival time, from the start of the workout until it completes. Gaps (no reading) are simply missing.
- **Discarded with the workout.** Leaving the end screen, or leaving the workout mid-way, throws it away.

### Finding peaks

When the workout completes:

1. **Smooth** the readings with a centered 5 s moving average (used only to find peaks).
2. **A peak** is a local maximum of the smoothed heart rate followed by a drop of at least 8 bpm before heart rate rises above it again.
3. **Peaks closer than 30 s:** only the higher one is kept, so small bumps on the way down don't count as separate peaks.
4. **A peak is used only if** the 30 s after it are fully recorded, with no gap longer than 3 s.

### T30 and the session score

- **T30 per peak** (Imai et al., 1994): take the raw readings from the peak to 30 s later, fit a least-squares straight line to ln(heart rate) against time in seconds; T30 = −1 ÷ slope, in seconds. Lower is faster recovery. A peak whose slope isn't negative is discarded.
- **Session score:** the median T30 of the usable peaks, rounded to whole seconds.
- **Shown as** "Recovery score (T30): 212 s" with "Lower is better. Based on 3 peaks." With no usable peaks: "Recovery score: not enough data."
- **Steady rides are skipped:** no score, no chart, no history entry ([ADR 2026-12-09-d](../specs-ADRs/archive/2026/12/2026-12-09-d-easy-ride-workout.md)). Their recording can still be downloaded.
- **Not workout-proof.** A harder effort before a peak tends to give a faster early drop, so scores compare best between the same workout.

The 5 s smoothing, 8 bpm peak drop, 30 s peak spacing and 3 s maximum gap are starting values, to be checked against real recordings (including whether the warm-up produces peaks). The 30 s window is T30's definition.

### Score history

- **Stored in `localStorage`** under one key, `hiit-zone-timer.history` ([data and storage](app-architecture.md#data-and-storage)): `{ "format": 1, "entries": [...] }`. Each entry is one completed workout with a score: date and time (ISO), workout name, profile name, T30 in whole seconds, and the number of peaks used.
- **Added** when an interval workout completes, before the end screen shows. "Not enough data" adds nothing.
- **At most 500 entries;** the oldest is dropped when full.

### History chart

On the end screen, below the score:

- **A line chart of T30 for the same workout** (same name), including the session just finished, highlighted.
- **Points in date order,** evenly spaced, with the first and last dates under the axis. The y-axis is T30 in seconds, labelled "lower is better".
- **Inline SVG** in the app's colors, no chart library.
- **Only one entry** for that workout: no chart, just "History starts today."

### Download recording

The end screen's **Download recording** button saves the recording as a CSV file:

- **Contents:** a header line, then one line per reading: `seconds,bpm`, where seconds is the time since the workout started, to 0.1 s. Gaps are missing lines.
- **Suggested file name:** `hiit-YYYY-MM-DD-HHMM-<workout>.csv`, from the workout's local start time and its name in lowercase with spaces and `·` turned into hyphens, for example `hiit-2026-12-09-1432-hiit-3-cycles-zone-4.csv`. Set with the link's `download` attribute.
- **A file download, not browser storage.** It's available until the end screen is left.

## Not included for now

- A "target reached" cue when the timer starts counting.
- Countdown beeps in a phase's last seconds.
