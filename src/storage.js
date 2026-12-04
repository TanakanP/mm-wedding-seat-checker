const MODE_KEY = 'mm-seat-checker:mode';
const ARRIVED_KEY = 'mm-seat-checker:arrived';

function get(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function set(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Private mode: keep working for this visit. */ }
}

export function loadMode() {
  const mode = get(MODE_KEY);
  return mode === 'register' || mode === 'usher' ? mode : null;
}
export function saveMode(mode) { set(MODE_KEY, mode); }

/** Arrivals are keyed by the party's main seat, because guest names repeat. */
export function loadArrived() {
  try { return JSON.parse(get(ARRIVED_KEY) || '{}') || {}; } catch { return {}; }
}
export function saveArrived(arrived) { set(ARRIVED_KEY, JSON.stringify(arrived)); }
