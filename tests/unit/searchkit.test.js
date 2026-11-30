'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const k = require('../../searchkit.js');

const W = (o) => ({ id: o.title, type: 'series', ...o });

test('tolerancia a errores: errata, otro orden, tildes y sin falsos positivos', () => {
    const works = [W({ title: 'Running Man' }), W({ title: 'Knowing Bros' }), W({ title: 'The Untamed' }), W({ title: 'Semantic Error', altTitle: 'Semantikku Eraa' })];
    const ids = q => k.fuzzyWorks(works, q).map(x => x.work.title);
    assert.deepEqual(ids('runing man'), ['Running Man']);
    assert.deepEqual(ids('knowin bros'), ['Knowing Bros']);
    assert.deepEqual(ids('untamd'), ['The Untamed']);
    assert.deepEqual(ids('semantikku'), ['Semantic Error']);
    assert.deepEqual(ids('zzzz qqq'), []);
    assert.deepEqual(ids('man running'), ['Running Man']);
    assert.equal(k.editDistance('abc', 'abcd', 2), 1);
    assert.equal(k.editDistance('abc', 'xyzxyz', 2), 3);
});
test('fragmentos con la palabra, sin importar tildes', () => {
    const s = k.findSnippet('Una historia de amistad y enredos en Bangkok durante el verano', 'ENREDOS', 10);
    assert.equal(s.hit, 'enredos');
    assert.ok(s.before.startsWith('…') && s.after.endsWith('…'));
    assert.equal(k.findSnippet('canción', 'cancion').hit, 'canción');
    assert.equal(k.findSnippet('hola', 'zzz'), null);
});
test('búsqueda profunda: sinopsis, notas, citas, personajes e invitados', () => {
    const data = {
        works: [W({ title: 'A', synopsis: 'Dos amigos viajan a Busan', quotes: [{ text: 'Nunca me rendiré' }], characters: [{ name: 'Jimin', note: 'Es tierno', scenes: [{ text: 'Baila bajo la lluvia' }] }], episodeGuests: [{ ep: 12, guests: 'IU, Jessi' }] })],
        notes: [{ workId: 'A', content: 'El episodio del karaoke fue genial' }]
    };
    const kinds = q => k.deepSearch(data, q).map(r => r.kind);
    assert.deepEqual(kinds('busan'), ['sinopsis']);
    assert.deepEqual(kinds('rendire'), ['cita']);
    assert.deepEqual(kinds('lluvia'), ['personaje']);
    assert.deepEqual(kinds('jessi'), ['invitados']);
    assert.deepEqual(kinds('karaoke'), ['nota']);
    assert.deepEqual(kinds('ab'), []);
});
test('autocompletar operadores', () => {
    const values = k.operatorValues([W({ title: 'A', varietyKind: 'Reality', country: 'Corea del Sur' }), W({ title: 'B', varietyKind: 'Talk show' })]);
    assert.deepEqual(k.suggestOperators('for', values).map(s => s.insert), ['formato:']);
    assert.deepEqual(k.suggestOperators('nota>=4 formato:re', values).map(s => s.insert), ['formato:Reality']);
    assert.deepEqual(k.suggestOperators('pais:c', values).map(s => s.insert), ['pais:"Corea del Sur"']);
    assert.deepEqual(k.suggestOperators('-pl', values).map(s => s.insert), ['-plataforma:']);
    assert.deepEqual(k.suggestOperators('formato:', values).length, 2);
    assert.deepEqual(k.suggestOperators('hola ', values), []);
    assert.equal(k.replaceLastToken('nota>=4 for', 'formato:'), 'nota>=4 formato:');
});
test('búsquedas guardadas', () => {
    let l = k.addSavedSearch([], 'tipo:variedad', '', 'a');
    l = k.addSavedSearch(l, 'TIPO:variedad', 'otra', 'b');
    assert.equal(l.length, 1);
    assert.equal(l[0].name, 'otra');
    assert.deepEqual(k.removeSavedSearch(l, l[0].id), []);
    assert.deepEqual(k.addSavedSearch(l, 'x'), l);
});
test('invitados por episodio', () => {
    const w = W({ title: 'Knowing Bros' });
    assert.equal(k.addEpisodeGuests(w, { ep: 5, guests: 'IU, Jessi' }), true);
    k.addEpisodeGuests(w, { ep: 2, guests: 'Suga' });
    k.addEpisodeGuests(w, { ep: 5, guests: 'jessi, Lee Hyori' });
    assert.deepEqual(w.episodeGuests.map(g => g.ep), [2, 5]);
    assert.equal(w.episodeGuests[1].guests, 'IU, Jessi, Lee Hyori');
    assert.equal(k.addEpisodeGuests(w, { ep: 0, guests: 'x' }), false);
    assert.equal(k.worksWithGuest([w], 'IU')[0].entries[0].ep, 5);
    assert.deepEqual(k.worksWithGuest([w], 'nadie'), []);
    k.removeEpisodeGuests(w, 5);
    assert.deepEqual(w.episodeGuests.map(g => g.ep), [2]);
});
test('listas rápidas', () => {
    const w = W({ title: 'A' });
    assert.equal(k.toggleWorkList(w, 'semana'), true);
    assert.deepEqual(w.lists, ['semana']);
    assert.equal(k.toggleWorkList(w, 'semana'), false);
    assert.equal('lists' in w, false);
    assert.equal(k.listsOf(null, [{ id: 'x', label: 'X' }]).length, 4);
    assert.equal(k.slugList('Para mi hermana!'), 'para-mi-hermana');
});
test('agrupar: sin indicar al final, años del más reciente', () => {
    const list = [W({ title: 'a', country: 'Japón', year: 2019 }), W({ title: 'b', country: 'Corea', year: 2022 }), W({ title: 'c', year: 2022 }), W({ title: 'd', country: 'Corea', year: 2020 })];
    assert.deepEqual(k.groupWorks(list, 'country').map(g => [g.key, g.works.length]), [['Corea', 2], ['Japón', 1], ['Sin indicar', 1]]);
    assert.deepEqual(k.groupWorks(list, 'year').map(g => g.key), ['2022', '2020', '2019']);
    assert.deepEqual(k.groupWorks(list, 'decade').map(g => g.key), ['2020s', '2010s']);
    assert.equal(k.groupWorks(list, '').length, 1);
});
test('duplicados: título, otro nombre, id de la fuente y errata; sin falsos positivos', () => {
    const works = [
        W({ id: '1', title: 'Only Friends' }), W({ id: '2', title: 'only  friends (2023)' }),
        W({ id: '3', title: '2 Days & 1 Night', altTitle: '1박 2일' }), W({ id: '4', title: '1박 2일' }),
        W({ id: '5', title: 'Naruto', anilistId: 20 }), W({ id: '6', title: 'Naruto Clasico', anilistId: 20, type: 'anime' }), W({ id: '7', title: 'Naruto', anilistId: 20, type: 'anime' }),
        W({ id: '8', title: 'The Untamed' }), W({ id: '9', title: 'The Untamd' }), W({ id: '10', title: 'Running Man' }),
        W({ id: '11', title: 'Dark', type: 'book' }), W({ id: '12', title: 'Dark' })
    ];
    const groups = k.duplicateGroups(works).map(g => g.ids.sort().join('+')).sort();
    assert.deepEqual(groups, ['1+2', '3+4', '6+7', '8+9']);
    const hit = k.findDuplicateOf('1박 2일', works, { type: 'series' });
    assert.deepEqual(hit.map(x => x.work.id).sort(), ['3', '4']);
    assert.equal(k.findDuplicateOf('Only Friends', works, { excludeId: '1', type: 'series' })[0].work.id, '2');
    assert.deepEqual(k.findDuplicateOf('zz', works), []);
});
test('fusionar: rellena lo vacío, une etiquetas y reparto, conserva progreso y estado avanzado', () => {
    const keep = { id: 'a', title: 'X', status: 'quiero ver', tags: 'BL, drama', actors: 'First', progress: 2, quotes: [{ text: 'a' }], createdAt: 200 };
    const drop = { id: 'b', title: 'X', status: 'viendo', tags: 'drama, Romance', actors: 'Khaotung, first', progress: 6, rating: 4, synopsis: 'Hola', quotes: [{ text: 'a' }, { text: 'b' }], favorite: true, createdAt: 100, lists: ['semana'] };
    const p = k.mergeWorkPatch(keep, drop);
    assert.equal(p.tags, 'BL, drama, Romance');
    assert.equal(p.actors, 'First, Khaotung');
    assert.equal(p.progress, 6);
    assert.equal(p.rating, 4);
    assert.equal(p.synopsis, 'Hola');
    assert.equal(p.status, 'viendo');
    assert.equal(p.favorite, true);
    assert.equal(p.createdAt, 100);
    assert.deepEqual(p.quotes, [{ text: 'a' }, { text: 'b' }]);
    assert.deepEqual(p.lists, ['semana']);
    assert.equal('id' in p, false);
});
test('edición en bloque: solo cambia lo que viene lleno', () => {
    const w = { type: 'series', tags: 'BL, drama', country: 'Japón', lists: ['semana'] };
    k.applyBulkEdit(w, { platform: 'Viki', varietyKind: '', addTags: 'Comedia, bl', removeTags: 'drama', addList: 'finde', removeList: 'semana' });
    assert.deepEqual([w.platform, w.country, w.tags, w.lists], ['Viki', 'Japón', 'BL, Comedia', ['finde']]);
    k.applyBulkEdit(w, { varietyKind: 'Reality' });
    assert.deepEqual([w.varietyKind, w.seriesType], ['Reality', 'Variedad']);
    k.applyBulkEdit(w, { removeList: 'finde' });
    assert.equal('lists' in w, false);
});
test('sugerencias para unir etiquetas', () => {
    const tr = t => ({ comedy: 'comedia', romance: 'romance' }[t.toLowerCase()] || t);
    const s = k.tagMergeSuggestions([{ label: 'comedia', count: 8 }, { label: 'comedy', count: 2 }, { label: 'Romance', count: 5 }, { label: 'romances', count: 1 }, { label: 'wuxia', count: 3 }, { label: 'slice of life', count: 2 }, { label: 'sliceoflife', count: 1 }], tr);
    assert.deepEqual(s.map(x => [x.from, x.to]), [['comedy', 'comedia'], ['romances', 'Romance'], ['sliceoflife', 'slice of life']]);
});
