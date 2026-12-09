# 2026-12-09-a. Workout tuning

Status: implemented

## Context

[2026-11-06-e](../11/2026-11-06-e-running-a-workout.md) set up nine workouts: a Demo, and Moderate and Hard modes at 5, 10, 15 and 20 cycles. Every phase lasts the same in all of them: warm-up 2:00, work 0:30, recovery 0:30, cool-down 2:00. The cool-down runs on the clock whatever the heart rate. The below-target alarm is silent for the warm-up's first 60 s and after that follows the same rules as the work and recovery phases.

In use: the warm-up is longer than it needs to be, an alarm during the warm-up isn't useful, 30 s of recovery is too short, only the Moderate workouts are wanted, and a separate cool-down isn't needed once recovery is a full minute.

## Decision

### Workouts

Five workouts, all at the old Moderate targets, with cycle counts from the Fibonacci sequence. Demo and all Hard workouts are dropped.

| Workout | Work/recovery cycles | Nominal length |
|---|---|---|
| 3 cycles · Zone 4 | 3 | 5:30 |
| 5 cycles · Zone 4 | 5 | 8:30 |
| 8 cycles · Zone 4 | 8 | 13:00 |
| 13 cycles · Zone 4 | 13 | 20:30 |
| 21 cycles · Zone 4 | 21 | 32:30 |

- **No modes.** The Moderate/Hard mode mechanism is removed from the specs and code. Each workout is defined by its cycle count and its work target zone; all other phase targets are fixed (see Phases). A harder workout later is one more line in the workout list with a Zone 5 work target, e.g. "8 cycles · Zone 5".
- **Names** give the cycle count and the work phase's target zone, e.g. "3 cycles · Zone 4". No minutes (a cycle count no longer equals minutes) and no mode name ("Moderate").
- **Nominal length** is warm-up + cycles with every timer counting from its first second; real workouts run longer (time below target doesn't count).

### Phases

A workout is a warm-up, then the work/recovery cycles. There's no cool-down. Every phase lasts the same in every workout:

| Phase | Duration | Target |
|---|---|---|
| Warm-up | 1:00 (was 2:00) | Zone 1 |
| Work | 0:30 (unchanged) | The workout's work zone (Zone 4 for all five) |
| Recovery | 1:00 (was 0:30) | Zone 1 |

Warm-up and recovery targets are the old Moderate ones and are the same in every workout, whatever the work zone. (The old Hard mode also raised them to Zone 2; that's gone with the modes.)

### Warm-up

- **Still heart-rate-gated.** The warm-up timer counts down only while heart rate is at or above the warm-up target, as before: it waits for heart rate to reach the target, and pauses if it drops below.
- **No alarm in the warm-up.** The below-target alarm never sounds during the warm-up, whatever heart rate does. The 60 s warm-up grace goes away, since nothing is left for it to cover.
- **Readings from before the start stay.** The app still keeps heart rate readings from just before the workout started, as before. With no warm-up alarm they no longer serve a purpose there, but keeping them costs nothing and avoids a code change.

### No cool-down

- **The cool-down phase is dropped.** The last recovery is effectively the cool-down: a minute at Zone 1 right after the last work phase. The workout is complete when the last recovery's timer runs out.
- **The last recovery is an ordinary recovery:** heart-rate-gated at Zone 1, with the usual alarm rules.
- **Clock-run phases go away.** The cool-down was the only phase that ran on the clock, had a shown-only target and the "Below target heart rate" state. All of that is removed from the specs and code; every phase is now heart-rate-gated.

## Alternatives considered

- **Names with minutes or mode** ("Moderate 5 min"). Rejected: cycles no longer equal minutes, and with one mode its name adds nothing; the work target zone says how hard the workout is.
- **Keep the Moderate/Hard mode mechanism** with only Moderate used, so Hard workouts are easy to bring back. Rejected: a per-workout work zone does the same job more simply; a harder workout is just another list entry with a Zone 5 work target.
- **Keep the 60 s grace with a short warm-up.** Rejected: an alarm in the warm-up doesn't help, so the warm-up is simply silent.
- **A 0:30 warm-up and a 1:00 cool-down.** This ADR's first version, changed during implementation: the warm-up is a full minute, and the cool-down is dropped since the last 1:00 recovery already does its job.

## Consequences

- One cycle is now 1:30, so a workout's cycle count no longer equals its minutes.
- No quick way to try the app out without the Demo; the shortest workout is 3 cycles (5:30 nominal).
- The progress bar's segments change width to match the new durations, and there's no cool-down segment. The light blue phase color now marks only the warm-up.
- The workout ends right after the last recovery, with the usual "Workout complete" screen and fanfare.
- In the specs ([workouts.md](../../../../specs/workouts.md)): "Pre-programmed workouts" is rewritten, the warm-up rules and starting values in "Below-target alarm" change, and every cool-down mention goes (phases, timers, no-heart-rate handling, timer states, progress bar). [app-architecture.md](../../../../specs/app-architecture.md)'s dropped-connection step loses its cool-down exception.
- Code: the workout list, phase durations and alarm rules in `docs/js/`; the mode mechanism is replaced by a per-workout work zone; the cool-down phase and the clock-run timer, its "Below target heart rate" state and their styles are removed.

## Supersession

### Supersedes
- [2026-11-06-e](../11/2026-11-06-e-running-a-workout.md) — item 4, the pre-programmed workouts (Demo, modes, lengths, names, phase durations); the cool-down (items 1, 2 and 6: cool-down phase, clock-run timer, shown-only target, "Below target heart rate" state, its progress bar color); and item 7's warm-up alarm rules only.

### Superseded by
- [2026-12-09-d](2026-12-09-d-easy-ride-workout.md) — the Names rule only (interval workout names now start with "HIIT · ", for example "HIIT · 3 cycles · Zone 4"), as of 2026-12-09.

## Loose ends
- No current loose ends.
