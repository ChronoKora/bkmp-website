/* Bkmp - Abschied vom Idle Drachen Dorf (30.11.2026).
 *
 * Das Spiel ist vom Netz (Kosten, zu wenige Spieler; alle Staende gesichert).
 * Beim ersten Besuch danach erscheint einmal ein grosses Fenster mit der
 * Begruendung. Gemerkt wird das pro Browser in localStorage; geht das nicht
 * (privates Fenster, gesperrter Speicher), erscheint es eben erneut - kein
 * Fehler. Unter /app (alte "Als App installieren"-Verknuepfung, die frueher
 * direkt ins Spiel fuehrte) erscheint es bei jedem Start.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'bkmp_drachendorf_abschied_v1';

  function alreadySeen() {
    try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { return false; }
  }
  function markSeen() {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch (e) { /* egal */ }
  }

  function init() {
    var overlay = document.getElementById('drachendorfAbschiedOverlay');
    var okBtn = document.getElementById('drachendorfAbschiedOk');
    if (!overlay || !okBtn) return;
    if (alreadySeen() && !window.BKMP_APP_MODE) return;

    function close() {
      markSeen();
      overlay.classList.remove('visible');
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', onKey, true);
    }
    function onKey(e) {
      if (e.key === 'Escape' && overlay.classList.contains('visible')) close();
    }

    okBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    /* capture: vor dem allgemeinen ESC-Sweep in bkmp-site.js, der nur
       "visible" entfernt und body.modal-open stehen liesse. */
    document.addEventListener('keydown', onKey, true);

    window.setTimeout(function () {
      overlay.classList.add('visible');
      document.body.classList.add('modal-open');
      try { okBtn.focus({ preventScroll: true }); } catch (e) { okBtn.focus(); }
    }, 500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
