/* SW-Besucher automatisch aus ChronoKit (05.12.2026): sql/20261205-sw-besucher-auto.sql und
   api/sw-besucher-auto-import.js gegen ECHTES Postgres (PGlite), auf der echten Tabelle aus
   sql/20260829-sw-daily-stats.sql.

   Geprueft wird:
     * nur der Server (service_role) darf die Funktion aufrufen, anon und Angemeldete nicht;
     * was ein Admin oder Mitarbeiter von Hand speichert, wird "hand" (auch ohne Zutun der Seite);
     * der Endpunkt prueft Schluessel und Datei, traegt einen neuen Tag ein, aktualisiert einen
       eigenen Tag, laesst einen von Hand eingetragenen Tag unveraendert ("pruefen").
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
const TOKEN = 't'.repeat(48);

function between(text, start, end) {
  const a = text.indexOf(start);
  const b = text.indexOf(end, a);
  return text.slice(a, b);
}

async function world() {
  const db = await h.createImportDb({ install: false });
  await db.exec(`
    do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;
    grant usage on schema public, auth to service_role;
    grant execute on function auth.jwt() to service_role;
    grant execute on function auth.uid() to service_role;
  `);
  await db.exec(between(sqlText('20260814-expenses-editor-role.sql'),
    'create or replace function public.is_expenses_editor()', '$$;\n') + '$$;');
  await db.exec(sqlText('20260829-sw-daily-stats.sql'));
  await db.exec(sqlText('20261205-sw-besucher-auto.sql'));
  const admin = await h.addAdminProfile(db, { uid: uid(900), email: 'chef@bkmp-admin-accounts.com', role: 'admin' });
  return { db, admin };
}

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

function tag(datum, n, rang) {
  const out = { datum };
  ['cb1', 'cb2', 'cb3', 'cb4', 'cb5', 'cb6'].forEach((cb, i) => {
    out[cb] = { besucher: n + i, rang: i === 0 ? (rang || null) : 'not_in_top5' };
  });
  return out;
}
const file = (...tage) => ({ format: 'chronokit-sw-besucher', version: 1, erstelltAm: '2026-12-05T00:00:00Z', tage });

/* Supabase-REST als Stand-in: nur die eine rpc, gegen PGlite mit service_role. */
function fakeFetch(db) {
  return async (url, init) => {
    const u = new URL(url);
    const reply = (ok, status, body) => ({ ok, status, json: async () => body });
    if (init.headers.Authorization !== 'Bearer service-key') return reply(false, 401, { message: 'jwt' });
    if (u.pathname !== '/rest/v1/rpc/sw_daily_stats_auto') return reply(false, 404, {});
    try {
      const rows = await asService(db, 'select public.sw_daily_stats_auto($1) as r', [JSON.stringify(JSON.parse(init.body).p_tage)]);
      return reply(true, 200, rows[0].r);
    } catch (e) {
      return reply(false, 400, { message: e.message });
    }
  };
}

async function callApi(db, body, token) {
  process.env.TZ_IMPORT_TOKEN = TOKEN;
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  const { handler } = require('../../api/sw-besucher-auto-import.js');
  const res = { statusCode: 0, headers: {}, body: '', setHeader(k, v) { this.headers[k] = v; }, end(t) { this.body = t; } };
  await handler({ method: 'POST', headers: { authorization: 'Bearer ' + (token || TOKEN) }, body }, res, { fetch: fakeFetch(db) });
  return { status: res.statusCode, body: JSON.parse(res.body) };
}

const row = async (db, date) => (await db.query('select * from public.sw_daily_stats where stat_date = $1', [date])).rows[0];

test.describe('SW-Besucher automatisch', () => {
  test('nur der Server darf eintragen; von Hand Gespeichertes wird "hand"', async () => {
    const { db, admin } = await world();
    await expect(h.callAs(db, null, 'select public.sw_daily_stats_auto($1) as r', [JSON.stringify([tag('2026-12-04', 10)])]))
      .rejects.toThrow(/permission denied/);
    await expect(h.rpc(db, admin, 'sw_daily_stats_auto', [JSON.stringify([tag('2026-12-04', 10)])]))
      .rejects.toThrow(/permission denied|not_allowed/);
    // der Admin speichert wie die Admin-Seite (upsert), ohne "quelle" mitzuschicken
    await h.callAs(db, admin, `insert into public.sw_daily_stats (stat_date, cb1_visitors) values ('2026-12-01', 7)
      on conflict (stat_date) do update set cb1_visitors = excluded.cb1_visitors`);
    expect((await row(db, '2026-12-01')).quelle).toBe('hand');
    // auch mit "quelle: chronokit" im Gepaeck bleibt es von Hand
    await h.callAs(db, admin, `update public.sw_daily_stats set quelle = 'chronokit' where stat_date = '2026-12-01'`);
    expect((await row(db, '2026-12-01')).quelle).toBe('hand');
    // oeffentlich lesbar wie bisher
    const pub = await h.callAs(db, null, 'select stat_date, quelle from public.sw_daily_stats');
    expect(pub.length).toBe(1);
  });

  test('Endpunkt: Schluessel und Datei werden geprueft', async () => {
    const { db } = await world();
    expect((await callApi(db, file(tag('2026-12-04', 10)), 'x'.repeat(48))).status).toBe(401);
    expect((await callApi(db, { format: 'anders', version: 1, tage: [] })).status).toBe(400);
    const ohneCb = tag('2026-12-04', 10);
    delete ohneCb.cb5;
    const bad = await callApi(db, file(ohneCb));
    expect(bad.status).toBe(400);
    expect(bad.body.text).toMatch(/CB5/);
    expect((await callApi(db, file(tag('2026-13-40', 1)))).status).toBe(400);
    expect(await row(db, '2026-12-04')).toBeUndefined();
  });

  test('Endpunkt: neu eintragen, eigenen Tag aktualisieren, Hand-Tag in Ruhe lassen', async () => {
    const { db, admin } = await world();
    const first = await callApi(db, file(tag('2026-12-03', 20, '4'), tag('2026-12-04', 10)));
    expect(first.status).toBe(200);
    expect(first.body.days).toEqual([
      { date: '2026-12-03', status: 'gebucht', note: '' },
      { date: '2026-12-04', status: 'gebucht', note: '' }
    ]);
    let r = await row(db, '2026-12-03');
    expect(r.quelle).toBe('chronokit');
    expect([r.cb1_visitors, r.cb1_rank, r.cb6_visitors, r.cb6_rank]).toEqual([20, '4', 25, 'not_in_top5']);

    // ein spaeterer, genauerer Wert fuer denselben Tag: aktualisiert, keine zweite Zeile
    const again = await callApi(db, file(tag('2026-12-04', 30)));
    expect(again.body.days[0].status).toBe('gebucht');
    r = await row(db, '2026-12-04');
    expect(r.cb1_visitors).toBe(30);
    expect((await db.query('select count(*)::int as n from public.sw_daily_stats')).rows[0].n).toBe(2);

    // der Admin korrigiert den 04.12. von Hand: ab jetzt bleibt er
    await h.callAs(db, admin, `update public.sw_daily_stats set cb2_visitors = 99 where stat_date = '2026-12-04'`);
    expect((await row(db, '2026-12-04')).quelle).toBe('hand');
    const hand = await callApi(db, file(tag('2026-12-04', 40)));
    expect(hand.body.days[0]).toEqual({ date: '2026-12-04', status: 'pruefen', note: 'Schon von Hand eingetragen, bleibt so' });
    r = await row(db, '2026-12-04');
    expect([r.cb1_visitors, r.cb2_visitors]).toEqual([30, 99]);

    // ein alter, von Hand eingetragener Tag (vor der Automatik, quelle leer) bleibt ebenso
    await db.query(`insert into public.sw_daily_stats (stat_date, cb1_visitors) values ('2026-11-30', 5)`);
    await db.query(`update public.sw_daily_stats set quelle = null where stat_date = '2026-11-30'`);
    expect((await callApi(db, file(tag('2026-11-30', 1)))).body.days[0].status).toBe('pruefen');
    expect((await row(db, '2026-11-30')).cb1_visitors).toBe(5);
  });
});
