const assert = require("node:assert/strict");
const test = require("node:test");
const { updateMovies } = require("../scripts/enrich-movies");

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
  const result = await updateMovies([original, original, original], {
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

  assert.deepEqual(result.movies, [original, original, original]);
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
    updateMovies([movie], { apiKey: "", fetchImpl }),
    /Falta el secreto OMDB_API_KEY/
  );
  await assert.rejects(
    updateMovies([movie], { apiKey: "test-key", fetchImpl }),
    /OMDb rechazó la consulta.*Invalid API key/
  );
  assert.equal(fetchCalls, 1);
});

test("falla ante errores HTTP sin devolver un catálogo parcial", async () => {
  await assert.rejects(
    updateMovies([{ imdbId: "tt1234567" }], {
      apiKey: "test-key",
      fetchImpl: async () => response({}, { ok: false, status: 503 })
    }),
    /OMDb respondió HTTP 503/
  );
});

test("falla ante respuestas OMDb con estado desconocido", async () => {
  await assert.rejects(
    updateMovies([{ imdbId: "tt1234567" }], {
      apiKey: "test-key",
      fetchImpl: async () => response({ Response: "Unknown" })
    }),
    /OMDb devolvió un estado inválido/
  );
});
