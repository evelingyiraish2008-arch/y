'use strict';
const { test, expect } = require('@playwright/test');
const { openApp, goTo } = require('./helpers');

/** Las fuentes de fuera se simulan: no hay internet en los tests. */
async function mockSources(page) {
    await page.route(/api\.tvmaze\.com\/search\/shows/, route => route.fulfill({ json: [
        { show: { id: 9001, name: 'Knowing Bros', type: 'Talk Show', genres: ['Comedy'], premiered: '2015-12-05', status: 'Running', language: 'Korean', network: { name: 'JTBC', country: { name: 'Korea, Republic of' } }, summary: '<p>Invitados y juegos.</p>' } }
    ] }));
    await page.route(/wikidata\.org/, route => route.fulfill({ json: { search: [{ id: 'Q777', label: 'Knowing Bros', description: 'South Korean talk show' }] } }));
    await page.route(/api\.tvmaze\.com\/shows\/9001/, route => route.fulfill({ json: { _embedded: { episodes: [], cast: [] } } }));
    await page.route(/mymemory|weserv|openverse|commons\.wikimedia|tmdb/, route => route.fulfill({ json: {} }));
}

test('Explorar variedades: filtra por formato y país, y agrega rellenando país y formato', async ({ page }) => {
    const errors = await openApp(page);
    await mockSources(page);
    await goTo(page, 'series');
    await page.locator('[data-act="variety-explore"]').first().click();
    const rows = page.locator('#sheetBody .variety-row');
    expect(await rows.count()).toBeGreaterThan(40);
    await page.locator('#sheetBody [data-act="variety-kind"][data-id="Talk show"]').click();
    await page.locator('#sheetBody [data-act="variety-country"][data-id="Corea del Sur"]').click();
    await expect(rows).toContainText(['Knowing Bros', 'You Quiz on the Block', 'Radio Star']);
    await page.fill('#varietyQ', 'knowing');
    await expect(rows).toHaveCount(1);
    await rows.first().locator('[data-act="variety-add"]').click();
    await expect(page.locator('#workModal')).toHaveClass(/active/);
    await expect(page.locator('#f_title')).toHaveValue('Knowing Bros');
    await expect(page.locator('[data-field="seriesType"]')).toHaveValue('Variedad');
    await expect(page.locator('[data-field="varietyKind"]')).toBeVisible();
    await expect(page.locator('[data-field="varietyKind"]')).toHaveValue('Talk show');
    await expect(page.locator('[data-field="country"]')).toHaveValue('Corea del Sur');
    await expect(page.locator('#lbl_actors')).toHaveText('Presentadores, miembros e invitados');
    await page.click('#workSaveBtn');
    const saved = await page.evaluate(() => appData.works.find(w => w.title === 'Knowing Bros'));
    expect(saved.seriesType).toBe('Variedad');
    expect(saved.varietyKind).toBe('Talk show');
    // Ya está en la biblioteca: el catálogo lo avisa
    await page.locator('[data-act="variety-explore"]').first().click();
    await page.fill('#varietyQ', 'knowing');
    await expect(page.locator('#sheetBody .variety-row')).toContainText('En tu biblioteca');
    expect(errors).toEqual([]);
});

test('buscar datos de un programa de variedades: TVmaze lo marca como Variedad y Wikidata también ayuda', async ({ page }) => {
    const errors = await openApp(page);
    await mockSources(page);
    await page.evaluate(() => openWorkModal('series'));
    await page.fill('#f_title', 'Knowing Bros');
    await page.selectOption('[data-field="seriesType"]', 'Variedad');
    await expect(page.locator('[data-field="varietyKind"]')).toBeVisible();
    await page.click('[data-act="meta-search"]');
    const results = page.locator('#sheetBody .meta-result, #sheetBody [data-act="meta-apply"]');
    await expect(results.first()).toBeVisible();
    await expect(page.locator('#sheetBody')).toContainText('TVmaze');
    await expect(page.locator('#sheetBody')).toContainText('Wikidata');
    await results.first().click();
    await expect(page.locator('[data-field="varietyKind"]')).toHaveValue('Talk show');
    await expect(page.locator('[data-field="platform"]')).toHaveValue('JTBC');
    expect(errors).toEqual([]);
});

test('una serie normal que llega de TVmaze con tipo "Scripted" sigue siendo Serie y el formato se esconde', async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => openWorkModal('series'));
    await expect(page.locator('[data-field="varietyKind"]')).toBeHidden();
    await expect(page.locator('#lbl_actors')).toHaveText('Actores');
    const kind = await page.evaluate(() => parseTvmaze([{ show: { id: 1, name: 'X', type: 'Scripted', genres: ['Drama'] } }])[0].seriesType);
    expect(kind).toBe('Serie');
});

test('filtro por formato, ficha con "Presentadores e invitados" y búsqueda con tipo:variedad', async ({ page }) => {
    const errors = await openApp(page);
    await page.evaluate(() => {
        appData.works.push({ id: 'v1', type: 'series', seriesType: 'Variedad', varietyKind: 'Reality', title: 'I Live Alone', actors: 'Park Na Rae', status: 'viendo', country: 'Corea del Sur', createdAt: Date.now() });
        saveData(); refreshView();
    });
    await goTo(page, 'series');
    if (await page.locator('[data-toggle-filters="seriesFilterBar"]').isVisible()) {
        const bar = page.locator('#seriesFilterBar');
        if (!(await bar.isVisible())) await page.click('[data-toggle-filters="seriesFilterBar"]');
    }
    await page.selectOption('#seriesKindFilter', 'Reality');
    await expect(page.locator('#page-series .work-item')).toHaveCount(1);
    await expect(page.locator('#page-series .work-item')).toContainText('I Live Alone');
    await page.selectOption('#seriesKindFilter', 'all');
    await page.evaluate(() => openDetail('v1'));
    await expect(page.locator('#detailPanel')).toContainText('Presentadores e invitados');
    await expect(page.locator('#detailPanel')).toContainText('Reality');
    await page.evaluate(() => { closeDetail(); navigateTo('home'); });
    // Buscador global: operadores y recientes
    await page.fill('#globalSearch', 'tipo:variedad');
    await expect(page.locator('#globalSearchResults .search-result')).toHaveCount(1);
    await page.locator('#globalSearchResults .search-result').click();
    await page.evaluate(() => closeDetail());
    await page.fill('#globalSearch', '');
    await page.locator('#globalSearch').focus();
    await expect(page.locator('#globalSearchResults .search-home')).toContainText('tipo:variedad');
    await page.locator('#globalSearchResults [data-act="search-recent"]', { hasText: 'formato:reality' }).click();
    await expect(page.locator('#globalSearchResults .search-result')).toContainText('I Live Alone');
    // Las sugerencias web de un programa de variedades son las suyas
    await page.evaluate(() => openWebSearch({ query: 'Knowing Bros', kind: 'works', type: 'series', seriesType: 'Variedad' }));
    await expect(page.locator('#sheetBody .tag-list .chip')).toContainText(['Episodios', 'Invitados por episodio', 'Subtitulado en español']);
    expect(errors).toEqual([]);
});
