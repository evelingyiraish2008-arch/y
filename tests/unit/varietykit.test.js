'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vk = require('../../varietykit.js');
const { pushRecentSearch, searchWorks } = (() => { global.norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return require('../../query.js'); })();

test('formato a partir de TVmaze', () => {
    assert.equal(vk.varietyKindFromTvmaze('Reality', []), 'Reality');
    assert.equal(vk.varietyKindFromTvmaze('Reality', ['Food']), 'Viajes y comida');
    assert.equal(vk.varietyKindFromTvmaze('Talk Show', []), 'Talk show');
    assert.equal(vk.varietyKindFromTvmaze('Game Show', []), 'Concurso');
    assert.equal(vk.varietyKindFromTvmaze('Panel Show', []), 'Comedia y panel');
    assert.equal(vk.varietyKindFromTvmaze('Variety', ['Music']), 'Musical');
    assert.equal(vk.varietyKindFromTvmaze('Variety', ['Comedy']), 'Comedia y panel');
    assert.equal(vk.varietyKindFromTvmaze('Variety', []), 'Variedades');
    assert.equal(vk.varietyKindFromTvmaze('Scripted', ['Drama']), '');
});
test('formato a partir de los géneros de TMDB', () => {
    assert.equal(vk.varietyKindFromTmdbGenres([10764, 35]), 'Reality');
    assert.equal(vk.varietyKindFromTmdbGenres([10767]), 'Talk show');
    assert.equal(vk.varietyKindFromTmdbGenres([18]), '');
});
test('Wikidata: solo programas de variedades, con país y formato', () => {
    const out = vk.parseWikidataVariety({ search: [
        { id: 'Q1', label: 'Running Man', description: 'programa de variedades surcoreano de 2010' },
        { id: 'Q2', label: 'Running Man', description: 'película estadounidense de 1987' },
        { id: 'Q3', label: 'Knowing Bros', description: 'South Korean talk show' },
        { id: 'Q4', label: 'Algo', description: 'serie de televisión dramática' }
    ] });
    assert.equal(out.length, 2);
    assert.deepEqual([out[0].title, out[0].country, out[0].year, out[0].seriesType, out[0].varietyKind], ['Running Man', 'Corea del Sur', 2010, 'Variedad', 'Variedades']);
    assert.equal(out[1].varietyKind, 'Talk show');
});
test('catálogo: filtra por país, formato y texto, y marca lo que ya tienes', () => {
    const all = vk.varietyCatalogSearch();
    assert.ok(all.length > 40);
    assert.ok(vk.varietyCatalogSearch({ country: 'Japón' }).every(s => s.country === 'Japón'));
    assert.ok(vk.varietyCatalogSearch({ kind: 'Talk show' }).length >= 4);
    const run = vk.varietyCatalogSearch({ q: 'RUNNING MAN', have: ['running man'] });
    assert.equal(run.length, 1);
    assert.equal(run[0].owned, true);
    assert.deepEqual(vk.varietyCatalogSearch({ q: 'zzzz' }), []);
    assert.ok(vk.varietyCatalogCountries().includes('Corea del Sur'));
});
test('búsquedas recientes sin repetir y con tope', () => {
    assert.deepEqual(pushRecentSearch(['a b', 'Knowing'], 'knowing'), ['knowing', 'a b']);
    assert.deepEqual(pushRecentSearch(['x'], ' '), ['x']);
    assert.equal(pushRecentSearch(Array.from({ length: 8 }, (_, i) => 'q' + i), 'nuevo').length, 8);
});
test('buscar: tipo:variedad y formato:reality', () => {
    const works = [
        { id: 1, type: 'series', seriesType: 'Variedad', varietyKind: 'Reality', title: 'I Live Alone' },
        { id: 2, type: 'series', seriesType: 'Serie', title: 'The Untamed' }
    ];
    assert.deepEqual(searchWorks(works, 'tipo:variedad').map(w => w.id), [1]);
    assert.deepEqual(searchWorks(works, 'formato:reality').map(w => w.id), [1]);
    assert.deepEqual(searchWorks(works, 'variedades').map(w => w.id), [1]);
});
