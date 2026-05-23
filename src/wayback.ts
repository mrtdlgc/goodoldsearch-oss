import { renderSiteFooter } from "./lib/footer.js";

type ThemeMode = "dark" | "light";
type MatchType = "exact" | "prefix" | "host" | "domain";
type FilterMode = "only" | "exclude";

type WaybackState = {
  target: string;
  matchType: MatchType;
  fromDate: string;
  toDate: string;
  output: string;
  fields: string;
  statusCode: string;
  statusMode: FilterMode;
  mimeType: string;
  mimeMode: FilterMode;
  collapse: string;
  limit: string;
  closest: string;
  resolveRevisits: boolean;
  showDupeCount: boolean;
  rawFilters: string;
  rawParams: string;
};

type BuiltWaybackQuery = {
  display: string;
  cdxUrl: string;
  calendarUrl: string;
  latestUrl: string;
  notes: string[];
  warnings: string[];
};

const THEME_STORAGE_KEY = "good-old-search-theme";
const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

const DEFAULT_STATE: WaybackState = {
  target: "",
  matchType: "exact",
  fromDate: "",
  toDate: "",
  output: "json",
  fields: "timestamp,original,statuscode,mimetype,digest,length",
  statusCode: "",
  statusMode: "only",
  mimeType: "",
  mimeMode: "only",
  collapse: "",
  limit: "",
  closest: "",
  resolveRevisits: false,
  showDupeCount: false,
  rawFilters: "",
  rawParams: "",
};

const MATCH_OPTIONS: Array<[MatchType, string]> = [
  ["exact", "Exact URL"],
  ["prefix", "URL prefix"],
  ["host", "One host"],
  ["domain", "Domain and subdomains"],
];

const OUTPUT_OPTIONS = [
  ["json", "JSON"],
  ["text", "Text"],
  ["cdx", "CDX"],
];

const COLLAPSE_OPTIONS = [
  ["", "No collapse"],
  ["urlkey", "Unique URL key"],
  ["digest", "Unique content digest"],
  ["timestamp:10", "One per day"],
  ["timestamp:8", "One per month"],
  ["timestamp:6", "One per year"],
  ["statuscode", "Status code groups"],
];

const FILTER_MODE_OPTIONS: Array<[FilterMode, string]> = [
  ["only", "Only matches"],
  ["exclude", "Exclude matches"],
];

const WAYBACK_REFERENCE = [
  ["url", "The original URL, host, or domain to search in the CDX index."],
  ["matchType", "Use exact, prefix, host, or domain matching instead of wildcard guessing."],
  ["from / to", "Timestamp bounds. YYYY, YYYYMMDD, and full Wayback timestamps work."],
  ["filter", "Narrow CDX rows by fields such as statuscode, mimetype, digest, or original."],
  ["collapse", "Collapse repeated rows by urlkey, digest, timestamp prefix, or another field."],
  ["fl", "Field list, such as timestamp, original, statuscode, mimetype, digest, and length."],
  ["resolveRevisits", "Ask CDX to resolve revisit records to their original captures."],
  ["showDupeCount", "Include duplicate counts when collapsed results support it."],
];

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

const normalizeSpaces = (value: string): string => value.trim().replace(/\s+/g, " ");

const splitLines = (value: string): string[] =>
  value
    .split(/\r?\n/)
    .map(normalizeSpaces)
    .filter(Boolean);

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const renderOptions = (options: string[][]): string =>
  options
    .map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`)
    .join("");

const renderTypedOptions = <T extends string>(options: Array<[T, string]>): string =>
  options
    .map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`)
    .join("");

const stripWaybackWrapper = (value: string): string =>
  normalizeSpaces(value)
    .replace(/^https?:\/\/web\.archive\.org\/web\/\*?\//i, "")
    .replace(/^https?:\/\/webcache\.googleusercontent\.com\/search\?q=cache:/i, "");

const normalizeTarget = (value: string): string => stripWaybackWrapper(value).replace(/^site:/i, "");

const normalizeTimestamp = (value: string): string => value.replace(/[^0-9]/g, "").slice(0, 14);

const isValidTimestamp = (value: string): boolean => {
  if (!value) return true;
  const normalized = normalizeTimestamp(value);
  return /^(?:\d{4}|\d{6}|\d{8}|\d{10}|\d{12}|\d{14})$/.test(normalized);
};

const normalizeFieldList = (value: string): string =>
  value
    .split(/[\s,]+/)
    .map((field) => field.trim())
    .filter(Boolean)
    .join(",");

const parseRawParams = (value: string): Array<[string, string]> =>
  splitLines(value)
    .map((line) => line.replace(/^[?&]/, ""))
    .map((line) => {
      const index = line.indexOf("=");
      return index > 0 ? [line.slice(0, index), line.slice(index + 1)] : undefined;
    })
    .filter((entry): entry is [string, string] => Boolean(entry));

const buildFilter = (field: string, value: string, mode: FilterMode): string => {
  const normalized = normalizeSpaces(value);
  if (!normalized) return "";
  const prefix = mode === "exclude" ? "!" : "";
  return `${prefix}${field}:${normalized}`;
};

const appendFilters = (url: URL, filters: string[]): void => {
  filters.filter(Boolean).forEach((filter) => url.searchParams.append("filter", filter));
};

const archiveTarget = (target: string): string =>
  /^https?:\/\//i.test(target) ? target : `http://${target}`;

const archivePathUrl = (prefix: string, target: string): string =>
  `https://web.archive.org/web/${prefix}${encodeURI(archiveTarget(target))}`;

const shellQuote = (value: string): string => `'${value.replace(/'/g, "'\\''")}'`;

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app root element.");

applyTheme();

const matchOptions = renderTypedOptions(MATCH_OPTIONS);
const outputOptions = renderOptions(OUTPUT_OPTIONS);
const collapseOptions = renderOptions(COLLAPSE_OPTIONS);
const filterModeOptions = renderTypedOptions(FILTER_MODE_OPTIONS);

root.innerHTML = `
  <div class="page lab-page wayback-page">
    <header class="page-head">
      <div class="topbar">
        <div class="topbar-left">
          <a class="brand" href="./" aria-label="Good Old Search">
            <span class="brand-word brand-word-good">Good</span>
            <span class="brand-word brand-word-old">Old</span>
            <span class="brand-word brand-word-search">Search</span>
          </a>
          <nav class="page-nav" aria-label="Pages">
            <a class="nav-link" href="./">Simple</a>
            <a class="nav-link" href="./advanced.html">Advanced Lab</a>
            <a class="nav-link" href="./shodan.html">Shodan</a>
            <a class="nav-link" href="./crtsh.html">crt.sh</a>
            <a class="nav-link is-active" href="./wayback.html">Wayback</a>
          </nav>
        </div>
        <button class="theme-toggle" id="themeToggle" type="button">
          <span class="theme-toggle-dot" aria-hidden="true"></span>
          <span id="themeToggleText">Theme</span>
        </button>
      </div>
      <div class="masthead lab-masthead">
        <h1>Wayback.</h1>
        <p class="tagline">A Wayback query builder and Wayback search helper for CDX API searches, archived URL discovery, date ranges, status filters, MIME filters, and collapsed capture lists.</p>
      </div>
    </header>

    <main class="lab-shell">
      <form class="lab-builder" id="waybackForm">
        <section class="lab-panel lab-panel-primary" aria-label="Wayback target">
          <div class="row-head">
            <span class="label">Archive target</span>
            <button class="ghost small" id="clearWayback" type="button">Clear</button>
          </div>
          <label class="field wide">
            <span>URL, host, domain, or path</span>
            <textarea id="target" data-wayback-field rows="3" spellcheck="false" placeholder="https://example.com/docs/"></textarea>
          </label>
          <div class="field-grid">
            <label class="field">
              <span>Match type</span>
              <select id="matchType" data-wayback-field>${matchOptions}</select>
            </label>
            <label class="field">
              <span>Output</span>
              <select id="output" data-wayback-field>${outputOptions}</select>
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Wayback time and fields">
          <div class="row-head">
            <span class="label">Time and fields</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>From</span>
              <input id="fromDate" data-wayback-field type="text" placeholder="2020 or 20200101" />
            </label>
            <label class="field">
              <span>To</span>
              <input id="toDate" data-wayback-field type="text" placeholder="2024 or 20241231" />
            </label>
            <label class="field wide">
              <span>Fields</span>
              <input id="fields" data-wayback-field type="text" value="timestamp,original,statuscode,mimetype,digest,length" />
            </label>
            <label class="field">
              <span>Closest timestamp</span>
              <input id="closest" data-wayback-field type="text" placeholder="20230101" />
            </label>
            <label class="field">
              <span>Limit</span>
              <input id="limit" data-wayback-field type="text" placeholder="100" />
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Wayback filters">
          <div class="row-head">
            <span class="label">Filters</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Status code</span>
              <input id="statusCode" data-wayback-field type="text" placeholder="200, 301, 404" />
            </label>
            <label class="field">
              <span>Status mode</span>
              <select id="statusMode" data-wayback-field>${filterModeOptions}</select>
            </label>
            <label class="field">
              <span>MIME type</span>
              <input id="mimeType" data-wayback-field type="text" placeholder="text/html, application/pdf" />
            </label>
            <label class="field">
              <span>MIME mode</span>
              <select id="mimeMode" data-wayback-field>${filterModeOptions}</select>
            </label>
            <label class="field">
              <span>Collapse</span>
              <select id="collapse" data-wayback-field>${collapseOptions}</select>
            </label>
            <label class="toggle">
              <input id="resolveRevisits" data-wayback-field type="checkbox" />
              <span>Resolve revisits</span>
            </label>
            <label class="toggle">
              <input id="showDupeCount" data-wayback-field type="checkbox" />
              <span>Show duplicate counts</span>
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Wayback presets">
          <div class="row-head">
            <span class="label">Presets</span>
          </div>
          <div class="preset-grid">
            <button class="preset-card" type="button" data-preset="html200">
              <strong>Live-looking pages</strong>
              <span>HTML captures with 200 status, collapsed by URL key.</span>
            </button>
            <button class="preset-card" type="button" data-preset="files">
              <strong>Files and PDFs</strong>
              <span>Find archived PDFs and documents under a host or path.</span>
            </button>
            <button class="preset-card" type="button" data-preset="unique">
              <strong>Unique content</strong>
              <span>Collapse captures by digest so repeated snapshots get quiet.</span>
            </button>
            <button class="preset-card" type="button" data-preset="oldweb">
              <strong>Pre-2022 web</strong>
              <span>Look before the forced-AI era and modern SEO sludge.</span>
            </button>
          </div>
        </section>

        <section class="lab-panel" aria-label="Raw Wayback filters">
          <div class="row-head">
            <span class="label">Raw CDX controls</span>
            <span class="count">One per line</span>
          </div>
          <label class="field wide">
            <span>Manual filters</span>
            <textarea id="rawFilters" data-wayback-field rows="4" spellcheck="false" placeholder="!statuscode:404&#10;original:.*\\.pdf$&#10;digest:ABC123"></textarea>
          </label>
          <label class="field wide">
            <span>Manual params</span>
            <textarea id="rawParams" data-wayback-field rows="4" spellcheck="false" placeholder="sort=reverse&#10;fastLatest=true&#10;fl=timestamp,original"></textarea>
          </label>
          <div class="operator-palette" id="waybackPalette">
            <button type="button" data-filter="statuscode:200">200 only</button>
            <button type="button" data-filter="!statuscode:404">no 404</button>
            <button type="button" data-filter="mimetype:text/html">HTML</button>
            <button type="button" data-filter="mimetype:application/pdf">PDF</button>
            <button type="button" data-filter="original:.*\\.pdf$">PDF URL</button>
            <button type="button" data-param="sort=reverse">reverse sort</button>
            <button type="button" data-param="fastLatest=true">fast latest</button>
          </div>
          <p class="hint">Raw filters become repeated CDX filter parameters. Prefix a filter with ! to exclude matches.</p>
        </section>
      </form>

      <aside class="lab-output" aria-label="Generated Wayback query">
        <section class="query-block lab-sticky">
          <div class="row-head">
            <span class="label">Built CDX URL</span>
            <div class="row-actions">
              <button class="ghost small" id="copyCdxUrl" type="button">Copy URL</button>
              <button class="ghost small" id="copyCdxCurl" type="button">Copy curl</button>
            </div>
          </div>
          <pre id="waybackPreview" class="query-preview is-empty">Add a URL, host, or domain to build a CDX query.</pre>
          <div class="engine-tiles dense lab-engines" id="waybackLinks"></div>
          <div class="lab-notes">
            <h2>Wayback quirks</h2>
            <ul id="waybackNotes"></ul>
          </div>
          <p class="status-line" id="statusLine" role="status" aria-live="polite"></p>
        </section>
      </aside>
    </main>

    <section class="lab-panel operator-reference" aria-label="Wayback CDX reference">
      <div class="row-head">
        <span class="label">CDX reference</span>
      </div>
      <div class="operator-table">
        ${WAYBACK_REFERENCE.map(([name, help]) => `<div><code>${escapeHtml(name)}</code><span>${escapeHtml(help)}</span></div>`).join("")}
      </div>
    </section>
    ${renderSiteFooter()}
  </div>
`;

let state: WaybackState = { ...DEFAULT_STATE };

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
};

const themeToggle = byId<HTMLButtonElement>("themeToggle");
const themeToggleText = byId<HTMLSpanElement>("themeToggleText");
const waybackPreview = byId<HTMLPreElement>("waybackPreview");
const waybackLinks = byId<HTMLDivElement>("waybackLinks");
const waybackNotes = byId<HTMLUListElement>("waybackNotes");
const statusLine = byId<HTMLParagraphElement>("statusLine");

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

const collectState = (): void => {
  document
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[data-wayback-field]")
    .forEach((field) => {
      if (field instanceof HTMLInputElement && field.type === "checkbox") {
        state = { ...state, [field.id]: field.checked };
      } else {
        state = { ...state, [field.id]: field.value };
      }
    });
};

const setField = (id: keyof WaybackState, value: string | boolean): void => {
  const field = byId<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(id);
  if (field instanceof HTMLInputElement && field.type === "checkbox") {
    field.checked = Boolean(value);
  } else {
    field.value = String(value);
  }
};

const appendRawFilter = (filter: string): void => {
  const rawFilters = byId<HTMLTextAreaElement>("rawFilters");
  const current = rawFilters.value.trim();
  rawFilters.value = current ? `${current}\n${filter}` : filter;
  collectState();
  render();
  rawFilters.focus();
};

const appendRawParam = (param: string): void => {
  const rawParams = byId<HTMLTextAreaElement>("rawParams");
  const current = rawParams.value.trim();
  rawParams.value = current ? `${current}\n${param}` : param;
  collectState();
  render();
  rawParams.focus();
};

const buildCdxUrl = (state: WaybackState): string => {
  const url = new URL("https://web.archive.org/cdx/search/cdx");
  const target = normalizeTarget(state.target);
  if (target) url.searchParams.set("url", target);
  if (state.matchType !== "exact") url.searchParams.set("matchType", state.matchType);
  if (state.output) url.searchParams.set("output", state.output);

  const fromDate = normalizeTimestamp(state.fromDate);
  const toDate = normalizeTimestamp(state.toDate);
  const closest = normalizeTimestamp(state.closest);
  if (fromDate) url.searchParams.set("from", fromDate);
  if (toDate) url.searchParams.set("to", toDate);
  if (closest) url.searchParams.set("closest", closest);

  const fields = normalizeFieldList(state.fields);
  if (fields) url.searchParams.set("fl", fields);
  if (state.collapse) url.searchParams.set("collapse", state.collapse);
  if (normalizeSpaces(state.limit)) url.searchParams.set("limit", normalizeSpaces(state.limit));
  if (state.resolveRevisits) url.searchParams.set("resolveRevisits", "true");
  if (state.showDupeCount) url.searchParams.set("showDupeCount", "true");

  appendFilters(url, [
    buildFilter("statuscode", state.statusCode, state.statusMode),
    buildFilter("mimetype", state.mimeType, state.mimeMode),
    ...splitLines(state.rawFilters),
  ]);
  parseRawParams(state.rawParams).forEach(([key, value]) => url.searchParams.append(key, value));
  return url.toString();
};

const buildWaybackQuery = (): BuiltWaybackQuery => {
  const target = normalizeTarget(state.target);
  const notes: string[] = [];
  const warnings: string[] = [];

  if (target) {
    notes.push("CDX queries search the Wayback index, not the live web.");
    notes.push(`${state.matchType} match mode controls how broad the URL lookup gets.`);
  }
  if (state.statusCode) notes.push(`Adds a ${state.statusMode === "exclude" ? "negative " : ""}status-code filter.`);
  if (state.mimeType) notes.push(`Adds a ${state.mimeMode === "exclude" ? "negative " : ""}MIME-type filter.`);
  if (state.collapse) notes.push(`Collapses repeated captures by ${state.collapse}.`);
  if (state.resolveRevisits) notes.push("Asks CDX to resolve revisit captures to their original records.");
  if (state.showDupeCount) notes.push("Requests duplicate counts for collapsed rows.");
  if (splitLines(state.rawFilters).length) {
    notes.push(`Appends ${splitLines(state.rawFilters).length} raw CDX filter${splitLines(state.rawFilters).length === 1 ? "" : "s"}.`);
  }
  if (parseRawParams(state.rawParams).length) {
    notes.push(`Appends ${parseRawParams(state.rawParams).length} raw CDX parameter${parseRawParams(state.rawParams).length === 1 ? "" : "s"}.`);
  }
  if (!target) warnings.push("Add a URL, host, or domain before opening Wayback URLs.");
  if (!isValidTimestamp(state.fromDate)) warnings.push("From date is ignored until it looks like YYYY, YYYYMMDD, or a Wayback timestamp.");
  if (!isValidTimestamp(state.toDate)) warnings.push("To date is ignored until it looks like YYYY, YYYYMMDD, or a Wayback timestamp.");
  if (!isValidTimestamp(state.closest)) warnings.push("Closest timestamp is ignored until it looks like YYYY, YYYYMMDD, or a Wayback timestamp.");
  if (target && state.matchType === "domain" && /^https?:\/\//i.test(target)) {
    warnings.push("Domain match works best with a bare domain like example.com, not a full URL path.");
  }

  const cdxUrl = buildCdxUrl(state);
  const calendarUrl = target ? archivePathUrl("*/", target) : "";
  const latestUrl = target ? archivePathUrl("", target) : "";

  return {
    display: target ? cdxUrl : "",
    cdxUrl,
    calendarUrl,
    latestUrl,
    notes,
    warnings,
  };
};

const renderLinks = (built: BuiltWaybackQuery): void => {
  const hasTarget = normalizeTarget(state.target).length > 0;
  const links = [
    {
      label: "CDX API",
      note: "Structured archive rows",
      url: built.cdxUrl,
      enabled: hasTarget,
    },
    {
      label: "Calendar",
      note: "Wayback capture timeline",
      url: built.calendarUrl,
      enabled: hasTarget,
    },
    {
      label: "Latest Snapshot",
      note: "Nearest archived page",
      url: built.latestUrl,
      enabled: hasTarget,
    },
  ];

  waybackLinks.innerHTML = links
    .map(
      (link) => `
        <div class="engine-tile ${link.enabled ? "" : "is-disabled"}">
          ${
            link.enabled
              ? `<a class="engine-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">`
              : `<span class="engine-link" aria-disabled="true">`
          }
            <span class="engine-label">${escapeHtml(link.label)}</span>
            <code class="engine-query">${escapeHtml(link.note)}</code>
          ${link.enabled ? "</a>" : "</span>"}
        </div>
      `
    )
    .join("");
};

const render = (): void => {
  const built = buildWaybackQuery();
  const hasOutput = built.display.length > 0;
  waybackPreview.textContent = hasOutput ? built.display : "Add a URL, host, or domain to build a CDX query.";
  waybackPreview.classList.toggle("is-empty", !hasOutput);
  renderLinks(built);

  const notes = [...built.notes, ...built.warnings.map((warning) => `Warning: ${warning}`)];
  waybackNotes.innerHTML = notes.length
    ? notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")
    : "<li>Start with a URL, host, domain, or path. Use domain match for subdomain-wide archive searches.</li>";

  byId<HTMLButtonElement>("copyCdxUrl").disabled = !hasOutput;
  byId<HTMLButtonElement>("copyCdxCurl").disabled = !hasOutput;
};

const applyPreset = (preset: string): void => {
  const patches: Record<string, Partial<WaybackState>> = {
    html200: {
      statusCode: "200",
      statusMode: "only",
      mimeType: "text/html",
      mimeMode: "only",
      collapse: "urlkey",
      fields: "timestamp,original,statuscode,mimetype,digest,length",
    },
    files: {
      matchType: "prefix",
      statusCode: "200",
      mimeType: "application/pdf",
      collapse: "urlkey",
      fields: "timestamp,original,statuscode,mimetype,length",
    },
    unique: {
      statusCode: "200",
      collapse: "digest",
      fields: "timestamp,original,statuscode,mimetype,digest,length",
      resolveRevisits: true,
      showDupeCount: true,
    },
    oldweb: {
      toDate: "20220101",
      statusCode: "200",
      mimeType: "text/html",
      collapse: "timestamp:8",
      fields: "timestamp,original,statuscode,mimetype",
    },
  };
  const patch = patches[preset] ?? {};
  state = { ...state, ...patch };
  Object.entries(patch).forEach(([key, value]) => setField(key as keyof WaybackState, value));
  render();
};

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

document
  .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[data-wayback-field]")
  .forEach((field) => {
    field.addEventListener("input", () => {
      collectState();
      render();
    });
    field.addEventListener("change", () => {
      collectState();
      render();
    });
  });

document.querySelectorAll<HTMLButtonElement>("[data-preset]").forEach((button) => {
  button.addEventListener("click", () => applyPreset(button.dataset.preset ?? ""));
});

byId<HTMLDivElement>("waybackPalette").addEventListener("click", (event) => {
  const filterButton = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
  const paramButton = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-param]");
  if (filterButton?.dataset.filter) appendRawFilter(filterButton.dataset.filter);
  if (paramButton?.dataset.param) appendRawParam(paramButton.dataset.param);
});

byId<HTMLButtonElement>("clearWayback").addEventListener("click", () => {
  state = { ...DEFAULT_STATE };
  Object.entries(DEFAULT_STATE).forEach(([key, value]) => setField(key as keyof WaybackState, value));
  render();
  byId<HTMLTextAreaElement>("target").focus();
});

byId<HTMLButtonElement>("copyCdxUrl").addEventListener("click", () => {
  void copyText(buildWaybackQuery().display, "Wayback CDX URL copied.");
});

byId<HTMLButtonElement>("copyCdxCurl").addEventListener("click", () => {
  const url = buildWaybackQuery().display;
  void copyText(`curl -L ${shellQuote(url)}`, "curl command copied.");
});

syncThemeToggle();
render();
byId<HTMLTextAreaElement>("target").focus();
