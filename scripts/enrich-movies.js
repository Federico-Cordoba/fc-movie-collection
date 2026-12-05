const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const OMDB_API_URL = "https://www.omdbapi.com/";
const CATALOG_RELATIVE_PATH = "data/movies.json";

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

function loadPreviousMovies({
  eventName = process.env.GITHUB_EVENT_NAME,
  ref = process.env.GITHUB_REF,
  beforeSha = process.env.GITHUB_EVENT_BEFORE,
  execFileSyncImpl = execFileSync,
  warn = console.warn
} = {}) {
  if (eventName !== "push" || ref !== "refs/heads/main" || !/^[a-f0-9]{40}$/i.test(beforeSha || "")) {
    return null;
  }

  try {
    const snapshot = execFileSyncImpl(
      "git",
      ["show", `${beforeSha}:${CATALOG_RELATIVE_PATH}`],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    );
    const movies = JSON.parse(snapshot);
    if (!Array.isArray(movies)) throw new TypeError("El snapshot no es una lista de películas.");
    if (movies.some(movie => !movie || typeof movie !== "object" || Array.isArray(movie))) {
      throw new TypeError("El snapshot contiene una película con formato inválido.");
    }
    return movies;
  } catch (error) {
    warn(`No se pudo leer un snapshot anterior confiable (${error.message}); no se consultará OMDb.`);
    return null;
  }
}

async function updateMovies(
  movies,
  { previousMovies, apiKey, fetchImpl = fetch, warn = console.warn } = {}
) {
  if (!Array.isArray(movies)) throw new TypeError("El catálogo debe ser una lista de películas.");

  const updatedMovies = movies.slice();
  const indicesByImdbId = new Map();
  let enrichedCount = 0;
  let unavailableCount = 0;

  for (const [index, movie] of movies.entries()) {
    if (!movie || typeof movie !== "object" || Array.isArray(movie)) {
      throw new TypeError("El catálogo contiene una película con formato inválido.");
    }

    if (typeof movie.imdbId !== "string" || !movie.imdbId.trim()) {
      warn(`Se omitió "${movie.title || movie.id || "película sin identificar"}": falta imdbId.`);
      unavailableCount += 1;
      continue;
    }

    const imdbId = movie.imdbId.trim();
    if (!indicesByImdbId.has(imdbId)) indicesByImdbId.set(imdbId, []);
    indicesByImdbId.get(imdbId).push(index);
  }

  const previousIds = new Set(
    Array.isArray(previousMovies)
      ? previousMovies
          .filter(movie => movie && typeof movie.imdbId === "string" && movie.imdbId.trim())
          .map(movie => movie.imdbId.trim())
      : []
  );
  const newIds = Array.isArray(previousMovies)
    ? [...indicesByImdbId.keys()].filter(imdbId => !previousIds.has(imdbId))
    : [];

  if (!Array.isArray(previousMovies) && indicesByImdbId.size > 0) {
    warn("No hay un snapshot anterior confiable; no se consultará OMDb.");
  }
  if (newIds.length === 0) {
    return {
      movies: updatedMovies,
      enrichedCount,
      unavailableCount,
      requestCount: 0,
      baselineAvailable: Array.isArray(previousMovies)
    };
  }
  if (typeof apiKey !== "string" || !apiKey.trim()) {
    throw new Error("Falta el secreto OMDB_API_KEY en la configuración de GitHub Actions.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("No hay una función fetch disponible.");

  let requestCount = 0;
  for (const imdbId of newIds) {
    const indices = indicesByImdbId.get(imdbId);
    const movie = movies[indices[0]];
    const url = new URL(OMDB_API_URL);
    url.search = new URLSearchParams({ i: imdbId, apikey: apiKey.trim() }).toString();

    requestCount += 1;
    const response = await fetchImpl(url);
    if (!response.ok) {
      throw new Error(`OMDb respondió HTTP ${response.status} para ${imdbId}.`);
    }

    const result = await response.json();
    if (!result || typeof result !== "object" || Array.isArray(result)) {
      throw new Error(`OMDb devolvió una respuesta inválida para ${imdbId}.`);
    }
    if (result.Response === "False") {
      const message = typeof result.Error === "string" ? result.Error : "Error no especificado";
      if (isUnavailableMovieError(message)) {
        const explanation = /^error getting data\.?$/i.test(message.trim())
          ? "no pudo obtener datos"
          : "no encontró la película";
        warn(`OMDb ${explanation} ${imdbId} (${movie.title || "sin título"}): ${message}; se conservaron los datos existentes.`);
        unavailableCount += indices.length;
        continue;
      }
      throw new Error(`OMDb rechazó la consulta para ${imdbId}: ${message}`);
    }
    if (result.Response !== "True") {
      throw new Error(`OMDb devolvió un estado inválido para ${imdbId}.`);
    }

    const imdbRating = parseRating(result.imdbRating);
    const imdbVotes = parseVotes(result.imdbVotes);
    const poster = parsePoster(result.Poster);
    if (imdbRating === null || poster === null) {
      const missing = [
        ...(imdbRating === null ? ["puntaje IMDb"] : []),
        ...(poster === null ? ["póster"] : [])
      ].join(" y ");
      warn(`OMDb no proporcionó ${missing} para ${imdbId}; se conservó el valor existente.`);
      unavailableCount += indices.length;
    } else {
      enrichedCount += indices.length;
    }
    for (const index of indices) {
      updatedMovies[index] = {
        ...movies[index],
        ...(imdbRating !== null ? { imdbRating } : {}),
        ...(imdbVotes !== null ? { imdbVotes } : {}),
        ...(poster !== null ? { poster } : {})
      };
    }
  }

  return {
    movies: updatedMovies,
    enrichedCount,
    unavailableCount,
    requestCount,
    baselineAvailable: true
  };
}

async function main() {
  const catalogPath = path.resolve(__dirname, "..", "data", "movies.json");
  const originalContent = fs.readFileSync(catalogPath, "utf8");
  const movies = JSON.parse(originalContent);
  const result = await updateMovies(movies, {
    previousMovies: loadPreviousMovies(),
    apiKey: process.env.OMDB_API_KEY
  });
  if (JSON.stringify(result.movies) !== JSON.stringify(movies)) {
    const temporaryPath = `${catalogPath}.${process.pid}.tmp`;
    fs.writeFileSync(temporaryPath, `${JSON.stringify(result.movies, null, 2)}\n`, "utf8");
    fs.renameSync(temporaryPath, catalogPath);
  }
  console.log(
    `Catálogo actualizado: ${result.requestCount} consultas OMDb; ${result.enrichedCount} enriquecidas; ${result.unavailableCount} sin datos nuevos.`
  );
}

if (require.main === module) {
  main().catch(error => {
    console.error(`No se pudo actualizar el catálogo: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { loadPreviousMovies, updateMovies };
