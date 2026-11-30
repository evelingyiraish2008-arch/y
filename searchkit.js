/*
 * Mi Mundo · searchkit.js
 * Búsqueda y organización (sin DOM, se prueba con tests unitarios):
 *   · búsqueda tolerante a errores, fragmentos con la palabra resaltada y búsqueda "profunda" (sinopsis, notas, citas, personajes, invitados)
 *   · autocompletar de operadores (formato:, tipo:, pais:…) y búsquedas guardadas
 *   · invitados por episodio (programas de variedades)
 *   · duplicados (por título, otro nombre o id de la fuente) y su fusión
 *   · listas rápidas (Esta semana, Para ver con alguien…), agrupar obras y edición en bloque
 *   · sugerencias para unir etiquetas repetidas
 */
'use strict';

const skFold = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
const skWords = s => skFold(s).split(/[^a-z0-9ñЀ-ӿ぀-ヿ㐀-鿿가-힯]+/u).filter(Boolean);
const skList = v => (Array.isArray(v) ? v : String(v || '').split(/[,;\n]/)).map(x => String(x).trim()).filter(Boolean);

// ============================================================
// TOLERANCIA A ERRORES
// ============================================================
/** Distancia de edición (con tope: devuelve max+1 si es mayor). */
function editDistance(a, b, max = 2) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        let rowMin = i;
        for (let j = 1; j <= b.length; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (cur[j] < rowMin) rowMin = cur[j];
        }
        if (rowMin > max) return max + 1;
        prev = cur;
    }
    return prev[b.length];
}
/** Errores que se perdonan según el largo de la palabra: cortas, ninguno; medianas, 1; largas, 2. */
const typoTolerance = len => (len >= 8 ? 2 : len >= 4 ? 1 : 0);
/** Puntos con que una palabra buscada encaja en una palabra del texto (0 = no encaja). */
function tokenScore(q, t) {
    if (q === t) return 3;
    if (t.startsWith(q) && q.length >= 2) return 2.5;
    if (q.length >= 3 && t.includes(q)) return 2;
    const tol = typoTolerance(q.length);
    if (tol && editDistance(q, t, tol) <= tol) return 1.5 - editDistance(q, t, tol) * 0.1;
    // "runing" también perdona al encontrar el comienzo de una palabra larga ("running")
    if (tol && t.length > q.length && editDistance(q, t.slice(0, q.length), tol) <= tol) return 1;
    return 0;
}
/** ¿Cuánto encaja la búsqueda con un texto? Todas las palabras deben encajar. 0 = nada. */
function fuzzyScore(query, text) {
    const qs = skWords(query), ts = skWords(text);
    if (!qs.length || !ts.length) return 0;
    let total = 0;
    for (const q of qs) {
        let best = 0;
        for (const t of ts) { const s = tokenScore(q, t); if (s > best) best = s; if (best === 3) break; }
        if (!best) return 0;
        total += best;
    }
    return total / qs.length;
}
/** Obras que encajan aunque haya erratas en lo escrito. Mira título, otros nombres, reparto y etiquetas. */
function fuzzyWorks(works, query, limit = 12) {
    return works
        .filter(w => !w.trashedAt)
        .map(w => ({
            work: w,
            score: Math.max(fuzzyScore(query, w.title) * 1.3, fuzzyScore(query, w.altTitle), fuzzyScore(query, [w.actors, w.directors, w.author, w.studio].join(' ')) * 0.8, fuzzyScore(query, w.tags) * 0.7)
        }))
        .filter(x => x.score > 0)
        .sort((a, b) => b.score - a.score || String(a.work.title).localeCompare(String(b.work.title), 'es'))
        .slice(0, limit);
}

// ============================================================
// FRAGMENTOS Y BÚSQUEDA PROFUNDA
// ============================================================
/** Cada carácter se pasa a minúscula sin tilde (una letra por letra, así las posiciones coinciden con el texto original). */
const skFoldChars = s => [...String(s || '')].map(c => { const f = c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return f.length ? f[0] : c; }).join('');
/** El trozo de texto donde aparece la búsqueda: { before, hit, after } (la palabra se encuentra sin importar tildes ni mayúsculas). */
function findSnippet(text, query, radius = 45) {
    const src = String(text || '');
    const folded = skFoldChars(src);
    const words = skWords(query).sort((a, b) => b.length - a.length);
    for (const w of words) {
        const at = folded.indexOf(skFoldChars(w));
        if (at < 0) continue;
        const start = Math.max(0, at - radius), end = Math.min(src.length, at + w.length + radius);
        return { before: (start > 0 ? '…' : '') + src.slice(start, at), hit: src.slice(at, at + w.length), after: src.slice(at + w.length, end) + (end < src.length ? '…' : '') };
    }
    return null;
}
/**
 * Busca en lo que escribiste dentro de las obras: sinopsis, notas, citas, personajes e invitados por episodio.
 * Devuelve [{ workId, title, kind, label, snippet }].
 */
function deepSearch(data, query, limit = 20) {
    const out = [];
    const q = String(query || '').trim();
    if (skFold(q).length < 3) return out;
    const works = (data.works || []).filter(w => !w.trashedAt);
    const add = (w, kind, label, text) => { if (out.length < limit) { const snippet = findSnippet(text, q); if (snippet) out.push({ workId: w.id, title: w.title, kind, label, snippet }); } };
    works.forEach(w => {
        (w.episodeGuests || []).forEach(g => add(w, 'invitados', `🎤 Episodio ${g.ep}`, [g.guests, g.note].filter(Boolean).join(' — ')));
        (w.quotes || []).forEach(x => add(w, 'cita', '❝ Cita', x.text));
        (w.characters || []).forEach(c => {
            add(w, 'personaje', `🎭 ${c.name}`, [c.name, c.nickname, c.note].filter(Boolean).join(' · '));
            (c.scenes || []).forEach(s => add(w, 'personaje', `🎭 ${c.name} · escena`, s.text));
        });
        add(w, 'sinopsis', '📖 Sinopsis', w.synopsis);
    });
    (data.notes || []).forEach(n => { const w = works.find(x => x.id === n.workId); if (w) add(w, 'nota', '📝 Nota', n.content); });
    return out;
}

// ============================================================
// AUTOCOMPLETAR OPERADORES
// ============================================================
const OPERATOR_KEYS = [
    ['tipo', 'Tipo (serie, anime, variedad…)'], ['formato', 'Formato de variedades'], ['estado', 'Estado'], ['pais', 'País'], ['plataforma', 'Plataforma'],
    ['nota', 'Valoración'], ['ano', 'Año'], ['tag', 'Etiqueta'], ['actor', 'Actor o invitado'], ['director', 'Director/a'], ['genero', 'Género'], ['lista', 'Lista rápida'], ['invitado', 'Invitado en un episodio']
];
const OPERATOR_ALIASES = { etiqueta: 'tag', tags: 'tag', año: 'ano', reparto: 'actor' };
const quoteIfNeeded = v => (/\s/.test(v) ? `"${v}"` : v);
/** Cambia la última palabra de lo escrito por otra. */
function replaceLastToken(raw, insert) {
    const m = String(raw || '').match(/^(.*?)(\S*)$/s);
    return (m ? m[1] : '') + insert;
}
/**
 * Qué se puede sugerir mientras escribes. `values` = { tipo: [...], formato: [...], … }.
 * "for" → formato:  ·  "formato:re" → formato:Reality  ·  "-pa" → -pais:
 */
function suggestOperators(raw, values = {}, limit = 6) {
    const text = String(raw || '');
    if (/\s$/.test(text) || !text.trim()) return [];
    const token = text.split(/\s+/).pop();
    const neg = token.startsWith('-') ? '-' : '';
    const body = token.slice(neg.length);
    const colon = body.search(/[:=]/);
    if (colon < 0) {
        const w = skFold(body);
        if (w.length < 2) return [];
        return OPERATOR_KEYS.filter(([k]) => k.startsWith(w) && k !== w).slice(0, limit).map(([k, label]) => ({ label: `${k}:`, hint: label, insert: neg + k + ':' }));
    }
    const rawKey = skFold(body.slice(0, colon)), key = OPERATOR_ALIASES[rawKey] || rawKey, typed = skFold(body.slice(colon + 1).replace(/^"/, ''));
    if (!OPERATOR_KEYS.some(([k]) => k === key)) return [];
    return (values[key] || []).filter(v => skFold(v).startsWith(typed) && skFold(v) !== typed).slice(0, limit)
        .map(v => ({ label: `${key}:${v}`, hint: '', insert: `${neg}${key}:${quoteIfNeeded(v)}` }));
}
const skTopValues = (arr, max = 40) => {
    const count = new Map();
    arr.forEach(v => { const k = String(v).trim(); if (k) count.set(k, (count.get(k) || 0) + 1); });
    return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).slice(0, max).map(([k]) => k);
};
/** Valores que ya existen en tu biblioteca, para sugerirlos. */
function operatorValues(works, customLists = []) {
    const live = (works || []).filter(w => !w.trashedAt);
    return {
        tipo: ['libro', 'serie', 'pelicula', 'variedad', 'anime', 'manhwa'],
        formato: skTopValues(live.map(w => w.varietyKind)),
        estado: ['pendiente', 'viendo', 'leyendo', 'terminado'],
        pais: skTopValues(live.map(w => w.country)),
        plataforma: skTopValues(live.map(w => w.platform)),
        nota: ['5', '>=4', '>=3'],
        ano: skTopValues(live.map(w => w.year)),
        tag: skTopValues(live.flatMap(w => skList(w.tags))),
        actor: skTopValues(live.flatMap(w => skList(w.actors))),
        director: skTopValues(live.flatMap(w => skList(w.directors))),
        genero: skTopValues(live.map(w => w.genre)),
        lista: [...LIST_PRESETS.map(l => l.id), ...customLists.map(l => l.id)],
        invitado: skTopValues(live.flatMap(w => (w.episodeGuests || []).flatMap(g => skList(g.guests))))
    };
}

// ============================================================
// BÚSQUEDAS GUARDADAS
// ============================================================
/** Añade una búsqueda guardada (máx. 12, sin repetir la misma consulta). */
function addSavedSearch(list, query, name = '', id = '', max = 12) {
    const q = String(query || '').trim();
    if (q.length < 2) return list;
    const rest = (list || []).filter(s => skFold(s.query) !== skFold(q));
    return [...rest, { id: id || 's' + Math.random().toString(36).slice(2, 9), name: String(name || '').trim() || q, query: q }].slice(-max);
}
const removeSavedSearch = (list, id) => (list || []).filter(s => s.id !== id);

// ============================================================
// INVITADOS POR EPISODIO
// ============================================================
/** Anota los invitados de un episodio (si ya había uno con ese número, se suman). Cambia la obra. */
function addEpisodeGuests(work, { ep, guests, note = '' }) {
    const n = Math.floor(Number(ep));
    const names = skList(guests);
    if (!(n > 0) || !names.length) return false;
    const list = [...(work.episodeGuests || [])];
    const at = list.findIndex(g => g.ep === n);
    if (at >= 0) {
        const seen = new Set(), merged = [];
        [...skList(list[at].guests), ...names].forEach(n => { const key = skFold(n); if (!seen.has(key)) { seen.add(key); merged.push(n); } });
        list[at] = { ...list[at], guests: merged.join(', '), ...(note ? { note } : {}) };
    } else list.push({ ep: n, guests: names.join(', '), ...(note ? { note: String(note).trim() } : {}) });
    work.episodeGuests = list.sort((a, b) => a.ep - b.ep);
    return true;
}
const removeEpisodeGuests = (work, ep) => { work.episodeGuests = (work.episodeGuests || []).filter(g => g.ep !== Number(ep)); };
/** Obras donde alguien fue invitado: [{ work, entries: [{ ep, guests, note }] }]. Sin importar tildes ni mayúsculas. */
function worksWithGuest(works, name) {
    const n = skFold(name).trim();
    if (n.length < 2) return [];
    return works.filter(w => !w.trashedAt).map(w => ({ work: w, entries: (w.episodeGuests || []).filter(g => skList(g.guests).some(x => skFold(x) === n || skFold(x).includes(n))) })).filter(x => x.entries.length);
}

// ============================================================
// LISTAS RÁPIDAS
// ============================================================
const LIST_PRESETS = [
    { id: 'semana', icon: '📅', label: 'Esta semana' },
    { id: 'compania', icon: '👫', label: 'Para ver con alguien' },
    { id: 'finde', icon: '🍿', label: 'Maratón de finde' }
];
const slugList = s => skFold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
const listsOf = (all, custom = []) => [...LIST_PRESETS, ...(custom || []).map(c => ({ icon: '📌', ...c }))].filter((l, i, a) => a.findIndex(x => x.id === l.id) === i);
/** Pone o quita una lista de la obra. Devuelve true si ahora está en ella. */
function toggleWorkList(work, id) {
    const cur = new Set(work.lists || []);
    const on = !cur.has(id);
    if (on) cur.add(id); else cur.delete(id);
    if (cur.size) work.lists = [...cur]; else delete work.lists;
    return on;
}
const worksInList = (works, id) => works.filter(w => !w.trashedAt && (w.lists || []).includes(id));

// ============================================================
// AGRUPAR
// ============================================================
const GROUP_OPTIONS = [
    ['', 'Sin agrupar'], ['country', 'País'], ['platform', 'Plataforma'], ['format', 'Formato'], ['year', 'Año'], ['decade', 'Década'], ['status', 'Estado'], ['genre', 'Género'], ['tag', 'Etiqueta principal']
];
const NONE_LABEL = 'Sin indicar';
/** Clave(s) de grupo de una obra. `statusLabel` pasa el estado a texto. */
function groupKeyOf(w, by, statusLabel = s => s) {
    switch (by) {
        case 'country': return w.country || NONE_LABEL;
        case 'platform': return w.platform || NONE_LABEL;
        case 'format': return w.varietyKind || (w.seriesType && w.seriesType !== 'Serie' ? w.seriesType : '') || NONE_LABEL;
        case 'year': return w.year ? String(w.year) : NONE_LABEL;
        case 'decade': return w.year ? `${Math.floor(Number(w.year) / 10) * 10}s` : NONE_LABEL;
        case 'status': return statusLabel(w.status) || NONE_LABEL;
        case 'genre': return w.genre || skList(w.tags)[0] || NONE_LABEL;
        case 'tag': return skList(w.tags)[0] || NONE_LABEL;
        default: return '';
    }
}
/** [{ key, works }]: grupos con más obras primero (años y décadas, del más reciente); "Sin indicar" siempre al final. */
function groupWorks(list, by, statusLabel) {
    if (!by) return [{ key: '', works: list }];
    const map = new Map();
    list.forEach(w => { const k = groupKeyOf(w, by, statusLabel); if (!map.has(k)) map.set(k, []); map.get(k).push(w); });
    const chrono = by === 'year' || by === 'decade';
    return [...map.entries()].map(([key, works]) => ({ key, works })).sort((a, b) => {
        if (a.key === NONE_LABEL) return 1;
        if (b.key === NONE_LABEL) return -1;
        return chrono ? String(b.key).localeCompare(String(a.key)) : b.works.length - a.works.length || String(a.key).localeCompare(String(b.key), 'es');
    });
}

// ============================================================
// DUPLICADOS
// ============================================================
/** Título "limpio" para comparar: sin tildes, sin signos, sin "temporada 2", sin año entre paréntesis. */
function titleKey(t) {
    return skFold(t).replace(/\(\s*(19|20)\d{2}\s*\)/g, ' ').replace(/\b(temporada|season|s)\s*\d+\b/g, ' ').replace(/[^a-z0-9Ѐ-ӿ぀-ヿ㐀-鿿가-힯]+/gu, '');
}
const titleRatio = (a, b) => { const m = Math.max(a.length, b.length); return m ? 1 - editDistance(a, b, Math.ceil(m * 0.3)) / m : 0; };
/** ¿Se parecen tanto dos obras que podrían ser la misma? Devuelve el motivo o ''. */
function duplicateReason(a, b) {
    if (a.type !== b.type) return '';
    if ((a.anilistId && a.anilistId === b.anilistId) || (a.tvmazeId && a.tvmazeId === b.tvmazeId)) return 'Mismo id en la fuente';
    const ka = titleKey(a.title), kb = titleKey(b.title), aa = titleKey(a.altTitle), ab = titleKey(b.altTitle);
    if (!ka || !kb) return '';
    if (ka === kb) return 'Mismo título';
    if ((aa && (aa === kb || (ab && aa === ab))) || (ab && ab === ka)) return 'Mismo título original';
    if (Number(a.year) && Number(b.year) && Math.abs(a.year - b.year) > 1) return '';
    if (ka.length >= 6 && kb.length >= 6 && titleRatio(ka, kb) >= 0.88) return 'Título casi igual';
    return '';
}
/** Grupos de obras repetidas: [{ ids, reasons }]. */
function duplicateGroups(works) {
    const live = works.filter(w => !w.trashedAt);
    const parent = live.map((_, i) => i);
    const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const why = new Map();
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const r = duplicateReason(live[i], live[j]);
        if (r) { parent[find(i)] = find(j); why.set(i, [...(why.get(i) || []), r]); why.set(j, [...(why.get(j) || []), r]); }
    }
    const groups = new Map();
    live.forEach((w, i) => { const root = find(i); if (!groups.has(root)) groups.set(root, { ids: [], reasons: new Set() }); const g = groups.get(root); g.ids.push(w.id); (why.get(i) || []).forEach(r => g.reasons.add(r)); });
    return [...groups.values()].filter(g => g.ids.length > 1).map(g => ({ ids: g.ids, reasons: [...g.reasons] }));
}
/** Al escribir un título: obras que ya tienes con ese nombre, con otro nombre original o muy parecido. */
function findDuplicateOf(title, works, { excludeId = null, type = '', limit = 3 } = {}) {
    const k = titleKey(title);
    if (k.length < 3) return [];
    return works.filter(w => !w.trashedAt && w.id !== excludeId && (!type || w.type === type))
        .map(w => {
            const wk = titleKey(w.title), ak = titleKey(w.altTitle);
            const score = wk === k || (ak && ak === k) ? 1 : Math.max(k.length >= 5 && wk.length >= 5 ? titleRatio(k, wk) : 0, k.length >= 5 && ak.length >= 5 ? titleRatio(k, ak) : 0);
            return { work: w, score, byAlt: !!ak && ak === k && wk !== k };
        })
        .filter(x => x.score >= 0.85).sort((a, b) => b.score - a.score).slice(0, limit);
}
const isEmptyVal = v => v === undefined || v === null || v === '' || v === 0 || (Array.isArray(v) && !v.length);
const UNION_LIST_FIELDS = ['tags', 'actors', 'directors'];
const ARRAY_BY_KEY = { quotes: 'text', characters: 'name', episodeGuests: 'ep', lists: null };
/**
 * Qué cambios hay que hacerle a la obra que se queda (`keep`) para sumarle lo de la repetida (`drop`):
 * rellena lo vacío, une etiquetas y reparto, se queda con el mayor progreso y la nota que exista.
 * Devuelve el parche (no cambia nada).
 */
function mergeWorkPatch(keep, drop) {
    const patch = {};
    const skip = new Set(['id', 'createdAt', 'updatedAt', 'trashedAt', 'trashInfo', 'seasonsList', 'sample', 'locked', 'status']);
    Object.keys(drop).forEach(f => {
        if (skip.has(f) || UNION_LIST_FIELDS.includes(f) || f in ARRAY_BY_KEY || typeof drop[f] === 'object' && !Array.isArray(drop[f])) return;
        if (isEmptyVal(keep[f]) && !isEmptyVal(drop[f])) patch[f] = drop[f];
    });
    UNION_LIST_FIELDS.forEach(f => {
        const seen = new Set(), out = [];
        [...skList(keep[f]), ...skList(drop[f])].forEach(n => { const k = skFold(n); if (!seen.has(k)) { seen.add(k); out.push(n); } });
        if (out.join(', ') !== skList(keep[f]).join(', ')) patch[f] = out.join(', ');
    });
    Object.entries(ARRAY_BY_KEY).forEach(([f, key]) => {
        const extra = (drop[f] || []).filter(x => key === null ? !(keep[f] || []).includes(x) : !(keep[f] || []).some(y => skFold(y[key]) === skFold(x[key])));
        if (extra.length) patch[f] = [...(keep[f] || []), ...extra];
    });
    if (Number(drop.progress) > Number(keep.progress || 0)) patch.progress = drop.progress;
    if (!keep.rating && drop.rating) patch.rating = drop.rating;
    if (drop.favorite && !keep.favorite) patch.favorite = true;
    if (drop.bl && !keep.bl) patch.bl = true;
    if (drop.startDate && (!keep.startDate || drop.startDate < keep.startDate)) patch.startDate = drop.startDate;
    if (drop.endDate && (!keep.endDate || drop.endDate > keep.endDate)) patch.endDate = drop.endDate;
    if (drop.createdAt && (!keep.createdAt || drop.createdAt < keep.createdAt)) patch.createdAt = drop.createdAt;
    const planned = s => /^quiero /.test(String(s || ''));
    if (planned(keep.status) && !planned(drop.status) && drop.status) patch.status = drop.status;
    return patch;
}

// ============================================================
// EDICIÓN EN BLOQUE
// ============================================================
const BULK_TEXT_FIELDS = ['country', 'platform', 'varietyKind', 'genre', 'studio'];
/**
 * Aplica a una obra los cambios de la edición en bloque: solo lo que viene lleno.
 * edit = { country, platform, varietyKind, genre, studio, addTags, removeTags, addList, removeList }
 */
function applyBulkEdit(w, edit) {
    BULK_TEXT_FIELDS.forEach(f => { if (String(edit[f] || '').trim()) w[f] = String(edit[f]).trim(); });
    if (edit.varietyKind && w.type === 'series') w.seriesType = 'Variedad';
    if (skList(edit.addTags).length || skList(edit.removeTags).length) {
        const remove = new Set(skList(edit.removeTags).map(skFold));
        const seen = new Set(), out = [];
        [...skList(w.tags), ...skList(edit.addTags)].forEach(t => { const k = skFold(t); if (!remove.has(k) && !seen.has(k)) { seen.add(k); out.push(t); } });
        w.tags = out.join(', ');
    }
    if (edit.addList && !(w.lists || []).includes(edit.addList)) w.lists = [...(w.lists || []), edit.addList];
    if (edit.removeList && (w.lists || []).includes(edit.removeList)) { w.lists = w.lists.filter(x => x !== edit.removeList); if (!w.lists.length) delete w.lists; }
    return w;
}

// ============================================================
// UNIR ETIQUETAS REPETIDAS
// ============================================================
const tagCore = t => skFold(t).replace(/[^a-z0-9]+/g, '').replace(/(es|s)$/, '');
/**
 * Pares de etiquetas que parecen la misma ("comedia" y "comedy", "romance" y "Romances", "slice of life" y "sliceoflife").
 * tags = [{ label, count }]; translate(label) pasa una etiqueta en inglés a español. Se propone unir la menos usada con la más usada.
 */
function tagMergeSuggestions(tags, translate = x => x) {
    const out = [], used = new Set();
    for (let i = 0; i < tags.length; i++) for (let j = i + 1; j < tags.length; j++) {
        const a = tags[i], b = tags[j];
        if (used.has(a.label) || used.has(b.label)) continue;
        const ca = tagCore(a.label), cb = tagCore(b.label);
        let reason = '';
        if (ca && ca === cb) reason = 'Se escriben casi igual';
        else if (ca && cb && (tagCore(translate(a.label)) === cb || tagCore(translate(b.label)) === ca)) reason = 'Es la misma en inglés y español';
        else if (ca.length >= 6 && cb.length >= 6 && editDistance(ca, cb, 1) <= 1) reason = 'Parece una errata';
        if (!reason) continue;
        const [from, to] = a.count < b.count || (a.count === b.count && a.label.length > b.label.length) ? [a, b] : [b, a];
        used.add(from.label);
        out.push({ from: from.label, to: to.label, reason, count: from.count });
    }
    return out;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        editDistance, typoTolerance, tokenScore, fuzzyScore, fuzzyWorks, findSnippet, deepSearch, OPERATOR_KEYS, replaceLastToken, suggestOperators, operatorValues,
        addSavedSearch, removeSavedSearch, addEpisodeGuests, removeEpisodeGuests, worksWithGuest, LIST_PRESETS, slugList, listsOf, toggleWorkList, worksInList,
        GROUP_OPTIONS, groupKeyOf, groupWorks, titleKey, duplicateReason, duplicateGroups, findDuplicateOf, mergeWorkPatch, applyBulkEdit, tagMergeSuggestions
    };
}
