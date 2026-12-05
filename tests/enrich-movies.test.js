const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Readable } = require("node:stream");
const test = require("node:test");
const zlib = require("node:zlib");
const {
  fetchImdbRatingsMap,
  isValidImdbId,
  loadCache,
  loadPreviousMovies,
  parseCliOptions,
  updateMovies,
  writeJsonAtomic
} = require("../scripts/enrich-movies");

function response(data, { ok = true, status = 200 } = {}) {
  return { ok, status, json: async () => data };
}

test("enriquece rating, votos y póster sin perder campos del catálogo", async () => {
  const original = {
    id: "fc-001",
    title: "Película",
    imdbId: "tt1234567",
    imdbRating: null,
    imdbVotes: null,
    poster: "",
    customField: { keep: true }
  };
  let requestedUrl;

  const result = await updateMovies([original], {
    previousMovies: [],
    apiKey: "test-key",
    fetchImpl: async url => {
      requestedUrl = new URL(url);
      return response({
        Response: "True",
        imdbRating: "8.3",
        imdbVotes: "12,345",
        Poster: "https://example.com/poster.jpg"
      });
    }
  });

  assert.equal(requestedUrl.searchParams.get("i"), "tt1234567");
  assert.equal(requestedUrl.searchParams.get("apikey"), "test-key");
  assert.deepEqual(result.movies[0], {
    ...original,
    imdbRating: 8.3,
    imdbVotes: 12345,
    poster: "https://example.com/poster.jpg"
  });
  assert.equal(result.enrichedCount, 1);
  assert.equal(result.unavailableCount, 0);
});

test("conserva los datos actuales cuando OMDb no tiene película o metadatos", async () => {
  const original = {
    id: "fc-002",
    title: "Película",
    imdbId: "tt7654321",
    imdbRating: 7.1,
    imdbVotes: 42,
    poster: "https://example.com/old.jpg"
  };
  const warnings = [];
  let call = 0;
  const movies = [
    original,
    { ...original, imdbId: "tt7654322" },
    { ...original, imdbId: "tt7654323" }
  ];
  const result = await updateMovies(movies, {
    previousMovies: [],
    apiKey: "test-key",
    warn: message => warnings.push(message),
    fetchImpl: async () => {
      call += 1;
      if (call === 1) return response({ Response: "False", Error: "Movie not found!" });
      if (call === 2) {
        return response({ Response: "True", imdbRating: "N/A", imdbVotes: "N/A", Poster: "N/A" });
      }
      return response({ Response: "False", Error: "Error getting data." });
    }
  });

  assert.deepEqual(result.movies, movies);
  assert.equal(result.unavailableCount, 3);
  assert.equal(warnings.length, 3);
  assert.match(warnings[0], /no encontró/);
  assert.match(warnings[1], /se conservó el valor existente/);
  assert.match(warnings[2], /no pudo obtener datos.*se conservaron los datos existentes/);
});

test("falla claramente si falta la clave o la API rechaza la consulta", async () => {
  let fetchCalls = 0;
  const fetchImpl = async () => {
    fetchCalls += 1;
    return response({ Response: "False", Error: "Invalid API key!" });
  };
  const movie = { imdbId: "tt1234567" };

  await assert.rejects(
    updateMovies([movie], { previousMovies: [], apiKey: "", fetchImpl }),
    /Falta el secreto OMDB_API_KEY/
  );
  await assert.rejects(
    updateMovies([movie], { previousMovies: [], apiKey: "test-key", fetchImpl }),
    /OMDb rechazó la consulta.*Invalid API key/
  );
  assert.equal(fetchCalls, 1);
});

test("falla ante errores HTTP sin devolver un catálogo parcial", async () => {
  await assert.rejects(
    updateMovies([{ imdbId: "tt1234567" }], {
      previousMovies: [],
      apiKey: "test-key",
      fetchImpl: async () => response({}, { ok: false, status: 503 })
    }),
    /OMDb respondió HTTP 503/
  );
});

test("falla ante respuestas OMDb con estado desconocido", async () => {
  await assert.rejects(
    updateMovies([{ imdbId: "tt1234567" }], {
      previousMovies: [],
      apiKey: "test-key",
      fetchImpl: async () => response({ Response: "Unknown" })
    }),
    /OMDb devolvió un estado inválido/
  );
});

test("consulta una sola vez cada ID nuevo, incluso si hay registros duplicados", async () => {
  const existingWithoutMetadata = { id: "old", imdbId: "tt0000001", imdbRating: null, poster: "" };
  const newMovie = { id: "new", imdbId: "tt0000002", imdbRating: null, poster: "" };
  let fetchCalls = 0;
  const result = await updateMovies(
    [existingWithoutMetadata, newMovie, { ...newMovie, id: "duplicate" }],
    {
      previousMovies: [existingWithoutMetadata],
      apiKey: "test-key",
      fetchImpl: async () => {
        fetchCalls += 1;
        return response({
          Response: "True",
          imdbRating: "8.3",
          imdbVotes: "12,345",
          Poster: "https://example.com/poster.jpg"
        });
      }
    }
  );

  assert.equal(fetchCalls, 1);
  assert.equal(result.requestCount, 1);
  assert.deepEqual(result.movies[0], existingWithoutMetadata);
  assert.equal(result.movies[1].imdbRating, 8.3);
  assert.equal(result.movies[2].poster, "https://example.com/poster.jpg");
});

test("no consulta IDs existentes aunque falten metadatos, ni exige la clave si no hay IDs nuevos", async () => {
  let fetchCalls = 0;
  const existingMovie = { id: "old", imdbId: "tt0000001", imdbRating: null, poster: "" };
  const result = await updateMovies([existingMovie], {
    previousMovies: [{ imdbId: "tt0000001" }],
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({});
    }
  });

  assert.equal(fetchCalls, 0);
  assert.equal(result.requestCount, 0);
  assert.deepEqual(result.movies, [existingMovie]);
});

test("no consulta OMDb cuando el catálogo no agrega IDs", async () => {
  let fetchCalls = 0;
  const movie = { imdbId: "tt0000001" };
  const result = await updateMovies([movie], {
    previousMovies: [movie],
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({});
    }
  });

  assert.equal(fetchCalls, 0);
  assert.equal(result.requestCount, 0);
});

test("falla cerrado a cero consultas sin snapshot confiable", async () => {
  let gitCalls = 0;
  const warnings = [];
  const previousMovies = loadPreviousMovies({
    eventName: "workflow_dispatch",
    ref: "refs/heads/main",
    beforeSha: "a".repeat(40),
    execFileSyncImpl: () => {
      gitCalls += 1;
      return "[]";
    }
  });
  let fetchCalls = 0;
  const result = await updateMovies([{ imdbId: "tt0000001" }], {
    previousMovies,
    warn: message => warnings.push(message),
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({});
    }
  });

  assert.equal(gitCalls, 0);
  assert.equal(fetchCalls, 0);
  assert.equal(result.requestCount, 0);
  assert.equal(result.baselineAvailable, false);
  assert.match(warnings[0], /snapshot anterior confiable/);
});

test("omite películas sin imdbId sin hacer consultas", async () => {
  let fetchCalls = 0;
  const result = await updateMovies([{ title: "Sin ID" }], {
    previousMovies: [],
    warn: () => {},
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({});
    }
  });

  assert.equal(fetchCalls, 0);
  assert.equal(result.unavailableCount, 1);
  assert.equal(result.requestCount, 0);
});

test("un error al leer el snapshot anterior falla cerrado", () => {
  let fetchCalls = 0;
  const warnings = [];
  const previousMovies = loadPreviousMovies({
    eventName: "push",
    ref: "refs/heads/main",
    beforeSha: "a".repeat(40),
    execFileSyncImpl: () => {
      fetchCalls += 1;
      throw new Error("base ausente");
    },
    warn: message => warnings.push(message)
  });

  assert.equal(previousMovies, null);
  assert.equal(fetchCalls, 1);
  assert.match(warnings[0], /no se consultará OMDb/);
});

test("lee el snapshot del commit anterior solo en pushes a main con SHA válido", () => {
  const beforeSha = "a".repeat(40);
  let command;
  const movies = [{ imdbId: "tt0000001" }];
  const snapshot = loadPreviousMovies({
    eventName: "push",
    ref: "refs/heads/main",
    beforeSha,
    execFileSyncImpl: (...args) => {
      command = args;
      return JSON.stringify(movies);
    }
  });

  assert.deepEqual(snapshot, movies);
  assert.deepEqual(command[0], "git");
  assert.deepEqual(command[1], ["show", `${beforeSha}:data/movies.json`]);
});

test("no reintenta automáticamente un ID cuyo enriquecimiento anterior no estuvo disponible", async () => {
  const movie = { imdbId: "tt0000001", imdbRating: null, poster: "" };
  let fetchCalls = 0;
  const firstRun = await updateMovies([movie], {
    previousMovies: [],
    apiKey: "test-key",
    warn: () => {},
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({ Response: "False", Error: "Movie not found!" });
    }
  });
  const nextRun = await updateMovies(firstRun.movies, {
    previousMovies: [movie],
    apiKey: "test-key",
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({});
    }
  });

  assert.equal(fetchCalls, 1);
  assert.equal(nextRun.requestCount, 0);
  assert.deepEqual(nextRun.movies, [movie]);
});

test("omite imdbId con formato inválido sin gastar consultas OMDb", async () => {
  const warnings = [];
  let fetchCalls = 0;
  const result = await updateMovies(
    [
      { title: "Sin prefijo", imdbId: "1234567" },
      { title: "Muy corto", imdbId: "tt123" }
    ],
    {
      previousMovies: [],
      warn: message => warnings.push(message),
      fetchImpl: async () => {
        fetchCalls += 1;
        return response({});
      }
    }
  );

  assert.equal(isValidImdbId("tt1234567"), true);
  assert.equal(isValidImdbId("tt123"), false);
  assert.equal(fetchCalls, 0);
  assert.equal(result.requestCount, 0);
  assert.equal(result.unavailableCount, 2);
  assert.match(warnings[0], /imdbId inválido/);
});

test("con skipComplete omite películas ya completas y reutiliza metadatos de duplicados", async () => {
  let fetchCalls = 0;
  const complete = {
    id: "fc-1",
    imdbId: "tt1234567",
    imdbRating: 8.5,
    imdbVotes: 50000,
    poster: "https://example.com/p.jpg"
  };
  const incompleteDuplicate = {
    id: "fc-2",
    imdbId: "tt1234567",
    imdbRating: null,
    imdbVotes: null,
    poster: ""
  };

  const result = await updateMovies([complete, incompleteDuplicate], {
    previousMovies: [],
    skipComplete: true,
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({});
    }
  });

  assert.equal(fetchCalls, 0);
  assert.equal(result.requestCount, 0);
  assert.equal(result.skippedCompleteCount, 1);
  assert.equal(result.enrichedCount, 1);
  assert.equal(result.movies[1].imdbRating, 8.5);
  assert.equal(result.movies[1].poster, "https://example.com/p.jpg");
});

test("usa el caché persistente para positivos y negativos dentro del TTL sin consultar OMDb", async () => {
  let fetchCalls = 0;
  const nowMs = Date.parse("2026-12-05T12:00:00.000Z");
  const cache = {
    tt1111111: {
      imdbRating: 7.9,
      imdbVotes: 9000,
      poster: "https://example.com/cached.jpg",
      checkedAt: "2026-11-01T00:00:00.000Z"
    },
    tt2222222: {
      unavailable: true,
      error: "Movie not found!",
      checkedAt: "2026-12-01T00:00:00.000Z"
    }
  };

  const result = await updateMovies(
    [
      { id: "1", imdbId: "tt1111111", imdbRating: null, imdbVotes: null, poster: "" },
      { id: "2", imdbId: "tt2222222", imdbRating: null, imdbVotes: null, poster: "" }
    ],
    {
      previousMovies: [],
      cache,
      now: () => nowMs,
      fetchImpl: async () => {
        fetchCalls += 1;
        return response({});
      }
    }
  );

  assert.equal(fetchCalls, 0);
  assert.equal(result.requestCount, 0);
  assert.equal(result.cacheHitCount, 2);
  assert.equal(result.enrichedCount, 1);
  assert.equal(result.unavailableCount, 1);
  assert.equal(result.movies[0].imdbRating, 7.9);
  assert.equal(result.movies[0].poster, "https://example.com/cached.jpg");
});

test("reintenta entradas negativas del caché cuando vence el TTL", async () => {
  let fetchCalls = 0;
  const nowMs = Date.parse("2026-12-05T12:00:00.000Z");
  const expiredCache = {
    tt2222222: {
      unavailable: true,
      error: "Movie not found!",
      checkedAt: "2026-10-01T00:00:00.000Z"
    }
  };

  const result = await updateMovies(
    [{ id: "2", imdbId: "tt2222222", imdbRating: null, imdbVotes: null, poster: "" }],
    {
      previousMovies: [],
      apiKey: "test-key",
      cache: expiredCache,
      now: () => nowMs,
      fetchImpl: async () => {
        fetchCalls += 1;
        return response({
          Response: "True",
          imdbRating: "8.0",
          imdbVotes: "1,000",
          Poster: "https://example.com/new.jpg"
        });
      }
    }
  );

  assert.equal(fetchCalls, 1);
  assert.equal(result.movies[0].imdbRating, 8.0);
  assert.equal(result.cache.tt2222222.poster, "https://example.com/new.jpg");
});

test("respeta maxRequests y permite continuar luego desde el caché", async () => {
  const warnings = [];
  let fetchCalls = 0;
  const movies = [
    { id: "1", imdbId: "tt0000001", imdbRating: null, imdbVotes: null, poster: "" },
    { id: "2", imdbId: "tt0000002", imdbRating: null, imdbVotes: null, poster: "" }
  ];

  const first = await updateMovies(movies, {
    previousMovies: [],
    apiKey: "test-key",
    maxRequests: 1,
    warn: message => warnings.push(message),
    fetchImpl: async () => {
      fetchCalls += 1;
      return response({
        Response: "True",
        imdbRating: "7.5",
        imdbVotes: "200",
        Poster: "https://example.com/1.jpg"
      });
    }
  });

  assert.equal(fetchCalls, 1);
  assert.equal(first.requestCount, 1);
  assert.equal(first.deferredCount, 1);
  assert.equal(first.movies[0].imdbRating, 7.5);
  assert.equal(first.movies[1].imdbRating, null);
  assert.match(warnings[0], /límite de 1 consultas OMDb/);
});

test("preserva en error.cache las respuestas ya pagadas cuando falla a mitad del lote", async () => {
  let call = 0;
  let capturedError;
  const movies = [
    { id: "1", imdbId: "tt0000001", imdbRating: null, imdbVotes: null, poster: "" },
    { id: "2", imdbId: "tt0000002", imdbRating: null, imdbVotes: null, poster: "" }
  ];

  try {
    await updateMovies(movies, {
      previousMovies: [],
      apiKey: "test-key",
      fetchImpl: async () => {
        call += 1;
        if (call === 1) {
          return response({
            Response: "True",
            imdbRating: "8.1",
            imdbVotes: "3,000",
            Poster: "https://example.com/1.jpg"
          });
        }
        return response({ Response: "False", Error: "Request limit reached!" });
      }
    });
  } catch (error) {
    capturedError = error;
  }

  assert.ok(capturedError);
  assert.match(capturedError.message, /Request limit reached!/);
  assert.equal(capturedError.cache.tt0000001.imdbRating, 8.1);
  assert.equal(capturedError.cache.tt0000002, undefined);
});

test("includeExisting enriquece películas sin snapshot previo", async () => {
  let fetchCalls = 0;
  const result = await updateMovies(
    [{ id: "1", imdbId: "tt0000001", imdbRating: null, imdbVotes: null, poster: "" }],
    {
      previousMovies: null,
      includeExisting: true,
      apiKey: "test-key",
      fetchImpl: async () => {
        fetchCalls += 1;
        return response({
          Response: "True",
          imdbRating: "9.0",
          imdbVotes: "10,000",
          Poster: "https://example.com/9.jpg"
        });
      }
    }
  );

  assert.equal(fetchCalls, 1);
  assert.equal(result.movies[0].imdbRating, 9.0);
});

test("parseCliOptions y caché en disco funcionan correctamente", () => {
  assert.deepEqual(parseCliOptions(["--missing", "--max-requests=50"], {}), {
    includeExisting: true,
    maxRequests: 50
  });
  assert.deepEqual(parseCliOptions([], { ENRICH_MISSING: "true", OMDB_MAX_REQUESTS: "25" }), {
    includeExisting: true,
    maxRequests: 25
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "omdb-cache-test-"));
  try {
    const cacheFile = path.join(tmpDir, "omdb-cache.json");
    assert.deepEqual(loadCache(cacheFile), {});
    writeJsonAtomic(cacheFile, { tt1234567: { imdbRating: 8.2, imdbVotes: 100, poster: "https://x.com/a.jpg" } });
    assert.equal(loadCache(cacheFile).tt1234567.imdbRating, 8.2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("no llama a fuentes secundarias cuando OMDb devuelve todos los datos", async () => {
  const calledUrls = [];
  let imdbCalls = 0;

  const result = await updateMovies(
    [{ id: "1", imdbId: "tt1234567", imdbRating: null, imdbVotes: null, poster: "" }],
    {
      previousMovies: [],
      apiKey: "omdb-key",
      tmdbApiKey: "tmdb-key",
      enableImdbFallback: true,
      loadImdbRatingsImpl: async () => {
        imdbCalls += 1;
        return new Map();
      },
      fetchImpl: async url => {
        calledUrls.push(String(url));
        return response({
          Response: "True",
          imdbRating: "8.4",
          imdbVotes: "25,000",
          Poster: "https://example.com/omdb.jpg"
        });
      }
    }
  );

  assert.equal(calledUrls.length, 1);
  assert.match(calledUrls[0], /omdbapi\.com/);
  assert.equal(imdbCalls, 0);
  assert.equal(result.fallbackCount, 0);
});

test("si OMDb devuelve rating y votos pero sin póster, salta IMDb y pide solo el póster a TMDb", async () => {
  const calledUrls = [];
  let imdbCalls = 0;

  const result = await updateMovies(
    [{ id: "1", imdbId: "tt1234567", imdbRating: null, imdbVotes: null, poster: "" }],
    {
      previousMovies: [],
      apiKey: "omdb-key",
      tmdbApiKey: "tmdb-key",
      enableImdbFallback: true,
      loadImdbRatingsImpl: async () => {
        imdbCalls += 1;
        return new Map();
      },
      fetchImpl: async url => {
        const href = String(url);
        calledUrls.push(href);
        if (href.includes("omdbapi.com")) {
          return response({
            Response: "True",
            imdbRating: "8.4",
            imdbVotes: "25,000",
            Poster: "N/A"
          });
        }
        return response({
          movie_results: [{ poster_path: "/tmdb-poster.jpg", vote_average: 7.1, vote_count: 100 }]
        });
      }
    }
  );

  assert.equal(imdbCalls, 0);
  assert.equal(calledUrls.length, 2);
  assert.match(calledUrls[1], /api\.themoviedb\.org/);
  assert.equal(result.fallbackCount, 1);
  assert.equal(result.movies[0].imdbRating, 8.4);
  assert.equal(result.movies[0].imdbVotes, 25000);
  assert.equal(result.movies[0].poster, "https://image.tmdb.org/t/p/w500/tmdb-poster.jpg");
});

test("en cascada: si OMDb falla, usa dataset de IMDb para rating/votos y TMDb para póster", async () => {
  const warnings = [];
  const calledUrls = [];
  let imdbCalls = 0;

  const result = await updateMovies(
    [{ id: "1", title: "Peli", imdbId: "tt1234567", imdbRating: null, imdbVotes: null, poster: "" }],
    {
      previousMovies: [],
      apiKey: "omdb-key",
      tmdbApiKey: "tmdb-key",
      enableImdbFallback: true,
      warn: message => warnings.push(message),
      loadImdbRatingsImpl: async needed => {
        imdbCalls += 1;
        assert.equal(needed.has("tt1234567"), true);
        return new Map([["tt1234567", { imdbRating: 8.8, imdbVotes: 99000 }]]);
      },
      fetchImpl: async url => {
        const href = String(url);
        calledUrls.push(href);
        if (href.includes("omdbapi.com")) {
          return response({ Response: "False", Error: "Request limit reached!" });
        }
        return response({
          movie_results: [{ poster_path: "/fallback.jpg", vote_average: 6.5, vote_count: 50 }]
        });
      }
    }
  );

  assert.equal(imdbCalls, 1);
  assert.equal(calledUrls.length, 2);
  assert.equal(result.fallbackCount, 1);
  assert.equal(result.movies[0].imdbRating, 8.8);
  assert.equal(result.movies[0].imdbVotes, 99000);
  assert.equal(result.movies[0].poster, "https://image.tmdb.org/t/p/w500/fallback.jpg");
  assert.match(warnings[0], /respaldo secundario/);
});

test("fetchImdbRatingsMap lee TSV comprimido con gzip y extrae solo los IDs solicitados", async () => {
  const tsv = [
    "tconst\taverageRating\tnumVotes",
    "tt0000001\t5.7\t2100",
    "tt1234567\t8.6\t123456",
    "tt9999999\t9.1\t500"
  ].join("\n");
  const gzipped = zlib.gzipSync(Buffer.from(tsv, "utf8"));

  const ratings = await fetchImdbRatingsMap(new Set(["tt1234567"]), {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      body: Readable.from([gzipped])
    })
  });

  assert.equal(ratings.size, 1);
  assert.deepEqual(ratings.get("tt1234567"), { imdbRating: 8.6, imdbVotes: 123456 });
});
