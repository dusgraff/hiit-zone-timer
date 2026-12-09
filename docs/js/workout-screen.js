// Select workout and Running workout screens (specs/workouts.md).
// Select workout opens only when connected with a profile; the running workout
// screen only while a workout is running or just finished. Leaving the running
// workout for any other screen ends it. The wake lock is held while it runs.

import { heartRate, STATE } from './bluetooth.js?v=1.06';
import { goTo, setGuard } from './router.js?v=1.06';
import { currentProfile } from './session.js?v=1.06';
import { WORKOUTS, KIND } from './workouts.js?v=1.06';
import { WorkoutRun, STATUS } from './workout-engine.js?v=1.06';
import { zoneFor, zoneLabel } from './profiles.js?v=1.06';
import { playPhaseChange, playAlarm, playComplete } from './sounds.js?v=1.06';
import { recoveryScore } from './recovery.js?v=1.06';
import { addToHistory } from './history.js?v=1.06';
import { historyChart } from './history-chart.js?v=1.06';

const TICK_MS = 100;
const READING_STALE_MS = 3000; // no reading for this long counts as no heart rate

let run = null; // the WorkoutRun, while running or showing its end screen
let runStartDate = null; // wall-clock start, for the recording's file name
let timer = null;
let wakeLock = null;
let lastReading = null; // { bpm, contact, t }
const recentReadings = []; // { bpm, t } for the last ~10 s, to seed a new run's climbing history
const RECENT_MS = 10000;

function formatTime(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

// Current bpm, or null when there's no usable reading.
function currentBpm(now) {
  if (heartRate.state !== STATE.CONNECTED || !lastReading) return null;
  if (now - lastReading.t > READING_STALE_MS || lastReading.contact === false) return null;
  return lastReading.bpm;
}

async function requestWakeLock() {
  if (!run || run.done || !('wakeLock' in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
  } catch (_) {
    // Best effort: the workout runs without it.
  }
}

function releaseWakeLock() {
  if (wakeLock) wakeLock.release().catch(() => {});
  wakeLock = null;
}

// Suggested file name: hiit-YYYY-MM-DD-HHMM-<workout>.csv, local start time,
// workout name in lowercase with spaces and '·' turned into hyphens.
function recordingFileName(date, workoutName) {
  const two = (n) => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}-${two(date.getHours())}${two(date.getMinutes())}`;
  const slug = workoutName.toLowerCase().replace(/[\s·]+/g, '-');
  return `hiit-${stamp}-${slug}.csv`;
}

export function setUpWorkoutScreens() {
  const el = (id) => document.getElementById(id);
  const list = el('workout-list');
  const segments = el('progress-segments');
  const dot = el('progress-dot');
  const runningView = el('workout-running');
  const completeView = el('workout-complete');
  const nameEl = el('workout-name');
  const phaseEl = el('workout-phase');
  const timerEl = el('workout-timer');
  const bpmEl = el('workout-bpm');
  const zoneEl = el('workout-zone');
  const targetEl = el('workout-target');
  const targetBpmEl = el('workout-target-bpm');
  const hrFill = el('hr-fill');
  const hrMarker = el('hr-marker');
  const stateEl = el('workout-state');
  const totalEl = el('workout-total');
  const doneButton = el('workout-done-button');
  const scoreEl = el('workout-score');
  const scoreHintEl = el('workout-score-hint');
  const chartEl = el('workout-history');
  const downloadButton = el('workout-download-button');

  // Select workout: needs a connection, then a profile.
  setGuard('select-workout', () => {
    if (heartRate.state !== STATE.CONNECTED) return 'monitor';
    if (!currentProfile()) return 'profile';
    return null;
  });
  // Running workout: only with a workout running (or just finished).
  setGuard('workout', () => (run ? null : 'select-workout'));

  for (const workout of WORKOUTS) {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = workout.name;
    button.addEventListener('click', () => start(workout));
    list.appendChild(button);
  }
  doneButton.addEventListener('click', () => goTo('select-workout'));
  downloadButton.addEventListener('click', downloadRecording);

  heartRate.addEventListener('reading', ({ detail: { bpm, contact } }) => {
    const t = performance.now();
    lastReading = { bpm, contact, t };
    if (contact === false) return;
    recentReadings.push({ bpm, t });
    while (recentReadings[0].t < t - RECENT_MS) recentReadings.shift();
    if (run) run.addReading(bpm, t);
  });

  // Leaving the running workout screen ends the workout.
  window.addEventListener('screenchange', ({ detail: { name } }) => {
    if (name !== 'workout' && run) stop();
  });

  document.addEventListener('visibilitychange', () => {
    // Android drops the wake lock when the page is hidden; take it again on return.
    if (document.visibilityState === 'visible' && run && !run.done) requestWakeLock();
  });

  function start(workout) {
    const profile = currentProfile();
    if (heartRate.state !== STATE.CONNECTED || !profile) {
      goTo('select-workout'); // its guard sends the user where they need to go
      return;
    }
    stop();
    const now = performance.now();
    run = new WorkoutRun(workout, profile, now);
    runStartDate = new Date();
    // Seed the climbing history with readings from just before the start.
    for (const r of recentReadings) run.addReading(r.bpm, r.t);
    buildProgressBar();
    nameEl.textContent = workout.name;
    runningView.hidden = false;
    completeView.hidden = true;
    doneButton.hidden = true;
    requestWakeLock();
    timer = setInterval(tick, TICK_MS);
    render(now);
    goTo('workout');
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    run = null;
    releaseWakeLock();
  }

  function tick() {
    const now = performance.now();
    for (const event of run.tick(now, currentBpm(now))) {
      if (event === 'phase') playPhaseChange();
      else if (event === 'alarm') playAlarm();
      else if (event === 'complete') finish(now);
    }
    if (run) render(now);
  }

  function finish(now) {
    clearInterval(timer);
    timer = null;
    releaseWakeLock();
    playComplete();
    totalEl.textContent = formatTime(run.elapsedMs(now));
    showScore();
    runningView.hidden = true;
    completeView.hidden = false;
    doneButton.hidden = false;
  }

  // Recovery score, history and chart (specs/workouts.md#recovery-score).
  // Steady rides are skipped: no score, no chart, no history entry.
  function showScore() {
    chartEl.replaceChildren();
    const steady = run.workout.kind === KIND.STEADY;
    scoreEl.hidden = steady;
    scoreHintEl.hidden = steady;
    if (steady) return;
    const score = recoveryScore(run.recording);
    if (!score) {
      scoreEl.textContent = 'Recovery score: not enough data';
      scoreHintEl.textContent = '';
      return;
    }
    scoreEl.textContent = `Recovery score (T30): ${score.t30} s`;
    scoreHintEl.textContent = `Lower is better. Based on ${score.peaks} peak${score.peaks === 1 ? '' : 's'}.`;
    const name = run.workout.name;
    const entries = addToHistory({
      date: runStartDate.toISOString(),
      workout: name,
      profile: currentProfile()?.name ?? '',
      t30: score.t30,
      peaks: score.peaks,
    }).filter((e) => e.workout === name);
    if (entries.length < 2) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'History starts today.';
      chartEl.append(p);
    } else {
      chartEl.append(historyChart(entries));
    }
  }

  // The recording as CSV (seconds since start, bpm), saved as a download.
  function downloadRecording() {
    if (!run) return;
    const lines = ['seconds,bpm'];
    for (const r of run.recording) lines.push(((r.t - run.startTime) / 1000).toFixed(1) + ',' + r.bpm);
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = recordingFileName(runStartDate, run.workout.name);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function buildProgressBar() {
    segments.replaceChildren(
      ...run.phases.map((phase) => {
        const segment = document.createElement('div');
        segment.className = 'segment ' + phase.kind;
        segment.style.flexGrow = phase.duration;
        return segment;
      }),
    );
  }

  function render(now) {
    dot.style.left = run.progress * 100 + '%';
    if (run.done) return;

    const phase = run.phase;
    const bpm = run.lastBpm;
    const profile = currentProfile();
    phaseEl.textContent = phase.label;
    phaseEl.className = 'phase ' + phase.kind;
    timerEl.textContent = formatTime(run.remainingMs);
    bpmEl.textContent = bpm === null ? '--' : bpm;
    zoneEl.textContent = bpm === null || !profile ? '' : zoneLabel(zoneFor(profile, bpm));
    targetBpmEl.textContent = phase.targetBpm;
    targetEl.textContent = 'Target: ' + zoneLabel(phase.zone);
    // Heart rate bar: fixed scale (work or Ride target + 20%); the diamond marks
    // this phase's target. Green at or above target; red below, and in a Ride above its zone.
    const status = run.status;
    const scale = run.hrScaleBpm;
    hrMarker.style.left = Math.min(1, phase.targetBpm / scale) * 100 + '%';
    hrFill.style.width = (bpm === null ? 0 : Math.min(1, bpm / scale)) * 100 + '%';
    hrFill.classList.toggle('above', status === STATUS.COUNTING);

    stateEl.textContent =
      status === STATUS.WAITING ? 'Waiting for Zone ' + phase.zone
      : status === STATUS.PAUSED ? 'Paused — below target'
      : status === STATUS.NO_HR ? 'Paused — no heart rate'
      : status === STATUS.ABOVE ? 'Above Zone ' + phase.zone + ' — ease off'
      : '';
    stateEl.className = 'workout-state' + (status === STATUS.COUNTING ? '' : ' ' + status);
    timerEl.classList.toggle('stopped', status !== STATUS.COUNTING && status !== STATUS.ABOVE);
  }
}
