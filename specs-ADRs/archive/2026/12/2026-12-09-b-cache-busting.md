# 2026-12-09-b. Cache busting: versioned file URLs and a startup version check

Status: implementing

## Context

GitHub Pages lets browsers cache each file for about 10 minutes, and mobile browsers can hold on to files longer (a restored tab may not reload at all). Brave on Android kept serving old app files after a push: after 1.03 was published, the desktop showed it while the phone stayed on 1.02, even across reloads. Worse, the browser caches each file separately, so a phone can run a fresh `version.js` with stale workout files: the title bar shows the new version while the app behaves like the old one. That happened during [2026-12-09-a](2026-12-09-a-workout-tuning.md), when two pushes shared version 1.02.

The version number exists so the user can tell when a new build has reached the phone ([app-architecture.md](../../../../specs/app-architecture.md#versioning)). That only works if the version shown and the code running always match.

## Decision

1. **Every app file URL carries the version.** `index.html` loads `css/app.css?v=1.03` and `js/main.js?v=1.03`, and every relative import in `docs/js/` adds the same `?v=…` (`import … from './router.js?v=1.03'`). A new version means new URLs, so the browser can't reuse any old file, and the files of one version always load together.
2. **Bumping the version updates every `?v=` with it.** The bump changes from "edit `version.js`" to "edit `version.js` and replace every `?v=<old>` in `docs/` with the new version", done as one search-and-replace, then checked: no old `?v=` may remain. The full versioning rules are written out once, in the specs (`app-architecture.md`, Versioning); the root `CLAUDE.md` and `docs/CLAUDE.md` only point there. A module imported under two different URLs loads twice, as two separate copies with separate state, so a missed import is a real bug, not just a stale file.
   - **When to bump is decided locally, by the last commit.** Before changing app files, Claude checks whether `version.js` differs from `HEAD`. If it doesn't, the current version is already committed, so the change gets a new bump, however small and whatever ADR it belongs to. If it does, this batch is already bumped. Push status isn't checked. A commit made but not yet pushed still closes the batch, so a version can be skipped on the phone; that does no harm. During 2026-12-09-a, two pushes shared 1.02 because the rule was "once per pushed batch" and the second change was counted in the first batch.
   - **This overrides "one file" for the version** (2026-11-06-c item 10, 2026-11-06-e item 8). Static imports can't read the version from a module, so the version has to be written into each import. `version.js` stays the source for the title bar and the startup check.
3. **Startup version check.** `index.html` itself can still be served from cache, and with it the old `?v=` URLs. So when the app starts, it fetches `js/version.js` bypassing the cache (`cache: 'no-store'`) and compares the version in it with the one it's running. If they differ, the app always reloads, without asking. This happens only at startup, on Monitor before anything is connected, so it can't interrupt a workout or drop a connection.
   - **The reload goes to a versioned page URL** (`index.html?v=<new version>`). A new URL can't be answered from the cached `index.html`, so the reload really fetches the new page.
   - **No reload loop.** If the page was already opened with `?v=` set to the version the server reports and still runs another version, the app doesn't reload again; it runs what it has. Without this, a browser that keeps serving stale files would reload forever. Nothing is stored: the guard lives in the URL.

## Alternatives considered

- **A service worker** that forces every request to revalidate. Rejected: it's persistent browser storage, which [app-architecture.md](../../../../specs/app-architecture.md#data-and-storage) rules out, and its own update lifecycle is a new source of stale-code bugs.
- **An import map built at startup** to add the version to each module URL. Rejected: more moving parts than plain `?v=` imports, and it needs its own list of every module.
- **Query strings only, without the startup check.** Rejected: a cached `index.html` would still load the old version's files (consistently old, but old) until the cache expires.
- **A "New version — tap to reload" banner** instead of reloading automatically. Rejected: an extra tap for no benefit, since the check only runs at startup, when reloading costs nothing.
- **Checking the version again later,** for example on returning to Monitor. Rejected: it would catch a push made while the app is open, but could reload at a bad moment. Startup only; a push made mid-session is picked up the next time the app is opened.
- **Clearing the browser cache by hand.** That's what this replaces.
- **Bumping by push status** (fetch from GitHub and compare `version.js` with `origin/main`). Rejected: needs the network and more steps; the local check against the last commit is simpler, and an extra bump costs nothing.

## Consequences

- A phone picks up a new version the next time the app is opened or reloaded after the push is live, with no cache clearing.
- Every version bump touches every JS file with imports and `index.html`, not just `version.js`. Diffs for a bump get noisier.
- The startup check costs one small request per app load. Offline, the fetch fails and the app just runs what it has.
- Specs: [app-architecture.md](../../../../specs/app-architecture.md) — a Cache busting section (versioned URLs, startup check) and a Versioning section (format, source, when and how to bump); the title-bar version bullet points to Versioning. The root `CLAUDE.md` and `docs/CLAUDE.md` point to the Versioning section instead of spelling the rules out.
- Code: `docs/index.html`, every import in `docs/js/`, and a startup check in `main.js`.

## Supersession

### Supersedes
- [2026-11-06-c](../11/2026-11-06-c-app-architecture-and-hosting.md) — item 10, "kept in one JS module" and when to bump only: `version.js` stays the source of truth for the title bar, but the version is now also written into every file URL; and a bump is triggered by the last commit, not by "every change … that will be pushed".
- [2026-11-06-e](../11/2026-11-06-e-running-a-workout.md) — item 8, "still kept in `docs/js/version.js`" and "once per pushed batch" only, same reasons.

### Superseded by
- None.

## Loose ends
- No current loose ends.
