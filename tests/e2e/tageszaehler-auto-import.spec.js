/* Tageszaehler-Import automatisch (04.12.2026): sql/20261204-tageszaehler-auto-import.sql und
   api/tageszaehler-auto-import.js gegen ECHTES Postgres (PGlite).

   Geprueft wird:
     * die Datenbank laesst ausser aktiven Admins jetzt auch den Server (service_role) importieren,
       anon und angemeldete Nicht-Admins weiterhin nicht;
     * der Endpunkt prueft den Schluessel, bucht einen neuen Tag (Einnahme + Ausgabe), bucht bei
       Wiederholung nichts doppelt, aktualisiert bei neuer Revision, und laesst eine Zeile liegen,
       wenn am selben Tag schon eine von Hand erfasste Einnahme derselben Kategorie steht.
   Reine Datenbank-/Node-Tests, kein Browser: laufen nur im Projekt chromium-desktop. */
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const h = require('../helpers/pg-tageszaehler-import-db');

test.describe.configure({ mode: 'serial' });
test.setTimeout(180000);
test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'Reine SQL-Tests laufen nur einmal (chromium-desktop).');
});

const ROOT = path.join(__dirname, '..', '..');
const sqlText = name => fs.readFileSync(path.join(ROOT, 'sql', name), 'utf8').replace(/\r\n/g, '\n');
const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const KONTO = 'chestshop-hauptkonto';
const TOKEN = 't'.repeat(48);

async function world(options) {
  const db = await h.createImportDb();
  await db.exec(`
    do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;
    grant usage on schema public, auth to service_role;
    grant execute on function auth.jwt() to service_role;
    grant execute on function auth.uid() to service_role;
  `);
  if (!options || options.install !== false) await db.exec(sqlText('20261204-tageszaehler-auto-import.sql'));
  const admin = await h.addAdminProfile(db, { uid: uid(900), email: 'chef@bkmp-admin-accounts.com', role: 'admin' });
  return { db, admin };
}

/* Wie ein Aufruf mit dem service_role-Schluessel ueber PostgREST. */
async function asService(db, sql, params) {
  await db.exec('begin');
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ role: 'service_role' })]);
    await db.exec('set local role service_role');
    const res = await db.query(sql, params || []);
    await db.exec('commit');
    return res.rows;
  } catch (err) {
    await db.exec('rollback');
    throw err;
  }
}

const servicePreview = (db, dates) => asService(db,
  'select public.tageszaehler_import_preview($1, $2) as r', [KONTO, dates]).then(r => r[0].r);

/* Die Importdatei, wie ChronoKit (KontoBk) sie schreibt: Buecher als Einnahme, Rohstoffe als Ausgabe. */
function day(date, rev, fp, bookCents, rawCents) {
  return {
    datum: date, revisionId: rev, revisionErstellt: rev.slice(0, 4) + '-' + rev.slice(4, 6) + '-' + rev.slice(6, 8) + 'T00:40:00Z',
    fingerabdruck: fp,
    positionen: [{ kategorieId: 'buecher', kategorieName: 'Bücher', netto: (bookCents / 100).toFixed(2),
      nettoCent: bookCents, mengeStatus: 'vollstaendig', menge: Math.round(bookCents / 247500) }],
    summeCent: bookCents,
    ausgaben: rawCents ? [{ kategorieId: 'rohstoffe', kategorieName: 'Rohstoffe & Blöcke',
      betrag: (rawCents / 100).toFixed(2), betragCent: rawCents, ankaeufe: 1 }] : [],
    ausgabenCent: rawCents || 0
  };
}
function file(...tage) {
  return {
    format: 'bkmp-tageszaehler-import', version: 2, erstelltAm: '2026-12-04T00:40:00Z',
    quelle: { konto: KONTO, kontoName: 'Chest-Shop-Hauptkonto', programm: 'ChronoKit Kontoauszug', version: '2.0.80' },
    tage, summeCent: tage.reduce((s, t) => s + t.summeCent, 0), ausgabenCent: tage.reduce((s, t) => s + t.ausgabenCent, 0)
  };
}

/* Supabase-REST als Stand-in: rpc und die Tabelle der Importzeilen, beide gegen PGlite. */
function fakeFetch(db) {
  return async (url, init) => {
    const u = new URL(url);
    const reply = (ok, status, body) => ({ ok, status, json: async () => body });
    if (init && init.headers && init.headers.Authorization !== 'Bearer service-key') return reply(false, 401, { message: 'jwt' });
    if (u.pathname.startsWith('/rest/v1/rpc/')) {
      const fn = u.pathname.split('/').pop();
      const a = JSON.parse(init.body);
      try {
        const rows = fn === 'tageszaehler_import_preview'
          ? await asService(db, 'select public.tageszaehler_import_preview($1, $2) as r', [a.p_konto, a.p_dates])
          : await asService(db, 'select public.tageszaehler_import_apply($1, $2, $3) as r', [a.p_batch_id, a.p_snapshot, JSON.stringify(a.p_request)]);
        return reply(true, 200, rows[0].r);
      } catch (e) {
        return reply(false, 400, { message: e.message });
      }
    }
    if (u.pathname === '/rest/v1/tageszaehler_import_lines') {
      const rows = (await db.query(`select counter_category_id, website_category, imported_at from public.tageszaehler_import_lines
        where kind = 'einnahme' and website_category is not null order by imported_at desc`)).rows;
      return reply(true, 200, rows);
    }
    return reply(false, 404, {});
  };
}

async function callApi(db, body, token) {
  process.env.TZ_IMPORT_TOKEN = TOKEN;
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  const { handler } = require('../../api/tageszaehler-auto-import.js');
  const res = { statusCode: 0, headers: {}, body: '', setHeader(k, v) { this.headers[k] = v; }, end(t) { this.body = t; } };
  await handler({ method: 'POST', headers: { authorization: 'Bearer ' + (token || TOKEN) }, body }, res, { fetch: fakeFetch(db) });
  return { status: res.statusCode, body: JSON.parse(res.body) };
}

test.describe('Datenbank: der Server darf importieren', () => {
  test('ohne die neue Datei: service_role wird abgelehnt', async () => {
    const { db } = await world({ install: false });
    // (in Supabase not_admin; hier ohne Supabases Standardrechte schon an der Funktion)
    await expect(servicePreview(db, ['2026-12-03'])).rejects.toThrow(/not_admin|permission denied/);
  });

  test('mit der neuen Datei: service_role liest und bucht, anon und Nicht-Admins nicht', async () => {
    const { db, admin } = await world();
    const p = await servicePreview(db, ['2026-12-03']);
    expect(typeof p.snapshot).toBe('string');
    expect(p.imports).toEqual([]);
    // anon: keine Rechte auf die Funktion
    await expect(h.callAs(db, null, 'select public.tageszaehler_import_preview($1, $2) as r', [KONTO, ['2026-12-03']]))
      .rejects.toThrow(/permission denied/);
    // angemeldet, aber kein Admin: wie bisher not_admin
    await expect(h.rpc(db, { sub: uid(5), email: 'gast@example.com' }, 'tageszaehler_import_preview', [KONTO, ['2026-12-03']]))
      .rejects.toThrow(/not_admin/);
    // ein angemeldeter Nicht-Admin kann sich nicht als Server ausgeben (Rolle im Token zaehlt nur echt signiert)
    // - hier: der Admin geht weiter wie bisher
    const viaAdmin = await h.rpc(db, admin, 'tageszaehler_import_preview', [KONTO, ['2026-12-03']]);
    expect(viaAdmin.snapshot).toBe(p.snapshot);
  });
});

test.describe('Endpunkt api/tageszaehler-auto-import.js', () => {
  test('falscher Schluessel: 401, nichts gebucht', async () => {
    const { db } = await world();
    const r = await callApi(db, file(day('2026-12-03', '20261204-004000-000-aaaaaa', 'a'.repeat(64), 495000, 172375)), 'x'.repeat(48));
    expect(r.status).toBe(401);
    expect(await h.incomes(db, '2026-12-03')).toEqual([]);
  });

  test('neuer Tag: Einnahme und Ausgabe gebucht; Wiederholung bucht nichts doppelt; neue Revision aktualisiert', async () => {
    const { db } = await world();
    const first = file(day('2026-12-03', '20261204-004000-000-aaaaaa', 'a'.repeat(64), 495000, 172375));
    let r = await callApi(db, first);
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
    expect(r.body.days).toEqual([{ date: '2026-12-03', status: 'gebucht', note: '' }]);
    let inc = await h.incomes(db, '2026-12-03');
    expect(inc.map(i => [i.category, i.amount])).toEqual([['Bücher', '4950.00']]);
    expect((await h.expenses(db, '2026-12-03')).map(e => [e.category, e.amount])).toEqual([['Ankauf Rohstoffe & Blöcke', '1723.75']]);

    // dieselbe Datei noch einmal (der ChronoKit-Server wiederholt): nichts doppelt
    r = await callApi(db, first);
    expect(r.status).toBe(200);
    expect((await h.incomes(db, '2026-12-03')).length).toBe(1);
    expect((await h.expenses(db, '2026-12-03')).length).toBe(1);

    // die Bank hat einen spaeten Kauf zusammengefuehrt: neue Revision mit mehr Buechern
    r = await callApi(db, file(day('2026-12-03', '20261204-010000-000-bbbbbb', 'b'.repeat(64), 742500, 172375)));
    expect(r.status).toBe(200);
    inc = await h.incomes(db, '2026-12-03');
    expect(inc.map(i => [i.category, i.amount])).toEqual([['Bücher', '7425.00']]);
    // eine aeltere Revision danach aendert nichts mehr
    r = await callApi(db, first);
    expect((await h.incomes(db, '2026-12-03')).map(i => i.amount)).toEqual(['7425.00']);
  });

  test('von Hand erfasste Einnahme derselben Kategorie: Zeile bleibt liegen, Tag kommt als "pruefen"', async () => {
    const { db } = await world();
    await h.addIncome(db, { category: 'Bücher', amount: '1000.00', date: '2026-12-02', note: 'von Hand' });
    const r = await callApi(db, file(day('2026-12-02', '20261204-004000-000-cccccc', 'c'.repeat(64), 247500, 0)));
    expect(r.status).toBe(200);
    expect(r.body.days[0].status).toBe('pruefen');
    expect(r.body.days[0].note).toBe('Schon von Hand eingetragen, nicht gebucht: Bücher');
    // nur die von Hand erfasste steht da, nichts doppelt
    expect((await h.incomes(db, '2026-12-02')).map(i => [i.amount, i.note])).toEqual([['1000.00', 'von Hand']]);
  });

  test('Zuordnung aus frueheren Importen: eine Zaehler-Kategorie behaelt ihre Website-Kategorie', async () => {
    const { db } = await world();
    const withRaw = d => Object.assign(d, {
      positionen: d.positionen.concat([{ kategorieId: 'rohstoffe', kategorieName: 'Rohstoffe & Blöcke', netto: '442.20',
        nettoCent: 44220, mengeStatus: 'offen', menge: null }]),
      summeCent: d.summeCent + 44220
    });
    // frueher von Hand in der Admin-Seite: Rohstoffe -> "Selbst Verdient"
    await db.query(`insert into public.tageszaehler_import_lines (import_key, konto, business_date, counter_category_id,
      counter_category_name, website_category, status, amount, quantity_status, revision_id, revision_created_at, fingerprint,
      last_batch_id, imported_at, kind)
      values ('tz1:${KONTO}:2026-11-30:rohstoffe', '${KONTO}', '2026-11-30', 'rohstoffe', 'Rohstoffe & Blöcke', 'Selbst Verdient',
      'aktiv', 100, 'offen', 'r', now(), '${'e'.repeat(64)}', gen_random_uuid(), now(), 'einnahme')`);
    const r = await callApi(db, file(withRaw(day('2026-12-01', '20261204-004000-000-dddddd', 'd'.repeat(64), 247500, 0))));
    expect(r.status).toBe(200);
    const inc = await h.incomes(db, '2026-12-01');
    expect(inc.map(i => i.category).sort()).toEqual(['Bücher', 'Selbst Verdient']);
    expect(r.body.days[0].status).toBe('gebucht');
    // eine Zaehler-Kategorie ganz ohne Zuordnung: als "Custom" gebucht, Tag zum Pruefen
    const bows = day('2026-12-02', '20261204-004000-000-eeeeee', 'f'.repeat(64), 247500, 0);
    bows.positionen.push({ kategorieId: 'boegen', kategorieName: 'Bögen', netto: '495.00', nettoCent: 49500,
      mengeStatus: 'vollstaendig', menge: 1 });
    bows.summeCent += 49500;
    const r2 = await callApi(db, file(bows));
    expect(r2.body.days[0].status).toBe('pruefen');
    expect(r2.body.days[0].note).toBe('Ohne Website-Kategorie (als „Custom“ gebucht): Bögen');
    expect((await h.incomes(db, '2026-12-02')).map(i => i.category).sort()).toEqual(['Bücher', 'Custom']);
  });
});
