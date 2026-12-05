const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadApp() {
  const elements = new Map();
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
  const getElement = selector => {
    if (selector === "#dialogContent .dialog-poster img") {
      return elements.get("#dialogContent").innerHTML.includes("<img ") ? posterImage : null;
    }
    if (!elements.has(selector)) {
      elements.set(selector, {
        addEventListener() {},
        classList: { toggle() {} },
        close() {},
        showModal() { this.opened = true; },
        value: selector === "#sortSelect" ? "year-desc" : "",
        innerHTML: "",
        textContent: ""
      });
    }
    return elements.get(selector);
  };
  const context = {
    document: { querySelector: getElement },
    fetch: async () => ({ ok: true, json: async () => [] }),
    console
  };

  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "..", "js", "app.js"), "utf8"),
    context,
    { filename: "js/app.js" }
  );
  return { context, elements, posterImage };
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
