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
});
