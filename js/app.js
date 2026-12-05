const CONFIG = {
  // Crear un formulario en Formspree y reemplazar este valor por su endpoint real.
  formspreeEndpoint: "https://formspree.io/f/maejwryv"
};

let movies = [];
const $ = (selector) => document.querySelector(selector);
const grid = $("#movieGrid");
const searchInput = $("#searchInput");
const genreFilter = $("#genreFilter");
const directorFilter = $("#directorFilter");
const sortSelect = $("#sortSelect");
const themeToggle = $("#themeToggle");
const THEME_STORAGE_KEY = "fc-movie-collection-theme";

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  $('meta[name="theme-color"]').content = isLight ? "#f7f6f2" : "#101114";
  themeToggle.setAttribute("aria-pressed", String(isLight));
  themeToggle.querySelector(".theme-toggle-label").textContent = `Tema ${isLight ? "oscuro" : "claro"}`;
  themeToggle.querySelector(".theme-toggle-icon").textContent = isLight ? "☾" : "☀";
}

function loadThemePreference() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
  } catch (error) {
    console.warn("No se pudo leer la preferencia de tema; se usará el tema oscuro.", error);
    return "dark";
  }
}

applyTheme(loadThemePreference());
themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.warn("No se pudo guardar la preferencia de tema.", error);
  }
});

async function loadMovies() {
  try {
    const response = await fetch("data/movies.json");
    if (!response.ok) throw new Error("No se pudo cargar movies.json");
    movies = await response.json();
    populateFilters();
    updateStats();
    renderMovies();
  } catch (error) {
    grid.innerHTML = `<p class="empty-state">No pudimos cargar la colección. Revisá que el sitio esté publicado desde la raíz del repositorio.</p>`;
    console.error(error);
  }
}

function populateFilters() {
  const genres = [...new Set(movies.flatMap(movie => movie.genres || []))].sort((a,b)=>a.localeCompare(b,"es"));
  const directors = [...new Set(movies.map(movie => movie.director))].sort((a,b)=>a.localeCompare(b,"es"));
  genres.forEach(genre => genreFilter.add(new Option(genre, genre)));
  directors.forEach(director => directorFilter.add(new Option(director, director)));
}

function updateStats() {
  $("#totalMovies").textContent = movies.length;
  $("#totalDirectors").textContent = new Set(movies.map(m => m.director)).size;
}

function getFilteredMovies() {
  const term = searchInput.value.trim().toLocaleLowerCase("es");
  const genre = genreFilter.value;
  const director = directorFilter.value;
  const filtered = movies.filter(movie => {
    const searchable = `${movie.title} ${movie.director} ${(movie.cast || []).join(" ")} ${(movie.genres || []).join(" ")}`.toLocaleLowerCase("es");
    return (!term || searchable.includes(term)) &&
      (!genre || (movie.genres || []).includes(genre)) &&
      (!director || movie.director === director);
  });
  const [field, direction] = sortSelect.value.split("-");
  filtered.sort((a,b) => {
    let result;
    if (field === "year") result = a.year - b.year;
    else if (field === "title") result = a.title.localeCompare(b.title,"es");
    else if (field === "director") result = a.director.localeCompare(b.director,"es") || a.title.localeCompare(b.title,"es");
    else result = (a.imdbRating ?? -1) - (b.imdbRating ?? -1);
    return direction === "desc" ? -result : result;
  });
  return filtered;
}

function renderMovies() {
  const filtered = getFilteredMovies();
  $("#resultCount").textContent = `${filtered.length} ${filtered.length === 1 ? "PELÍCULA" : "PELÍCULAS"}`;
  $("#emptyState").classList.toggle("hidden", filtered.length > 0);
  grid.innerHTML = filtered.map(movie => {
    const initials = movie.title.split(/\s+/).slice(0,3).map(w=>w[0]).join("");
    const poster = movie.poster ? `<img src="${escapeHTML(movie.poster)}" alt="Póster de ${escapeHTML(movie.title)}" loading="lazy">` : "";
    const rating = movie.imdbRating ? `★ ${Number(movie.imdbRating).toFixed(1)}` : "IMDb —";
    return `<article class="movie-card" tabindex="0" role="button" data-id="${movie.id}" aria-label="Ver ${escapeHTML(movie.title)}">
      <div class="poster">${poster}<span class="poster-year">${movie.year}</span><span class="poster-title">${poster ? "" : escapeHTML(initials)}</span></div>
      <div class="movie-info"><h3>${escapeHTML(movie.title)}</h3><div class="movie-meta">${escapeHTML(movie.director)} · ${movie.year}</div><div class="card-bottom"><span class="genre-mini">${escapeHTML((movie.genres || []).slice(0,2).join(" · "))}</span><span class="rating">${rating}</span></div></div>
    </article>`;
  }).join("");
  const chips = [];
  if (genreFilter.value) chips.push(`Género: ${genreFilter.value}`);
  if (directorFilter.value) chips.push(`Director: ${directorFilter.value}`);
  if (searchInput.value.trim()) chips.push(`Búsqueda: ${searchInput.value.trim()}`);
  $("#activeFilters").innerHTML = chips.map(chip=>`<span class="filter-chip">${escapeHTML(chip)}</span>`).join("");
}

function openMovie(movie) {
  const rating = movie.imdbRating
    ? `<strong>${Number(movie.imdbRating).toFixed(1)}<small>/10</small></strong><span>IMDb${movie.imdbVotes ? ` · ${Number(movie.imdbVotes).toLocaleString("es-AR")} votos` : ""}</span>`
    : `<strong>—</strong><span>Puntuación IMDb no disponible</span>`;
  const cast = movie.cast?.length ? movie.cast.join(" · ") : "Reparto pendiente de completar";
  const imdbUrl = movie.imdbId ? `https://www.imdb.com/title/${encodeURIComponent(movie.imdbId)}/` : "https://www.imdb.com/";
  const posterUrl = typeof movie.poster === "string" && /^https?:\/\//i.test(movie.poster.trim())
    ? movie.poster.trim()
    : "";
  const posterLabel = posterUrl ? `Póster de ${movie.title}` : `Póster no disponible para ${movie.title}`;
  const initials = movie.title.split(/\s+/).slice(0, 3).map(word => word[0]).join("");
  $("#dialogContent").innerHTML = `
    <div class="movie-detail">
      <div class="dialog-poster" role="img" aria-label="${escapeHTML(posterLabel)}">
        ${posterUrl ? `<img src="${escapeHTML(posterUrl)}" alt="" aria-hidden="true">` : ""}
        <span class="dialog-poster-initials" aria-hidden="true">${escapeHTML(initials)}</span>
        <span class="dialog-poster-year" aria-hidden="true">${movie.year}</span>
      </div>
      <div class="dialog-details">
        <div class="eyebrow">FC MOVIE COLLECTION</div>
        <h2 class="dialog-title">${escapeHTML(movie.title)}</h2>
        <div class="dialog-sub">${movie.year} · ${escapeHTML(movie.director)}</div>
        <div class="detail-tags">${(movie.genres || []).map(g=>`<span>${escapeHTML(g)}</span>`).join("")}</div>
        <div class="detail-rating">${rating}</div>
        <div class="detail-block"><h4>REPARTO PRINCIPAL</h4><p>${escapeHTML(cast)}</p></div>
        <a class="imdb-link" href="${imdbUrl}" target="_blank" rel="noopener noreferrer">Ver ficha en IMDb ↗</a>
      </div>
    </div>`;
  const posterImage = $("#dialogContent .dialog-poster img");
  if (posterImage) {
    posterImage.addEventListener("error", () => {
      posterImage.remove();
      posterImage.parentElement.setAttribute("aria-label", `Póster no disponible para ${movie.title}`);
    }, { once: true });
  }
  $("#movieDialog").showModal();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

[searchInput, genreFilter, directorFilter, sortSelect].forEach(control => control.addEventListener(control === searchInput ? "input" : "change", renderMovies));
grid.addEventListener("click", event => {
  const card = event.target.closest(".movie-card");
  if (card) openMovie(movies.find(movie => movie.id === card.dataset.id));
});
grid.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest(".movie-card");
  if (card) { event.preventDefault(); openMovie(movies.find(movie => movie.id === card.dataset.id)); }
});
$("#dialogClose").addEventListener("click", () => $("#movieDialog").close());
$("#movieDialog").addEventListener("click", event => { if (event.target === $("#movieDialog")) $("#movieDialog").close(); });

$("#suggestionForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = $("#formFeedback");
  if (CONFIG.formspreeEndpoint.includes("REEMPLAZAR_ID")) {
    feedback.textContent = "Formulario diseñado. Para recibir sugerencias, configurá Formspree y pegá tu endpoint en js/app.js.";
    feedback.classList.add("warning");
    return;
  }
  const button = form.querySelector("button");
  button.disabled = true;
  feedback.textContent = "Enviando sugerencia...";
  try {
    const response = await fetch(CONFIG.formspreeEndpoint, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("No se pudo enviar el formulario.");
    form.reset();
    feedback.textContent = "¡Gracias! Recibimos tu sugerencia. La revisaremos antes de incorporarla.";
  } catch (error) {
    feedback.textContent = "No pudimos enviar la sugerencia. Intentá nuevamente más tarde.";
  } finally {
    button.disabled = false;
  }
});

loadMovies();