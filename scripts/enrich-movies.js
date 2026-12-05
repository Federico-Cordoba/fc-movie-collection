const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { Readable } = require("node:stream");
const readline = require("node:readline");
const zlib = require("node:zlib");

const OMDB_API_URL = "https://www.omdbapi.com/";
const IMDB_RATINGS_URL = "https://datasets.imdbws.com/title.ratings.tsv.gz";
const TMDB_API_BASE_URL = "https://api.themoviedb.org/3/find/";
const TMDB_POSTER_BASE_URL = "https://image.tmdb.org/t/p/w500";
const CATALOG_RELATIVE_PATH = "data/movies.json";
const CACHE_RELATIVE_PATH = "scripts/omdb-cache.json";
const DEFAULT_UNAVAILABLE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const IMDB_ID_PATTERN = /^tt\d{7,}$/;

function isUnavailableMovieError(message) {
  return /movie not found|incorrect imdb id|^error getting data\.?$/i.test(message.trim());
}

function isValidImdbId(value) {
  return typeof value === "string" && IMDB_ID_PATTERN.test(value.trim());
}

function parseRating(value) {
  if (value === null || value === undefined || value === "") return null;
  const rating = Number(value);
  return Number.isFinite(rating) && rating >= 0 && rating <= 10 ? rating : null;
}

function parseVotes(value) {
  if (value === null || value === undefined || value === "") return null;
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

function extractMovieMetadata(movie) {
  return {
    imdbRating: parseRating(movie.imdbRating),
    imdbVotes: parseVotes(movie.imdbVotes),
    poster: parsePoster(movie.poster)
  };
}

function hasCompleteMetadata(movie) {
  const { imdbRating, imdbVotes, poster } = extractMovieMetadata(movie);
  return imdbRating !== null && imdbVotes !== null && poster !== null;
}

function applyMetadata(movie, { imdbRating, imdbVotes, poster }) {
  return {
    ...movie,
    ...(imdbRating !== null ? { imdbRating } : {}),
    ...(imdbVotes !== null ? { imdbVotes } : {}),
    ...(poster !== null ? { poster } : {})
  };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isCacheEntryUsable(entry, { nowMs, unavailableTtlMs }) {
  if (!isPlainObject(entry)) return false;
  if (entry.unavailable === true || entry.partial === true) {
    if (unavailableTtlMs <= 0) return false;
    const checkedAtMs = Date.parse(entry.checkedAt || "");
    return Number.isFinite(checkedAtMs) && nowMs - checkedAtMs < unavailableTtlMs;
  }
  return parseRating(entry.imdbRating) !== null && parsePoster(entry.poster) !== null;
}

function applyMetadataToGroup({ movies, updatedMovies, indices, metadata, warn, imdbId, emitMissingWarning }) {
  const { imdbRating, imdbVotes, poster } = metadata;
  const isIncomplete = imdbRating === null || poster === null;
  if (isIncomplete && emitMissingWarning) {
    const missing = [
      ...(imdbRating === null ? ["puntaje IMDb"] : []),
      ...(poster === null ? ["póster"] : [])
    ].join(" y ");
    warn(`OMDb no proporcionó ${missing} para ${imdbId}; se conservó el valor existente.`);
  }
  for (const index of indices) {
    updatedMovies[index] = applyMetadata(movies[index], { imdbRating, imdbVotes, poster });
  }
  return isIncomplete;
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
    if (movies.some(movie => !isPlainObject(movie))) {
      throw new TypeError("El snapshot contiene una película con formato inválido.");
    }
    return movies;
  } catch (error) {
    warn(`No se pudo leer un snapshot anterior confiable (${error.message}); no se consultará OMDb.`);
    return null;
  }
}

function loadCache(cachePath, warn = console.warn) {
  if (!fs.existsSync(cachePath)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    if (!isPlainObject(parsed)) throw new TypeError("El caché debe ser un objeto JSON.");
    return parsed;
  } catch (error) {
    warn(`No se pudo leer el caché de OMDb (${error.message}); se iniciará vacío.`);
    return {};
  }
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  fs.renameSync(temporaryPath, filePath);
}

function parseMaxRequests(rawValue) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
    return Infinity;
  }
  const trimmed = String(rawValue).trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new TypeError(`Límite de consultas OMDb inválido: "${rawValue}".`);
  }
  return Number(trimmed);
}

function parseCliOptions(argv = process.argv.slice(2), env = process.env) {
  const includeExisting =
    argv.includes("--missing") || /^(1|true|yes)$/i.test((env.ENRICH_MISSING || "").trim());

  let maxRequestsArg;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--max-requests") {
      if (i + 1 >= argv.length) throw new TypeError("Falta el valor para --max-requests.");
      maxRequestsArg = argv[i + 1];
      i += 1;
    } else if (argv[i].startsWith("--max-requests=")) {
      maxRequestsArg = argv[i].slice("--max-requests=".length);
    }
  }

  return {
    includeExisting,
    maxRequests: parseMaxRequests(maxRequestsArg !== undefined ? maxRequestsArg : env.OMDB_MAX_REQUESTS)
  };
}

function attachCacheToError(error, cache) {
  if (isPlainObject(error) || error instanceof Error) {
    error.cache = cache;
    return error;
  }
  const wrapped = new Error(String(error));
  wrapped.cache = cache;
  return wrapped;
}

async function fetchOmdbMovie({ imdbId, movieTitle, apiKey, fetchImpl }) {
  const url = new URL(OMDB_API_URL);
  url.search = new URLSearchParams({ i: imdbId, apikey: apiKey.trim() }).toString();

  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`OMDb respondió HTTP ${response.status} para ${imdbId}.`);
  }

  const result = await response.json();
  if (!isPlainObject(result)) {
    throw new Error(`OMDb devolvió una respuesta inválida para ${imdbId}.`);
  }
  if (result.Response === "False") {
    const message = typeof result.Error === "string" ? result.Error : "Error no especificado";
    if (isUnavailableMovieError(message)) {
      return { unavailable: true, message, movieTitle };
    }
    throw new Error(`OMDb rechazó la consulta para ${imdbId}: ${message}`);
  }
  if (result.Response !== "True") {
    throw new Error(`OMDb devolvió un estado inválido para ${imdbId}.`);
  }

  return {
    unavailable: false,
    metadata: {
      imdbRating: parseRating(result.imdbRating),
      imdbVotes: parseVotes(result.imdbVotes),
      poster: parsePoster(result.Poster)
    }
  };
}

async function fetchImdbRatingsMap(neededIds, { fetchImpl = fetch, url = IMDB_RATINGS_URL } = {}) {
  if (!neededIds || neededIds.size === 0) return new Map();
  const response = await fetchImpl(url);
  if (!response.ok || !response.body) {
    throw new Error(`IMDb dataset respondió HTTP ${response.status}.`);
  }

  const ratings = new Map();
  const bodyStream = typeof response.body.pipe === "function"
    ? response.body
    : Readable.fromWeb(response.body);
  const gunzip = zlib.createGunzip();
  const nodeStream = bodyStream.pipe(gunzip);
  const rl = readline.createInterface({ input: nodeStream, crlfDelay: Infinity });

  try {
    for await (const line of rl) {
      const tab1 = line.indexOf("\t");
      if (tab1 <= 0) continue;
      const tconst = line.slice(0, tab1);
      if (!neededIds.has(tconst)) continue;
      const tab2 = line.indexOf("\t", tab1 + 1);
      if (tab2 <= tab1) continue;
      const imdbRating = parseRating(line.slice(tab1 + 1, tab2));
      const imdbVotes = parseVotes(line.slice(tab2 + 1));
      if (imdbRating !== null || imdbVotes !== null) {
        ratings.set(tconst, { imdbRating, imdbVotes });
      }
      if (ratings.size === neededIds.size) {
        break;
      }
    }
  } finally {
    rl.close();
    nodeStream.destroy();
  }

  return ratings;
}

async function fetchTmdbMovie({ imdbId, apiKey, fetchImpl }) {
  const trimmedKey = apiKey.trim();
  const url = new URL(`${TMDB_API_BASE_URL}${encodeURIComponent(imdbId)}`);
  url.searchParams.set("external_source", "imdb_id");
  const headers = {};
  if (trimmedKey.length > 40 || trimmedKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${trimmedKey}`;
  } else {
    url.searchParams.set("api_key", trimmedKey);
  }

  const response = await fetchImpl(url, { headers });
  if (!response.ok) {
    throw new Error(`TMDb respondió HTTP ${response.status} para ${imdbId}.`);
  }

  const result = await response.json();
  if (!isPlainObject(result)) {
    throw new Error(`TMDb devolvió una respuesta inválida para ${imdbId}.`);
  }

  const match =
    (Array.isArray(result.movie_results) && result.movie_results[0]) ||
    (Array.isArray(result.tv_results) && result.tv_results[0]) ||
    null;
  if (!isPlainObject(match)) {
    return { imdbRating: null, imdbVotes: null, poster: null };
  }

  const poster =
    typeof match.poster_path === "string" && match.poster_path.startsWith("/")
      ? parsePoster(`${TMDB_POSTER_BASE_URL}${match.poster_path}`)
      : null;

  return {
    imdbRating: parseRating(match.vote_average),
    imdbVotes: parseVotes(match.vote_count),
    poster
  };
}

async function updateMovies(
  movies,
  {
    previousMovies,
    apiKey,
    tmdbApiKey = "",
    enableImdbFallback = false,
    imdbRatingsUrl = IMDB_RATINGS_URL,
    loadImdbRatingsImpl = fetchImdbRatingsMap,
    fetchImpl = fetch,
    warn = console.warn,
    cache = {},
    skipComplete = false,
    includeExisting = false,
    maxRequests = Infinity,
    now = () => Date.now(),
    unavailableTtlMs = DEFAULT_UNAVAILABLE_TTL_MS
  } = {}
) {
  if (!Array.isArray(movies)) throw new TypeError("El catálogo debe ser una lista de películas.");
  if (maxRequests !== Infinity && (!Number.isInteger(maxRequests) || maxRequests < 0)) {
    throw new TypeError("maxRequests debe ser un entero mayor o igual a 0.");
  }

  const updatedMovies = movies.slice();
  const nextCache = isPlainObject(cache) ? { ...cache } : {};
  const indicesByImdbId = new Map();
  let enrichedCount = 0;
  let unavailableCount = 0;
  let cacheHitCount = 0;
  let skippedCompleteCount = 0;
  let cacheChanged = false;

  for (const [index, movie] of movies.entries()) {
    if (!isPlainObject(movie)) {
      throw new TypeError("El catálogo contiene una película con formato inválido.");
    }

    const label = movie.title || movie.id || "película sin identificar";
    if (typeof movie.imdbId !== "string" || !movie.imdbId.trim()) {
      warn(`Se omitió "${label}": falta imdbId.`);
      unavailableCount += 1;
      continue;
    }

    const imdbId = movie.imdbId.trim();
    if (!isValidImdbId(imdbId)) {
      warn(`Se omitió "${label}": imdbId inválido (${imdbId}).`);
      unavailableCount += 1;
      continue;
    }

    if (!indicesByImdbId.has(imdbId)) indicesByImdbId.set(imdbId, []);
    indicesByImdbId.get(imdbId).push(index);
  }

  const baselineAvailable = Array.isArray(previousMovies);
  if (!includeExisting && !baselineAvailable) {
    if (indicesByImdbId.size > 0) {
      warn("No hay un snapshot anterior confiable; no se consultará OMDb.");
    }
    return {
      movies: updatedMovies,
      enrichedCount,
      unavailableCount,
      requestCount: 0,
      cacheHitCount,
      skippedCompleteCount,
      deferredCount: 0,
      baselineAvailable: false,
      cache: nextCache
    };
  }

  const previousIds = new Set(
    baselineAvailable
      ? previousMovies
          .filter(movie => isPlainObject(movie) && typeof movie.imdbId === "string" && movie.imdbId.trim())
          .map(movie => movie.imdbId.trim())
      : []
  );
  const candidateIds = includeExisting
    ? [...indicesByImdbId.keys()]
    : [...indicesByImdbId.keys()].filter(imdbId => !previousIds.has(imdbId));

  const nowMs = typeof now === "function" ? now() : Number(now);
  const idsToFetch = [];

  for (const imdbId of candidateIds) {
    const indices = indicesByImdbId.get(imdbId);

    if (skipComplete) {
      const completeSibling = indices
        .map(index => movies[index])
        .find(movie => hasCompleteMetadata(movie));
      if (completeSibling) {
        const siblingMeta = extractMovieMetadata(completeSibling);
        let allComplete = true;
        for (const index of indices) {
          if (hasCompleteMetadata(movies[index])) {
            skippedCompleteCount += 1;
          } else {
            allComplete = false;
            updatedMovies[index] = applyMetadata(movies[index], siblingMeta);
            enrichedCount += 1;
          }
        }
        if (allComplete || indices.every(index => hasCompleteMetadata(updatedMovies[index]))) {
          continue;
        }
      }
    }

    const cacheEntry = nextCache[imdbId];
    if (isCacheEntryUsable(cacheEntry, { nowMs, unavailableTtlMs })) {
      cacheHitCount += 1;
      if (cacheEntry.unavailable) {
        unavailableCount += indices.length;
        continue;
      }
      const cachedMeta = {
        imdbRating: parseRating(cacheEntry.imdbRating),
        imdbVotes: parseVotes(cacheEntry.imdbVotes),
        poster: parsePoster(cacheEntry.poster)
      };
      const isIncomplete = applyMetadataToGroup({
        movies,
        updatedMovies,
        indices,
        metadata: cachedMeta,
        warn,
        imdbId,
        emitMissingWarning: false
      });
      if (isIncomplete) unavailableCount += indices.length;
      else enrichedCount += indices.length;
      continue;
    }

    idsToFetch.push(imdbId);
  }

  if (idsToFetch.length === 0) {
    return {
      movies: updatedMovies,
      enrichedCount,
      unavailableCount,
      requestCount: 0,
      cacheHitCount,
      skippedCompleteCount,
      deferredCount: 0,
      baselineAvailable,
      cache: nextCache
    };
  }

  const limit = Number.isFinite(maxRequests) ? Math.min(maxRequests, idsToFetch.length) : idsToFetch.length;
  const deferredCount = idsToFetch.length - limit;

  if (limit === 0) {
    warn(`Se alcanzó el límite de ${maxRequests} consultas OMDb; quedaron ${deferredCount} películas pendientes.`);
    return {
      movies: updatedMovies,
      enrichedCount,
      unavailableCount,
      requestCount: 0,
      cacheHitCount,
      skippedCompleteCount,
      deferredCount,
      baselineAvailable,
      cache: nextCache
    };
  }

  const hasOmdbKey = typeof apiKey === "string" && Boolean(apiKey.trim());
  const hasTmdbKey = typeof tmdbApiKey === "string" && Boolean(tmdbApiKey.trim());
  if (!hasOmdbKey && !enableImdbFallback && !hasTmdbKey) {
    throw new Error("Falta el secreto OMDB_API_KEY en la configuración de GitHub Actions.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("No hay una función fetch disponible.");

  let requestCount = 0;
  let fallbackCount = 0;
  let imdbRatingsPromise = null;
  const neededIdsSet = new Set(idsToFetch);

  const getImdbRatingsMap = async () => {
    if (!imdbRatingsPromise) {
      imdbRatingsPromise = loadImdbRatingsImpl(neededIdsSet, { fetchImpl, url: imdbRatingsUrl });
    }
    return imdbRatingsPromise;
  };

  try {
    for (let i = 0; i < limit; i += 1) {
      const imdbId = idsToFetch[i];
      const indices = indicesByImdbId.get(imdbId);
      const movie = movies[indices[0]];
      const metadata = { imdbRating: null, imdbVotes: null, poster: null };
      let omdbUnavailableMessage = null;
      let primaryError = null;

      if (hasOmdbKey) {
        requestCount += 1;
        try {
          const omdbResult = await fetchOmdbMovie({
            imdbId,
            movieTitle: movie.title,
            apiKey,
            fetchImpl
          });
          if (omdbResult.unavailable) {
            omdbUnavailableMessage = omdbResult.message;
          } else {
            metadata.imdbRating = omdbResult.metadata.imdbRating;
            metadata.imdbVotes = omdbResult.metadata.imdbVotes;
            metadata.poster = omdbResult.metadata.poster;
          }
        } catch (error) {
          primaryError = error;
        }
      }

      let usedFallback = false;
      if (enableImdbFallback && (metadata.imdbRating === null || metadata.imdbVotes === null)) {
        try {
          const imdbRatingsMap = await getImdbRatingsMap();
          const imdbEntry = imdbRatingsMap.get(imdbId);
          if (imdbEntry) {
            if (metadata.imdbRating === null && imdbEntry.imdbRating !== null) {
              metadata.imdbRating = imdbEntry.imdbRating;
              usedFallback = true;
            }
            if (metadata.imdbVotes === null && imdbEntry.imdbVotes !== null) {
              metadata.imdbVotes = imdbEntry.imdbVotes;
              usedFallback = true;
            }
          }
        } catch (error) {
          warn(`No se pudo consultar el dataset de IMDb (${error.message}).`);
        }
      }

      if (hasTmdbKey && (metadata.poster === null || metadata.imdbRating === null)) {
        try {
          const tmdbResult = await fetchTmdbMovie({ imdbId, apiKey: tmdbApiKey, fetchImpl });
          if (metadata.poster === null && tmdbResult.poster !== null) {
            metadata.poster = tmdbResult.poster;
            usedFallback = true;
          }
          if (metadata.imdbRating === null && tmdbResult.imdbRating !== null) {
            metadata.imdbRating = tmdbResult.imdbRating;
            usedFallback = true;
          }
          if (metadata.imdbVotes === null && tmdbResult.imdbVotes !== null) {
            metadata.imdbVotes = tmdbResult.imdbVotes;
            usedFallback = true;
          }
        } catch (error) {
          warn(`TMDb no pudo obtener datos para ${imdbId} (${error.message}).`);
        }
      }

      if (primaryError && !usedFallback) {
        throw primaryError;
      }

      if (primaryError && usedFallback) {
        warn(`OMDb falló para ${imdbId} (${primaryError.message}); se completó con respaldo secundario.`);
      }
      if (usedFallback) {
        fallbackCount += 1;
      }

      const checkedAt = new Date(nowMs).toISOString();
      if (metadata.imdbRating === null && metadata.imdbVotes === null && metadata.poster === null) {
        if (omdbUnavailableMessage) {
          const explanation = /^error getting data\.?$/i.test(omdbUnavailableMessage.trim())
            ? "no pudo obtener datos"
            : "no encontró la película";
          warn(
            `OMDb ${explanation} ${imdbId} (${movie.title || "sin título"}): ${omdbUnavailableMessage}; se conservaron los datos existentes.`
          );
        } else if (!primaryError && hasOmdbKey) {
          applyMetadataToGroup({
            movies,
            updatedMovies,
            indices,
            metadata,
            warn,
            imdbId,
            emitMissingWarning: true
          });
        } else {
          warn(`Ninguna fuente devolvió datos para ${imdbId} (${movie.title || "sin título"}); se conservaron los datos existentes.`);
        }
        unavailableCount += indices.length;
        nextCache[imdbId] = {
          unavailable: true,
          ...(omdbUnavailableMessage ? { error: omdbUnavailableMessage } : {}),
          checkedAt
        };
        cacheChanged = true;
        continue;
      }

      const isIncomplete = applyMetadataToGroup({
        movies,
        updatedMovies,
        indices,
        metadata,
        warn,
        imdbId,
        emitMissingWarning: true
      });
      if (isIncomplete) unavailableCount += indices.length;
      else enrichedCount += indices.length;

      nextCache[imdbId] = {
        ...metadata,
        ...(isIncomplete ? { partial: true } : {}),
        checkedAt
      };
      cacheChanged = true;
    }
  } catch (error) {
    if (cacheChanged) {
      throw attachCacheToError(error, nextCache);
    }
    throw error;
  }

  if (deferredCount > 0) {
    warn(`Se alcanzó el límite de ${maxRequests} consultas OMDb; quedaron ${deferredCount} películas pendientes.`);
  }

  return {
    movies: updatedMovies,
    enrichedCount,
    unavailableCount,
    requestCount,
    fallbackCount,
    cacheHitCount,
    skippedCompleteCount,
    deferredCount,
    baselineAvailable,
    cache: nextCache
  };
}

async function main() {
  const cli = parseCliOptions();
  const catalogPath = path.resolve(__dirname, "..", CATALOG_RELATIVE_PATH);
  const cachePath = path.resolve(__dirname, "..", CACHE_RELATIVE_PATH);
  const movies = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const initialCache = loadCache(cachePath);
  const initialCacheSnapshot = JSON.stringify(initialCache);

  let result;
  try {
    result = await updateMovies(movies, {
      previousMovies: cli.includeExisting ? null : loadPreviousMovies(),
      apiKey: process.env.OMDB_API_KEY,
      tmdbApiKey: process.env.TMDB_API_KEY,
      enableImdbFallback: true,
      cache: initialCache,
      skipComplete: true,
      includeExisting: cli.includeExisting,
      maxRequests: cli.maxRequests
    });
  } catch (error) {
    if (error && error.cache && JSON.stringify(error.cache) !== initialCacheSnapshot) {
      writeJsonAtomic(cachePath, error.cache);
    }
    throw error;
  }

  if (JSON.stringify(result.movies) !== JSON.stringify(movies)) {
    writeJsonAtomic(catalogPath, result.movies);
  }
  if (Object.keys(result.cache).length > 0 && JSON.stringify(result.cache) !== initialCacheSnapshot) {
    writeJsonAtomic(cachePath, result.cache);
  }

  const fallbackSummary = result.fallbackCount > 0 ? `; ${result.fallbackCount} con respaldo secundario` : "";
  const deferredSummary = result.deferredCount > 0 ? `; ${result.deferredCount} pendientes por límite` : "";
  console.log(
    `Catálogo actualizado: ${result.requestCount} consultas OMDb${fallbackSummary}; ${result.cacheHitCount} desde caché; ${result.skippedCompleteCount} ya completas; ${result.enrichedCount} enriquecidas; ${result.unavailableCount} sin datos nuevos${deferredSummary}.`
  );
}

if (require.main === module) {
  main().catch(error => {
    console.error(`No se pudo actualizar el catálogo: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  fetchImdbRatingsMap,
  fetchTmdbMovie,
  isValidImdbId,
  loadCache,
  loadPreviousMovies,
  parseCliOptions,
  updateMovies,
  writeJsonAtomic
};
