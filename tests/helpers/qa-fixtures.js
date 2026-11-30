/* The one shared Playwright fixture file every Stage-1 spec imports from.
   Boots a fresh, isolated mock backend (store + local static/API server +
   Supabase-domain network interception) per test, seeded from one of the
   Teststand A-E fixtures - see tests/fixtures/teststands.js. Nothing here
   ever talks to the real Supabase project; supabase.js/index.html are never
   modified, only the network calls they make are intercepted from the test
   side (see CLAUDE.md Phase 7.2 report for why this shape was chosen over a
   dedicated QA Supabase project). */

/* base kommt seit der Sicherheitsverstaerkung vor Phase-3-Abschluss
   (24.07.2026) aus network-guard.js statt direkt aus @playwright/test - das
   ist ein bereits um die globale Netzwerksperre erweitertes `test`-Objekt
   (siehe dort). Diese Datei muss dafuer sonst nichts aendern: base.test/
   base.expect verhalten sich exakt gleich, nur mit der Sperre als
   zusaetzlicher, automatischer Vorfahren-Fixture. */
const base = require('./network-guard');
const { createStore, seedStore } = require('../mock/store');
const { route: mockRoute } = require('../mock/router');
const { createTestServer } = require('../mock/server');
const { TESTSTANDS } = require('../fixtures/teststands');

const SUPABASE_HOST_PATTERN = 'https://zgknyrwzpohvfdweomxf.supabase.co/**';
/* Must track the REAL wall clock, not a fixed historical date: every mocked
   session's expires_at is computed from this virtual clock, but the browser's
   own (unmocked, unless useFakeClock installs Playwright's clock) Date.now()
   is what supabase-js actually compares against when deciding whether a
   persisted session needs a refresh. A fixed past/future date made every
   token look expired from the browser's perspective - supabase-js still
   completed a same-session refresh during an active login, but discarded the
   session outright on a fresh page load/reload, silently logging the test
   player back out. Found via an 18/18-failing first smoke run, not guessed. */
const DEFAULT_START_TIME_MS = Date.now();

const test = base.test.extend({
  teststand: ['A', { option: true }],
  startTimeMs: [DEFAULT_START_TIME_MS, { option: true }],
  useFakeClock: [false, { option: true }],

  fixtureData: async ({ teststand, startTimeMs }, use) => {
    const factory = TESTSTANDS[teststand];
    if (!factory) throw new Error(`Unknown teststand "${teststand}" - expected one of ${Object.keys(TESTSTANDS).join(', ')}`);
    await use(factory(startTimeMs));
  },

  store: async ({ fixtureData }, use) => {
    const store = createStore(fixtureData.startTimeMs);
    seedStore(store, fixtureData);
    await use(store);
  },

  qaBaseURL: async ({ store }, use) => {
    const server = createTestServer(store);
    const baseURL = await server.listen();
    await use(baseURL);
    await server.close();
  },

  /* Routed on the CONTEXT, not the single `page` fixture: a page.route()
     only covers that one page object, but save-load.spec.js's multi-tab
     test opens a second page via context.newPage() to check that a change
     saved in one tab is visible in another after reload - that second page
     needs the exact same interception or its requests would go straight to
     the real network (found while writing that test, not after it failed). */
  context: async ({ context, store }, use) => {
    /* 30.11.2026: Das Abschieds-Fenster zum Idle-Dorf (js/ui/bkmp-drachendorf-
       abschied.js) gilt in allen Tests als schon gesehen, sonst liegt es ueber
       jeder Seite. tests/e2e/drachendorf-offline.spec.js prueft es selbst:
       ?abschied=1 loescht die Markierung (Fenster erscheint), ?abschied=bleibt
       laesst sie unangetastet. */
    await context.addInitScript(() => {
      try {
        // nur im Hauptfenster: der leere <iframe> der Seite (about:blank, gleiche
        // Herkunft) wuerde die Markierung sonst ohne Parameter neu setzen.
        if (window.top !== window) return;
        const m = /[?&]abschied=(\w+)/.exec(location.search);
        if (!m) localStorage.setItem('bkmp_drachendorf_abschied_v1', '1');
        else if (m[1] === '1') localStorage.removeItem('bkmp_drachendorf_abschied_v1');
      } catch (e) { /* egal */ }
    });
    await context.route(SUPABASE_HOST_PATTERN, async (route) => {
      const request = route.request();
      const method = request.method();
      if (method === 'OPTIONS') {
        return route.fulfill({
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
            'Access-Control-Allow-Headers': '*'
          }
        });
      }
      let body;
      const postData = request.postData();
      if (postData) {
        try { body = JSON.parse(postData); } catch (e) { body = postData; }
      }
      const result = mockRoute(store, { method, url: request.url(), headers: request.headers(), body });
      await route.fulfill({
        status: result.status,
        headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(result.json)
      });
    });

    /* Echter, vorher nie bemerkter Lueckenfund (Sicherheitsverstaerkung
       24.07.2026, siehe CLAUDE.md): der Kommentar oben am Dateikopf
       behauptete "Nothing here ever talks to the real Supabase project" -
       stimmte fuer normale HTTP-Anfragen (siehe context.route() oben), aber
       NICHT fuer das Realtime-WebSocket. supabase-js versucht bei JEDEM
       Idle-Dorf-Oeffnen unbedingt eine Verbindung zu wss://<prod-host>/
       realtime/v1/websocket - das ging bisher, unbeobachtet, tatsaechlich
       an den ECHTEN Produktions-Host (schlug dort vermutlich lautlos fehl/
       wurde nie beobachtet, da kein Test je page.on('websocket') darauf
       geprueft hat). Erst network-guard.js's neue globale Sperre (siehe
       dort) hat das beim ersten vollen Regressionslauf sichtbar gemacht -
       nicht als falscher Fehlalarm, sondern als echten, jetzt geschlossenen
       Luecke. Fix: exakt dieselbe Domain wie oben wird jetzt auch fuers
       WebSocket lokal gemockt (kein connectToServer() => Playwright oeffnet
       den Socket rein clientseitig, ohne jede echte Verbindung) - stiller,
       nachrichtenloser No-Op-Accept, identisches Prinzip wie der bestehende
       Realtime-Handshake in tests/mock/server.js ("kein Framing/Message-
       Handling, bleibt nur still verbunden"). */
    await context.routeWebSocket(/^wss:\/\/zgknyrwzpohvfdweomxf\.supabase\.co\//, () => {});

    await use(context);
  },

  qaClock: async ({ page, useFakeClock, fixtureData }, use) => {
    if (useFakeClock) await page.clock.install({ time: fixtureData.startTimeMs });
    await use({
      async advance(store, ms) {
        store.clock.advance(ms);
        if (useFakeClock) await page.clock.fastForward(ms);
      }
    });
  }
});

const expect = base.expect;

/* IMPORTANT: .joke-overlay (mcNameOverlay/idleDorfOverlay/...) shows/hides
   via a "visible" CSS class that only flips opacity+pointer-events (see
   style.css:416-423) - display:flex stays on unconditionally, so the
   element always has a non-empty bounding box. Playwright's built-in
   visible/hidden actionability state does NOT look at opacity, so
   locator.waitFor({state:'visible'|'hidden'}) is a no-op false-positive
   here regardless of the real open/closed state. Assert on the "visible"
   class directly instead - found by an 18/18-failing first smoke run, not
   a mock-backend bug. */
async function loginThroughForm(page, fixtureData) {
  const overlay = page.locator('#mcNameOverlay');
  await base.expect(overlay).toHaveClass(/visible/, { timeout: 15000 });
  await page.locator('#mcAuthName').fill(fixtureData.displayName);
  await page.locator('#mcAuthPassword').fill(fixtureData.password);
  await page.locator('#mcAuthSubmit').click();
  await base.expect(overlay).not.toHaveClass(/visible/, { timeout: 15000 });
}

/* bkmpIdleOpenModal() adds the "visible" class to #idleDorfOverlay BEFORE
   awaiting bkmpIdleEnsureConfigLoaded()/bkmpIdleLoadOrInitState() (idledorf.js
   ~2286-2308) - intentional, so the window appears instantly while content
   loads behind an "idle-dorf-loading" class instead of popping in late. That
   means a test asserting only on the "visible" class can still see
   bkmpIdleState as null for a brief window - found because every test that
   read bkmpIdleState right after opening intermittently crashed with
   "Cannot read properties of null". Wait for the real readiness signal
   instead of the class alone. */
async function waitForIdleStateReady(page) {
  // bkmpIdleState is declared with `let` at the top of a classic script
  // (js/core/bkmp-idle-state.js) - a global LEXICAL binding, not a `window`
  // property, so `window.bkmpIdleState` is always undefined even once it's
  // set. Reference the bare name instead (resolves fine via the page's
  // global scope). Found because the fix for the null-state race above
  // itself timed out 15s instead of resolving quickly.
  await page.waitForFunction(() => typeof bkmpIdleState !== 'undefined' && bkmpIdleState != null, null, { timeout: 15000 });
}

/* bkmpIdleCurrentDragon is only assigned by bkmpIdleSpawnDragon(), called
   AFTER bkmpIdleState finishes loading (idledorf.js's bkmpIdleOpenModal:
   offline-progress claim, then "if (!bkmpIdleCurrentDragon)
   bkmpIdleSpawnDragon()") - waitForIdleStateReady alone still leaves a real
   (if brief) window where bkmpIdleCurrentDragon is null. Any combat test
   that reads it via a raw page.evaluate() right after opening can hit that
   window - DOM-assertion-based tests (expect(locator)...) accidentally
   survive it because Playwright's own polling/retry buys enough time,
   which is what let this race go unnoticed in earlier suites. */
async function waitForDragonReady(page) {
  await page.waitForFunction(() => typeof bkmpIdleCurrentDragon !== 'undefined' && bkmpIdleCurrentDragon != null, null, { timeout: 15000 });
}

/* DEFAULT entry point for Stage-1 functional tests: the plain marketing
   site (no ?app=idledorf), logging in through the real "Wer bist du?" form
   and then clicking the real #idleDorfButton CTA - no shortcut/bypass.

   Deliberately NOT app-mode: found via the first smoke run that
   ?app=idledorf forces the COMPACT mobile-style nav (System A/System B's
   "Mehr" overflow sheet) UNCONDITIONALLY, regardless of viewport width (see
   js/core/bkmp-app-mode-bootstrap.js's BKMP_APP_MODE-gated setup, and
   CLAUDE.md's Phase 7.0 "Nachtrag 21.07.2026" - the compact nav is only
   *disabled* on wide viewports when BKMP_APP_MODE is false). At a normal
   desktop viewport on the plain site, all 15 tabs render flat and directly
   clickable (Phase 7.1 Stage 3's ".idle-dorf-tab-group display:contents on
   desktop too" - System C). Use openAppMode() instead for mobile/app-mode-
   specific tests where the compact nav + "Mehr" sheet IS the thing under
   test. */
async function openAndLogin(page, qaBaseURL, fixtureData) {
  await page.goto(qaBaseURL + '/');
  await loginThroughForm(page, fixtureData);
  const idleDorfOverlay = page.locator('#idleDorfOverlay');
  await page.locator('#idleDorfButton').click();
  await base.expect(idleDorfOverlay).toHaveClass(/visible/, { timeout: 15000 });
  await waitForIdleStateReady(page);
}

/* App-mode entry point (auto-opens the idle-dorf overlay, see index.html's
   early BKMP_APP_MODE detection) - use for mobile/compact-nav-specific
   tests, not general desktop navigation (see openAndLogin's comment).

   Real app behavior, not a mock artifact: bkmpIdleOpenModal() (idledorf.js:
   2268) only opens #idleDorfOverlay when a name already resolves; if empty
   it just clicks #mcNameBadge to show the login form and RETURNS - it is
   never re-invoked after a successful login (confirmed by reading
   js/core/bkmp-app-mode-bootstrap.js:257-270's one-shot boot() and
   mcAuthSubmitHandler in js/core/bkmp-site.js, which never calls
   bkmpIdleOpenModal() itself). So on a genuinely first-time, no-session
   app-mode visit, logging in does NOT automatically open the idle-dorf - a
   second trigger (here: reload, which re-runs boot() with the now-resolved
   session) is needed. This is a real, if minor, UX rough edge worth flagging
   in the Stage-1 report, not something to silently paper over. */
async function openAppMode(page, qaBaseURL, fixtureData) {
  await page.goto(qaBaseURL + '/?app=idledorf');
  await loginThroughForm(page, fixtureData);
  const idleDorfOverlay = page.locator('#idleDorfOverlay');
  if (!/visible/.test(await idleDorfOverlay.getAttribute('class'))) {
    await page.reload();
  }
  await base.expect(idleDorfOverlay).toHaveClass(/visible/, { timeout: 15000 });
  await waitForIdleStateReady(page);
}

/* QA-Grundlage Phase 2 (24.07.2026) - gemeinsamer Browserfehler-Sammler.
   Bisher hatte nur eine Teilmenge der Spec-Dateien eigene, leicht
   unterschiedliche page.on('console'/'pageerror')-Mitschnitte gebaut (siehe
   CLAUDE.md-Bericht) - dieser Helfer buendelt console.error/pageerror/
   unbehandelte Promise-Rejections/fehlgeschlagene Requests/HTTP 4xx-5xx an
   EINER Stelle, mit einer bewusst KLEINEN, dokumentierten Allowlist (kein
   pauschales Ignorieren). Bestehende, bereits gruene Spec-Dateien mit
   eigenem Muster wurden NICHT rueckwirkend umgebaut (Risiko/Aufwand fuer
   diese Phase nicht gerechtfertigt) - neue Tests sollten das hier nutzen. */
const KNOWN_HARMLESS_CONSOLE_PATTERNS = [
  // Marketing-Seiten-Datenlader warnen bewusst (console.warn, nicht error),
  // wenn eine der optionalen Referenztabellen im Mock leer ist (siehe
  // tests/mock/reference-data.js) - kein Fehler, nur ein Hinweis.
  /Supabase enthaelt keine /
];

function attachErrorCapture(page) {
  const consoleErrors = [];
  const failedRequests = [];
  const httpErrors = [];
  page.on('pageerror', err => consoleErrors.push('pageerror: ' + String(err)));
  page.on('console', msg => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (KNOWN_HARMLESS_CONSOLE_PATTERNS.some(re => re.test(text))) return;
    consoleErrors.push(text);
  });
  page.on('requestfailed', req => {
    failedRequests.push(`${req.method()} ${req.url()} :: ${req.failure() && req.failure().errorText}`);
  });
  page.on('response', res => {
    if (res.status() >= 400) httpErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
  });
  return {
    consoleErrors, failedRequests, httpErrors,
    assertClean(context) {
      base.expect(consoleErrors, `${context || ''}: Konsolenfehler:\n${consoleErrors.join('\n')}`).toEqual([]);
      base.expect(failedRequests, `${context || ''}: fehlgeschlagene Requests:\n${failedRequests.join('\n')}`).toEqual([]);
      base.expect(httpErrors, `${context || ''}: HTTP-Fehlerantworten:\n${httpErrors.join('\n')}`).toEqual([]);
    }
  };
}

module.exports = {
  test, expect, openAndLogin, openAppMode, waitForIdleStateReady, waitForDragonReady, SUPABASE_HOST_PATTERN,
  attachErrorCapture, KNOWN_HARMLESS_CONSOLE_PATTERNS
};
