import { buildBookmarklet, buildBookmarkletPlain } from "./lib/bookmarklet.js";
import { buildAllEngines } from "./lib/engines/index.js";
import { buildGenericQuery, isValidDate } from "./lib/queryBuilder.js";
import {
  defaultQuery,
  RECIPE_LABELS,
  type BuiltSearch,
  type EngineId,
  type RecipeId,
  type SearchQuery,
} from "./lib/queryModel.js";
import { applyRecipe, RECIPE_DESCRIPTIONS } from "./lib/recipes.js";
import {
  loadBlocklist,
  resetBlocklist,
  saveBlocklist,
  splitBlocklistEntries,
  splitBlocklistText,
  type BlocklistParts,
} from "./lib/blocklist.js";
import { renderSiteFooter } from "./lib/footer.js";
import { buildShareUrl, decodeQuery, encodeQuery } from "./lib/shareUrl.js";

type ThemeMode = "dark" | "light";

const RECIPES: RecipeId[] = [
  "exact",
  "old-google",
  "technical-error",
  "forums",
  "old-web",
  "docs",
  "exclude-sludge",
];

const RECOMMENDED_BY_RECIPE: Record<RecipeId, EngineId[]> = {
  exact: ["google-verbatim", "google", "marginalia", "mojeek"],
  "old-google": ["google-verbatim", "google", "kagi", "marginalia"],
  "technical-error": [
    "github-issues",
    "stackoverflow",
    "google-verbatim",
    "hn",
    "github-code",
  ],
  forums: ["reddit-google", "hn", "stackoverflow", "google-verbatim"],
  "old-web": ["wayback", "google-verbatim", "marginalia", "google"],
  docs: ["google-scholar", "google", "google-verbatim", "arxiv", "kagi"],
  "exclude-sludge": ["google-verbatim", "marginalia", "mojeek", "google"],
};

const OLD_WEB_PRESETS = ["2022", "2020", "2016", "2010"];
const DOCS_FILETYPES = ["pdf", "doc", "ppt", "xls"];
const THEME_STORAGE_KEY = "good-old-search-theme";
const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

const getStoredTheme = (): ThemeMode | undefined => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "dark" || stored === "light" ? stored : undefined;
  } catch {
    return undefined;
  }
};

let storedTheme = getStoredTheme();

const getEffectiveTheme = (): ThemeMode =>
  storedTheme ?? (systemThemeQuery.matches ? "dark" : "light");

const applyTheme = (): ThemeMode => {
  const theme = getEffectiveTheme();
  document.documentElement.dataset.theme = theme;
  return theme;
};

const splitList = (value: string): string[] =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const joinList = (value: string[]): string => value.join(", ");

const uniqueList = (values: string[]): string[] =>
  Array.from(new Set(values.map((item) => item.trim()).filter(Boolean)));

const withoutItems = (values: string[], itemsToRemove: string[]): string[] => {
  const remove = new Set(itemsToRemove);
  return values.filter((value) => !remove.has(value));
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app root element.");

applyTheme();

root.innerHTML = `
  <div class="page">
    <header class="page-head">
      <div class="topbar">
        <div class="topbar-left">
          <a class="brand" href="./" aria-label="Good Old Search">
            <span class="brand-word brand-word-good">Good</span>
            <span class="brand-word brand-word-old">Old</span>
            <span class="brand-word brand-word-search">Search</span>
          </a>
          <nav class="page-nav" aria-label="Pages">
            <a class="nav-link is-active" href="./">Simple</a>
            <a class="nav-link" href="./advanced.html">Advanced Lab</a>
            <a class="nav-link" href="./shodan.html">Shodan</a>
            <a class="nav-link" href="./crtsh.html">crt.sh</a>
            <a class="nav-link" href="./wayback.html">Wayback</a>
          </nav>
        </div>
        <button class="theme-toggle" id="themeToggle" type="button">
          <span class="theme-toggle-dot" aria-hidden="true"></span>
          <span id="themeToggleText">Theme</span>
        </button>
      </div>
      <div class="masthead">
        <h1>Search like the web still has links.</h1>
        <p class="tagline">Exact phrases, old docs, forum wisdom, and fewer sludge results. Good Old Search is a little search box with opinions.</p>
      </div>
    </header>

    <section class="composer" aria-label="Query input">
      <div class="composer-label-row">
        <label class="composer-label" for="queryText">Search text</label>
        <button class="ghost" id="clearButton" type="button">Clear</button>
      </div>
      <textarea
        id="queryText"
        class="composer-input"
        rows="3"
        aria-label="Search text"
        spellcheck="false"
        placeholder="Paste an exact phrase, error, topic, or URL"
      ></textarea>
      <div class="composer-foot">
        <span class="kbd-hint"><kbd>Cmd</kbd>/<kbd>Ctrl</kbd> + <kbd>Enter</kbd> opens the first recommendation</span>
        <span class="quiet-note">Exact by default, editable when you need it.</span>
      </div>
    </section>

    <section class="recipe-panel" aria-label="Search lane">
      <div class="row-head">
        <span class="label">Search lane</span>
      </div>
      <nav class="recipes" id="recipeTabs" aria-label="Recipes"></nav>
      <p class="recipe-desc" id="recipeHelp"></p>
    </section>

    <div class="contextual" id="contextualControls" hidden></div>

    <section class="query-block" aria-label="Generated query">
      <div class="row-head">
        <span class="label">Generated query</span>
        <div class="row-actions">
          <button class="ghost small" id="copyQuery" type="button">Copy query</button>
          <button class="ghost small" id="copyShareUrl" type="button">Copy share URL</button>
        </div>
      </div>
      <pre id="queryPreview" class="query-preview">Start typing to shape the query.</pre>
    </section>

    <section class="engines" aria-label="Search engines">
      <div class="row-head">
        <span class="label">Open in</span>
        <span class="count" id="engineCount"></span>
      </div>
      <div class="engine-tiles" id="enginesPrimary"></div>
      <details class="more-engines" id="moreEngines">
        <summary>More targets</summary>
        <div class="engine-tiles dense" id="enginesSecondary"></div>
      </details>
    </section>

    <details class="advanced">
      <summary>Refine - advanced operators</summary>
      <div class="advanced-body">
        <label class="toggle">
          <input id="exactPhrase" type="checkbox" />
          <span>Force exact phrase</span>
        </label>

        <div class="field-grid">
          <label class="field">
            <span>Must include</span>
            <input id="mustInclude" type="text" placeholder="typescript, async" />
          </label>
          <label class="field">
            <span>Any of</span>
            <input id="anyOf" type="text" placeholder="hook, hooks" />
          </label>
          <label class="field">
            <span>Exclude terms</span>
            <input id="excludeTerms" type="text" placeholder="tutorial, beginner" />
          </label>
          <label class="field">
            <span>Include sites</span>
            <input id="includeSites" type="text" placeholder="docs.python.org, github.com" />
          </label>
          <label class="field">
            <span>Exclude sites</span>
            <input id="excludeSites" type="text" placeholder="medium.com, quora.com" />
          </label>
          <label class="field">
            <span>Filetype</span>
            <input id="filetype" type="text" placeholder="pdf" />
          </label>
          <label class="field">
            <span>Date from</span>
            <input id="dateFrom" type="text" placeholder="2024-01-01" />
            <small class="field-error" id="dateFromError"></small>
          </label>
          <label class="field">
            <span>Date to</span>
            <input id="dateTo" type="text" placeholder="2022-01-01" />
            <small class="field-error" id="dateToError"></small>
          </label>
          <label class="field">
            <span>Title contains</span>
            <input id="titleContains" type="text" placeholder="guide" />
          </label>
          <label class="field">
            <span>URL contains</span>
            <input id="urlContains" type="text" placeholder="docs" />
          </label>
          <label class="field">
            <span>Subreddit</span>
            <input id="subreddit" type="text" placeholder="selfhosted" />
          </label>
          <label class="field">
            <span>Stack Overflow tags</span>
            <input id="stackOverflowTags" type="text" placeholder="typescript, react" />
          </label>
          <label class="field">
            <span>arXiv field</span>
            <select id="arxivField">
              <option value="all">All</option>
              <option value="ti">Title</option>
              <option value="abs">Abstract</option>
              <option value="au">Author</option>
            </select>
          </label>
        </div>
      </div>
    </details>

    <details class="advanced" id="blocklistSection" hidden>
      <summary>Sludge blocklist</summary>
      <div class="advanced-body">
        <p class="hint">Domains, URLs, paths, and phrases. One entry per line. Saved locally in this browser.</p>
        <textarea id="blocklistText" rows="6" spellcheck="false" class="blocklist-input"></textarea>
        <div class="row-actions">
          <button class="ghost" id="saveBlocklist" type="button">Apply</button>
          <button class="ghost" id="resetBlocklist" type="button">Reset defaults</button>
          <button class="ghost" id="loadBlocklist" type="button">Reload saved</button>
        </div>
      </div>
    </details>

    <details class="advanced">
      <summary>Bookmarklet</summary>
      <div class="advanced-body">
        <p class="hint">Drag <a id="bookmarkletLink" class="bookmark-drag" draggable="true">Search this</a> to your bookmarks bar. If your browser blocks drag, copy the code and paste it into a new bookmark's URL field.</p>
        <div class="row-actions">
          <button class="ghost" id="copyBookmarklet" type="button">Copy bookmarklet code</button>
        </div>
      </div>
    </details>

    <details class="advanced">
      <summary>Caveats</summary>
      <div class="advanced-body">
        <ul class="caveat-list">
          <li>Google can match quoted terms in hidden page text, URLs, or stale indexed content.</li>
          <li>DuckDuckGo may show related results when exact matches are sparse.</li>
          <li>Bing may ignore punctuation or limit how many terms affect results.</li>
          <li>Kagi may require login.</li>
          <li>Vertical searches drop web-only operators their engine does not support.</li>
        </ul>
      </div>
    </details>

    <p class="status-line" id="statusLine" role="status" aria-live="polite"></p>
    ${renderSiteFooter()}
  </div>
`;

let state: SearchQuery = window.location.search
  ? decodeQuery(window.location.search.slice(1))
  : defaultQuery();
let urlSyncTimer: number | undefined;
let blocklistTextValue = loadBlocklist().join("\n");
let activeBlocklistParts: BlocklistParts = { sites: [], terms: [] };

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
};

const queryText = byId<HTMLTextAreaElement>("queryText");
const themeToggle = byId<HTMLButtonElement>("themeToggle");
const themeToggleText = byId<HTMLSpanElement>("themeToggleText");
const recipeTabs = byId<HTMLDivElement>("recipeTabs");
const recipeHelp = byId<HTMLParagraphElement>("recipeHelp");
const contextualControls = byId<HTMLDivElement>("contextualControls");
const exactPhrase = byId<HTMLInputElement>("exactPhrase");
const mustInclude = byId<HTMLInputElement>("mustInclude");
const anyOf = byId<HTMLInputElement>("anyOf");
const excludeTerms = byId<HTMLInputElement>("excludeTerms");
const includeSites = byId<HTMLInputElement>("includeSites");
const excludeSites = byId<HTMLInputElement>("excludeSites");
const filetype = byId<HTMLInputElement>("filetype");
const dateFrom = byId<HTMLInputElement>("dateFrom");
const dateTo = byId<HTMLInputElement>("dateTo");
const titleContains = byId<HTMLInputElement>("titleContains");
const urlContains = byId<HTMLInputElement>("urlContains");
const subreddit = byId<HTMLInputElement>("subreddit");
const stackOverflowTags = byId<HTMLInputElement>("stackOverflowTags");
const arxivField = byId<HTMLSelectElement>("arxivField");
const dateFromError = byId<HTMLElement>("dateFromError");
const dateToError = byId<HTMLElement>("dateToError");
const blocklistSection = byId<HTMLDetailsElement>("blocklistSection");
const blocklistText = byId<HTMLTextAreaElement>("blocklistText");
const queryPreview = byId<HTMLPreElement>("queryPreview");
const copyQuery = byId<HTMLButtonElement>("copyQuery");
const copyShareUrl = byId<HTMLButtonElement>("copyShareUrl");
const statusLine = byId<HTMLParagraphElement>("statusLine");
const enginesPrimary = byId<HTMLDivElement>("enginesPrimary");
const enginesSecondary = byId<HTMLDivElement>("enginesSecondary");
const engineCount = byId<HTMLSpanElement>("engineCount");
const bookmarkletLink = byId<HTMLAnchorElement>("bookmarkletLink");
const copyBookmarklet = byId<HTMLButtonElement>("copyBookmarklet");

const syncThemeToggle = (): void => {
  const theme = applyTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";
  themeToggleText.textContent = nextTheme === "dark" ? "Dark mode" : "Light mode";
  themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
  themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  themeToggle.title = storedTheme
    ? `Currently ${theme}. Click for ${nextTheme}.`
    : `Using your system ${theme}. Click for ${nextTheme}.`;
};

const setInputValue = (
  input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string
): void => {
  if (document.activeElement !== input && input.value !== value) {
    input.value = value;
  }
};

const showStatus = (message: string): void => {
  statusLine.textContent = message;
  window.setTimeout(() => {
    if (statusLine.textContent === message) statusLine.textContent = "";
  }, 2200);
};

const copyText = async (value: string, message: string): Promise<void> => {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
  showStatus(message);
};

const scheduleUrlSync = (): void => {
  window.clearTimeout(urlSyncTimer);
  urlSyncTimer = window.setTimeout(() => {
    const encoded = encodeQuery(state);
    const nextUrl = encoded
      ? `${window.location.pathname}?${encoded}`
      : window.location.pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, 250);
};

const patchState = (patch: Partial<SearchQuery>): void => {
  state = { ...state, ...patch };
  sync();
  scheduleUrlSync();
};

const applyBlocklistEntries = (entries: string[]): void => {
  const parts = splitBlocklistEntries(entries);
  const nextSites = uniqueList([
    ...withoutItems(state.excludeSites, activeBlocklistParts.sites),
    ...parts.sites,
  ]);
  const nextTerms = uniqueList([
    ...withoutItems(state.excludeTerms, activeBlocklistParts.terms),
    ...parts.terms,
  ]);
  activeBlocklistParts = parts;
  patchState({ excludeSites: nextSites, excludeTerms: nextTerms });
};

const selectRecipe = (recipe: RecipeId): void => {
  // Strip whatever the sludge recipe last injected so it does not leak into
  // the next recipe's exclude lists.
  const cleared: SearchQuery = {
    ...state,
    excludeSites: withoutItems(state.excludeSites, activeBlocklistParts.sites),
    excludeTerms: withoutItems(state.excludeTerms, activeBlocklistParts.terms),
  };
  activeBlocklistParts = { sites: [], terms: [] };

  if (recipe === "exclude-sludge") {
    const blocklistEntries = loadBlocklist();
    const blocklistParts = splitBlocklistEntries(blocklistEntries);
    state = applyRecipe(cleared, recipe, {
      sludgeBlocklist: blocklistParts.sites,
      sludgeExcludeTerms: blocklistParts.terms,
    });
    activeBlocklistParts = blocklistParts;
    blocklistTextValue = blocklistEntries.join("\n");
    blocklistSection.open = true;
  } else {
    state = applyRecipe(cleared, recipe);
  }
  sync();
  scheduleUrlSync();
};

const getRecommendedEngines = (engines: BuiltSearch[]): BuiltSearch[] => {
  const lookup = new Map(engines.map((engine) => [engine.engine, engine]));
  return RECOMMENDED_BY_RECIPE[state.recipe]
    .map((engineId) => lookup.get(engineId))
    .filter((engine): engine is BuiltSearch => Boolean(engine));
};

const renderRecipeTabs = (): void => {
  recipeTabs.innerHTML = RECIPES.map((recipe) => {
    const active = recipe === state.recipe;
    return `
      <button
        class="recipe-chip recipe-${recipe} ${active ? "is-active" : ""}"
        type="button"
        data-recipe="${recipe}"
        aria-pressed="${active ? "true" : "false"}"
      >${escapeHtml(RECIPE_LABELS[recipe])}</button>
    `;
  }).join("");
};

const renderContextual = (): void => {
  if (state.recipe === "old-web") {
    contextualControls.hidden = false;
    contextualControls.innerHTML = `
      <span class="contextual-label">Before</span>
      <div class="chip-row" data-context="old-web">
        ${OLD_WEB_PRESETS.map((year) => {
          const value = `${year}-01-01`;
          const active = state.dateTo === value;
          return `<button class="mini-chip ${active ? "is-active" : ""}" type="button" data-before="${value}">${year}</button>`;
        }).join("")}
      </div>
    `;
  } else if (state.recipe === "docs") {
    contextualControls.hidden = false;
    contextualControls.innerHTML = `
      <span class="contextual-label">Filetype</span>
      <div class="chip-row" data-context="docs">
        ${DOCS_FILETYPES.map((ft) => {
          const active = state.filetype === ft;
          return `<button class="mini-chip ${active ? "is-active" : ""}" type="button" data-filetype="${ft}">${ft}</button>`;
        }).join("")}
      </div>
    `;
  } else if (state.recipe === "exclude-sludge") {
    contextualControls.hidden = false;
    contextualControls.innerHTML = `
      <span class="contextual-label">Blocking</span>
      <span class="contextual-summary">${state.excludeSites.length} sites / ${state.excludeTerms.length} terms</span>
      <button class="mini-chip" type="button" id="openBlocklist">Edit blocklist</button>
    `;
    const openBlocklist = document.getElementById("openBlocklist");
    openBlocklist?.addEventListener("click", () => {
      blocklistSection.open = true;
      blocklistSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  } else {
    contextualControls.hidden = true;
    contextualControls.innerHTML = "";
  }
};

const renderTile = (engine: BuiltSearch, hasQuery: boolean, recommended: boolean): string => {
  const disabled = !hasQuery;
  const href = hasQuery ? `href="${escapeHtml(engine.url)}"` : "";
  const warning = escapeHtml(engine.warnings[0] ?? "");
  const label = escapeHtml(engine.label);
  const linkOpen = hasQuery
    ? `<a class="engine-link" ${href} target="_blank" rel="noopener noreferrer" data-engine="${engine.engine}" title="${warning}">`
    : `<span class="engine-link" data-engine="${engine.engine}" title="${warning}" aria-disabled="true">`;
  const linkClose = hasQuery ? "</a>" : "</span>";
  return `
    <div class="engine-tile ${recommended ? "is-recommended" : ""} ${disabled ? "is-disabled" : ""}">
      ${linkOpen}
        <span class="engine-label">
          ${recommended ? '<span class="recommend-mark" aria-hidden="true">Pick</span>' : ""}
          ${label}
        </span>
        <code class="engine-query">${escapeHtml(engine.query || "-")}</code>
      ${linkClose}
      <button class="copy-pill" type="button" data-copy-engine="${engine.engine}" aria-label="Copy ${escapeHtml(engine.label)} URL" ${disabled ? "disabled" : ""}>copy URL</button>
    </div>
  `;
};

const renderEngines = (engines: BuiltSearch[]): void => {
  const recommendedIds = RECOMMENDED_BY_RECIPE[state.recipe];
  const recommendedSet = new Set(recommendedIds);
  const byEngine = new Map(engines.map((engine) => [engine.engine, engine]));
  const hasQuery = buildGenericQuery(state).trim().length > 0;

  const primary = recommendedIds
    .map((id) => byEngine.get(id))
    .filter((engine): engine is BuiltSearch => Boolean(engine));

  const secondary = engines.filter((engine) => !recommendedSet.has(engine.engine));

  engineCount.textContent = `${engines.length} targets`;
  enginesPrimary.innerHTML = primary.map((e) => renderTile(e, hasQuery, true)).join("");
  enginesSecondary.innerHTML = secondary.map((e) => renderTile(e, hasQuery, false)).join("");
};

const sync = (): void => {
  const builtQuery = buildGenericQuery(state);
  const engines = buildAllEngines(state);
  const hasQuery = builtQuery.trim().length > 0;

  setInputValue(queryText, state.text);
  setInputValue(mustInclude, joinList(state.mustInclude));
  setInputValue(anyOf, joinList(state.anyOf));
  setInputValue(excludeTerms, joinList(state.excludeTerms));
  setInputValue(includeSites, joinList(state.includeSites));
  setInputValue(excludeSites, joinList(state.excludeSites));
  setInputValue(filetype, state.filetype ?? "");
  setInputValue(dateFrom, state.dateFrom ?? "");
  setInputValue(dateTo, state.dateTo ?? "");
  setInputValue(titleContains, state.titleContains ?? "");
  setInputValue(urlContains, state.urlContains ?? "");
  setInputValue(subreddit, state.subreddit ?? "");
  setInputValue(stackOverflowTags, joinList(state.stackOverflowTags));
  setInputValue(arxivField, state.arxivField ?? "all");
  exactPhrase.checked = state.exactPhrase;

  recipeHelp.textContent = RECIPE_DESCRIPTIONS[state.recipe];
  renderRecipeTabs();
  renderContextual();

  // Show blocklist section only when sludge is active (but keep DOM in tree
  // so its toggle state survives recipe switches).
  blocklistSection.hidden = state.recipe !== "exclude-sludge";
  if (!blocklistSection.hidden) {
    setInputValue(blocklistText, blocklistTextValue);
  }

  const fromInvalid = Boolean(state.dateFrom && !isValidDate(state.dateFrom));
  const toInvalid = Boolean(state.dateTo && !isValidDate(state.dateTo));
  dateFrom.toggleAttribute("aria-invalid", fromInvalid);
  dateTo.toggleAttribute("aria-invalid", toInvalid);
  dateFromError.textContent = fromInvalid ? "Use YYYY-MM-DD." : "";
  dateToError.textContent = toInvalid ? "Use YYYY-MM-DD." : "";

  queryPreview.textContent = hasQuery
    ? builtQuery
    : "Start typing to shape the query.";
  queryPreview.classList.toggle("is-empty", !hasQuery);
  copyQuery.disabled = !hasQuery;
  copyShareUrl.disabled = !hasQuery && !state.text;

  renderEngines(engines);
};

// --- Event wiring ---

themeToggle.addEventListener("click", () => {
  const nextTheme = getEffectiveTheme() === "dark" ? "light" : "dark";
  storedTheme = nextTheme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    // Theme still changes for this page view if storage is unavailable.
  }
  syncThemeToggle();
});

const handleSystemThemeChange = (): void => {
  if (!storedTheme) syncThemeToggle();
};

if ("addEventListener" in systemThemeQuery) {
  systemThemeQuery.addEventListener("change", handleSystemThemeChange);
} else {
  (systemThemeQuery as MediaQueryList & {
    addListener: (listener: () => void) => void;
  }).addListener(handleSystemThemeChange);
}

recipeTabs.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-recipe]");
  if (button?.dataset.recipe) selectRecipe(button.dataset.recipe as RecipeId);
});

contextualControls.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const before = target.closest<HTMLButtonElement>("[data-before]");
  if (before?.dataset.before) {
    patchState({ dateTo: before.dataset.before });
    return;
  }
  const ft = target.closest<HTMLButtonElement>("[data-filetype]");
  if (ft?.dataset.filetype) {
    patchState({ filetype: ft.dataset.filetype });
  }
});

const handleEngineTileEvent = (event: Event): void => {
  const target = event.target as HTMLElement;
  const copyBtn = target.closest<HTMLButtonElement>("[data-copy-engine]");
  if (copyBtn?.dataset.copyEngine) {
    event.preventDefault();
    event.stopPropagation();
    const engine = buildAllEngines(state).find((e) => e.engine === copyBtn.dataset.copyEngine);
    if (engine) void copyText(engine.url, `${engine.label} URL copied.`);
  }
};

enginesPrimary.addEventListener("click", handleEngineTileEvent);
enginesSecondary.addEventListener("click", handleEngineTileEvent);

queryText.addEventListener("input", () => patchState({ text: queryText.value }));
queryText.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
    event.preventDefault();
    const engines = buildAllEngines(state);
    const recommended = getRecommendedEngines(engines)[0];
    if (recommended && buildGenericQuery(state).trim()) {
      window.open(recommended.url, "_blank", "noopener");
    }
  }
});

exactPhrase.addEventListener("change", () =>
  patchState({ exactPhrase: exactPhrase.checked })
);
mustInclude.addEventListener("input", () =>
  patchState({ mustInclude: splitList(mustInclude.value) })
);
anyOf.addEventListener("input", () => patchState({ anyOf: splitList(anyOf.value) }));
excludeTerms.addEventListener("input", () =>
  patchState({ excludeTerms: splitList(excludeTerms.value) })
);
includeSites.addEventListener("input", () =>
  patchState({ includeSites: splitList(includeSites.value) })
);
excludeSites.addEventListener("input", () =>
  patchState({ excludeSites: splitList(excludeSites.value) })
);
filetype.addEventListener("input", () =>
  patchState({ filetype: filetype.value.trim() || undefined })
);
dateFrom.addEventListener("input", () =>
  patchState({ dateFrom: dateFrom.value.trim() || undefined })
);
dateTo.addEventListener("input", () =>
  patchState({ dateTo: dateTo.value.trim() || undefined })
);
titleContains.addEventListener("input", () =>
  patchState({ titleContains: titleContains.value.trim() || undefined })
);
urlContains.addEventListener("input", () =>
  patchState({ urlContains: urlContains.value.trim() || undefined })
);
subreddit.addEventListener("input", () =>
  patchState({ subreddit: subreddit.value.trim() || undefined })
);
stackOverflowTags.addEventListener("input", () =>
  patchState({ stackOverflowTags: splitList(stackOverflowTags.value) })
);
arxivField.addEventListener("change", () =>
  patchState({ arxivField: arxivField.value as SearchQuery["arxivField"] })
);

byId<HTMLButtonElement>("clearButton").addEventListener("click", () => {
  state = defaultQuery();
  blocklistTextValue = loadBlocklist().join("\n");
  activeBlocklistParts = { sites: [], terms: [] };
  sync();
  scheduleUrlSync();
  queryText.focus();
});

byId<HTMLButtonElement>("saveBlocklist").addEventListener("click", () => {
  const cleaned = saveBlocklist(splitBlocklistText(blocklistText.value));
  blocklistTextValue = cleaned.join("\n");
  applyBlocklistEntries(cleaned);
  showStatus("Blocklist applied.");
});

byId<HTMLButtonElement>("resetBlocklist").addEventListener("click", () => {
  const defaults = resetBlocklist();
  blocklistTextValue = defaults.join("\n");
  applyBlocklistEntries(defaults);
  showStatus("Blocklist reset.");
});

byId<HTMLButtonElement>("loadBlocklist").addEventListener("click", () => {
  const saved = loadBlocklist();
  blocklistTextValue = saved.join("\n");
  applyBlocklistEntries(saved);
  showStatus("Saved blocklist loaded.");
});

copyQuery.addEventListener("click", () => {
  void copyText(buildGenericQuery(state), "Query copied.");
});

copyShareUrl.addEventListener("click", () => {
  void copyText(buildShareUrl(state, window.location), "Share URL copied.");
});

const origin = `${window.location.origin}${window.location.pathname}`;
bookmarkletLink.href = buildBookmarklet(origin);
bookmarkletLink.addEventListener("click", (event) => {
  event.preventDefault();
  showStatus("Drag this link to your bookmarks bar.");
});

copyBookmarklet.addEventListener("click", () => {
  void copyText(buildBookmarkletPlain(origin), "Bookmarklet code copied.");
});

syncThemeToggle();
sync();
queryText.focus();
