// App entry point: wires up the menu, button click sound, screens and the heart rate connection.
// See specs/app-architecture.md.

import { heartRate, STATE } from './bluetooth.js?v=1.05';
import { startRouter, goTo } from './router.js?v=1.05';
import { setUpMenu } from './menu.js?v=1.05';
import { setUpMonitor } from './monitor.js?v=1.05';
import { setUpProfileScreen } from './profile-screen.js?v=1.05';
import { setUpWorkoutScreens } from './workout-screen.js?v=1.05';
import { setUpClickSound } from './sounds.js?v=1.05';
import { VERSION } from './version.js?v=1.05';

document.getElementById('app-version').textContent = ' - ' + VERSION;

// Startup version check (specs/app-architecture.md#cache-busting): if the server
// has a newer version than the one running, reload to a versioned page URL the
// browser can't answer from its cache. Runs once, at startup only.
async function checkVersion() {
  try {
    // version.js next to this module, without our ?v=, straight from the server.
    const url = new URL('./version.js', import.meta.url);
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return;
    const match = (await response.text()).match(/VERSION\s*=\s*'([^']+)'/);
    if (!match || match[1] === VERSION) return;
    const serverVersion = match[1];
    // Loop guard: already reloaded for this version and still stale -> run as is.
    if (new URLSearchParams(location.search).get('v') === serverVersion) return;
    location.replace(location.pathname + '?v=' + encodeURIComponent(serverVersion));
  } catch (_) {
    // Offline or blocked: run what we have.
  }
}
checkVersion();

setUpMenu();
setUpClickSound();
setUpMonitor();
setUpProfileScreen();
setUpWorkoutScreens();

// App-wide connection handling: a banner on every screen while reconnecting,
// and back to Monitor when a connection is lost for good.
const banner = document.getElementById('reconnecting-banner');
heartRate.addEventListener('statechange', ({ detail: { state, reason } }) => {
  banner.hidden = state !== STATE.RECONNECTING;
  if (state === STATE.DISCONNECTED && reason === 'lost') goTo('monitor');
});

startRouter();
