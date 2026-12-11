const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadApp(savedTheme, savedLang) {
  const elements = new Map();
  const themePreferences = new Map();
  if (savedTheme) themePreferences.set("fc-movie-collection-theme", savedTheme);
  if (savedLang) themePreferences.set("fc-movie-collection-lang", savedLang);
  const posterImage = {
    addEventListener(type, callback) {
      this.listeners[type] = callback;
    },
    listeners: {},
    parentElement: {
      attributes: {},
      setAttribute(name, value) {
        this.attributes[name] = value;
      }
    },
    remove() {
      this.removed = true;
    }
  };
  const createElement = selector => ({
    addEventListener(type, callback) {
      this.listeners[type] = callback;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    querySelector(childSelector) {
      return getElement(`${selector} ${childSelector}`);
    },
    classList: { toggle() {} },
    close() {},
    showModal() { this.opened = true; },
    listeners: {},
    attributes: {},
    value: selector === "#sortSelect" ? "year-desc" : "",
    innerHTML: "",
    textContent: ""
  });
  const getElement = selector => {
    if (selector === "#dialogContent .dialog-poster img") {
      return elements.get("#dialogContent").innerHTML.includes("<img ") ? posterImage : null;
    }
    if (!elements.has(selector)) {
      elements.set(selector, createElement(selector));
    }
    return elements.get(selector);
  };
  const context = {
    document: { querySelector: getElement, documentElement: { dataset: {} } },
    localStorage: {
      getItem(key) { return themePreferences.get(key) ?? null; },
      setItem(key, value) { themePreferences.set(key, value); }
    },
    fetch: async () => ({ ok: true, json: async () => [] }),
    console
  };

  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "..", "js", "app.js"), "utf8"),
    context,
    { filename: "js/app.js" }
  );
  return { context, elements, posterImage, themePreferences };
}

const movie = {
  title: "La Odisea",
  year: 2026,
  director: "Christopher Nolan",
  genres: ["Aventura"],
  imdbId: "tt28703587",
  imdbRating: null,
  imdbVotes: null,
  cast: [],
  poster: ""
};

test("la ficha muestra el póster y conserva un fallback accesible si falla la imagen", () => {
  const { context, elements, posterImage } = loadApp();

  context.openMovie({ ...movie, poster: "https://example.com/poster.jpg" });

  const markup = elements.get("#dialogContent").innerHTML;
  assert.match(markup, /src="https:\/\/example\.com\/poster\.jpg"/);
  assert.match(markup, /class="dialog-poster-initials"/);
  assert.match(markup, /aria-label="Póster de La Odisea"/);
  posterImage.listeners.error();
  assert.equal(posterImage.removed, true);
  assert.equal(posterImage.parentElement.attributes["aria-label"], "Póster no disponible para La Odisea");
});

test("la ficha presenta un fallback etiquetado cuando el catálogo no tiene póster", () => {
  const { context, elements } = loadApp();

  context.openMovie(movie);

  const markup = elements.get("#dialogContent").innerHTML;
  assert.doesNotMatch(markup, /<img /);
  assert.match(markup, /aria-label="Póster no disponible para La Odisea"/);
  assert.match(markup, /<span class="dialog-poster-initials" aria-hidden="true">LO<\/span>/);
});

test("el tema oscuro es el predeterminado y el cambio guarda la preferencia", () => {
  const { context, elements, themePreferences } = loadApp();
  const toggle = elements.get("#themeToggle");

  assert.equal(context.document.documentElement.dataset.theme, "dark");
  assert.equal(toggle.attributes["aria-pressed"], "false");

  toggle.listeners.click();

  assert.equal(context.document.documentElement.dataset.theme, "light");
  assert.equal(toggle.attributes["aria-pressed"], "true");
  assert.equal(themePreferences.get("fc-movie-collection-theme"), "light");

  toggle.listeners.click();

  assert.equal(context.document.documentElement.dataset.theme, "dark");
  assert.equal(toggle.attributes["aria-pressed"], "false");
  assert.equal(themePreferences.get("fc-movie-collection-theme"), "dark");
});

test("el tema claro guardado se aplica al iniciar", () => {
  const { context, elements } = loadApp("light");

  assert.equal(context.document.documentElement.dataset.theme, "light");
  assert.equal(elements.get("#themeToggle").attributes["aria-pressed"], "true");
});

test("el idioma español es el predeterminado y el botón alterna a inglés guardando la preferencia", () => {
  const { context, elements, themePreferences } = loadApp();
  const langToggle = elements.get("#langToggle");
  const themeLabel = elements.get("#themeToggle .theme-toggle-label");

  assert.equal(context.document.documentElement.lang, "es");
  assert.equal(themeLabel.textContent, "Tema claro");

  langToggle.listeners.click();

  assert.equal(context.document.documentElement.lang, "en");
  assert.equal(themePreferences.get("fc-movie-collection-lang"), "en");
  assert.equal(themeLabel.textContent, "Light theme");

  context.openMovie(movie);
  const markup = elements.get("#dialogContent").innerHTML;
  assert.match(markup, /MAIN CAST/);
  assert.match(markup, /View on IMDb/);
  assert.match(markup, /IMDb rating unavailable/);
  assert.match(markup, /Cast pending/);

  langToggle.listeners.click();

  assert.equal(context.document.documentElement.lang, "es");
  assert.equal(themePreferences.get("fc-movie-collection-lang"), "es");
  assert.equal(themeLabel.textContent, "Tema claro");
});

test("el idioma inglés guardado se aplica al iniciar", () => {
  const { context, elements } = loadApp(undefined, "en");

  assert.equal(context.document.documentElement.lang, "en");
  assert.equal(elements.get("#themeToggle .theme-toggle-label").textContent, "Light theme");
});

test("getRecommendationCandidates filtra por uno o más géneros y pickRandomMovie evita repetir", () => {
  const { context } = loadApp();
  const sample = [
    { id: "1", title: "Creep", genres: ["Terror", "Thriller"] },
    { id: "2", title: "Los ojos de Julia", genres: ["Terror", "Misterio", "Thriller"] },
    { id: "3", title: "High-Rise", genres: ["Drama", "Ciencia ficción", "Thriller"] }
  ];

  const allRandom = context.getRecommendationCandidates(sample, "random", new Set(["Terror"]));
  assert.equal(allRandom.length, 3);

  const terrorAndMystery = context.getRecommendationCandidates(sample, "genre", new Set(["Terror", "Misterio"]));
  assert.deepEqual(terrorAndMystery.map(m => m.id), ["2"]);

  const thrillerMovies = context.getRecommendationCandidates(sample, "genre", new Set(["Thriller"]));
  assert.equal(thrillerMovies.length, 3);

  const picked = context.pickRandomMovie(sample.slice(0, 2), "1", () => 0);
  assert.equal(picked.id, "2");
  assert.equal(context.pickRandomMovie([], null), null);
});
