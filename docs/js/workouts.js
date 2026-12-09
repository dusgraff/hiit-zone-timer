// Pre-programmed workouts (specs/workouts.md#pre-programmed-workouts).
// Each workout: warm-up, then a work/recovery cycle repeated `cycles` times.
// There's no cool-down: the last recovery serves as one.
// Targets are zones; a phase's target bpm is that zone's minimum on the active
// profile. Every phase's timer counts only at or above its target.

export const PHASE = {
  WARMUP: 'warmup',
  WORK: 'work',
  RECOVERY: 'recovery',
};

// Seconds per phase, the same in every workout.
const DURATIONS = { warmup: 60, work: 30, recovery: 60 };

// Target zone per phase. Work takes the workout's own work zone; the others
// are the same in every workout.
const FIXED_ZONES = { warmup: 1, recovery: 1 };

// A workout is its cycle count and its work zone; the name follows from them.
const workout = (cycles, workZone) => ({
  id: `${cycles}-z${workZone}`,
  name: `${cycles} cycles · Zone ${workZone}`,
  cycles,
  workZone,
});

export const WORKOUTS = [
  workout(3, 4),
  workout(5, 4),
  workout(8, 4),
  workout(13, 4),
  workout(21, 4),
];

// The workout as a flat list of phases:
// { kind, label, duration (s), zone }
export function buildPhases(w) {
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
