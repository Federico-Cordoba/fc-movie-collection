const CONFIG = {
  // Crear un formulario en Formspree y reemplazar este valor por su endpoint real.
  formspreeEndpoint: "https://formspree.io/f/maejwryv"
};

const TRANSLATIONS = {
  es: {
    metaDescription: "FC Movie Collection — una colección personal de películas imperdibles.",
    brandAria: "FC Movie Collection inicio",
    navRecommend: "Ruleta de cine",
    navCollection: "Colección",
    navSuggest: "Sugerir una película",
    recommendEyebrow: "¿NO SABÉS QUÉ VER?",
    recommendHeading: "Ruleta de cine",
    recommendCopy: "Dejá que el catálogo elija al azar o combiná uno o más géneros para acotar la búsqueda.",
    recommendModeAria: "Modo de recomendación",
    recommendGenresAria: "Seleccionar géneros",
    modeRandom: "Sorprendeme",
    modeGenre: "Por género",
    recommendCta: "Girar ruleta",
    recommendSpinning: "Girando...",
    recommendPlaceholder: "Todavía no giraste la ruleta. Tocá «Girar ruleta» para empezar.",
    recommendSelectHint: "Elegí uno o más géneros (sin selección toma todo el catálogo).",
    recommendNoMatch: "Ninguna película combina todos esos géneros.",
    recommendMatchSingle: "película coincide",
    recommendMatchPlural: "películas coinciden",
    recommendEmptyPick: "No hay películas que cumplan con esos géneros. Probá quitar algún filtro.",
    recommendPickLabel: "RECOMENDACIÓN PARA VER",
    recommendOpenDetails: "Ver ficha completa",
    recommendAnother: "Probar otra",
    langToggleAria: "Cambiar idioma a inglés",
    themeAria: "Alternar tema claro y oscuro",
    themeLight: "Tema claro",
    themeDark: "Tema oscuro",
    heroEyebrow: "UNA COLECCIÓN EN CONSTANTE EXPANSIÓN",
    heroTitle: "El cine que<br><em>vale la pena.</em>",
    heroSubtitle: "Una selección personal de películas imperdibles.<br>Sin rankings. Sin límites. Siempre abierta a nuevas historias.",
    heroCta: "Explorar colección",
    statMovies: "PELÍCULAS",
    statDirectors: "DIRECTORES",
    statDiscover: "POR DESCUBRIR",
    catalogEyebrow: "EL CATÁLOGO",
    catalogHeading: "Explorá la colección",
    searchPlaceholder: "Buscar película o director...",
    filterGenre: "Género",
    filterDirector: "Director",
    filterSort: "Ordenar",
    filterAll: "Todos",
    sortYearDesc: "Año: más recientes",
    sortYearAsc: "Año: más antiguas",
    sortTitleAsc: "Título: A–Z",
    sortTitleDesc: "Título: Z–A",
    sortDirectorAsc: "Director: A–Z",
    sortRatingDesc: "IMDb: mayor puntuación",
    emptyState: "No encontramos películas con esos criterios. Probá modificar los filtros.",
    suggestEyebrow: "LA COLECCIÓN TAMBIÉN ES TUYA",
    suggestHeading: "¿Qué película<br>no puede faltar?",
    suggestCopy: "La lista está abierta. Compartí esa película que siempre recomendás y contanos por qué merece un lugar acá.",
    suggestNote: "Cada sugerencia será revisada antes de sumarse a la colección.",
    fieldMovie: "Película",
    placeholderMovie: "Título de la película",
    fieldYear: "Año de estreno",
    placeholderYear: "Ej. 1999",
    fieldDirector: "Director",
    placeholderDirector: "¿Quién la dirigió?",
    fieldName: "Tu nombre",
    placeholderName: "¿Cómo te llamás?",
    fieldEmail: "Email",
    placeholderEmail: "Para contactarte si tenemos dudas",
    fieldReason: "¿Por qué la recomendás?",
    placeholderReason: "Contanos qué la hace imperdible...",
    optionalTag: "(opcional)",
    submitButton: "Enviar sugerencia",
    formFeedbackDefault: "Las sugerencias no se incorporan automáticamente al catálogo.",
    footerTagline: "Una colección personal, siempre en construcción.",
    dialogCloseAria: "Cerrar",
    resultSingle: "PELÍCULA",
    resultPlural: "PELÍCULAS",
    chipGenre: "Género",
    chipDirector: "Director",
    chipSearch: "Búsqueda",
    cardViewPrefix: "Ver",
    posterPrefix: "Póster de",
    posterUnavailablePrefix: "Póster no disponible para",
    votesLabel: "votos",
    ratingUnavailable: "Puntuación IMDb no disponible",
    castPending: "Reparto pendiente de completar",
    mainCastHeading: "REPARTO PRINCIPAL",
    viewOnImdb: "Ver ficha en IMDb ↗",
    loadError: "No pudimos cargar la colección. Revisá que el sitio esté publicado desde la raíz del repositorio.",
    formUnconfigured: "Formulario diseñado. Para recibir sugerencias, configurá Formspree y pegá tu endpoint en js/app.js.",
    formSending: "Enviando sugerencia...",
    formSuccess: "¡Gracias! Recibimos tu sugerencia. La revisaremos antes de incorporarla.",
    formError: "No pudimos enviar la sugerencia. Intentá nuevamente más tarde."
  },
  en: {
    metaDescription: "FC Movie Collection — a personal collection of must-watch movies.",
    brandAria: "FC Movie Collection home",
    navRecommend: "Movie Roulette",
    navCollection: "Collection",
    navSuggest: "Suggest a movie",
    recommendEyebrow: "CAN'T DECIDE?",
    recommendHeading: "Movie Roulette",
    recommendCopy: "Let the catalog pick at random or combine one or more genres to narrow it down.",
    recommendModeAria: "Recommendation mode",
    recommendGenresAria: "Select genres",
    modeRandom: "Surprise me",
    modeGenre: "By genre",
    recommendCta: "Spin the roulette",
    recommendSpinning: "Spinning...",
    recommendPlaceholder: "You haven't spun the roulette yet. Click “Spin the roulette” to start.",
    recommendSelectHint: "Pick one or more genres (none selected uses the full catalog).",
    recommendNoMatch: "No movie matches all selected genres.",
    recommendMatchSingle: "movie matches",
    recommendMatchPlural: "movies match",
    recommendEmptyPick: "No movies match those genres. Try removing a filter.",
    recommendPickLabel: "RECOMMENDED TO WATCH",
    recommendOpenDetails: "View full details",
    recommendAnother: "Try another",
    langToggleAria: "Switch language to Spanish",
    themeAria: "Toggle light and dark theme",
    themeLight: "Light theme",
    themeDark: "Dark theme",
    heroEyebrow: "AN EVER-GROWING COLLECTION",
    heroTitle: "Cinema that<br><em>matters.</em>",
    heroSubtitle: "A personal selection of must-watch films.<br>No rankings. No limits. Always open to new stories.",
    heroCta: "Explore collection",
    statMovies: "MOVIES",
    statDirectors: "DIRECTORS",
    statDiscover: "TO DISCOVER",
    catalogEyebrow: "THE CATALOG",
    catalogHeading: "Explore the collection",
    searchPlaceholder: "Search movie or director...",
    filterGenre: "Genre",
    filterDirector: "Director",
    filterSort: "Sort",
    filterAll: "All",
    sortYearDesc: "Year: newest",
    sortYearAsc: "Year: oldest",
    sortTitleAsc: "Title: A–Z",
    sortTitleDesc: "Title: Z–A",
    sortDirectorAsc: "Director: A–Z",
    sortRatingDesc: "IMDb: highest rated",
    emptyState: "No movies matched your criteria. Try adjusting the filters.",
    suggestEyebrow: "THE COLLECTION IS YOURS TOO",
    suggestHeading: "Which movie<br>can't be missing?",
    suggestCopy: "The list is open. Share that film you always recommend and tell us why it belongs here.",
    suggestNote: "Every suggestion will be reviewed before joining the collection.",
    fieldMovie: "Movie",
    placeholderMovie: "Movie title",
    fieldYear: "Release year",
    placeholderYear: "e.g. 1999",
    fieldDirector: "Director",
    placeholderDirector: "Who directed it?",
    fieldName: "Your name",
    placeholderName: "What's your name?",
    fieldEmail: "Email",
    placeholderEmail: "In case we have questions",
    fieldReason: "Why do you recommend it?",
    placeholderReason: "Tell us what makes it a must-watch...",
    optionalTag: "(optional)",
    submitButton: "Submit suggestion",
    formFeedbackDefault: "Suggestions are not added automatically to the catalog.",
    footerTagline: "A personal collection, always in the making.",
    dialogCloseAria: "Close",
    resultSingle: "MOVIE",
    resultPlural: "MOVIES",
    chipGenre: "Genre",
    chipDirector: "Director",
    chipSearch: "Search",
    cardViewPrefix: "View",
    posterPrefix: "Poster for",
    posterUnavailablePrefix: "Poster unavailable for",
    votesLabel: "votes",
    ratingUnavailable: "IMDb rating unavailable",
    castPending: "Cast pending",
    mainCastHeading: "MAIN CAST",
    viewOnImdb: "View on IMDb ↗",
    loadError: "Could not load the collection. Check that the site is published from the repository root.",
    formUnconfigured: "Form ready. To receive suggestions, set up Formspree and paste your endpoint in js/app.js.",
    formSending: "Sending suggestion...",
    formSuccess: "Thank you! We received your suggestion and will review it before adding it.",
    formError: "Could not send the suggestion. Please try again later."
  }
};

let movies = [];
const $ = (selector) => document.querySelector(selector);
const grid = $("#movieGrid");
const searchInput = $("#searchInput");
const genreFilter = $("#genreFilter");
const directorFilter = $("#directorFilter");
const sortSelect = $("#sortSelect");
const themeToggle = $("#themeToggle");
const langToggle = $("#langToggle");
const modeRandomBtn = $("#modeRandomBtn");
const modeGenreBtn = $("#modeGenreBtn");
const recommenderGenres = $("#recommenderGenres");
const recommendBtn = $("#recommendBtn");
const recommenderStatus = $("#recommenderStatus");
const recommenderResult = $("#recommenderResult");
const THEME_STORAGE_KEY = "fc-movie-collection-theme";
const LANG_STORAGE_KEY = "fc-movie-collection-lang";

let currentLang = loadLangPreference();
let recommenderMode = "random";
const selectedGenres = new Set();
let lastRecommendedMovie = null;
let isRouletteSpinning = false;

function t(key) {
  return TRANSLATIONS[currentLang]?.[key] ?? TRANSLATIONS.es[key] ?? "";
}

function loadLangPreference() {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === "en" ? "en" : "es";
  } catch (error) {
    console.warn("No se pudo leer la preferencia de idioma; se usará español.", error);
    return "es";
  }
}

function applyLanguage(lang) {
  currentLang = lang === "en" ? "en" : "es";
  document.documentElement.lang = currentLang;

  const metaDescription = $('meta[name="description"]');
  if (metaDescription) metaDescription.content = t("metaDescription");

  document.querySelectorAll?.("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll?.("[data-i18n-html]").forEach(el => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  document.querySelectorAll?.("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll?.("[data-i18n-aria]").forEach(el => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });

  if (langToggle) {
    langToggle.setAttribute("aria-label", t("langToggleAria"));
    langToggle.querySelectorAll?.("[data-lang]").forEach(option => {
      option.classList.toggle("is-active", option.dataset.lang === currentLang);
    });
  }

  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  if (movies.length > 0) renderMovies();
  updateRecommenderUI();
  if (lastRecommendedMovie) renderRecommendedMovie(lastRecommendedMovie);
}

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  $('meta[name="theme-color"]').content = isLight ? "#f7f6f2" : "#101114";
  themeToggle.setAttribute("aria-pressed", String(isLight));
  themeToggle.querySelector(".theme-toggle-label").textContent = t(isLight ? "themeDark" : "themeLight");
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
applyLanguage(currentLang);

themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.warn("No se pudo guardar la preferencia de tema.", error);
  }
});

langToggle?.addEventListener("click", () => {
  const nextLang = currentLang === "es" ? "en" : "es";
  applyLanguage(nextLang);
  try {
    localStorage.setItem(LANG_STORAGE_KEY, nextLang);
  } catch (error) {
    console.warn("No se pudo guardar la preferencia de idioma.", error);
  }
});

async function loadMovies() {
  try {
    const response = await fetch("data/movies.json");
    if (!response.ok) throw new Error("No se pudo cargar movies.json");
    movies = await response.json();
    populateFilters();
    populateRecommenderGenres();
    updateStats();
    renderMovies();
    updateRecommenderUI();
  } catch (error) {
    grid.innerHTML = `<p class="empty-state">${escapeHTML(t("loadError"))}</p>`;
    console.error(error);
  }
}

function populateFilters() {
  const genres = [...new Set(movies.flatMap(movie => movie.genres || []))].sort((a,b)=>a.localeCompare(b,currentLang));
  const directors = [...new Set(movies.map(movie => movie.director))].sort((a,b)=>a.localeCompare(b,currentLang));
  genres.forEach(genre => genreFilter.add(new Option(genre, genre)));
  directors.forEach(director => directorFilter.add(new Option(director, director)));
}

function updateStats() {
  $("#totalMovies").textContent = movies.length;
  $("#totalDirectors").textContent = new Set(movies.map(m => m.director)).size;
}

function getRecommendationCandidates(movieList = movies, mode = recommenderMode, genresSet = selectedGenres) {
  if (mode === "genre" && genresSet.size > 0) {
    return movieList.filter(movie => {
      const movieGenres = movie.genres || [];
      return [...genresSet].every(genre => movieGenres.includes(genre));
    });
  }
  return movieList.slice();
}

function pickRandomMovie(candidates, previousMovieId = lastRecommendedMovie?.id, randomFn = Math.random) {
  if (!candidates.length) return null;
  if (candidates.length === 1) return candidates[0];
  const pool = previousMovieId ? candidates.filter(movie => movie.id !== previousMovieId) : candidates;
  const activePool = pool.length ? pool : candidates;
  return activePool[Math.floor(randomFn() * activePool.length)];
}

function populateRecommenderGenres() {
  if (!recommenderGenres) return;
  const genres = [...new Set(movies.flatMap(movie => movie.genres || []))].sort((a, b) => a.localeCompare(b, currentLang));
  recommenderGenres.innerHTML = genres
    .map(genre => `<button type="button" class="genre-pill${selectedGenres.has(genre) ? " is-selected" : ""}" data-genre="${escapeHTML(genre)}" aria-pressed="${selectedGenres.has(genre)}">${escapeHTML(genre)}</button>`)
    .join("");
}

function setRecommenderMode(mode) {
  recommenderMode = mode === "genre" ? "genre" : "random";
  updateRecommenderUI();
}

function updateRecommenderUI() {
  if (modeRandomBtn) {
    const isRandom = recommenderMode === "random";
    modeRandomBtn.classList.toggle("is-active", isRandom);
    modeRandomBtn.setAttribute("aria-selected", String(isRandom));
  }
  if (modeGenreBtn) {
    const isGenre = recommenderMode === "genre";
    modeGenreBtn.classList.toggle("is-active", isGenre);
    modeGenreBtn.setAttribute("aria-selected", String(isGenre));
  }
  if (recommenderGenres) {
    recommenderGenres.classList.toggle("hidden", recommenderMode !== "genre");
  }
  const candidates = getRecommendationCandidates();
  if (recommendBtn) {
    recommendBtn.disabled = isRouletteSpinning || (movies.length > 0 && candidates.length === 0);
  }
  if (recommenderStatus) {
    if (recommenderMode !== "genre" || movies.length === 0) {
      recommenderStatus.textContent = "";
    } else if (selectedGenres.size === 0) {
      recommenderStatus.textContent = t("recommendSelectHint");
    } else if (candidates.length === 0) {
      recommenderStatus.textContent = t("recommendNoMatch");
    } else {
      recommenderStatus.textContent = `${candidates.length} ${candidates.length === 1 ? t("recommendMatchSingle") : t("recommendMatchPlural")}`;
    }
  }
}

function renderRecommendedMovie(movie, { animate = false } = {}) {
  if (!recommenderResult) return;
  recommenderResult.classList?.remove("is-rouletting");
  if (!movie) {
    recommenderResult.innerHTML = `<div class="recommender-placeholder">${escapeHTML(t("recommendEmptyPick"))}</div>`;
    return;
  }
  const posterUrl = typeof movie.poster === "string" && /^https?:\/\//i.test(movie.poster.trim())
    ? movie.poster.trim()
    : "";
  const initials = movie.title.split(/\s+/).slice(0, 3).map(word => word[0]).join("");
  const rating = movie.imdbRating ? `★ ${Number(movie.imdbRating).toFixed(1)}` : "IMDb —";
  recommenderResult.innerHTML = `
    <div class="recommend-card${animate ? " is-revealed" : ""}">
      <div class="recommend-poster">
        ${posterUrl ? `<img src="${escapeHTML(posterUrl)}" alt="${escapeHTML(`${t("posterPrefix")} ${movie.title}`)}">` : ""}
        <span class="recommend-poster-initials">${posterUrl ? "" : escapeHTML(initials)}</span>
      </div>
      <div class="recommend-info">
        <div class="eyebrow">${escapeHTML(t("recommendPickLabel"))}</div>
        <h3>${escapeHTML(movie.title)}</h3>
        <div class="recommend-meta">${movie.year} · ${escapeHTML(movie.director)} · ${rating}</div>
        <div class="recommend-tags">${(movie.genres || []).map(g => `<span>${escapeHTML(g)}</span>`).join("")}</div>
        <div class="recommend-card-actions">
          <button type="button" class="recommend-btn" id="recommendOpenBtn">${escapeHTML(t("recommendOpenDetails"))}</button>
          <button type="button" class="recommend-secondary-btn" id="recommendRetryBtn">${escapeHTML(t("recommendAnother"))}</button>
        </div>
      </div>
    </div>`;
  const posterImage = recommenderResult.querySelector?.("img");
  if (posterImage) {
    posterImage.addEventListener("error", () => {
      posterImage.remove();
      const initialsEl = recommenderResult.querySelector?.(".recommend-poster-initials");
      if (initialsEl) initialsEl.textContent = initials;
    }, { once: true });
  }
}

function renderRouletteTick(movie) {
  if (!recommenderResult || !movie) return;
  recommenderResult.classList?.add("is-rouletting");
  recommenderResult.innerHTML = `
    <div class="roulette-ticker">
      <div class="eyebrow">${escapeHTML(t("recommendSpinning"))}</div>
      <div class="roulette-ticker-title">${escapeHTML(movie.title)}</div>
      <div class="roulette-ticker-meta">${movie.year} · ${escapeHTML(movie.director)}</div>
    </div>`;
}

function setSpinningState(spinning) {
  isRouletteSpinning = spinning;
  recommendBtn?.classList?.toggle("is-spinning", spinning);
  const retryBtn = recommenderResult?.querySelector?.("#recommendRetryBtn");
  if (retryBtn) retryBtn.disabled = spinning;
  updateRecommenderUI();
}

function recommendMovie() {
  if (isRouletteSpinning) return null;
  const candidates = getRecommendationCandidates();
  const picked = pickRandomMovie(candidates);
  if (!picked) {
    lastRecommendedMovie = null;
    renderRecommendedMovie(null);
    return null;
  }

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion || candidates.length < 2 || typeof setTimeout !== "function") {
    lastRecommendedMovie = picked;
    renderRecommendedMovie(picked, { animate: !prefersReducedMotion });
    return picked;
  }

  setSpinningState(true);
  const delays = [0, 80, 165, 260, 370, 500];
  const finalDelay = 660;
  let lastTickId = null;

  delays.forEach(delay => {
    setTimeout(() => {
      const sample = pickRandomMovie(candidates, lastTickId);
      lastTickId = sample?.id ?? null;
      renderRouletteTick(sample);
    }, delay);
  });

  setTimeout(() => {
    lastRecommendedMovie = picked;
    setSpinningState(false);
    renderRecommendedMovie(picked, { animate: true });
  }, finalDelay);

  return picked;
}

function getFilteredMovies() {
  const term = searchInput.value.trim().toLocaleLowerCase(currentLang);
  const genre = genreFilter.value;
  const director = directorFilter.value;
  const filtered = movies.filter(movie => {
    const searchable = `${movie.title} ${movie.director} ${(movie.cast || []).join(" ")} ${(movie.genres || []).join(" ")}`.toLocaleLowerCase(currentLang);
    return (!term || searchable.includes(term)) &&
      (!genre || (movie.genres || []).includes(genre)) &&
      (!director || movie.director === director);
  });
  const [field, direction] = sortSelect.value.split("-");
  filtered.sort((a,b) => {
    let result;
    if (field === "year") result = a.year - b.year;
    else if (field === "title") result = a.title.localeCompare(b.title,currentLang);
    else if (field === "director") result = a.director.localeCompare(b.director,currentLang) || a.title.localeCompare(b.title,currentLang);
    else result = (a.imdbRating ?? -1) - (b.imdbRating ?? -1);
    return direction === "desc" ? -result : result;
  });
  return filtered;
}

function renderMovies() {
  const filtered = getFilteredMovies();
  $("#resultCount").textContent = `${filtered.length} ${filtered.length === 1 ? t("resultSingle") : t("resultPlural")}`;
  $("#emptyState").classList.toggle("hidden", filtered.length > 0);
  grid.innerHTML = filtered.map(movie => {
    const initials = movie.title.split(/\s+/).slice(0,3).map(w=>w[0]).join("");
    const poster = movie.poster ? `<img src="${escapeHTML(movie.poster)}" alt="${escapeHTML(`${t("posterPrefix")} ${movie.title}`)}" loading="lazy">` : "";
    const rating = movie.imdbRating ? `★ ${Number(movie.imdbRating).toFixed(1)}` : "IMDb —";
    return `<article class="movie-card" tabindex="0" role="button" data-id="${movie.id}" aria-label="${escapeHTML(`${t("cardViewPrefix")} ${movie.title}`)}">
      <div class="poster">${poster}<span class="poster-year">${movie.year}</span><span class="poster-title">${poster ? "" : escapeHTML(initials)}</span></div>
      <div class="movie-info"><h3>${escapeHTML(movie.title)}</h3><div class="movie-meta">${escapeHTML(movie.director)} · ${movie.year}</div><div class="card-bottom"><span class="genre-mini">${escapeHTML((movie.genres || []).slice(0,2).join(" · "))}</span><span class="rating">${rating}</span></div></div>
    </article>`;
  }).join("");
  const chips = [];
  if (genreFilter.value) chips.push(`${t("chipGenre")}: ${genreFilter.value}`);
  if (directorFilter.value) chips.push(`${t("chipDirector")}: ${directorFilter.value}`);
  if (searchInput.value.trim()) chips.push(`${t("chipSearch")}: ${searchInput.value.trim()}`);
  $("#activeFilters").innerHTML = chips.map(chip=>`<span class="filter-chip">${escapeHTML(chip)}</span>`).join("");
}

function openMovie(movie) {
  const votesLocale = currentLang === "en" ? "en-US" : "es-AR";
  const rating = movie.imdbRating
    ? `<strong>${Number(movie.imdbRating).toFixed(1)}<small>/10</small></strong><span>IMDb${movie.imdbVotes ? ` · ${Number(movie.imdbVotes).toLocaleString(votesLocale)} ${t("votesLabel")}` : ""}</span>`
    : `<strong>—</strong><span>${escapeHTML(t("ratingUnavailable"))}</span>`;
  const cast = movie.cast?.length ? movie.cast.join(" · ") : t("castPending");
  const imdbUrl = movie.imdbId ? `https://www.imdb.com/title/${encodeURIComponent(movie.imdbId)}/` : "https://www.imdb.com/";
  const posterUrl = typeof movie.poster === "string" && /^https?:\/\//i.test(movie.poster.trim())
    ? movie.poster.trim()
    : "";
  const posterLabel = posterUrl ? `${t("posterPrefix")} ${movie.title}` : `${t("posterUnavailablePrefix")} ${movie.title}`;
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
        <div class="detail-block"><h4>${escapeHTML(t("mainCastHeading"))}</h4><p>${escapeHTML(cast)}</p></div>
        <a class="imdb-link" href="${imdbUrl}" target="_blank" rel="noopener noreferrer">${escapeHTML(t("viewOnImdb"))}</a>
      </div>
    </div>`;
  const posterImage = $("#dialogContent .dialog-poster img");
  if (posterImage) {
    posterImage.addEventListener("error", () => {
      posterImage.remove();
      posterImage.parentElement.setAttribute("aria-label", `${t("posterUnavailablePrefix")} ${movie.title}`);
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

modeRandomBtn?.addEventListener("click", () => setRecommenderMode("random"));
modeGenreBtn?.addEventListener("click", () => setRecommenderMode("genre"));
recommenderGenres?.addEventListener("click", event => {
  const pill = event.target.closest?.(".genre-pill");
  if (!pill) return;
  const genre = pill.dataset.genre;
  if (selectedGenres.has(genre)) selectedGenres.delete(genre);
  else selectedGenres.add(genre);
  pill.classList.toggle("is-selected", selectedGenres.has(genre));
  pill.setAttribute("aria-pressed", String(selectedGenres.has(genre)));
  updateRecommenderUI();
});
recommendBtn?.addEventListener("click", recommendMovie);
recommenderResult?.addEventListener("click", event => {
  if (event.target.closest?.("#recommendOpenBtn") && lastRecommendedMovie) {
    openMovie(lastRecommendedMovie);
  } else if (event.target.closest?.("#recommendRetryBtn")) {
    recommendMovie();
  }
});

$("#suggestionForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = $("#formFeedback");
  if (CONFIG.formspreeEndpoint.includes("REEMPLAZAR_ID")) {
    feedback.textContent = t("formUnconfigured");
    feedback.classList.add("warning");
    return;
  }
  const button = form.querySelector("button");
  button.disabled = true;
  feedback.textContent = t("formSending");
  try {
    const response = await fetch(CONFIG.formspreeEndpoint, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("No se pudo enviar el formulario.");
    form.reset();
    feedback.textContent = t("formSuccess");
  } catch (error) {
    feedback.textContent = t("formError");
  } finally {
    button.disabled = false;
  }
});

loadMovies();
