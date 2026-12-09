// Score history in localStorage (specs/workouts.md#score-history), the only thing
// the app stores (specs/app-architecture.md#data-and-storage).
//
// Stored as { format, entries }. FORMAT changes only when the stored shape does,
// never with the app version. Data that's missing, invalid or in another format
// is discarded, never migrated.

const KEY = 'hiit-zone-timer.history';
const FORMAT = 1;
const MAX_ENTRIES = 500;

// Entries: { date (ISO), workout (name), profile (name), t30 (s), peaks }.
export function loadHistory() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(KEY));
  } catch (_) {
    // Invalid JSON, or storage unavailable: treated as no history.
  }
  if (data && data.format === FORMAT && Array.isArray(data.entries)) return data.entries;
  try {
    localStorage.removeItem(KEY);
  } catch (_) {}
  return [];
}

// Appends an entry (dropping the oldest past MAX_ENTRIES) and returns the entries.
export function addToHistory(entry) {
  const entries = loadHistory();
  entries.push(entry);
  while (entries.length > MAX_ENTRIES) entries.shift();
  try {
    localStorage.setItem(KEY, JSON.stringify({ format: FORMAT, entries }));
  } catch (_) {
    // Storage full or unavailable: the score still shows, it just isn't kept.
  }
  return entries;
}
