# FC Movie Collection

Catálogo personal de películas imperdibles. Sitio estático pensado para GitHub Pages.

## Estructura
- `index.html`: estructura de la web.
- `css/styles.css`: diseño responsive.
- `js/app.js`: filtros, ordenamiento, fichas y formulario.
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

## Publicar en GitHub Pages
1. Creá un repositorio público llamado `fc-movie-collection`.
2. Subí el contenido de esta carpeta (no la carpeta contenedora).
3. En GitHub, abrí **Settings → Pages**.
4. En **Build and deployment**, elegí **Deploy from a branch**.
5. Seleccioná `main` y `/ (root)`, y guardá.
6. Esperá la publicación. La dirección será `https://TU-USUARIO.github.io/fc-movie-collection/`.

## IMDb: estado de integración
Cada película ya tiene campos `imdbId`, `imdbRating` e `imdbVotes`, además de `cast`. Los datos iniciales de puntuación quedan vacíos para no inventar valores ni votos.

La API oficial de IMDb requiere acceso/licencia y autenticación mediante AWS Data Exchange. No se debe colocar una clave privada en `app.js` ni en ningún archivo público. Para automatizar ratings y reparto, se recomienda añadir más adelante una función serverless (por ejemplo, Cloudflare Worker) que consulte un proveedor autorizado y devuelva solo los datos necesarios al sitio.

## Nota
Los datos de reparto incluidos son una selección inicial de intérpretes principales; conviene revisarlos antes de considerar el catálogo definitivo.