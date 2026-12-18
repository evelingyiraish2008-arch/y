'use strict';
const { test, expect } = require('@playwright/test');
const { openApp, goTo } = require('./helpers');

async function seed(page) {
    await page.evaluate(() => {
        appData.persons = [
            { id: 'a1', type: 'actor', name: 'Park Seo-joon', nationality: 'Corea del Sur', birthName: 'Park Yong-kyu', rating: 5, createdAt: 1 },
            { id: 'a2', type: 'actor', name: 'Bright Vachirawit', nationality: 'Tailandia', birthName: 'Vachirawit Chivaaree', rating: 4, createdAt: 2 },
            { id: 'a3', type: 'actor', name: 'Sin Datos', createdAt: 3 }
        ];
        appData.works = [
            { id: 'w1', type: 'series', title: 'A', actors: 'Park Seo-joon', status: 'terminado', createdAt: 1 },
            { id: 'w2', type: 'series', title: 'B', actors: 'Park Seo-joon, Bright Vachirawit', status: 'terminado', createdAt: 2 }
        ];
        appData.settings.personTopN = 25;
        saveData(); refreshView();
    });
}

test('Personas: vista Top numerada con banderas y elegir cuántas mostrar', async ({ page }) => {
    const errors = await openApp(page);
    await seed(page);
    await goTo(page, 'persons');
    await page.locator('[data-act="person-view"][data-id="top"]').click();
    const cards = page.locator('#allPersonsGrid .top-card');
    await expect(cards).toHaveCount(3);
    await expect(page.locator('#allPersonsGrid .top-title')).toContainText('Top 3');
    await page.selectOption('#personSortSelect', 'works');
    await expect(cards.first()).toContainText('Park Seo-joon');
    await expect(cards.first().locator('.top-rank')).toHaveText('1');
    await expect(cards.first().locator('.top-flag')).toHaveText('🇰🇷');
    await expect(cards.nth(1).locator('.top-flag')).toHaveText('🇹🇭');
    await expect(cards.nth(2).locator('.top-flag')).toHaveCount(0);
    await page.locator('[data-act="person-top-n"][data-id="10"]').click();
    await expect(page.locator('#allPersonsGrid .top-title')).toContainText('Top 3');
    expect(await page.evaluate(() => appData.settings.personTopN)).toBe(10);
    await cards.first().click();
    await expect(page.locator('#personDetailCard')).toContainText('Park Seo-joon');
    expect(errors).toEqual([]);
});

test('Personas: vista de nombres reales y de círculos', async ({ page }) => {
    const errors = await openApp(page);
    await seed(page);
    await goTo(page, 'persons');
    await page.locator('[data-act="person-view"][data-id="names"]').click();
    const cards = page.locator('#allPersonsGrid .names-card');
    await expect(cards).toHaveCount(3);
    await page.selectOption('#personSortSelect', 'works');
    await expect(cards.first().locator('.names-stage')).toHaveText('Park Seo-joon');
    await expect(cards.first().locator('.names-real')).toHaveText('Park Yong-kyu');
    await expect(cards.nth(2).locator('.names-real')).toHaveText('Sin nombre real');
    await page.locator('[data-act="person-view"][data-id="circles"]').click();
    await expect(page.locator('#allPersonsGrid .circle-item')).toHaveCount(3);
    await expect(page.locator('#allPersonsGrid .circle-item').first()).toContainText('Park Seo-joon');
    // Volver a las tarjetas de siempre
    await page.locator('[data-act="person-view"][data-id="cards"]').click();
    await expect(page.locator('#allPersonsGrid .person-card')).toHaveCount(3);
    expect(errors).toEqual([]);
});

test('foto más actual: junta varias fuentes y pone primero la vertical, grande y reciente', async ({ page }) => {
    const errors = await openApp(page);
    await seed(page);
    await page.route(/graphql\.anilist\.co|wikipedia\.org\/w\/api|api\.jikan\.moe|openverse|themoviedb/, route => route.fulfill({ json: {} }));
    await page.route(/wikidata\.org\/w\/api\.php\?.*wbsearchentities/, route => route.fulfill({ json: { search: [{ id: 'Q1', label: 'Park Seo-joon', description: 'actor surcoreano' }] } }));
    await page.route(/wikidata\.org\/w\/api\.php\?.*wbgetentities/, route => route.fulfill({ json: { entities: { Q1: { id: 'Q1', labels: { en: { value: 'Park Seo-joon' } }, claims: { P18: [{ mainsnak: { datavalue: { value: 'Park Seo-joon.jpg' } } }] } } } } }));
    await page.route(/commons\.wikimedia\.org\/w\/api/, route => {
        const recent = /create_timestamp_desc/.test(route.request().url());
        const page1 = (title, w, h, ts) => ({ index: 1, title: 'File:' + title, imageinfo: [{ url: 'https://upload.test/' + title, thumburl: 'https://upload.test/t-' + title, width: w, height: h, mime: 'image/jpeg', descriptionurl: 'https://commons.test/' + title, timestamp: ts }] });
        route.fulfill({ json: { query: { pages: recent
            ? { 1: page1('Park Seo-joon reciente.jpg', 900, 1300, '2026-02-01T00:00:00Z') }
            : { 1: page1('Park Seo-joon archivo.jpg', 1600, 900, '2011-02-01T00:00:00Z') } } } });
    });
    await page.route(/upload\.test|commons\.wikimedia\.org\/wiki\/Special:FilePath/, route => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') }));
    await page.evaluate(() => openPersonDetail('a1'));
    await page.locator('#personDetailCard [data-act="person-photo-fresh"]').click();
    const figs = page.locator('#imgSearchResults .img-result');
    await expect(figs.first()).toBeVisible();
    await expect.poll(async () => figs.count()).toBeGreaterThanOrEqual(3);
    // Primero la reciente y vertical; la apaisada de archivo, al final
    await expect(figs.first()).toContainText('reciente');
    await expect(figs.first().locator('.img-date')).toContainText('2026');
    await expect(figs.last()).toContainText('archivo');
    // Wikidata aporta su foto oficial
    await expect(page.locator('#imgSearchResults')).toContainText('Park Seo-joon');
    expect(errors).toEqual([]);
});
