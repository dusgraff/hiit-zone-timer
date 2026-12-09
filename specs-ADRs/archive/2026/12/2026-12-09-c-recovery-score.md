# 2026-12-09-c. Recovery score (T30), score history and recording download

Status: implementing

## Context

The app reads heart rate continuously during a workout but throws it away; the end screen shows only the total time. The user wants a fitness measure from that data that tracks how fast heart rate comes down after hard effort, and that doesn't depend on riding the workout exactly the same way each time (when the push starts, how long it lasts, how many cycles).

How fast heart rate falls after hard exercise is an established fitness marker. A plain "peak to lowest point" drop doesn't work as a generic measure: the lowest point is set by when the next push starts, not by fitness. The first ~30 s after a peak is the cleanest part of the recovery, since the next push almost never starts that soon. T30 (Imai et al., 1994) measures the rate of decline over that window: fit a straight line to the natural log of heart rate against time; T30 = −1 ÷ slope, in seconds. Lower T30 means faster recovery. Taking the log evens out the fact that heart rate falls faster from a higher peak, and using every reading in the window makes it robust to jitter.

## Decision

### Recording

- **Every heart rate reading during a workout is kept** in memory with its arrival time, from the moment the workout starts until it completes. Nothing is written to browser storage.
- **Gaps** (no reading: reconnecting, no skin contact) are simply missing from the record.

### Finding peaks

The analysis runs once, when the workout completes. It works on the whole recording and needs no knowledge of the phases, so it doesn't care when the user pushed or eased off.

1. **Smooth** the readings with a centered 5 s moving average. Smoothing is used only to find peaks; T30 uses the raw readings.
2. **A peak** is a local maximum of the smoothed heart rate that is followed by a drop of at least **8 bpm** before heart rate rises above it again. Smaller bumps are jitter and are ignored.
3. **Peaks closer than 30 s:** keep only the higher one. Without this, a small bump on the way down from a big peak can count as a second peak with an overlapping window (added while implementing).
4. **A peak is used only if** the 30 s after it are fully recorded: readings cover the whole window with no gap longer than **3 s**.

### Scoring each peak

- Take the raw readings from the peak's time to 30 s later.
- Fit a least-squares straight line to ln(heart rate) against time in seconds.
- **T30 = −1 ÷ slope**, in seconds.
- **Discard the peak** if the slope isn't negative (heart rate didn't fall over the window).

### Session score

- **The session's recovery score is the median T30** of all usable peaks, rounded to whole seconds. Median rather than mean, so one odd peak (a stray reading, an early push) doesn't move it.

### End screen

Below the total time, the end screen shows:

- **"Recovery score (T30): 212 s"** with a hint line, "Lower is better. Based on 3 peaks." (the number of peaks used).
- **No usable peaks:** "Recovery score: not enough data."
- **Steady rides** (the easy ride, [2026-12-09-d](2026-12-09-d-easy-ride-workout.md)) get no score, no chart and no history entry; their end screen keeps Download recording.
- **History chart** below the score (see Score history).

A workout that's left mid-way has no end screen, no score and no history entry.

### Score history

The score is only useful as a trend over weeks, so the app keeps a score history on the phone. This is the one thing the app stores; everything else stays in memory only.

- **Where:** `localStorage`, one key, `hiit-zone-timer.history`. Clearing the browser's site data wipes it, and that's acceptable.
- **What:** a JSON object `{ "format": 1, "entries": [...] }`. Each entry is one completed workout with a score: date and time (ISO), workout name, profile name, T30 in whole seconds, and the number of peaks used. Workouts with "not enough data" add no entry.
- **When:** the entry is added when the workout completes, before the end screen is shown.
- **Size:** at most 500 entries; when full, the oldest is dropped.
- **Format number, separate from the app version.** `format` is a plain integer that changes only when the stored data's shape changes; the app version changes on every update and would wipe history each time. The app declares the format it uses in its code.
- **Incompatible data is wiped, never migrated.** On reading, if the key is missing, isn't valid JSON, or its `format` isn't the app's format, the app discards it and starts an empty history. Losing history on a format change is accepted, so there's no migration code.

### History chart

On the end screen, below the score:

- **A line chart of T30 over time for the same workout** (same workout name), including the session just finished, which is highlighted. Scores from different workouts aren't mixed, since a harder session can shift the score.
- **Points in date order,** evenly spaced, with the first and last dates labelled under the axis. The y-axis is T30 in seconds, labelled "lower is better".
- **Drawn as inline SVG** in the app's colors, no chart library.
- **One entry only** (the first session of that workout): no chart, just "History starts today."

### Download recording

The end screen has a **Download recording** button (secondary style), so real rides can be checked and the starting values tuned.

- **CSV file,** one line per reading: `seconds,bpm`, where seconds is the time since the workout started (to 0.1 s). A header line names the columns. Gaps show as missing lines, not as blank values.
- **Suggested file name:** `hiit-YYYY-MM-DD-HHMM-<workout>.csv`, using the workout's start time (local) and its name in lowercase with spaces and `·` turned into hyphens, for example `hiit-2026-12-09-1432-hiit-3-cycles-zone-4.csv`. Set with the link's `download` attribute.
- **A file download, not browser storage.** The file goes wherever the phone saves downloads; the app keeps nothing, so the "nothing stored in the browser" rule still holds.
- **Available until the end screen is left.** After that the recording is gone, like everything else.

### Starting values

The 5 s smoothing, 8 bpm peak drop, 30 s peak spacing, 3 s maximum gap and 30 s window are starting values, to be tuned on the bike. The 30 s window is T30's definition and should stay unless there's a strong reason.

## Alternatives considered

- **Drop over a fixed window after the work phase ends** (heart rate at the start of recovery minus 60 s later). Rejected: it ties the measure to the phase timing and to riding each cycle the same way, which the user doesn't want to depend on.
- **Peak to lowest point before heart rate rises again.** Rejected: the lowest point depends on when the next push starts, so starting a push earlier makes the score look worse.
- **Simple drop rate** (peak minus heart rate 30 s later, ÷ 30). Rejected: uses two readings, so one noisy reading skews it. T30 uses the whole window and is the published method.
- **Heart rate recovery after the workout ends** (drop at 1 and 2 min into a cool-down). Not chosen for now: the app has no cool-down ([2026-12-09-a](2026-12-09-a-workout-tuning.md)) and the workout ends when the last recovery runs out, so it would mean recording past the end. Could be added later.
- **Mean T30 instead of median.** Rejected: with only 3–5 peaks, one bad peak would move the mean a lot.
- **No history; the user writes scores down.** Rejected: the trend is the point of the score, and a small stored list is easy to keep.
- **Store history in a cookie.** Rejected: cookies are sent to the server with every request (useless on GitHub Pages) and hold about 4 KB. `localStorage` is cleared the same way ("Cookies and site data") and is simpler to use.
- **Tie stored data to the app version.** Rejected: the app version changes with every update, which would wipe history each time. A separate format number changes only when the data's shape does.
- **Migrate old history formats.** Rejected: migration code is the complicated part of stored data, and losing a few weeks of scores is acceptable.
- **Chart every workout together.** Rejected: scores are most comparable between the same workout.
- **Show the T30 of every peak.** Not chosen for now: one number is what's tracked over weeks; per-peak values can be added if wanted.

## Consequences

- **Specs:** workouts.md gets a Recovery score section (score, history chart, Download recording) and the end screen changes. app-architecture.md's Data and storage changes from "nothing is stored in the browser" to "only the score history is stored", with its format rule, and notes that the heart rate record is kept in memory for the workout and discarded with it.
- **Code:** a new analysis module in `docs/js/` (recording, smoothing, peak finding, T30), a small history module (read, validate format, append, cap, wipe), and the SVG chart. The workout screen keeps the readings and shows the score, chart and Download recording button on the end screen. Version bump per the usual rules.
- **First stored data.** Any future stored data follows the same pattern: its own format number, wiped when incompatible.
- **The score is not workout-proof.** A harder effort before a peak tends to give a faster early drop, so the score is most comparable between similar workouts. It is far less sensitive to timing than the alternatives, which is the point.

## Supersession

### Supersedes
- [2026-11-06-c](../11/2026-11-06-c-app-architecture-and-hosting.md) — item 8's "No browser storage" rule, partially: the score history may be stored in `localStorage`. Everything else stays in memory only.

### Superseded by
- None.

## Loose ends

- **Peak detection on the warm-up.** The warm-up's climb from rest may produce a peak if heart rate overshoots and settles. Probably harmless (it either qualifies as a real recovery or fails the 8 bpm rule). Tracked, waiting on data: once the user has a few CSVs from Download recording, check them for warm-up peaks and tune the starting values (smoothing, peak drop, peak spacing, maximum gap) at the same time. Doesn't block acceptance; must be resolved before this ADR is `implemented`.
