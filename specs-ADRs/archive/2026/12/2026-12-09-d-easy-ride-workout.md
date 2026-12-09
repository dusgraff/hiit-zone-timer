# 2026-12-09-d. Easy ride workout: 30 minutes in Zone 2

Status: implementing

## Context

The training plan pairs 2–3 HIIT days a week with 2–3 easy days: 30–45 min in Zone 2, which builds aerobic base and makes heart rate come down faster between intervals. The app only has interval workouts (a warm-up, then work/recovery cycles, [2026-12-09-a](2026-12-09-a-workout-tuning.md)), so there's nothing to pace an easy day with.

## Decision

### The workout

One new workout, **"Ride · 30 min · Zone 2"**, listed **first** on Select workout, above the five interval workouts.

### Names show the kind

Every workout name starts with its kind and the same `·` separator, so rides and intervals are easy to tell apart in the list (added while implementing):

- **Steady rides:** "Ride · <minutes> min · Zone <zone>", for example "Ride · 30 min · Zone 2".
- **Interval workouts:** "HIIT · <cycles> cycles · Zone <work zone>", for example "HIIT · 3 cycles · Zone 4". This replaces [2026-12-09-a](2026-12-09-a-workout-tuning.md)'s naming ("3 cycles · Zone 4"), which is otherwise unchanged.

- **One phase only:** a 30:00 **Ride** phase with a Zone 2 target. No warm-up, no work or recovery phases, no cool-down.
- **Heart-rate-gated like every phase.** The timer doesn't run until heart rate first reaches Zone 2, counts down while heart rate is at or above it, and pauses with its remaining time while below. Getting up to Zone 2 from rest is the warm-up.
- **Complete** when the Ride timer runs out: the usual workout-complete fanfare and end screen.
- **No recovery score and no history.** A steady ride skips the [2026-12-09-c](2026-12-09-c-recovery-score.md) recovery score entirely: nothing is worked out, nothing is shown, and nothing is added to the score history, so easy rides never clutter it. The end screen shows the total time, the Download recording button and the button back to Select workout.
- **Nominal length** 30:00.

### Alarm

A Ride phase keeps heart rate inside Zone 2, so the alarm guards both edges of the zone, with a simpler rule than in work and recovery phases:

- **Before heart rate first reaches Zone 2** ("Waiting for Zone 2"): no alarm at all, however long it takes, whether heart rate is climbing or not.
- **After that, whenever heart rate drops below Zone 2** ("Paused — below target"): the alarm sounds immediately and repeats every 1 s while below, as it does elsewhere. The timer pauses.
- **After that, whenever heart rate is above Zone 2** (Zone 3 or higher, "Above Zone 2 — ease off"): the same alarm sounds immediately and repeats every 1 s while above. **The timer keeps counting:** it's still aerobic riding, and pausing would only make the ride longer.
- **No heart rate:** no alarm, timer paused, as elsewhere.
- **Boundary jitter.** Normal 1–2 bpm jitter right at a zone edge may make the alarm chirp on and off. Accepted for now; to be tuned on the bike if it's annoying (for example, a few bpm of margin or smoothing).

### Running workout screen

The screen is the same, with these differences for a Ride phase:

- **Progress bar:** one segment for the whole workout, in the warm-up's light blue. An easy ride is easy effort like a warm-up, so no new phase color is added.
- **Phase and cycle:** just "Ride", with no cycle count.
- **Heart rate bar scale:** with no work phase, the full bar is the Ride target plus 20% (the same rule, applied to the only phase's target).
- **Heart rate bar fill above Zone 2:** red, like below the target, so the bar agrees with the alarm. Green only while heart rate is inside Zone 2.
- **Timer state:** adds "Above Zone 2 — ease off" (in the Ride's target zone), shown while heart rate is above Zone 2 after first reaching it.

### Workout definitions

The workout list in `docs/js/workouts.js` gains a second kind of entry: a single steady phase with a duration and a target zone, alongside the existing interval entries (cycle count and work zone). More steady workouts later (for example "Ride · 45 min · Zone 2") are one more entry each.

## Alternatives considered

- **An interval workout with no work phase,** shoehorned into the cycle model (for example a 30:00 warm-up and zero cycles). Rejected: it would show "Warm-up" for the whole ride, give it the warm-up's no-alarm rule and Zone 1 target, and bend the warm-up's meaning.
- **Use the work and recovery alarm rule** (no alarm in the first 5 s, then alarm only if heart rate stalls or falls before first reaching target). Rejected: on an easy ride, getting into Zone 2 is gentle and can take a while; nagging during it isn't useful. The alarm only matters once the ride is underway.
- **A short warm-up phase first.** Rejected: reaching Zone 2 from rest already is the warm-up, and the timer waits for it.
- **No upper limit; leave intensity to feel.** Rejected: an easy ride's value comes from staying easy, and drifting into Zone 3 is easy to miss without a cue.
- **Pause the timer above Zone 2.** Rejected: riding in Zone 3 is still aerobic work, and pausing would only lengthen the ride. The alarm alone says to ease off.
- **A different alert for "too high".** Rejected: one alarm sound is simpler, and the screen shows which edge was crossed.
- **A new phase color (green) for the Ride.** Rejected: the heart rate bar already uses green for "at or above target", and easy effort already has a color, the warm-up's light blue.
- **Score steady rides like any workout** (usually "not enough data"). Rejected: a ride that does produce a peak, for example after easing off from Zone 3, would add a meaningless entry to the score history.
- **Names without a kind prefix** ("30 min · Zone 2" next to "3 cycles · Zone 4"). Changed during implementing: a "Ride" or "HIIT" prefix makes the kind clear at a glance.
- **List the ride after the interval workouts.** Changed during implementing: the ride goes first, at the top of the list.
- **45 minutes, or both 30 and 45.** Not chosen for now: start with 30; adding 45 is one list entry.

## Consequences

- **Specs:** workouts.md changes in several places. Phases (a workout is either intervals or a single steady phase), Pre-programmed workouts (new list entry and the second kind of definition), Running workout screen (Ride phase color, phase label, heart rate bar scale), Below-target alarm (the Ride rule).
- **Code:** `workouts.js` gets the new entry kind; the workout runner, progress bar, phase label, heart rate bar and alarm handle a Ride phase. Version bump per the usual rules.
- **Recovery score.** Code that works out the score and adds history entries checks the workout kind and skips steady rides.

## Supersession

### Supersedes
- [2026-12-09-a](2026-12-09-a-workout-tuning.md) — the Names rule only: interval workout names gain a "HIIT · " prefix. Its workout list and phase model are otherwise extended, not replaced.

### Superseded by
- None.

## Loose ends

- No current loose ends.