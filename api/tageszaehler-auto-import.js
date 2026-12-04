/* ============================================================
   Bkmp - Tageszaehler-Import automatisch (04.12.2026)

   Wunsch des Inhabers: Die Tage aus dem Kontoauszug sollen ohne Klick auf der Website landen
   ("dass ich den Punkt nicht mehr machen muesste"). ChronoKit liest den Kontoauszug im Spiel;
   sein Server (chronokit-mimis.vercel.app, lib/bk.js) schickt jeden fertigen Tag hierher - als
   dieselbe Importdatei (bkmp-tageszaehler-import, Version 2), die man sonst im Admin-Reiter
   "Tageszaehler-Import" hochlaedt.

   Ablauf wie in der Admin-Seite, mit denselben Regeln (js/admin/bkmp-tageszaehler-import-core.js):
     Datei pruefen -> Vorschau (tageszaehler_import_preview) -> Zuordnung (fruehere Importe zuerst,
     dann die Grundzuordnung) -> Plan -> Auftrag -> Uebernahme (tageszaehler_import_apply).
   Was sonst ein Mensch entscheidet, ist hier fest und vorsichtig:
     * Steht an dem Tag schon eine von Hand erfasste Einnahme derselben Kategorie: diese Zeile wird
       NICHT gebucht (keine doppelte Zaehlung), der Tag kommt als "pruefen" zurueck.
     * Frueher importiert, aber auf der Website geloescht: bleibt geloescht ("pruefen").
   Alles andere (neu, Aenderung, entfaellt, unveraendert) wie in der Admin-Seite; eine Wiederholung
   bucht nichts doppelt (feste batch_id aus Konto, Tagen, Revisionen und Fingerabdruecken).

   Braucht in Vercel: SUPABASE_SERVICE_ROLE_KEY (gibt es schon) und TZ_IMPORT_TOKEN (neu, lang
   und zufaellig; derselbe Wert steht beim ChronoKit-Server als BK_IMPORT_TOKEN). In der Datenbank
   muss sql/20261204-tageszaehler-auto-import.sql ausgefuehrt sein (Server darf importieren).

   Antwort: {ok:true, days:[{date, status:'gebucht'|'pruefen', note}], result}
            {ok:false, error, text} bei Fehlern (der ChronoKit-Server versucht es spaeter erneut).
   ============================================================ */

const crypto = require('crypto');
const core = require('../js/admin/bkmp-tageszaehler-import-core.js');

const SUPABASE_URL = 'https://zgknyrwzpohvfdweomxf.supabase.co';
/* Nur dieses Konto kommt automatisch (das Chest-Shop-Hauptkonto aus ChronoKit). */
const KONTEN = ['chestshop-hauptkonto'];

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

/* Konstante Laufzeit beim Vergleich des Schluessels. */
function sameToken(given, wanted) {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(String(wanted || ''));
  return a.length === b.length && b.length >= 32 && crypto.timingSafeEqual(a, b);
}

/* Feste Auftragsnummer: gleiche Tage mit gleicher Revision -> gleiche Nummer (Wiederholung
   bucht nichts doppelt, siehe tageszaehler_import_batches). */
function batchId(file) {
  const text = file.konto + '|' + file.days.map(d => d.date + ':' + d.revisionId + ':' + d.fingerprint).join('|');
  const h = crypto.createHash('sha256').update(text).digest('hex');
  return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32);
}

async function rpc(env, fn, args) {
  const res = await env.fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: env.key, Authorization: `Bearer ${env.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = new Error((data && (data.message || data.code)) || ('rpc ' + fn + ' ' + res.status));
    e.status = res.status;
    throw e;
  }
  return data;
}

/* Die zuletzt verwendete Website-Kategorie je Zaehler-Kategorie (aus allen frueheren Importen),
   wie sie sich die Admin-Seite im Browser merkt - hier aus der Datenbank. */
async function remembered(env) {
  const res = await env.fetch(`${SUPABASE_URL}/rest/v1/tageszaehler_import_lines?select=counter_category_id,website_category,imported_at&kind=eq.einnahme&website_category=not.is.null&order=imported_at.desc&limit=1000`, {
    headers: { apikey: env.key, Authorization: `Bearer ${env.key}` }
  });
  if (!res.ok) return {};
  const rows = await res.json().catch(() => []);
  const out = {};
  (Array.isArray(rows) ? rows : []).forEach(r => {
    if (r && r.counter_category_id && r.website_category && !out[r.counter_category_id]) out[r.counter_category_id] = r.website_category;
  });
  return out;
}

/* Ein Durchlauf: Vorschau, Plan mit festen Entscheidungen, Uebernahme. */
async function importOnce(env, file) {
  const dates = file.days.map(d => d.date);
  const preview = await rpc(env, 'tageszaehler_import_preview', { p_konto: file.konto, p_dates: dates });
  const earlier = await remembered(env);
  const mapping = core.suggestMapping(file, preview, earlier);
  // Zaehler-Kategorien ohne jede fruehere Zuordnung (weder Import noch Grundzuordnung): sie
  // landen wie in der Admin-Seite unter "Custom", der Tag kommt aber zum Pruefen zurueck.
  const assigned = new Set(Object.keys(core.DEFAULT_MAPPING).concat(Object.keys(earlier),
    ((preview && preview.imports) || []).map(i => i.counter_category_id)));
  // erst ohne Entscheidungen planen, dann jede offene Entscheidung vorsichtig treffen
  const first = core.buildPlan(file, preview, mapping, {});
  const choices = {};
  first.days.forEach(d => d.lines.concat(d.expenseLines).forEach(l => {
    if (l.needsChoice) choices[l.key] = 'skip';
  }));
  const plan = core.buildPlan(file, preview, mapping, choices);
  if (plan.needsExpenseSql) {
    const e = new Error('missing_sql: Ausgaben-Erweiterung (sql/20261019-tageszaehler-ausgaben.sql) fehlt');
    e.code = 'missing_sql';
    throw e;
  }
  let result = null;
  if (plan.hasChanges) {
    result = await rpc(env, 'tageszaehler_import_apply', {
      p_batch_id: batchId(file), p_snapshot: preview.snapshot, p_request: core.buildRequest(plan)
    });
  }
  const days = plan.days.map(d => {
    const notes = [];
    let check = false;
    d.lines.concat(d.expenseLines).forEach(l => {
      const name = l.categoryName || l.label || l.categoryId;
      if (l.needsChoice) {
        check = true;
        notes.push(name + (l.kind === 'deleted' ? ': auf der Website gelöscht, bleibt gelöscht'
          : ': schon von Hand eingetragen, nicht gebucht'));
      } else if (l.kind === 'older') {
        notes.push(name + ': neuere Revision schon auf der Website');
      }
      if (!l.expense && l.website === 'Custom' && l.action !== 'skip' && l.kind !== 'remove') {
        if (!assigned.has(l.categoryId)) {
          check = true;
          notes.push(name + ': noch keine Website-Kategorie, als „Custom“ gebucht');
        } else {
          notes.push(name + ' als „Custom“ gebucht');
        }
      }
    });
    return { date: d.date, status: check ? 'pruefen' : 'gebucht', note: notes.join(' · ').slice(0, 300) };
  });
  return { days, result };
}

async function handler(req, res, options) {
  const env = {
    fetch: (options && options.fetch) || ((url, init) => fetch(url, init)),
    key: process.env.SUPABASE_SERVICE_ROLE_KEY
  };
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method_not_allowed' });
  const auth = req.headers.authorization || '';
  if (!sameToken(auth.startsWith('Bearer ') ? auth.slice(7) : '', process.env.TZ_IMPORT_TOKEN)) {
    return send(res, 401, { ok: false, error: 'unauthorized' });
  }
  if (!env.key) {
    return send(res, 500, { ok: false, error: 'server_not_configured', text: 'SUPABASE_SERVICE_ROLE_KEY fehlt.' });
  }
  let file;
  try {
    const text = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    file = core.parseImportFile(text);
  } catch (e) {
    return send(res, 400, { ok: false, error: 'invalid_file', text: String(e && e.message || e).slice(0, 300) });
  }
  if (!KONTEN.includes(file.konto)) {
    return send(res, 400, { ok: false, error: 'invalid_konto', text: 'Konto ' + file.konto + ' kommt nicht automatisch.' });
  }
  try {
    let done;
    try {
      done = await importOnce(env, file);
    } catch (e) {
      // Zwischen Vorschau und Uebernahme hat sich etwas geaendert: einmal neu planen.
      if (!/stale_preview/.test(String(e && e.message))) throw e;
      done = await importOnce(env, file);
    }
    return send(res, 200, { ok: true, days: done.days, result: done.result });
  } catch (e) {
    const info = core.errorText(e);
    return send(res, 502, { ok: false, error: info.code, text: info.text });
  }
}

module.exports = (req, res) => handler(req, res);
module.exports.handler = handler;
module.exports.batchId = batchId;
