/*
 * Mi Mundo · autocouples.js
 * Crea solas las parejas BL: al guardar una obra BL se forma la pareja con sus dos protagonistas (los dos primeros
 * actores del reparto), y para las obras que ya tienes hay una vista previa donde eliges cuáles crear.
 * Si falta la ficha de un actor, también se crea. La lógica pura (quién es la pareja) está en couplekit.js. Se carga antes que app.js.
 */
'use strict';

const autoCouplesOn = () => appData.settings.autoCouples !== false;

/** Ficha de una persona por nombre (o nueva, marcada como creada sola). Hay que llamarla dentro de un `mutate`. */
function ensureActor(name) {
    let p = findPersonByName(name);
    if (!p) { p = { id: generateId(), name: String(name).trim(), type: 'actor', bl: true, autoCreated: true, createdAt: Date.now() }; appData.persons.push(p); }
    return p;
}
/** Crea las parejas de esas obras (o de las que digas). Dentro de un `mutate`. Devuelve las parejas nuevas. */
function createAutoCouples(plans) {
    const made = [];
    plans.forEach(pl => {
        const a = ensureActor(pl.names[0]), b = ensureActor(pl.names[1]);
        if (a.id === b.id || appData.couples.some(c => [c.personA, c.personB].includes(a.id) && [c.personA, c.personB].includes(b.id))) return;
        const ship = suggestShip(a, b);
        const c = { id: generateId(), name: `${a.name} & ${b.name}`, ...(ship ? { ship } : {}), personA: a.id, personB: b.id, autoCreated: true, createdAt: Date.now() };
        appData.couples.push(c);
        made.push(c);
    });
    return made;
}
/** Qué parejas faltan para estas obras (todas las BL si no dices cuáles). */
const pendingCouplePlans = works => planAutoCouples(works || appData.works, appData.persons, appData.couples);
/** Al guardar una obra: crea su pareja sin preguntar (si el ajuste está activo). Dentro de un `mutate`. */
function autoCouplesForWork(w) {
    return w && autoCouplesOn() ? createAutoCouples(pendingCouplePlans([w])) : [];
}
const coupleToast = made => (made.length ? `💕 ${made.length === 1 ? 'Pareja creada' : made.length + ' parejas creadas'}: ${made.slice(0, 3).map(coupleTitle).join(', ')}` : '');

// ---------- Vista previa para las obras que ya tienes ----------
let autoPlans = [], autoPicked = new Set();
function openAutoCouples() {
    autoPlans = pendingCouplePlans();
    autoPicked = new Set(autoPlans.map((_, i) => i));
    openSheet('💕 Crear parejas de mis obras BL', renderAutoCouples);
}
function renderAutoCouples() {
    if (!autoPlans.length) return emptyState('💕', 'No falta ninguna pareja', 'Todas tus obras BL con dos actores ya tienen su pareja.');
    return `<p class="hint">Se forma una pareja con los dos primeros actores de cada obra BL. Quita la marca a las que no sean (por ejemplo, si los protagonistas no van primero en el reparto). Si falta la ficha de algún actor, se crea.</p>
        <div class="auto-couples">${autoPlans.map((pl, i) => `<label class="auto-couple-row">
            <input type="checkbox" data-auto-couple="${i}" ${autoPicked.has(i) ? 'checked' : ''}>
            <span class="info"><b>${esc(pl.names[0])} &amp; ${esc(pl.names[1])}</b><small>${pl.titles.map(esc).join(' · ')}${pl.personA && pl.personB ? '' : ' · se crearán sus fichas'}</small></span></label>`).join('')}</div>
        <div class="seg-inline" style="margin-top:12px">
            <button type="button" class="btn btn-primary" data-act="auto-couples-run" ${autoPicked.size ? '' : 'disabled'}>💕 Crear ${autoPicked.size} ${autoPicked.size === 1 ? 'pareja' : 'parejas'}</button>
            <button type="button" class="btn btn-secondary" data-act="auto-couples-all">${autoPicked.size === autoPlans.length ? 'Quitar todas' : 'Marcar todas'}</button></div>`;
}
document.addEventListener('change', e => {
    const t = e.target;
    if (!t.matches || !t.matches('[data-auto-couple]')) return;
    const i = Number(t.dataset.autoCouple);
    if (t.checked) autoPicked.add(i); else autoPicked.delete(i);
    sheetRefresh();
});
FEATURE_ACTIONS['auto-couples'] = () => openAutoCouples();
FEATURE_ACTIONS['auto-couples-all'] = () => { autoPicked = autoPicked.size === autoPlans.length ? new Set() : new Set(autoPlans.map((_, i) => i)); sheetRefresh(); };
FEATURE_ACTIONS['auto-couples-run'] = () => {
    const chosen = autoPlans.filter((_, i) => autoPicked.has(i));
    if (!chosen.length) return;
    let made = [];
    mutate(() => { made = createAutoCouples(chosen); }, `💕 ${chosen.length} ${chosen.length === 1 ? 'pareja creada' : 'parejas creadas'}`, { label: 'Crear parejas BL' });
    closeModal('sheetModal');
};
/** Botón de la página Parejas BL con cuántas faltan. */
function updateAutoCouplesBtn() {
    const b = $('autoCouplesBtn');
    if (!b) return;
    const n = pendingCouplePlans().length;
    b.hidden = !n;
    b.textContent = `✨ Crear parejas de mis obras BL (${n})`;
}
/** Una sola vez, avisa de que se pueden crear las parejas de las obras BL que ya tenías. */
function offerAutoCouples() {
    const s = appData.settings;
    if (s.autoCouplesOffered || s.readOnly || navigator.webdriver || !autoCouplesOn()) return;
    const n = pendingCouplePlans().length;
    if (!n) return;
    s.autoCouplesOffered = true;
    saveData();
    showToast(`💕 Puedo crear ${n} ${n === 1 ? 'pareja' : 'parejas'} BL con tus obras`, 'info', 12000, { label: 'Revisar', run: openAutoCouples });
}
