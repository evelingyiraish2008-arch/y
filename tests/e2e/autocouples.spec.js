'use strict';
const { test, expect } = require('@playwright/test');
const { openApp, goTo } = require('./helpers');

test('al guardar una obra BL se crea sola la pareja con sus dos primeros actores (y se puede deshacer)', async ({ page }) => {
    const errors = await openApp(page);
    await page.route(/openverse|wikidata|commons\.wikimedia|weserv|wikipedia/, route => route.fulfill({ json: {} }));
    await page.evaluate(() => openWorkModal('series'));
    await page.fill('#f_title', 'Kiss Me Again');
    await page.check('[data-field="bl"]').catch(() => {});
    await page.evaluate(() => { const b = document.querySelector('#workForm [data-field="bl"]'); if (b && !b.checked) { b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); } });
    await page.locator('#chip_actors').fill('Nuevo Actor Uno, Nuevo Actor Dos, Tercero');
    await page.keyboard.press('Enter');
    await page.click('#workSaveBtn');
    const couple = await page.evaluate(() => appData.couples.find(c => /Nuevo Actor Uno/.test(c.name)));
    expect(couple).toBeTruthy();
    expect(couple.name).toBe('Nuevo Actor Uno & Nuevo Actor Dos');
    expect(couple.personA && couple.personB).toBeTruthy();
    expect(couple.autoCreated).toBe(true);
    await expect(page.locator('#toastStack')).toContainText('Pareja creada');
    // La pareja ya cuenta la obra y aparece en la página
    await goTo(page, 'couples');
    await expect(page.locator('#couplesGrid')).toContainText('Nuevo Actor Uno');
    // Guardar otra vez la misma obra no repite la pareja
    await page.evaluate(() => { const w = appData.works.find(x => x.title === 'Kiss Me Again'); openWorkModal('series', w); });
    await page.click('#workSaveBtn');
    expect(await page.evaluate(() => appData.couples.filter(c => /Nuevo Actor Uno/.test(c.name)).length)).toBe(1);
    expect(errors).toEqual([]);
});

test('el ajuste "crear solas las parejas" se puede apagar', async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => { appData.settings.autoCouples = false; });
    const made = await page.evaluate(() => {
        const w = { id: 'zz', type: 'series', bl: true, title: 'X', actors: 'Aaa Bbb, Ccc Ddd' };
        let n = 0;
        mutate(() => { n = autoCouplesForWork(w).length; }, null, { undo: false });
        return n;
    });
    expect(made).toBe(0);
});

test('obras BL que ya tengo: botón en Parejas BL con vista previa, elegir cuáles y crear', async ({ page }) => {
    const errors = await openApp(page);
    await page.evaluate(() => {
        appData.settings.autoCouplesOffered = true;
        appData.works.forEach(w => { w.bl = false; }); // solo cuentan las de esta prueba
        appData.works.push(
            { id: 'b1', type: 'series', bl: true, title: 'Drama Uno', actors: 'Ana Prueba, Beto Prueba', createdAt: Date.now() },
            { id: 'b2', type: 'series', bl: true, title: 'Drama Dos', actors: 'Carlos Prueba, Dani Prueba', createdAt: Date.now() },
            { id: 'b3', type: 'series', bl: true, title: 'Drama Tres', actors: 'Ana Prueba, Beto Prueba', createdAt: Date.now() }
        );
        saveData(); refreshView();
    });
    await goTo(page, 'couples');
    const btn = page.locator('#autoCouplesBtn');
    await expect(btn).toBeVisible();
    await expect(btn).toContainText('(2)');
    await btn.click();
    const rows = page.locator('#sheetBody .auto-couple-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText('Drama Uno · Drama Tres');
    await rows.nth(1).locator('input').uncheck();
    await page.click('#sheetBody [data-act="auto-couples-run"]');
    const names = await page.evaluate(() => appData.couples.filter(c => c.autoCreated).map(c => c.name));
    expect(names).toEqual(['Ana Prueba & Beto Prueba']);
    expect(await page.evaluate(() => appData.persons.filter(p => p.autoCreated && /Prueba/.test(p.name)).length)).toBe(2);
    // Solo falta la que desmarqué
    await expect(btn).toContainText('(1)');
    expect(errors).toEqual([]);
});
