// Pre-programmed workouts (specs/workouts.md#pre-programmed-workouts).
// Two kinds:
// - Intervals: warm-up, then a work/recovery cycle repeated `cycles` times.
//   There's no cool-down: the last recovery serves as one.
// - Steady ride: a single Ride phase with its own duration and target zone.
// Targets are zones; a phase's target bpm is that zone's minimum on the active
// profile. Every phase's timer counts only at or above its target.

export const PHASE = {
  WARMUP: 'warmup',
  WORK: 'work',
  RECOVERY: 'recovery',
  RIDE: 'ride',
};

export const KIND = { INTERVALS: 'intervals', STEADY: 'steady' };

// Seconds per phase, the same in every interval workout.
const DURATIONS = { warmup: 60, work: 30, recovery: 60 };

// Target zone per phase. Work takes the workout's own work zone; the others
// are the same in every workout.
const FIXED_ZONES = { warmup: 1, recovery: 1 };

// An interval workout is its cycle count and its work zone; the name follows
// from them, prefixed with its kind ("HIIT · ").
const workout = (cycles, workZone) => ({
  kind: KIND.INTERVALS,
  id: `${cycles}-z${workZone}`,
  name: `HIIT · ${cycles} cycles · Zone ${workZone}`,
  cycles,
  workZone,
});

// A steady ride is its length in minutes and its target zone; its name starts "Ride · ".
const steady = (minutes, zone) => ({
  kind: KIND.STEADY,
  id: `ride-${minutes}-z${zone}`,
  name: `Ride · ${minutes} min · Zone ${zone}`,
  duration: minutes * 60,
  zone,
});

export const WORKOUTS = [
  steady(30, 2),
  workout(3, 4),
  workout(5, 4),
  workout(8, 4),
  workout(13, 4),
  workout(21, 4),
];

// The workout as a flat list of phases:
// { kind, label, duration (s), zone }
export function buildPhases(w) {
  if (w.kind === KIND.STEADY) {
    return [{ kind: PHASE.RIDE, label: 'Ride', duration: w.duration, zone: w.zone }];
  }
  const phase = (kind, label) => ({
    kind,
    label,
    duration: DURATIONS[kind],
    zone: kind === PHASE.WORK ? w.workZone : FIXED_ZONES[kind],
  });
  const phases = [phase(PHASE.WARMUP, 'Warm-up')];
  for (let n = 1; n <= w.cycles; n++) {
    phases.push(phase(PHASE.WORK, `Work ${n} of ${w.cycles}`));
    phases.push(phase(PHASE.RECOVERY, `Recovery ${n} of ${w.cycles}`));
  }
  return phases;
}
