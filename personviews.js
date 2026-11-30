/*
 * Mi Mundo · personviews.js
 * Vistas de Personas inspiradas en los rankings gráficos:
 *   🏆 Top: tarjetas numeradas con foto, bandera y nombre (Top 10/25/50)
 *   🪪 Nombres reales: cabecera de color con el nombre artístico y debajo el nombre real
 *   ⭕ Círculos: fotos redondas con el nombre, en columnas
 * Se carga antes que app.js; usa personAlbum (ux.js) para el álbum.
 */
'use strict';

const TOP_CHOICES = [10, 25, 50, 0];
const topN = () => { const n = Number(appData.settings.personTopN); return TOP_CHOICES.includes(n) ? n : 25; };
const ROLE_TITLE = { general: 'personas', actor: 'actores', author: 'autores', director: 'directores', bl: 'actores BL', characters: 'personajes' };
const SORT_NOTE = { works: 'las que tienen más obras', rating: 'mejor valoradas' };
/** El Top va por obras (o por nota si así lo ordenas); en orden alfabético se usa el de obras. */
function rankPersonsForTop(list, sort) {
    const key = sort === 'rating' ? 'rating' : 'works';
    const val = p => (key === 'rating' ? Number(p.rating) || 0 : personWorkCount(p));
    return list.slice().sort((a, b) => val(b) - val(a) || (Number(b.rating) || 0) - (Number(a.rating) || 0) || String(a.name).localeCompare(String(b.name), 'es'));
}

function topHeaderHtml(count, total, { tab, sort }) {
    const n = topN();
    return `<div class="top-head">
        <h3 class="top-title">🏆 ${n ? `Top ${Math.min(n, total)}` : 'Todas'} · ${esc(ROLE_TITLE[tab] || 'personas')}</h3>
        <span class="top-sub">${esc(SORT_NOTE[sort] || SORT_NOTE.works)}</span>
        <span class="seg-inline" role="group" aria-label="Cuántas mostrar">${TOP_CHOICES.map(v => `<button type="button" class="btn btn-secondary btn-sm ${n === v ? 'is-on' : ''}" data-act="person-top-n" data-id="${v}">${v ? 'Top ' + v : 'Todas'}</button>`).join('')}</span>
    </div>`;
}
const topPhoto = p => `<span class="pv-photo">${img(p.image, 'person', p.name)}</span>`;
function topCard(p, i) {
    const flag = flagEmoji(p.nationality);
    return `<button type="button" class="top-card" data-person="${p.id}" data-id="${p.id}" aria-label="${i + 1}. ${esc(p.name)}">
        <span class="top-rank">${i + 1}</span>${topPhoto(p)}${flag ? `<span class="top-flag" title="${esc(p.nationality)}">${flag}</span>` : ''}
        <span class="top-name">${esc(p.name)}</span></button>`;
}
function namesCard(p, i) {
    const real = realNameOf(p);
    return `<button type="button" class="names-card tone-${i % 4}" data-person="${p.id}" data-id="${p.id}" aria-label="${i + 1}. ${esc(p.name)}">
        <span class="names-rank">${i + 1}</span>${topPhoto(p)}
        <span class="names-stage">${esc(p.name)}</span>
        <span class="names-real ${real ? '' : 'is-empty'}">${real ? esc(real) : 'Sin nombre real'}</span></button>`;
}
const circleItem = p => `<button type="button" class="circle-item" data-person="${p.id}" data-id="${p.id}" aria-label="${esc(p.name)}">
    <span class="circle-photo">${img(p.image, 'person', p.name)}</span><span class="circle-name">${esc(p.name)}</span></button>`;

/** HTML de la lista de personas en la vista elegida ('album' | 'top' | 'names' | 'circles'). */
function personViewHtml(list, view, ctx = {}) {
    if (view === 'circles') return `<div class="person-circles">${list.map(circleItem).join('')}</div>`;
    if (view === 'top' || view === 'names') {
        const n = topN();
        const ranked = rankPersonsForTop(list, ctx.sort);
        const shown = n ? ranked.slice(0, n) : ranked;
        return topHeaderHtml(shown.length, list.length, { ...ctx, sort: ctx.sort === 'rating' ? 'rating' : 'works' }) + (view === 'top'
            ? `<div class="person-top">${shown.map(topCard).join('')}</div>`
            : `<div class="person-names">${shown.map(namesCard).join('')}</div>`);
    }
    return personAlbum(list);
}
FEATURE_ACTIONS['person-top-n'] = id => { appData.settings.personTopN = Number(id); saveData(); renderPersons(); };
FEATURE_ACTIONS['person-photo-fresh'] = id => { const p = getPersonById(id); if (p) openPhotoSearch(p); };
