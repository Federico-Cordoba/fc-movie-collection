const assert = require("node:assert/strict");
const test = require("node:test");
const { loadPreviousMovies, updateMovies } = require("../scripts/enrich-movies");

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
