// The workout's timer logic, with no UI: heart-rate-gated phase timers and the
// below-target alarm rules (specs/workouts.md#timers, #below-target-alarm).
// The screen calls tick() every ~100 ms with the current time and bpm (null
// when there's no usable reading) and acts on the events it returns.

import { buildPhases, PHASE } from './workouts.js?v=1.05';

// Starting values, to be tuned on the bike.
export const ALARM_GRACE_MS = 5000; // quiet at the start of a phase, until target is first reached
export const ALARM_REPEAT_MS = 1000;
export const CLIMB_WINDOW_MS = 5000; // climbing = smoothed bpm rose by CLIMB_MIN_BPM over this window
export const CLIMB_MIN_BPM = 2;
const SMOOTH_MS = 2000; // smoothing: mean of the readings in the last 2 s
const HISTORY_MS = CLIMB_WINDOW_MS + SMOOTH_MS + 1000;

// Statuses for the screen.
export const STATUS = {
  COUNTING: 'counting',
  WAITING: 'waiting', // target not yet reached in this phase
  PAUSED: 'paused', // reached the target then dropped below
  ABOVE: 'above', // Ride only: above the target zone (timer still counting)
  NO_HR: 'no-hr', // no usable reading
  COMPLETE: 'complete',
};

export class WorkoutRun {
  constructor(workout, profile, now) {
    this.workout = workout;
    this.phases = buildPhases(workout).map((p) => ({
      ...p,
      targetBpm: profile.zoneMins[p.zone - 1],
      // Ride only: the first bpm above the target zone (null for Zone 5, which has no top).
      ceilingBpm: p.kind === PHASE.RIDE ? profile.zoneMins[p.zone] ?? null : null,
    }));
    // Heart rate bar scale: the work phase's target plus 20%, fixed for the
    // workout; a steady ride uses its Ride target.
    const scalePhase = this.phases.find((p) => p.kind === PHASE.WORK) ?? this.phases[0];
    this.hrScaleBpm = Math.round(scalePhase.targetBpm * 1.2);
    this.totalMs = this.phases.reduce((sum, p) => sum + p.duration * 1000, 0);
    this.startTime = now;
    this.endTime = null;
    this.history = []; // { t, bpm }, the last few seconds, for climbing detection
    this.recording = []; // { t, bpm }, every reading from start to completion (recovery score)
    this.lastTick = now;
    this.lastBpm = null;
    this.startPhase(0, now);
  }

  startPhase(index, now) {
    this.index = index;
    this.remainingMs = this.phases[index].duration * 1000;
    this.phaseStart = now;
    this.reached = false;
    this.lastAlarm = null;
  }

  get phase() {
    return this.phases[this.index];
  }

  get done() {
    return this.endTime !== null;
  }

  addReading(bpm, t) {
    if (t >= this.startTime && !this.done) this.recording.push({ t, bpm });
    this.history.push({ t, bpm });
    while (this.history.length && this.history[0].t < t - HISTORY_MS) this.history.shift();
  }

  // Mean bpm of readings in (end - SMOOTH_MS, end], or null if there are none.
  smoothedAt(end) {
    const window = this.history.filter((r) => r.t > end - SMOOTH_MS && r.t <= end);
    if (!window.length) return null;
    return window.reduce((sum, r) => sum + r.bpm, 0) / window.length;
  }

  // Ride only: above the target zone.
  aboveZone(phase, bpm) {
    return phase.ceilingBpm !== null && bpm !== null && bpm >= phase.ceilingBpm;
  }

  // Is heart rate climbing? Without enough history, give the benefit of the doubt.
  climbing(now) {
    const recent = this.smoothedAt(now);
    const earlier = this.smoothedAt(now - CLIMB_WINDOW_MS);
    if (recent === null || earlier === null) return true;
    return recent - earlier >= CLIMB_MIN_BPM;
  }

  // Advances the run. Returns events: 'phase' (a phase ran out and the next
  // started), 'complete', 'alarm'.
  tick(now, bpm) {
    if (this.done) return [];
    const dt = now - this.lastTick;
    this.lastTick = now;
    this.lastBpm = bpm;
    const events = [];
    const phase = this.phase;

    const atTarget = bpm !== null && bpm >= phase.targetBpm;
    if (atTarget) {
      this.reached = true;
      this.remainingMs -= dt;
    }
    if (this.remainingMs <= 0) {
      if (this.index + 1 < this.phases.length) {
        this.startPhase(this.index + 1, now);
        events.push('phase');
      } else {
        this.remainingMs = 0;
        this.endTime = now;
        events.push('complete');
      }
      return events;
    }

    // Below-target alarm: work, recovery and Ride (never in the warm-up), and
    // never without a reading.
    let alarm = false;
    if (bpm !== null) {
      if (phase.kind === PHASE.RIDE) {
        // Ride: silent until the target is first reached; after that, both edges.
        alarm = this.reached && (!atTarget || this.aboveZone(phase, bpm));
      } else if ((phase.kind === PHASE.WORK || phase.kind === PHASE.RECOVERY) && !atTarget) {
        alarm = this.reached || (now - this.phaseStart >= ALARM_GRACE_MS && !this.climbing(now));
      }
    }
    if (!alarm) {
      this.lastAlarm = null;
    } else if (this.lastAlarm === null || now - this.lastAlarm >= ALARM_REPEAT_MS) {
      this.lastAlarm = now;
      events.push('alarm');
    }
    return events;
  }

  get status() {
    if (this.done) return STATUS.COMPLETE;
    const { targetBpm } = this.phase;
    const bpm = this.lastBpm;
    if (bpm === null) return STATUS.NO_HR;
    if (this.aboveZone(this.phase, bpm)) return STATUS.ABOVE;
    if (bpm >= targetBpm) return STATUS.COUNTING;
    return this.reached ? STATUS.PAUSED : STATUS.WAITING;
  }

  // Counted time so far, as a fraction of the workout (for the progress dot).
  get progress() {
    let counted = 0;
    for (let i = 0; i < this.index; i++) counted += this.phases[i].duration * 1000;
    counted += this.phase.duration * 1000 - this.remainingMs;
    return Math.min(1, counted / this.totalMs);
  }

  // Clock time from start to now (or to the end), including time below target.
  elapsedMs(now) {
    return (this.endTime ?? now) - this.startTime;
  }
}
