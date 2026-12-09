# 2026-12-09-a. Workout tuning

Status: implementing

## Context

[2026-11-06-e](../11/2026-11-06-e-running-a-workout.md) set up nine workouts: a Demo, and Moderate and Hard modes at 5, 10, 15 and 20 cycles. Every phase lasts the same in all of them: warm-up 2:00, work 0:30, recovery 0:30, cool-down 2:00. The below-target alarm is silent for the warm-up's first 60 s and after that follows the same rules as the work and recovery phases.

In use: the warm-up and cool-down are longer than they need to be, an alarm during the warm-up isn't useful, 30 s of recovery is too short, and only the Moderate workouts are wanted.

## Decision

### Workouts

Five workouts, all Moderate, with cycle counts from the Fibonacci sequence. Demo and all Hard workouts are dropped.

| Workout | Work/recovery cycles | Nominal length |
|---|---|---|
| 3 cycles · Zone 4 | 3 | 6:00 |
| 5 cycles · Zone 4 | 5 | 9:00 |
| 8 cycles · Zone 4 | 8 | 13:30 |
| 13 cycles · Zone 4 | 13 | 21:00 |
| 21 cycles · Zone 4 | 21 | 33:00 |

- **No modes.** The Moderate/Hard mode mechanism is removed from the specs and code. Each workout is defined by its cycle count and its work target zone; all other phase targets are fixed (see Phases). A harder workout later is one more line in the workout list with a Zone 5 work target, e.g. "8 cycles · Zone 5".
- **Names** give the cycle count and the work phase's target zone, e.g. "3 cycles · Zone 4". No minutes (a cycle count no longer equals minutes) and no mode name ("Moderate").
- Nominal length is warm-up + cycles + cool-down with every timer counting from its first second; real workouts run longer (time below target doesn't count).

### Phases

Every phase lasts the same in every workout:

| Phase | Duration | Target |
|---|---|---|
| Warm-up | 0:30 (was 2:00) | Zone 1 |
| Work | 0:30 (unchanged) | The workout's work zone (Zone 4 for all five) |
| Recovery | 1:00 (was 0:30) | Zone 1 |
| Cool-down | 1:00 (was 2:00) | Zone 1 (shown only) |

Warm-up, recovery and cool-down targets are the old Moderate ones and are the same in every workout, whatever the work zone. (The old Hard mode also raised the warm-up and recovery to Zone 2; that's gone with the modes.)

### Warm-up

- **Still heart-rate-gated.** The warm-up timer counts down only while heart rate is at or above the warm-up target, as before: it waits for heart rate to reach the target, and pauses if it drops below.
- **No alarm in the warm-up.** The below-target alarm never sounds during the warm-up, whatever heart rate does. The 60 s warm-up grace goes away, since nothing is left for it to cover.
- **Readings from before the start stay.** The app still keeps heart rate readings from just before the workout started, as before. With no warm-up alarm they no longer serve a purpose there, but keeping them costs nothing and avoids a code change.

### Cool-down

Only the duration changes. It still runs on the clock whatever the heart rate, its Zone 1 target is only shown, and it never sounds the alarm.

## Alternatives considered

- **Names with minutes or mode** ("Moderate 5 min"). Rejected: cycles no longer equal minutes, and with one mode its name adds nothing; the work target zone says how hard the workout is.
- **Keep the Moderate/Hard mode mechanism** with only Moderate used, so Hard workouts are easy to bring back. Rejected: a per-workout work zone does the same job more simply; a harder workout is just another list entry with a Zone 5 work target.
- **Keep the 60 s grace with a 30 s warm-up.** Rejected: an alarm in the warm-up doesn't help, so the warm-up is simply silent.

## Consequences

- One cycle is now 1:30, so a workout's cycle count no longer equals its minutes.
- No quick way to try the app out without the Demo; the shortest workout is 3 cycles (6:00 nominal).
- The progress bar's segments change width to match the new durations.
- In the specs ([workouts.md](../../../../specs/workouts.md)): "Pre-programmed workouts" is rewritten (phase table, workout list, the minutes-equal-cycles and Demo notes), and the warm-up rules and starting values in "Below-target alarm" change.
- Code: the workout list, phase durations and alarm rules in `docs/js/`; the mode mechanism is replaced by a per-workout work zone.

## Supersession

### Supersedes
- [2026-11-06-e](../11/2026-11-06-e-running-a-workout.md) — item 4, the pre-programmed workouts (Demo, modes, lengths, names, phase durations), and item 7's warm-up alarm rules only.

### Superseded by
- None.

## Loose ends
- No current loose ends.
