/* Idle Drachen Dorf offline (30.11.2026).

   Prueft die Website ohne Spiel: kein Spiel-Knopf, Abschieds-Fenster genau
   einmal (unter /app jedes Mal), keine Skriptfehler, und im Admin die
   Spiel-Seiten weg, "Passwort zuruecksetzen" jetzt unter Spieler-Verwaltung. */
const { test, expect } = require('../helpers/qa-fixtures');
const { table } = require('../mock/store');

const ADMIN_PW = 'admin-pw-123';

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e && e.message || e)));
  return errors;
}

test.describe('Drachendorf offline', () => {
  test('Startseite: kein Spiel-Knopf, Abschied einmal', async ({ page, qaBaseURL }) => {
    const errors = collectErrors(page);
    await page.goto(qaBaseURL + '/?abschied=1');
    await expect(page.locator('#idleDorfButton')).toHaveCount(0);
    await expect(page.locator('#idleDorfOverlay')).toHaveCount(0);

    const overlay = page.locator('#drachendorfAbschiedOverlay');
    await expect(overlay).toHaveClass(/visible/, { timeout: 5000 });
    await expect(overlay).toContainText('Das Drachendorf macht Pause');
    await expect(overlay).toContainText('Eure Spielstände sind nicht gelöscht');

    await page.click('#drachendorfAbschiedOk');
    await expect(overlay).not.toHaveClass(/visible/);
    expect(await page.evaluate(() => document.body.classList.contains('modal-open'))).toBe(false);

    await page.goto(qaBaseURL + '/?abschied=bleibt');
    await page.waitForTimeout(1200);
    await expect(overlay).not.toHaveClass(/visible/);

    expect(errors).toEqual([]);
  });

  test('ESC schliesst den Abschied sauber', async ({ page, qaBaseURL }) => {
    await page.goto(qaBaseURL + '/?abschied=1');
    const overlay = page.locator('#drachendorfAbschiedOverlay');
    await expect(overlay).toHaveClass(/visible/, { timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(overlay).not.toHaveClass(/visible/);
    expect(await page.evaluate(() => document.body.classList.contains('modal-open'))).toBe(false);
    expect(await page.evaluate(() => localStorage.getItem('bkmp_drachendorf_abschied_v1'))).toBe('1');
  });

  test('/app zeigt die normale Seite mit Abschied, auch wenn schon gesehen', async ({ page, qaBaseURL }) => {
    const errors = collectErrors(page);
    await page.goto(qaBaseURL + '/');
    expect(await page.evaluate(() => localStorage.getItem('bkmp_drachendorf_abschied_v1'))).toBe('1');
    await page.goto(qaBaseURL + '/?app=idledorf');
    await expect(page.locator('#drachendorfAbschiedOverlay')).toHaveClass(/visible/, { timeout: 5000 });
    await expect(page.locator('#bkmpAppSplash')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.classList.contains('zone-site'))).toBe(true);
    expect(errors).toEqual([]);
  });

  test('Admin: keine Spiel-Seiten, Passwort-Reset unter Spieler-Verwaltung', async ({ page, qaBaseURL, store }) => {
    const errors = collectErrors(page);
    const email = 'chef@bkmp-admin-accounts.com';
    const id = '00000000-0000-4000-8000-000000000900';
    store.authUsersByEmail.set(email, { id, email, password: ADMIN_PW, user_metadata: {} });
    table(store, 'admin_profiles').push({ id: 'ap-900', auth_user_id: id, login_name: email, role: 'admin', active: true, display_name: 'chef' });

    await page.goto(qaBaseURL + '/admin.html');
    await page.fill('#loginName', 'chef');
    await page.fill('#loginPassword', ADMIN_PW);
    await page.click('#loginBtn');
    await expect(page.locator('#adminWrap')).toBeVisible({ timeout: 20000 });

    await expect(page.locator('.admin-nav-btn[data-page="idledorf"]')).toHaveCount(0);
    await expect(page.locator('.admin-nav-btn[data-page="events"]')).toHaveCount(0);

    const nav = page.locator('.admin-nav-btn[data-page="playermgmt"]');
    await nav.scrollIntoViewIfNeeded();
    await nav.click();
    const pageEl = page.locator('#page-playermgmt');
    await expect(pageEl).toBeVisible();
    await expect(pageEl.locator('#playerPwResetName')).toBeVisible();
    await expect(pageEl.locator('#playerPwResetRun')).toBeVisible();
    await expect(pageEl.locator('#anticheatFlagsList')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  /* Egress-Sparen (02.12.2026): die Rangliste laedt alle Spieler, aber ohne
     die grossen Erfolgs-Zeitstempel (achievement_unlocks) und ohne flags. */
  test('Rangliste laedt ohne achievement_unlocks', async ({ page, qaBaseURL }) => {
    const selects = [];
    page.on('request', req => {
      const u = new URL(req.url());
      if (u.pathname.endsWith('/rest/v1/player_stats') && req.method() === 'GET') selects.push(u.searchParams.get('select') || '');
    });
    await page.goto(qaBaseURL + '/');
    await expect.poll(() => selects.some(s => s.includes('bonk_count')), { timeout: 15000 }).toBe(true);
    const leaderboard = selects.filter(s => s.includes('bonk_count') && !s.includes('last_name_change_at'));
    expect(leaderboard.length).toBeGreaterThan(0);
    leaderboard.forEach(s => {
      expect(s).not.toContain('achievement_unlocks');
      expect(s).not.toContain('flags');
      expect(s).toContain('days_visited');
    });
  });

  /* Archiv: gespeicherte Spiel-Erfolge bleiben sichtbar, der Rest ist
     ausgegraut und zaehlt nicht zur Gesamtzahl; ein getragener Spiel-Titel
     ohne eigenen Erfolg bleibt erhalten. */
  test('Archiv: Spiel-Erfolge und Spiel-Titel bleiben erhalten', async ({ page, qaBaseURL, store, fixtureData }) => {
    const errors = collectErrors(page);
    const stats = table(store, 'player_stats');
    let row = stats.find(r => r.name_key === fixtureData.nameKey);
    if (!row) { row = { name_key: fixtureData.nameKey, display_name: fixtureData.displayName, auth_user_id: fixtureData.authUserId }; stats.push(row); }
    row.achievement_unlocks = { ...(row.achievement_unlocks || {}), idledragon_10: '2026-08-01T12:00:00.000Z', runefuse_1: '2026-08-02T12:00:00.000Z' };
    row.active_title = 'DragonBall Herrscher';

    await page.goto(qaBaseURL + '/');
    await expect(page.locator('#mcNameOverlay')).toHaveClass(/visible/, { timeout: 15000 });
    await page.locator('#mcAuthName').fill(fixtureData.displayName);
    await page.locator('#mcAuthPassword').fill(fixtureData.password);
    await page.locator('#mcAuthSubmit').click();
    await expect(page.locator('#mcNameOverlay')).not.toHaveClass(/visible/, { timeout: 15000 });
    await expect(page.locator('#mcNameBadgeText')).toContainText('DragonBall Herrscher', { timeout: 15000 });

    await page.locator('#mcNameBadge').click();
    await expect(page.locator('#achievementsOverlay')).toHaveClass(/visible/);
    const head = page.locator('.achievement-category-head', { hasText: 'Drachendorf (Archiv)' });
    await expect(head).toContainText('2 erreicht');
    await head.click();
    const archiv = page.locator('.achievement-row.achievement-archiv');
    await expect(archiv.first()).toHaveClass(/unlocked/);
    await expect(page.locator('.achievement-row.achievement-archiv.unlocked')).toHaveCount(2);
    await expect(page.locator('.achievement-row.achievement-archiv.unlocked', { hasText: 'Drachenschreck' })).toContainText('Freigeschaltet am');
    await expect(page.locator('.achievement-row.achievement-archiv.locked').first()).toContainText('Nicht mehr erreichbar');

    /* Gesamtzahl ohne die nicht erreichten Archiv-Erfolge */
    const counts = await page.evaluate(() => {
      const m = /(\d+) von (\d+) Erfolgen/.exec(document.getElementById('achievementsSummary').textContent);
      return {
        unlocked: Number(m[1]), total: Number(m[2]),
        allRows: document.querySelectorAll('#achievementsList .achievement-row').length,
        archivRows: document.querySelectorAll('.achievement-row.achievement-archiv').length,
        archivLocked: document.querySelectorAll('.achievement-row.achievement-archiv.locked').length
      };
    });
    expect(counts.archivRows).toBe(200);
    expect(counts.total).toBe(counts.allRows - counts.archivLocked);
    expect(counts.unlocked).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});
