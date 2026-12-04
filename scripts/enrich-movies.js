const fs = require("node:fs");
const path = require("node:path");

const OMDB_API_URL = "https://www.omdbapi.com/";

function isUnavailableMovieError(message) {
  return /movie not found|incorrect imdb id|^error getting data\.?$/i.test(message.trim());
}

function parseRating(value) {
  const rating = Number(value);
  return Number.isFinite(rating) && rating >= 0 && rating <= 10 ? rating : null;
}

function parseVotes(value) {
  const votes = Number(String(value).replace(/,/g, ""));
  return Number.isSafeInteger(votes) && votes >= 0 ? votes : null;
}

function parsePoster(value) {
  if (typeof value !== "string" || value === "N/A") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

async function updateMovies(movies, { apiKey, fetchImpl = fetch, warn = console.warn }) {
  if (!Array.isArray(movies)) throw new TypeError("El catálogo debe ser una lista de películas.");
  if (typeof apiKey !== "string" || !apiKey.trim()) {
    throw new Error("Falta el secreto OMDB_API_KEY en la configuración de GitHub Actions.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("No hay una función fetch disponible.");

  const updatedMovies = [];
  let enrichedCount = 0;
  let unavailableCount = 0;

  for (const movie of movies) {
    if (!movie || typeof movie !== "object" || Array.isArray(movie)) {
      throw new TypeError("El catálogo contiene una película con formato inválido.");
    }

    if (typeof movie.imdbId !== "string" || !movie.imdbId.trim()) {
      warn(`Se omitió "${movie.title || movie.id || "película sin identificar"}": falta imdbId.`);
      unavailableCount += 1;
      updatedMovies.push(movie);
      continue;
    }

    const url = new URL(OMDB_API_URL);
    url.search = new URLSearchParams({ i: movie.imdbId.trim(), apikey: apiKey.trim() }).toString();

    const response = await fetchImpl(url);
    if (!response.ok) {
      throw new Error(`OMDb respondió HTTP ${response.status} para ${movie.imdbId}.`);
    }

    const result = await response.json();
    if (!result || typeof result !== "object" || Array.isArray(result)) {
      throw new Error(`OMDb devolvió una respuesta inválida para ${movie.imdbId}.`);
    }
    if (result.Response === "False") {
      const message = typeof result.Error === "string" ? result.Error : "Error no especificado";
      if (isUnavailableMovieError(message)) {
        const explanation = /^error getting data\.?$/i.test(message.trim())
          ? "no pudo obtener datos"
          : "no encontró la película";
        warn(`OMDb ${explanation} ${movie.imdbId} (${movie.title || "sin título"}): ${message}; se conservaron los datos existentes.`);
        unavailableCount += 1;
        updatedMovies.push(movie);
        continue;
      }
      throw new Error(`OMDb rechazó la consulta para ${movie.imdbId}: ${message}`);
    }
    if (result.Response !== "True") {
      throw new Error(`OMDb devolvió un estado inválido para ${movie.imdbId}.`);
    }

    const imdbRating = parseRating(result.imdbRating);
    const imdbVotes = parseVotes(result.imdbVotes);
    const poster = parsePoster(result.Poster);
    const enrichedMovie = {
      ...movie,
      ...(imdbRating !== null ? { imdbRating } : {}),
      ...(imdbVotes !== null ? { imdbVotes } : {}),
      ...(poster !== null ? { poster } : {})
    };

    if (imdbRating === null || poster === null) {
      const missing = [
        ...(imdbRating === null ? ["puntaje IMDb"] : []),
        ...(poster === null ? ["póster"] : [])
      ].join(" y ");
      warn(`OMDb no proporcionó ${missing} para ${movie.imdbId}; se conservó el valor existente.`);
      unavailableCount += 1;
    } else {
      enrichedCount += 1;
    }
    updatedMovies.push(enrichedMovie);
  }

  return { movies: updatedMovies, enrichedCount, unavailableCount };
}

async function main() {
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error("Falta el secreto OMDB_API_KEY en la configuración de GitHub Actions.");
  }

  const catalogPath = path.resolve(__dirname, "..", "data", "movies.json");
  const movies = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const result = await updateMovies(movies, { apiKey });
  const temporaryPath = `${catalogPath}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(result.movies, null, 2)}\n`, "utf8");
  fs.renameSync(temporaryPath, catalogPath);
  console.log(
    `Catálogo actualizado: ${result.enrichedCount} enriquecidas; ${result.unavailableCount} sin datos nuevos.`
  );
}

if (require.main === module) {
  main().catch(error => {
    console.error(`No se pudo actualizar el catálogo: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { updateMovies };
