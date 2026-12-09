// Recovery score (specs/workouts.md#recovery-score): T30 after each heart rate
// peak in a workout's recording, and the session's median. Pure functions, no UI.
// A recording is a list of { t (ms), bpm }, in time order; gaps are missing readings.

// Starting values, to be tuned against real recordings.
export const SMOOTH_MS = 5000; // centered moving average, used only to find peaks
export const PEAK_DROP_BPM = 8; // a peak must be followed by this drop before HR rises above it
export const MAX_GAP_MS = 3000; // largest gap allowed inside a peak's T30 window
export const MIN_PEAK_SPACING_MS = 30000; // peaks closer than this: keep the higher one
export const WINDOW_MS = 30000; // T30's definition

// Centered moving average: each reading's bpm averaged over readings within ±SMOOTH_MS/2.
function smooth(recording) {
  const half = SMOOTH_MS / 2;
  let lo = 0;
  let hi = 0;
  let sum = 0;
  return recording.map(({ t }) => {
    while (hi < recording.length && recording[hi].t <= t + half) sum += recording[hi++].bpm;
    while (recording[lo].t < t - half) sum -= recording[lo++].bpm;
    return { t, bpm: sum / (hi - lo) };
  });
}

// Peaks: local maxima of the smoothed series that are followed by a drop of
// PEAK_DROP_BPM before heart rate rises above them again. Returns their times.
export function findPeaks(recording) {
  const s = smooth(recording);
  const peaks = []; // { t, bpm }
  for (let i = 1; i < s.length - 1; i++) {
    // Local maximum; on a plateau, its last point.
    if (!(s[i].bpm >= s[i - 1].bpm && s[i].bpm > s[i + 1].bpm)) continue;
    let confirmed = false;
    for (let j = i + 1; j < s.length; j++) {
      if (s[j].bpm > s[i].bpm) break;
      if (s[i].bpm - s[j].bpm >= PEAK_DROP_BPM) {
        confirmed = true;
        break;
      }
    }
    if (!confirmed) continue;
    const prev = peaks[peaks.length - 1];
    if (prev && s[i].t - prev.t < MIN_PEAK_SPACING_MS) {
      if (s[i].bpm > prev.bpm) peaks[peaks.length - 1] = s[i];
    } else {
      peaks.push(s[i]);
    }
  }
  return peaks.map((p) => p.t);
}

// T30 in seconds for the raw readings in [peakT, peakT + WINDOW_MS], or null if
// the window isn't fully recorded or heart rate didn't fall.
export function t30(recording, peakT) {
  const end = peakT + WINDOW_MS;
  const window = recording.filter((r) => r.t >= peakT && r.t <= end);
  if (window.length < 3) return null;
  // Fully recorded: no gap over MAX_GAP_MS, counting the window's edges.
  let prevT = peakT;
  for (const r of window) {
    if (r.t - prevT > MAX_GAP_MS) return null;
    prevT = r.t;
  }
  if (end - prevT > MAX_GAP_MS) return null;
  // Least-squares line through ln(bpm) against time in seconds.
  const xs = window.map((r) => (r.t - peakT) / 1000);
  const ys = window.map((r) => Math.log(r.bpm));
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return null;
  const slope = num / den;
  if (slope >= 0) return null;
  return -1 / slope;
}

// The session's recovery score: { t30 (whole seconds), peaks (count used) }, or
// null when no peak is usable.
export function recoveryScore(recording) {
  const values = findPeaks(recording)
    .map((t) => t30(recording, t))
    .filter((v) => v !== null)
    .sort((a, b) => a - b);
  if (!values.length) return null;
  const mid = Math.floor(values.length / 2);
  const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  return { t30: Math.round(median), peaks: values.length };
}
