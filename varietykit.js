/*
 * Mi Mundo · varietykit.js
 * Programas de variedades (reality, talk shows, concursos, comedia y panel, musicales, viajes y comida…).
 * Funciones puras (sin DOM): reconocer el formato que da una fuente, un catálogo para explorar por país y formato,
 * y las búsquedas web que sirven para este tipo de programas. Se prueba con tests unitarios.
 */
'use strict';

/** Formatos de variedades (lo que se guarda en `varietyKind`). */
const VARIETY_KINDS = [
    { id: 'Reality', icon: '📺' },
    { id: 'Talk show', icon: '🎙️' },
    { id: 'Concurso', icon: '🏆' },
    { id: 'Comedia y panel', icon: '😂' },
    { id: 'Musical', icon: '🎤' },
    { id: 'Viajes y comida', icon: '🍜' },
    { id: 'Documental', icon: '🎞️' },
    { id: 'Variedades', icon: '🎪' }
];
const kindIcon = kind => (VARIETY_KINDS.find(k => k.id === kind) || { icon: '🎪' }).icon;

/** Formato en español a partir del "type" y los géneros de TVmaze ('' si es una serie con guion). */
function varietyKindFromTvmaze(type, genres = []) {
    const t = String(type || '').toLowerCase();
    const g = (genres || []).map(x => String(x).toLowerCase());
    const has = (...w) => w.some(x => g.includes(x));
    if (t === 'reality') return has('food', 'travel') ? 'Viajes y comida' : 'Reality';
    if (t === 'talk show') return 'Talk show';
    if (t === 'game show') return 'Concurso';
    if (t === 'panel show') return 'Comedia y panel';
    if (t === 'documentary') return 'Documental';
    if (t === 'variety') {
        if (has('music')) return 'Musical';
        if (has('food', 'travel')) return 'Viajes y comida';
        if (has('comedy')) return 'Comedia y panel';
        return 'Variedades';
    }
    return '';
}
/** Formato a partir de los ids de género de TMDB (10764 Reality, 10767 Charla, 10763 Noticias). */
function varietyKindFromTmdbGenres(ids = []) {
    const g = (ids || []).map(Number);
    if (g.includes(10767)) return 'Talk show';
    if (g.includes(10764)) return 'Reality';
    return '';
}
/** ¿Esta obra es un programa de variedades? */
const isVariety = w => !!w && w.type === 'series' && w.seriesType === 'Variedad';

const COUNTRY_HINTS = [
    [/corea|korea/i, 'Corea del Sur'], [/jap[oó]n|japan/i, 'Japón'], [/chin[ao]|chinese|china/i, 'China'], [/tailand|thai/i, 'Tailandia'],
    [/taiwan|taiw[aá]n/i, 'Taiwán'], [/filipin|philippin/i, 'Filipinas'], [/estadounidense|american|united states|estados unidos/i, 'Estados Unidos'],
    [/brit[aá]nic|british|reino unido|united kingdom|ingl[eé]s|english/i, 'Reino Unido'], [/espa[nñ]ol|spanish|espa[nñ]a/i, 'España'],
    [/mexican|m[eé]xico/i, 'México'], [/franc[eé]s|french|francia/i, 'Francia'], [/australian|australia/i, 'Australia'], [/indon/i, 'Indonesia']
];
/** País que se deduce de una descripción corta ("programa de variedades surcoreano de 2012"). */
function countryFromDescription(text) {
    const t = String(text || '');
    if (/surcorean|south korean/i.test(t)) return 'Corea del Sur';
    const hit = COUNTRY_HINTS.find(([re]) => re.test(t));
    return hit ? hit[1] : '';
}
/** Descripciones de Wikidata que son programas de variedades de verdad (no cualquier cosa con ese nombre). */
const VARIETY_DESC = /programa de (variedades|televisi[oó]n|telerrealidad|entretenimiento|talentos?|cocina|juegos|concursos?)|reality|telerrealidad|talk ?show|programa de entrevistas|concurso|game show|variety|entertainment (show|program)|television (program|show)|talent show|cooking (show|competition)|quiz show|panel show/i;
const SERIES_ONLY_DESC = /\b(drama|serie de televisi[oó]n (de ficci[oó]n|dram[aá]tica)|anime|telenovela|manga)\b/i;
/** Formato que se deduce de una descripción de Wikidata. */
function kindFromDescription(text) {
    const t = String(text || '').toLowerCase();
    if (/talk ?show|entrevistas|charla/.test(t)) return 'Talk show';
    if (/concurso|game show|quiz|juegos/.test(t)) return 'Concurso';
    if (/cocina|cooking|viaj|travel/.test(t)) return 'Viajes y comida';
    if (/m[uú]sic|canto|singing|talent|talentos?/.test(t)) return 'Musical';
    if (/panel|comedia|comedy/.test(t)) return 'Comedia y panel';
    if (/reality|telerrealidad/.test(t)) return 'Reality';
    return 'Variedades';
}
/** wbsearchentities → resultados con la misma forma que las demás fuentes (solo programas de variedades). */
function parseWikidataVariety(json) {
    return (((json || {}).search) || [])
        .filter(r => r.label && VARIETY_DESC.test(r.description || '') && !SERIES_ONLY_DESC.test(r.description || ''))
        .map(r => {
            const year = (String(r.description).match(/\b(19|20)\d{2}\b/) || [])[0];
            return {
                source: 'wikidata', sourceLabel: 'Wikidata', externalId: r.id, title: r.label,
                year: year ? Number(year) : '', synopsis: String(r.description || '').replace(/^./, c => c.toUpperCase()) + '.',
                country: countryFromDescription(r.description), seriesType: 'Variedad', varietyKind: kindFromDescription(r.description)
            };
        });
}

// ============================================================
// CATÁLOGO PARA EXPLORAR
// ============================================================
/** Programas conocidos por país y formato, para descubrir y agregar rápido (el título se completa luego con "Rellenar datos"). */
const VARIETY_CATALOG = [
    // Corea del Sur
    ['Running Man', 'Corea del Sur', 'Concurso'], ['Knowing Bros', 'Corea del Sur', 'Talk show'], ['I Live Alone', 'Corea del Sur', 'Reality'],
    ['2 Days & 1 Night', 'Corea del Sur', 'Viajes y comida'], ['Infinite Challenge', 'Corea del Sur', 'Variedades'], ['Youn\'s Kitchen', 'Corea del Sur', 'Viajes y comida'],
    ['Three Meals a Day', 'Corea del Sur', 'Viajes y comida'], ['New Journey to the West', 'Corea del Sur', 'Variedades'], ['My Little Old Boy', 'Corea del Sur', 'Reality'],
    ['Amazing Saturday', 'Corea del Sur', 'Concurso'], ['You Quiz on the Block', 'Corea del Sur', 'Talk show'], ['Radio Star', 'Corea del Sur', 'Talk show'],
    ['The Return of Superman', 'Corea del Sur', 'Reality'], ['The Genius', 'Corea del Sur', 'Concurso'], ['The Devil\'s Plan', 'Corea del Sur', 'Concurso'],
    ['Physical: 100', 'Corea del Sur', 'Concurso'], ['Single\'s Inferno', 'Corea del Sur', 'Reality'], ['Show Me the Money', 'Corea del Sur', 'Musical'],
    ['Street Woman Fighter', 'Corea del Sur', 'Musical'], ['Produce 101', 'Corea del Sur', 'Musical'], ['Queendom', 'Corea del Sur', 'Musical'],
    // Japón
    ['Terrace House', 'Japón', 'Reality'], ['Downtown no Gaki no Tsukai', 'Japón', 'Comedia y panel'], ['Iron Chef', 'Japón', 'Concurso'],
    ['Takeshi\'s Castle', 'Japón', 'Concurso'], ['Ninja Warrior', 'Japón', 'Concurso'], ['Hitoshi Matsumoto Presents Documental', 'Japón', 'Comedia y panel'],
    // China
    ['Keep Running', 'China', 'Concurso'], ['Back to the Field', 'China', 'Viajes y comida'], ['Sisters Who Make Waves', 'China', 'Musical'],
    ['Street Dance of China', 'China', 'Musical'], ['The Rap of China', 'China', 'Musical'], ['Youth With You', 'China', 'Musical'],
    ['Happy Camp', 'China', 'Variedades'], ['Day Day Up', 'China', 'Variedades'],
    // Tailandia
    ['The Mask Singer Thailand', 'Tailandia', 'Musical'], ['The Face Thailand', 'Tailandia', 'Concurso'], ['Thailand\'s Got Talent', 'Tailandia', 'Concurso'],
    // Estados Unidos
    ['Survivor', 'Estados Unidos', 'Reality'], ['Big Brother', 'Estados Unidos', 'Reality'], ['The Amazing Race', 'Estados Unidos', 'Concurso'],
    ['MasterChef', 'Estados Unidos', 'Concurso'], ['RuPaul\'s Drag Race', 'Estados Unidos', 'Concurso'], ['Love Is Blind', 'Estados Unidos', 'Reality'],
    ['The Masked Singer', 'Estados Unidos', 'Musical'], ['Queer Eye', 'Estados Unidos', 'Reality'], ['Hell\'s Kitchen', 'Estados Unidos', 'Concurso'],
    ['Saturday Night Live', 'Estados Unidos', 'Comedia y panel'], ['The Tonight Show Starring Jimmy Fallon', 'Estados Unidos', 'Talk show'],
    ['Jimmy Kimmel Live!', 'Estados Unidos', 'Talk show'], ['Caso Cerrado', 'Estados Unidos', 'Talk show'], ['La Casa de los Famosos', 'Estados Unidos', 'Reality'],
    // Reino Unido
    ['The Great British Bake Off', 'Reino Unido', 'Concurso'], ['The Graham Norton Show', 'Reino Unido', 'Talk show'], ['Taskmaster', 'Reino Unido', 'Comedia y panel'],
    ['QI', 'Reino Unido', 'Comedia y panel'], ['Love Island', 'Reino Unido', 'Reality'],
    // España
    ['Pasapalabra', 'España', 'Concurso'], ['Operación Triunfo', 'España', 'Musical'], ['MasterChef España', 'España', 'Concurso']
].map(([title, country, kind]) => ({ title, country, kind }));

const vfold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Filtra el catálogo por país, formato y texto; marca los que ya tienes (por título). */
function varietyCatalogSearch({ country = '', kind = '', q = '', have = [] } = {}) {
    const mine = new Set((have || []).map(vfold));
    const needle = vfold(q).trim();
    return VARIETY_CATALOG
        .filter(s => (!country || s.country === country) && (!kind || s.kind === kind) && (!needle || vfold(s.title).includes(needle) || vfold(s.country).includes(needle) || vfold(s.kind).includes(needle)))
        .map(s => ({ ...s, owned: mine.has(vfold(s.title)) }));
}
const varietyCatalogCountries = () => [...new Set(VARIETY_CATALOG.map(s => s.country))];

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { VARIETY_KINDS, kindIcon, varietyKindFromTvmaze, varietyKindFromTmdbGenres, isVariety, countryFromDescription, kindFromDescription, parseWikidataVariety, VARIETY_CATALOG, varietyCatalogSearch, varietyCatalogCountries };
}
