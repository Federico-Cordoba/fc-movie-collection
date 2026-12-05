# FC Movie Collection

Catálogo personal de películas imperdibles. Sitio estático pensado para GitHub Pages.

## Estructura
- `index.html`: estructura de la web.
- `css/styles.css` y `css/themes.css`: diseño responsive y paletas oscura/clara.
- `js/app.js`: selector de tema con preferencia local, filtros, ordenamiento, fichas y formulario.
- `data/movies.json`: catálogo editable.

## Editar la colección
Abrí `data/movies.json` y agregá un objeto siguiendo el mismo formato:

```json
{
  "id": "fc-027",
  "title": "Título de la película",
  "year": 2024,
  "director": "Nombre del director",
  "genres": ["Drama", "Thriller"],
  "imdbId": "tt1234567",
  "imdbRating": null,
  "imdbVotes": null,
  "cast": ["Actor 1", "Actor 2"],
  "poster": "",
  "featured": false
}
```

Guardá los cambios y hacé commit. GitHub Pages publicará la actualización.

## Activar el formulario de sugerencias
1. Creá una cuenta en [Formspree](https://formspree.io/) y creá un formulario nuevo.
2. Copiá el endpoint que tendrá el formato `https://formspree.io/f/xxxxxxxx`.
3. En `js/app.js`, reemplazá `https://formspree.io/f/REEMPLAZAR_ID` en `CONFIG.formspreeEndpoint`.
4. Publicá el cambio. Las propuestas quedarán en el panel de Formspree y/o en el email configurado.

El formulario no agrega películas automáticamente: las sugerencias se revisan manualmente.

## Publicar y actualizar el catálogo

El workflow de GitHub Actions despliega el sitio estático a GitHub Pages al hacer push a `main` y también se puede iniciar desde **Actions → Enrich catalog and deploy to GitHub Pages → Run workflow**. En pushes a `main`, consulta OMDb solo para los `imdbId` válidos que no estaban en el catálogo del commit anterior, omitiendo películas que ya tienen metadatos completos y reutilizando el caché persistente de [`scripts/omdb-cache.json`](scripts/omdb-cache.json). Si falta un snapshot anterior confiable, no hace consultas y continúa con el deploy. Por defecto, las ejecuciones manuales tampoco consultan OMDb salvo que habilites `enrich_missing` (por ejemplo, junto a `max_requests` para completar películas existentes por tandas sin superar el límite diario).

También podés ejecutar el enriquecimiento localmente en tandas controladas con:

```bash
OMDB_API_KEY="tu_clave" node scripts/enrich-movies.js --missing --max-requests 100
```

Configuración inicial:
1. En el repositorio, abrí **Settings → Secrets and variables → Actions** y creá el secret `OMDB_API_KEY` con una clave válida de OMDb.
2. *(Opcional)* Si querés un respaldo secundario para pósters (y métricas cuando fallen las fuentes anteriores), creá también el secret `TMDB_API_KEY` (clave v3 o token de lectura de TMDb).
3. En **Settings → Pages → Build and deployment**, seleccioná **GitHub Actions** como origen.
4. Confirmá que Actions esté habilitado y ejecutá el workflow manualmente para verificar la primera publicación.

El enriquecimiento funciona **en cascada** (cada fuente se consulta solo si la anterior falla o deja campos vacíos):
1. **OMDb** (`OMDB_API_KEY`): fuente principal para `imdbRating`, `imdbVotes` y `poster`.
2. **Dataset oficial de IMDb** (`title.ratings.tsv.gz`, gratuito y sin API key): se descarga bajo demanda solo si OMDb falla o no devuelve `imdbRating`/`imdbVotes`.
3. **TMDb** (`TMDB_API_KEY`, opcional): se consulta solo si todavía falta `poster` (o `imdbRating`).

La clave solo se usa como secret en el runner de Actions; no se incluye en el JavaScript ni se envía al navegador. Si falta o OMDb rechaza una consulta de un ID nuevo, el workflow falla con un mensaje claro y no publica un catálogo parcialmente actualizado, aunque el script guarda en `scripts/omdb-cache.json` las respuestas ya obtenidas para no volver a gastar esos tokens al reintentar. Si OMDb no encuentra una película, no puede obtener sus datos, o faltan su rating o póster, se conserva el dato previo, se informa en el log y el resultado queda cacheado temporalmente (30 días para errores de disponibilidad) para evitar reconsultas innecesarias. Los datos enriquecidos se guardan en `data/movies.json` (y `scripts/omdb-cache.json`) mediante un commit del bot; ese commit no vuelve a disparar el workflow. El resto de los campos del catálogo se preserva.

Cada película se identifica mediante `imdbId`. El actualizador completa `imdbRating`, `imdbVotes` y `poster` cuando OMDb los proporciona; no inventa datos.

## Nota
Los datos de reparto incluidos son una selección inicial de intérpretes principales; conviene revisarlos antes de considerar el catálogo definitivo.