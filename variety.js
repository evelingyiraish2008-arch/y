/*
 * Mi Mundo · variety.js
 * Programas de variedades en pantalla: el campo "Formato" del formulario (solo si el tipo es Variedad),
 * "Explorar variedades" (catálogo por país y formato para agregar rápido) y las búsquedas recientes.
 * La lógica pura está en varietykit.js. Se carga antes que app.js.
 */
'use strict';

/** Muestra el formato y cambia las palabras del formulario cuando la obra es un programa de variedades. */
function applyVarietyUi() {
    const sel = workForm.querySelector('[data-field="seriesType"]');
    const on = formType === 'series' && !!sel && sel.value === 'Variedad';
    workForm.querySelectorAll('[data-variety]').forEach(el => { el.hidden = !on; });
    if ($('lbl_actors')) $('lbl_actors').textContent = on ? 'Presentadores, miembros e invitados' : 'Actores';
    if ($('lbl_directors')) $('lbl_directors').textContent = on ? 'Director/a o productor/a (PD)' : 'Directores';
}
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('#workForm [data-field="seriesType"]')) applyVarietyUi(); });
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('#workForm [data-field="seriesType"]')) applyVarietyUi(); });

// ---------- Explorar variedades ----------
let varietyView = { country: '', kind: '', q: '' };
function openVarietyExplore() {
    varietyView = { country: '', kind: '', q: '' };
    openSheet('🎪 Explorar programas de variedades', renderVarietyExplore);
}
function renderVarietyExplore() {
    const v = varietyView;
    const have = appData.works.filter(w => !w.trashedAt).map(w => w.title);
    const list = varietyCatalogSearch({ country: v.country, kind: v.kind, q: v.q, have });
    const chip = (act, id, label, on) => `<button type="button" class="chip${on ? ' is-on' : ' chip-muted'}" data-act="${act}" data-id="${esc(id)}">${esc(label)}</button>`;
    return `<p class="hint">Toca uno para agregarlo: se rellena con su país y formato y se buscan sus datos (episodios, reparto, invitados) en TVmaze y Wikidata. ¿No está? Escribe su nombre en el buscador.</p>
        <form class="img-search-form" id="varietySearchForm"><input type="search" class="text-input" id="varietyQ" value="${esc(v.q)}" placeholder="Filtrar o buscar un programa…" autocomplete="off" aria-label="Filtrar programas"></form>
        <div class="tag-list" role="group" aria-label="Formato">${chip('variety-kind', '', 'Todos los formatos', !v.kind)}${VARIETY_KINDS.map(k => chip('variety-kind', k.id, `${k.icon} ${k.id}`, v.kind === k.id)).join('')}</div>
        <div class="tag-list" role="group" aria-label="País" style="margin-top:6px">${chip('variety-country', '', '🌍 Todos', !v.country)}${varietyCatalogCountries().map(c => chip('variety-country', c, c, v.country === c)).join('')}</div>
        <div class="variety-list" style="margin-top:12px">${list.length ? list.map(s => `<div class="variety-row${s.owned ? ' is-owned' : ''}">
            <div class="info"><b>${esc(s.title)}</b><small class="muted">${kindIcon(s.kind)} ${esc(s.kind)} · ${esc(s.country)}</small></div>
            ${s.owned ? '<span class="chip chip-muted">✓ En tu biblioteca</span>' : `<button type="button" class="btn btn-primary btn-sm" data-act="variety-add" data-id="${esc(s.title)}">＋ Agregar</button>`}
            <button type="button" class="btn btn-secondary btn-sm" data-act="web-go" data-id="google" data-q="${esc(s.title + ' programa de variedades')}" title="Buscar en Google">🔎</button>
        </div>`).join('') : `<div class="search-empty">Ningún programa del catálogo coincide.${v.q ? ` Puedes <button type="button" class="link-btn" data-act="variety-add" data-id="${esc(v.q)}">agregar “${esc(v.q)}”</button> y buscar sus datos.` : ''}</div>`}</div>`;
}
FEATURE_ACTIONS['variety-explore'] = () => openVarietyExplore();
FEATURE_ACTIONS['variety-kind'] = id => { varietyView.kind = id; sheetRefresh(); };
FEATURE_ACTIONS['variety-country'] = id => { varietyView.country = id; sheetRefresh(); };
/** Abre el formulario ya con el programa, y busca sus datos. */
FEATURE_ACTIONS['variety-add'] = title => {
    const known = VARIETY_CATALOG.find(s => s.title === title);
    closeModal('sheetModal');
    openWorkModal('series', null, { title, seriesType: 'Variedad', ...(known ? { country: known.country, varietyKind: known.kind } : {}) });
    applyVarietyUi();
    const btn = document.querySelector('#workForm [data-act="meta-search"]');
    if (btn && !navigator.webdriver) btn.click();
};
document.addEventListener('input', e => {
    if (e.target.id !== 'varietyQ') return;
    varietyView.q = e.target.value;
    // Solo se redibuja la lista (no el cuadro, para no perder el foco al escribir)
    const keep = e.target.selectionStart;
    sheetRefresh();
    const box = $('varietyQ');
    if (box) { box.focus(); box.setSelectionRange(keep, keep); }
});
document.addEventListener('submit', e => {
    if (e.target.id !== 'varietySearchForm') return;
    e.preventDefault();
    const q = varietyView.q.trim();
    if (q.length > 1 && !varietyCatalogSearch({ q }).length) FEATURE_ACTIONS['variety-add'](q);
});

// ---------- Búsquedas recientes ----------
const RECENT_KEY = 'mm_recent_searches';
function loadRecentSearches() { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter(x => typeof x === 'string'); } catch (e) { return []; } }
function rememberSearch(q) {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(pushRecentSearch(loadRecentSearches(), q))); } catch (e) { /* sin almacenamiento: no pasa nada */ }
}
const SEARCH_IDEAS = [['🎪', 'tipo:variedad'], ['📺', 'formato:reality'], ['⭐', 'nota>=4'], ['📺', 'estado:viendo'], ['💖', 'bl nota>=4']];
/** Lo que se ve al tocar el buscador sin escribir: recientes e ideas. */
function searchHomeHtml() {
    const recent = loadRecentSearches();
    return `<div class="search-home">
        ${recent.length ? `<div class="detail-section-title">Recientes <button type="button" class="link-btn" data-act="search-recent-clear">Borrar</button></div>
            <div class="tag-list">${recent.map(q => `<button type="button" class="chip chip-muted" data-act="search-recent" data-id="${esc(q)}">🕘 ${esc(q)}</button>`).join('')}</div>` : ''}
        <div class="detail-section-title">Prueba con</div>
        <div class="tag-list">${SEARCH_IDEAS.map(([i, q]) => `<button type="button" class="chip" data-act="search-recent" data-id="${esc(q)}">${i} ${esc(q)}</button>`).join('')}</div></div>`;
}
FEATURE_ACTIONS['search-recent'] = q => { const i = $('globalSearch'); i.value = q; i.focus(); runGlobalSearch(); };
FEATURE_ACTIONS['search-recent-clear'] = () => { try { localStorage.removeItem(RECENT_KEY); } catch (e) { /* nada */ } $('globalSearchResults').innerHTML = searchHomeHtml(); };
document.addEventListener('focusin', e => {
    if (e.target.id !== 'globalSearch' || norm(e.target.value).length >= 2) return;
    $('globalSearchResults').innerHTML = searchHomeHtml();
    $('globalSearchResults').classList.add('active');
});
