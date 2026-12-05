/* ============================================================
   Bkmp - SW-Besucher automatisch aus ChronoKit (05.12.2026)

   Wunsch des Inhabers: Die taeglichen Besucher von /sw bk auf CB1 bis CB6 sollen nicht mehr von
   Hand in der Admin-Seite ("SW-Besucher") landen. ChronoKit liest sie im Spiel aus dem /sw-Menue
   ("Besuche letzte 24h" und den Top-5-Platz); sein Server (chronokit-mimis.vercel.app, lib/sw.js)
   schickt jeden Tag, fuer den alle 6 CBs gelesen sind, hierher.

   Eingetragen wird ueber public.sw_daily_stats_auto (sql/20261205-sw-besucher-auto.sql):
     * neuer Tag -> eingetragen, Quelle "chronokit";
     * Tag, den die Automatik schon eingetragen hat -> aktualisiert (ein spaeterer, genauerer Wert);
     * von Hand eingetragener Tag -> bleibt, wie er ist ("pruefen").

   Derselbe Schluessel wie beim Tageszaehler-Import (TZ_IMPORT_TOKEN; beim ChronoKit-Server
   BK_IMPORT_TOKEN), dazu SUPABASE_SERVICE_ROLE_KEY. Nichts Neues in Vercel noetig.

   Eingabe: {format:'chronokit-sw-besucher', version:1, tage:[{datum, cb1:{besucher, rang}, ...}]}
   Antwort: {ok:true, days:[{date, status:'gebucht'|'pruefen', note}]}
            {ok:false, error, text} bei Fehlern (der ChronoKit-Server versucht es spaeter erneut).
   ============================================================ */

const crypto = require('crypto');

const SUPABASE_URL = 'https://zgknyrwzpohvfdweomxf.supabase.co';
const FORMAT = 'chronokit-sw-besucher';
const CBS = ['cb1', 'cb2', 'cb3', 'cb4', 'cb5', 'cb6'];
const RANKS = ['1', '2', '3', '4', '5', 'not_in_top5'];
const MAX_DAYS = 14;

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

/* Die Datei pruefen: 1 bis 14 Tage, je ein echtes Datum und alle 6 CBs mit einer ganzen Zahl. */
function parseFile(body) {
  const file = typeof body === 'string' ? JSON.parse(body) : body;
  if (!file || file.format !== FORMAT || file.version !== 1 || !Array.isArray(file.tage)
      || file.tage.length < 1 || file.tage.length > MAX_DAYS) {
    throw new Error('Keine SW-Besucher-Datei (Format ' + FORMAT + ', Version 1, 1 bis ' + MAX_DAYS + ' Tage).');
  }
  const seen = new Set();
  return file.tage.map(tag => {
    const datum = String(tag && tag.datum || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || Number.isNaN(Date.parse(datum + 'T00:00:00Z')) || seen.has(datum)) {
      throw new Error('Ungueltiges oder doppeltes Datum: ' + datum.slice(0, 20));
    }
    seen.add(datum);
    const out = { datum };
    for (const cb of CBS) {
      const one = tag[cb];
      const n = one && one.besucher;
      if (!Number.isSafeInteger(n) || n < 0 || n > 1000000) {
        throw new Error(datum + ': ' + cb.toUpperCase() + ' ohne gueltige Besucherzahl.');
      }
      out[cb] = { besucher: n, rang: RANKS.includes(one.rang) ? one.rang : null };
    }
    return out;
  });
}

async function handler(req, res, options) {
  const doFetch = (options && options.fetch) || ((url, init) => fetch(url, init));
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method_not_allowed' });
  const auth = req.headers.authorization || '';
  if (!sameToken(auth.startsWith('Bearer ') ? auth.slice(7) : '', process.env.TZ_IMPORT_TOKEN)) {
    return send(res, 401, { ok: false, error: 'unauthorized' });
  }
  if (!key) {
    return send(res, 500, { ok: false, error: 'server_not_configured', text: 'SUPABASE_SERVICE_ROLE_KEY fehlt.' });
  }
  let tage;
  try {
    tage = parseFile(req.body || {});
  } catch (e) {
    return send(res, 400, { ok: false, error: 'invalid_file', text: String(e && e.message || e).slice(0, 300) });
  }
  try {
    const r = await doFetch(`${SUPABASE_URL}/rest/v1/rpc/sw_daily_stats_auto`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_tage: tage })
    });
    const data = await r.json().catch(() => null);
    if (!r.ok || !Array.isArray(data)) {
      const text = (data && (data.message || data.code)) || ('Status ' + r.status);
      return send(res, 502, { ok: false, error: 'database', text: String(text).slice(0, 300) });
    }
    return send(res, 200, { ok: true, days: data });
  } catch (e) {
    return send(res, 502, { ok: false, error: 'database', text: String(e && e.message || e).slice(0, 300) });
  }
}

module.exports = (req, res) => handler(req, res);
module.exports.handler = handler;
module.exports.parseFile = parseFile;
