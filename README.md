# Mi Mundo 📚

Tu universo, organizado: libros, series, películas, anime, manhwas, personas, parejas BL, colecciones y notas.

## Usar la app

Abre `index.html` en el navegador. No necesita instalación ni servidor.

Los datos se guardan en **IndexedDB** dentro del navegador, sin el límite de unos 5 MB de `localStorage`. Las imágenes subidas se guardan como archivos (Blob) aparte, y solo se escriben los registros que cambian.

- **Migración automática:** si tenías datos de la versión anterior (`localStorage`, clave `mi_mundo_data_v16`), se pasan solos a IndexedDB la primera vez. Los datos antiguos se conservan como respaldo con la clave `mi_mundo_data_v16_respaldo`.
- **Respaldo:** si el navegador no admite IndexedDB, la app sigue usando `localStorage`.
- **Varias pestañas:** los cambios se sincronizan entre pestañas abiertas.

Consejo: en **Personalizar → Copias de seguridad** puedes exportar o importar tus datos en JSON.

## Funciones destacadas

- **Inicio:** banner con lo último en curso, fila "Hoy" (racha, reto anual y emisiones), cita del día, consejo del día y tour guiado.
- **Seguridad de tus datos:** papelera de 30 días, deshacer/rehacer (Ctrl+Z / Ctrl+Shift+Z) con historial, historial de versiones de cada obra, bloqueo, borrador automático del formulario y aviso de títulos parecidos.
- **Coherencia:** gestor de etiquetas (renombrar, unir, color, emoji), parejas BL vinculadas a dos personas, temporadas o sagas por bloques (con dos barras: la temporada en la que vas y la serie completa, episodios uno a uno, lo que falta y el tiempo restante; “Rellenar datos” trae las temporadas con sus episodios de TVmaze o TMDB), varias notas por obra (comentario, reseña con criterios, teoría, cita, recordatorio) y relecturas/re-visionados.
- **Ahorro de tiempo:** rellenar datos y portadas por el título (AniList, MyAnimeList, Open Library, Google Books, TVmaze y TMDB opcional), importar de Goodreads/CSV, MyAnimeList, AniList y JSON, exportar a CSV, selección múltiple, modo rápido y autocompletado.
- **Experiencia:** atajos de teclado (pulsa `?`), modo foco, vistas de tabla/estantería/mosaico, álbum de personas, celebraciones, sonidos opcionales, estilos (Neón, Minimalista, Papel, Retro terminal, Océano), fondos, avatar, densidad, colores por tipo y menú ordenable.
- **📊 Estadísticas:** actividad, reto, comparativas, ritmo y proyección, rankings, distribuciones, notas, descubrimientos y “Tu año en Mi Mundo” para compartir.
- **🔔 Avisos:** recordatorio diario, episodios de hoy (y fechas reales de AniList/TVmaze), resumen semanal, racha en peligro, inactividad y recordatorios por obra; en Android con la app instalada también en segundo plano.
- **Búsqueda avanzada** en cualquier buscador: `BL nota:5`, `estado:pendiente año:>2020`, `tag:x tag:y`, `autor:"Mo Xiang"`, `-tag:drama`, `tipo:anime o tipo:manhwa`. Colecciones inteligentes, vistas guardadas, filtro por fechas y obras parecidas.
- **Buscar en internet**: el buscador global también encuentra etiquetas y personas (por cualquiera de sus nombres) y, al final, ofrece Google y Pinterest con lo que escribiste. Cada obra, persona y pareja tiene un botón 🌐 con búsquedas sugeridas (reparto, sinopsis, etiquetas, dónde verla…). Se abren en otra pestaña: no hace falta clave ni cuenta.
- **Filtro por país** (con bandera y cuántas obras hay) en libros, series, anime, manhwa y Solo BL; también se guarda en las vistas. **Etiquetas detalladas**: catálogo por grupos (tropos, ambientación, tono, origen), autocompletar al escribir y las de AniList, MyAnimeList y TMDB llegan ya en español. **Sinopsis en español**: al rellenar datos se traduce sola si viene en otro idioma (servicio gratuito MyMemory, con cupo diario) y hay botón 🌐 en el formulario y en la ficha.
- **Poner al día mis obras**: al abrir la app, las obras a las que les falta información (etiquetas, país, sinopsis, año…) se buscan por el título y se completan solas, con la sinopsis traducida al español. Solo añade lo que falta —nunca cambia lo que escribiste— y se puede deshacer. Se desactiva o se lanza a mano en Personalizar → Búsqueda de datos.
- **Reparto y dirección más completos**: "Rellenar datos" trae hasta 10 del reparto (con su personaje) y hasta 3 directores desde AniList, MyAnimeList, TVmaze y TMDB; si la fuente no da la dirección, se completa con Wikidata (gratis, sin clave). La puesta al día de tus obras también suma los que falten.
- **Imágenes por enlace editables**: la foto de una persona o un banner que pusiste con un enlace se puede recortar y mover igualmente; si su web no deja leerla, se pide por el servicio gratuito images.weserv.nl (se puede desactivar en Personalizar → Banners). El buscador de imágenes suma **Openverse** y **Commons recientes** (lo último subido) y sugiere el año en las fotos de personas, todo sin salir de la app.
- **Fichas con más detalles**: "Rellenar datos por el título" ahora también trae el título original, el estado de emisión (en emisión, finalizada…), la duración por episodio, el idioma, en qué está basada, la nota de las fuentes, la web oficial y la editorial (en "Más detalles" del formulario). La duración real mejora las horas estimadas. Las obras terminadas tienen el botón **🔁 Volver a ver / Releer** a la vista en su ficha.
- **Estado de emisión al día**: las series y animes con id de AniList o TVmaze (los que pasaron por "Rellenar datos") comprueban solos, una vez al día, si siguen en emisión o ya terminaron, y cambian solo el estado que cambió (con deshacer). También hay un botón en Personalizar → Búsqueda de datos.
- **Para rever / releer**: un estado más (junto a Terminado) para lo que ya viste pero no recuerdas y quieres repetir. Tiene su pestaña en Series, sale en los filtros de estado y sigue contando como terminada en las estadísticas. **Fechas en la ficha**: "Cuándo salió" (primer y último episodio) y "Mi recorrido" (cuándo empecé y terminé, y en cuántos días). **Especiales** aparte: no cuentan en el porcentaje y llevan su propia cuenta.
- **Qué ver** (🎲 en el menú, atajo `G Q`): tu cola de pendientes y de "Para rever/releer", que ordenas a mano (⏫🔼🔽); **Sorpréndeme** elige una al azar según tu ánimo (ligero, para llorar, picante, corto), el tipo y si es BL; **Maratón** ("tengo 3 horas") dice cuántos capítulos de lo que sigues caben y qué pendientes caben enteros, con la duración real; y **parecidas** a lo que valoraste con 4 o más. El **Centro de Emisión** suma un **calendario del mes** con los próximos episodios (fecha de la fuente y proyección semanal), de color por plataforma.
- **Estantería con lomos** mejorada: cada lomo tiene un marcapáginas con tu progreso, una marca 🔁 si está para releer y, al pasar el ratón (o con un primer toque en el móvil), enseña su portada. Al avanzar, las barras de progreso se llenan despacio y brillan al llegar al final (se apagan con "Reducir animaciones"). En Personalizar eliges el **tipo de letra** (normal, redonda, elegante, máquina de escribir, a mano) y las **esquinas** (rectas, normales, muy redondas); el tamaño de las tarjetas sigue en Densidad.
- **Fichas de personajes**: toca un personaje (en Personas → Personajes o en el contenido de la obra) y ves su foto, quién lo interpreta, "por qué me encanta", escenas favoritas y con quién forma pareja (también se ve desde el otro personaje; si quienes los interpretan son una pareja tuya, lo dice). **Mis plataformas** (Personalizar → Búsqueda de datos, con tu clave de TMDB): marcas las que tienes y la app mira una vez por semana dónde está lo de tu cola; te avisa en la campana cuando algo llega a una de las tuyas, y Sorpréndeme puede elegir solo entre lo que ya puedes ver.
- **▶ Dónde verla / leerla:** cada obra guarda sus enlaces (Netflix, Viki, WeTV, iQIYI, Webtoon… o cualquier otra web, como Doramasia). Un botón **Ver ahora** (también en Inicio) los abre sin enlazar ninguna cuenta. Con `{n}` en la dirección te lleva al próximo episodio; con la clave de TMDB dice en qué plataformas está disponible en tu país.
- **💕 Parejas BL:** tarjetas con las dos fotos, nombre de ship (PoohPavel) como nombre principal que se busca con o sin espacios, y una etiqueta suave de cómo van (Recién juntos · Pareja consolidada · Trabajaron juntos) que se calcula con tus obras y puedes cambiar. La ficha trae primera y última obra juntos y su línea de tiempo. Las personas llevan nombre artístico como principal, y nombre nativo y de nacimiento aparte (se les encuentra por cualquiera).
- **🖼️ Banners:** cabecera con banner en obras, personas, parejas, colecciones y tu perfil. Se sube, se pega un enlace o se busca; se recorta solo a 3:1 y hay un editor (zoom, girar, voltear, proporciones, cuadrícula).
- **🔗 Personas vinculadas:** autor, actores y directores se escriben como chips con sugerencias y nombres parecidos; si no existe se crea al momento (con foto buscada en internet). Seudónimos, varios roles, reparto con personajes, pestaña “Personajes” y limpieza de personas huérfanas. Al guardar una obra, los nombres nuevos se crean solos en Personas y sus fotos se buscan en segundo plano (primero las del reparto que trae “Rellenar datos”: TVmaze, AniList, TMDB, Open Library). Para las obras que ya tenías, Personas avisa de los nombres sin ficha y los crea de una vez.
- **🔍 Buscador de imágenes:** AniList, TMDB, Wikipedia, Wikimedia Commons, MyAnimeList, Open Library y Google (con tu clave). Pinterest, Google Imágenes y Bing no permiten buscar desde otras apps: se abren en otra pestaña y se pega el enlace de la imagen (o la imagen copiada).
- **🎨 Moodboards** por obra, persona (Editorial, Casual, Eventos…) y pareja (Oficial, Behind the scenes, Fanart, Moments), con filtros por forma y enlace a su origen.
- **Contenido de cada obra:** citas, moodboard, personajes, banda sonora, premios y curiosidades. Colecciones ordenables y compartibles (enlace que caduca o imagen).
- **🎪 Programas de variedades:** el tipo «Variedad» tiene su **formato** (Reality, Talk show, Concurso, Comedia y panel, Musical, Viajes y comida, Documental) y el formulario cambia a «Presentadores, miembros e invitados». «Rellenar datos» lo reconoce solo en TVmaze (y en TMDB con tu clave) y suma **Wikidata**, que conoce programas asiáticos y locales. El botón **🎪 Variedades** abre un catálogo de unos 60 programas por país y formato para agregar de un toque (con sus datos buscados al instante); hay filtro por formato, búsquedas web propias (episodios, invitados, subtítulos…) y en la búsqueda `tipo:variedad` o `formato:reality`.
- **🏆 Vistas de Personas:** además de tarjetas y álbum, hay **Top** (tarjetas numeradas con foto, bandera y nombre; Top 10/25/50 o todas, por obras o por nota), **Nombres reales** (cabecera de color con el nombre artístico y debajo el de nacimiento) y **Círculos**.
- **📸 Fotos de personas más actuales:** el buscador de fotos junta varias fuentes (Wikidata con su foto oficial, TMDB con todas sus fotos de perfil, Commons recientes…) y pone primero las verticales, grandes y recientes, con el año de cada una. Botón **📸 Foto más actual** en la ficha de la persona.
- **💕 Parejas BL automáticas:** al guardar una obra BL se crea sola su pareja con los dos primeros actores del reparto (y sus fichas si faltan), con aviso y deshacer. Para las obras BL que ya tienes, el botón **✨ Crear parejas de mis obras BL** en Parejas BL enseña una vista previa para elegir cuáles crear; se apaga en Personalizar → Personas.
- **🕘 Buscador global:** al tocarlo sin escribir muestra tus búsquedas recientes y ideas para probar (`nota>=4`, `estado:viendo`…).
- **✨ Extras:** cronología, diario, “¿cómo te sientes hoy?”, adivina por la portada, retos, limpieza y preguntas sobre tus datos.
- **Más:** español, inglés o portugués; calendario `.ics`; marcador “➕ Mi Mundo” para guardar desde otras webs; escáner de ISBN (navegadores con BarcodeDetector); modo solo lectura y presentación.

## Sincronizar entre dispositivos (Supabase, opcional)

Sin configurar nada, todo se queda en tu navegador. Para tener tus datos en el móvil y en el ordenador, conéctala a tu propio proyecto gratuito de [Supabase](https://supabase.com):

1. Crea un proyecto en supabase.com.
2. En **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y pulsa **Run**. Crea la tabla, las reglas de seguridad (cada persona solo ve sus datos) y el espacio para las imágenes.
3. En **Authentication → URL Configuration**, pon en *Site URL* la dirección donde usas la app (por ejemplo `https://<usuario>.github.io/<repositorio>/`) para que funcionen los correos de confirmación.
4. En **Project Settings → API**, copia la *Project URL* y la clave *anon public*.
5. En la app: **Personalizar → ☁️ Sincronización en la nube**, pega la URL y la clave, pulsa **Conectar** y crea tu cuenta.
6. En tus otros dispositivos, repite el paso 5 y entra con la misma cuenta.

Cómo funciona:
- Cada obra, persona, nota… se guarda como un documento. Si cambias lo mismo en dos dispositivos, gana el cambio más reciente.
- Los borrados también se sincronizan y no vuelven a aparecer.
- Sin conexión, los cambios esperan en una cola y se envían al volver la red. Se sincroniza al guardar, al volver a la app y cada minuto.
- Las imágenes subidas se guardan en una carpeta privada de Supabase Storage.
- Un dispositivo nuevo que solo tiene los datos de ejemplo usa directamente los de la nube. Si ya tiene datos propios, te pregunta si quieres unirlos o quedarte solo con los de la nube.
- La clave *anon* es pública por diseño. La seguridad la dan las reglas de `schema.sql` y tu contraseña.

## Instalar como app (PWA)

Mi Mundo se puede instalar en el móvil o el ordenador y funciona sin conexión. Para ello tiene que abrirse desde una dirección web (`https://…`), no como archivo local.

**Publicarla en GitHub Pages (una sola vez):** en el repositorio, ve a **Settings → Pages** y en *Source* elige **GitHub Actions**. Cada vez que se actualice `main`, el workflow `Publicar en GitHub Pages` la publica en `https://<usuario>.github.io/<repositorio>/`.

Después, ábrela en el navegador y pulsa **Personalizar → 📲 Instalar Mi Mundo** (en iPhone: Compartir → *Añadir a pantalla de inicio*).

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Estructura de la página |
| `styles.css` | Estilos y temas (oscuro / claro) |
| `utils.js` | Constantes y funciones puras, sin DOM; se prueban con tests unitarios |
| `insights.js` | Cálculos de estadísticas, rachas, reto anual, avisos y “¿Qué veo hoy?” (sin DOM) |
| `charts.js` | Gráficos en HTML/CSS con tooltip y tabla equivalente |
| `storage.js` | Persistencia: IndexedDB (y `localStorage` como respaldo), imágenes y migración |
| `sync.js` | Motor de sincronización (sin DOM; se prueba con tests unitarios) |
| `cloud.js` | Conexión con Supabase, cuenta y panel de la nube |
| `vendor/supabase.js` | Cliente oficial de Supabase (se regenera con `npm run vendor`) |
| `supabase/schema.sql` | Tabla, reglas de seguridad e imágenes para Supabase |
| `history.js` | Papelera, deshacer, versiones, duplicar y títulos parecidos (sin DOM) |
| `coherence.js` | Etiquetas, parejas, temporadas, notas y relecturas (sin DOM) |
| `metadata.js`, `tagkit.js`, `translatekit.js`, `enrichkit.js`, `importers.js` | Búsqueda de datos en servicios públicos e importación de otras apps (sin DOM) |
| `queuekit.js`, `personviews.js`, `autocouples.js`, `varietykit.js`, `variety.js`, `characters.js`, `analytics.js`, `notify.js`, `query.js`, `extras.js` | Estadísticas avanzadas, avisos, búsqueda avanzada y extras (sin DOM) |
| `mediakit.js`, `peoplekit.js` | Recortes, enlaces, fuentes de imágenes y vínculos de personas (sin DOM) |
| `media.js`, `imagefind.js`, `people.js`, `moodboard.js` | Banners y editor de recorte, buscador de imágenes, personas con chips y moodboards |
| `i18n.js` | Idiomas de la interfaz |
| `features.js`, `tools.js`, `ux.js`, `statsplus.js`, `alerts.js`, `manage.js`, `content.js`, `play.js` | Pantallas de cada grupo de funciones |
| `app.js` | Estado, renderizado, eventos e inicio |
| `sw.js` | Service worker: funcionamiento sin conexión |
| `manifest.webmanifest`, `icons/` | Datos e iconos para instalar la app |

No hay JavaScript en línea en el HTML, así que se puede añadir una Content Security Policy más adelante.

## Tests

```bash
npm install
npx playwright install chromium   # solo la primera vez
npm test                          # unitarios + de punta a punta
npm run test:unit                 # funciones sin DOM (node --test)
npm run test:e2e                  # solo Playwright (escritorio y móvil, incluidas la PWA y la nube)
DATABASE_URL=postgres://… npm run test:sql   # prueba supabase/schema.sql en un PostgreSQL
```

Los tests de la nube usan un Supabase simulado (`tests/e2e/fake-supabase.js`), así que no necesitan cuenta. Todos se ejecutan automáticamente en GitHub Actions en cada pull request, el de SQL con un PostgreSQL 16.
