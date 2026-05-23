import { renderSiteFooter } from "./lib/footer.js";

type ThemeMode = "dark" | "light";

type CrtState = {
  query: string;
  wildcard: boolean;
  hideExpired: boolean;
  deduplicate: boolean;
  outputJson: boolean;
  certificateId: string;
  rawParams: string;
};

type BuiltCrtQuery = {
  display: string;
  searchUrl: string;
  jsonUrl: string;
  idUrl: string;
  notes: string[];
  warnings: string[];
};

const THEME_STORAGE_KEY = "good-old-search-theme";
const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

const DEFAULT_STATE: CrtState = {
  query: "",
  wildcard: true,
  hideExpired: true,
  deduplicate: true,
  outputJson: false,
  certificateId: "",
  rawParams: "",
};

const CRT_REFERENCE = [
  ["q", "Main crt.sh search value. Use a domain, identity text, organization, issuer, or fingerprint."],
  ["%.example.com", "Wildcard-style domain query for subdomains in certificate transparency logs."],
  ["exclude=expired", "Hide expired certificates from the search result."],
  ["deduplicate=Y", "Collapse duplicate certificate rows when crt.sh supports it for the query."],
  ["output=json", "Return machine-readable JSON for the same crt.sh search."],
  ["id", "Open one certificate record by crt.sh certificate ID."],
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

const stripSchemeAndPath = (value: string): string => {
  const normalized = normalizeSpaces(value);
  if (!normalized) return "";
  try {
    if (/^https?:\/\//i.test(normalized)) {
      return new URL(normalized).hostname.replace(/^www\./i, "");
    }
  } catch {
    return normalized;
  }
  return normalized
    .replace(/^site:/i, "")
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/.*$/, "");
};

const looksLikeDomain = (value: string): boolean =>
  /^(?:%\.)?(?:[a-z0-9-]+\.)+[a-z0-9-]{2,}$/i.test(value.replace(/^\*\./, ""));

const normalizeCrtQuery = (value: string, wildcard: boolean): string => {
  const stripped = stripSchemeAndPath(value).replace(/^\*\./, "%.");
  if (!stripped) return "";
  if (!wildcard || stripped.startsWith("%.") || stripped.includes(" ") || !looksLikeDomain(stripped)) {
    return stripped;
  }
  return `%.${stripped.replace(/^%?\./, "")}`;
};

const parseRawParams = (value: string): Array<[string, string]> =>
  splitLines(value)
    .map((line) => line.replace(/^[?&]/, ""))
    .map((line) => {
      const index = line.indexOf("=");
      return index > 0 ? [line.slice(0, index), line.slice(index + 1)] : undefined;
    })
    .filter((entry): entry is [string, string] => Boolean(entry));

const appendParams = (url: URL, params: Array<[string, string]>): void => {
  params.forEach(([key, value]) => {
    if (key) url.searchParams.append(key, value);
  });
};

const buildCrtUrl = (state: CrtState, forceJson = false): string => {
  const url = new URL("https://crt.sh/");
  const q = normalizeCrtQuery(state.query, state.wildcard);
  if (q) url.searchParams.set("q", q);
  if (state.hideExpired) url.searchParams.set("exclude", "expired");
  if (state.deduplicate) url.searchParams.set("deduplicate", "Y");
  if (state.outputJson || forceJson) url.searchParams.set("output", "json");
  appendParams(url, parseRawParams(state.rawParams));
  return url.toString();
};

const buildIdUrl = (certificateId: string): string => {
  const url = new URL("https://crt.sh/");
  const id = normalizeSpaces(certificateId).replace(/^id=/i, "");
  if (id) url.searchParams.set("id", id);
  return url.toString();
};

const shellQuote = (value: string): string => `'${value.replace(/'/g, "'\\''")}'`;

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app root element.");

applyTheme();

root.innerHTML = `
  <div class="page lab-page crtsh-page">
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
            <a class="nav-link is-active" href="./crtsh.html">crt.sh</a>
            <a class="nav-link" href="./wayback.html">Wayback</a>
          </nav>
        </div>
        <button class="theme-toggle" id="themeToggle" type="button">
          <span class="theme-toggle-dot" aria-hidden="true"></span>
          <span id="themeToggleText">Theme</span>
        </button>
      </div>
      <div class="masthead lab-masthead">
        <h1>crt.sh.</h1>
        <p class="tagline">A crt.sh query builder and crt.sh search helper for certificate transparency lookups, wildcard subdomains, expired cert cleanup, JSON exports, and owned-domain review.</p>
      </div>
    </header>

    <main class="lab-shell">
      <form class="lab-builder" id="crtForm">
        <section class="lab-panel lab-panel-primary" aria-label="crt.sh query">
          <div class="row-head">
            <span class="label">Certificate search</span>
            <button class="ghost small" id="clearCrt" type="button">Clear</button>
          </div>
          <label class="field wide">
            <span>Domain, identity, org, issuer, or fingerprint</span>
            <textarea id="query" data-crt-field rows="3" spellcheck="false" placeholder="example.com"></textarea>
          </label>
          <div class="field-grid">
            <label class="toggle">
              <input id="wildcard" data-crt-field type="checkbox" checked />
              <span>Use wildcard subdomain query when the value looks like a domain</span>
            </label>
            <label class="toggle">
              <input id="hideExpired" data-crt-field type="checkbox" checked />
              <span>Hide expired certificates</span>
            </label>
            <label class="toggle">
              <input id="deduplicate" data-crt-field type="checkbox" checked />
              <span>Deduplicate result rows</span>
            </label>
            <label class="toggle">
              <input id="outputJson" data-crt-field type="checkbox" />
              <span>Make the main URL JSON</span>
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Certificate ID lookup">
          <div class="row-head">
            <span class="label">Certificate record</span>
          </div>
          <label class="field">
            <span>crt.sh certificate ID</span>
            <input id="certificateId" data-crt-field type="text" placeholder="1234567890" />
          </label>
          <p class="hint">Use this when you already have a crt.sh result ID and want a direct certificate-record URL.</p>
        </section>

        <section class="lab-panel" aria-label="crt.sh presets">
          <div class="row-head">
            <span class="label">Presets</span>
          </div>
          <div class="preset-grid">
            <button class="preset-card" type="button" data-preset="subdomains">
              <strong>Subdomain inventory</strong>
              <span>Wildcard domain search, expired certs hidden, duplicate rows collapsed.</span>
            </button>
            <button class="preset-card" type="button" data-preset="history">
              <strong>Certificate history</strong>
              <span>Keep expired certificates visible so old names and issuers still appear.</span>
            </button>
            <button class="preset-card" type="button" data-preset="json">
              <strong>JSON export</strong>
              <span>Build a machine-readable crt.sh URL for scripts and spreadsheets.</span>
            </button>
            <button class="preset-card" type="button" data-preset="exact">
              <strong>Exact-ish lookup</strong>
              <span>Turn off wildcard mode for fingerprints, organizations, and one-name checks.</span>
            </button>
          </div>
        </section>

        <section class="lab-panel" aria-label="Raw crt.sh parameters">
          <div class="row-head">
            <span class="label">Raw URL params</span>
            <span class="count">One per line</span>
          </div>
          <label class="field wide">
            <span>Manual parameters</span>
            <textarea id="rawParams" data-crt-field rows="4" spellcheck="false" placeholder="exclude=expired&#10;deduplicate=Y&#10;output=json"></textarea>
          </label>
          <div class="operator-palette" id="crtParamPalette">
            <button type="button" data-param="exclude=expired">exclude expired</button>
            <button type="button" data-param="deduplicate=Y">dedupe</button>
            <button type="button" data-param="output=json">JSON</button>
          </div>
          <p class="hint">Raw parameters are appended after the builder controls. If crt.sh changes a parameter, this gives you an escape hatch.</p>
        </section>
      </form>

      <aside class="lab-output" aria-label="Generated crt.sh query">
        <section class="query-block lab-sticky">
          <div class="row-head">
            <span class="label">Built crt.sh URL</span>
            <div class="row-actions">
              <button class="ghost small" id="copyCrtUrl" type="button">Copy URL</button>
              <button class="ghost small" id="copyCrtCurl" type="button">Copy curl</button>
            </div>
          </div>
          <pre id="crtPreview" class="query-preview is-empty">Add a domain, identity, fingerprint, or crt.sh ID.</pre>
          <div class="engine-tiles dense lab-engines" id="crtLinks"></div>
          <div class="lab-notes">
            <h2>crt.sh quirks</h2>
            <ul id="crtNotes"></ul>
          </div>
          <p class="status-line" id="statusLine" role="status" aria-live="polite"></p>
        </section>
      </aside>
    </main>

    <section class="lab-panel operator-reference" aria-label="crt.sh reference">
      <div class="row-head">
        <span class="label">Reference</span>
      </div>
      <div class="operator-table">
        ${CRT_REFERENCE.map(([name, help]) => `<div><code>${escapeHtml(name)}</code><span>${escapeHtml(help)}</span></div>`).join("")}
      </div>
    </section>
    ${renderSiteFooter()}
  </div>
`;

let state: CrtState = { ...DEFAULT_STATE };

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
};

const themeToggle = byId<HTMLButtonElement>("themeToggle");
const themeToggleText = byId<HTMLSpanElement>("themeToggleText");
const crtPreview = byId<HTMLPreElement>("crtPreview");
const crtLinks = byId<HTMLDivElement>("crtLinks");
const crtNotes = byId<HTMLUListElement>("crtNotes");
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
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-crt-field]")
    .forEach((field) => {
      if (field instanceof HTMLInputElement && field.type === "checkbox") {
        state = { ...state, [field.id]: field.checked };
      } else {
        state = { ...state, [field.id]: field.value };
      }
    });
};

const setField = (id: keyof CrtState, value: string | boolean): void => {
  const field = byId<HTMLInputElement | HTMLTextAreaElement>(id);
  if (field instanceof HTMLInputElement && field.type === "checkbox") {
    field.checked = Boolean(value);
  } else {
    field.value = String(value);
  }
};

const appendRawParam = (param: string): void => {
  const rawParams = byId<HTMLTextAreaElement>("rawParams");
  const current = rawParams.value.trim();
  rawParams.value = current ? `${current}\n${param}` : param;
  collectState();
  render();
  rawParams.focus();
};

const buildCrtQuery = (): BuiltCrtQuery => {
  const q = normalizeCrtQuery(state.query, state.wildcard);
  const id = normalizeSpaces(state.certificateId).replace(/^id=/i, "");
  const notes: string[] = [];
  const warnings: string[] = [];

  if (q) {
    notes.push("crt.sh searches public Certificate Transparency data; it is passive discovery, not a live scan.");
  }
  if (q.startsWith("%.")) {
    notes.push("Wildcard mode uses %.example.com style matching for subdomain inventory.");
  }
  if (state.hideExpired) notes.push("Expired certificates are hidden from the main search URL.");
  if (state.deduplicate) notes.push("Duplicate result rows are collapsed where crt.sh supports dedupe for the query.");
  if (state.outputJson) notes.push("The main generated URL returns JSON instead of the normal HTML results page.");
  if (parseRawParams(state.rawParams).length) {
    notes.push(`Appends ${parseRawParams(state.rawParams).length} raw crt.sh URL parameter${parseRawParams(state.rawParams).length === 1 ? "" : "s"}.`);
  }
  if (!q && !id) warnings.push("Add a search value or certificate ID before opening crt.sh.");
  if (q === "%." || q === "%") warnings.push("That wildcard is too broad to be useful.");
  if (q && !q.includes(".") && !/^[A-F0-9:]{16,}$/i.test(q)) {
    warnings.push("Non-domain searches can work, but crt.sh results are usually cleaner with a domain, identity, or fingerprint.");
  }

  const searchUrl = buildCrtUrl(state);
  const jsonUrl = buildCrtUrl(state, true);
  const idUrl = id ? buildIdUrl(id) : "";
  const display = q ? searchUrl : idUrl;

  return { display, searchUrl, jsonUrl, idUrl, notes, warnings };
};

const renderLinks = (built: BuiltCrtQuery): void => {
  const hasSearch = normalizeCrtQuery(state.query, state.wildcard).length > 0;
  const links = [
    {
      label: "crt.sh Search",
      note: "HTML results",
      url: built.searchUrl,
      enabled: hasSearch,
    },
    {
      label: "JSON Export",
      note: "Adds output=json",
      url: built.jsonUrl,
      enabled: hasSearch,
    },
    {
      label: "Certificate ID",
      note: "Direct cert record",
      url: built.idUrl,
      enabled: built.idUrl.length > 0,
    },
  ];

  crtLinks.innerHTML = links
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
  const built = buildCrtQuery();
  const hasOutput = built.display.length > 0;
  crtPreview.textContent = hasOutput ? built.display : "Add a domain, identity, fingerprint, or crt.sh ID.";
  crtPreview.classList.toggle("is-empty", !hasOutput);
  renderLinks(built);

  const notes = [...built.notes, ...built.warnings.map((warning) => `Warning: ${warning}`)];
  crtNotes.innerHTML = notes.length
    ? notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")
    : "<li>Start with a domain like example.com, a wildcard domain, a fingerprint, or a crt.sh certificate ID.</li>";

  byId<HTMLButtonElement>("copyCrtUrl").disabled = !hasOutput;
  byId<HTMLButtonElement>("copyCrtCurl").disabled = !hasOutput;
};

const applyPreset = (preset: string): void => {
  const patches: Record<string, Partial<CrtState>> = {
    subdomains: {
      wildcard: true,
      hideExpired: true,
      deduplicate: true,
      outputJson: false,
    },
    history: {
      wildcard: true,
      hideExpired: false,
      deduplicate: true,
      outputJson: false,
    },
    json: {
      wildcard: true,
      hideExpired: true,
      deduplicate: true,
      outputJson: true,
    },
    exact: {
      wildcard: false,
      hideExpired: true,
      deduplicate: true,
      outputJson: false,
    },
  };
  const patch = patches[preset] ?? {};
  state = { ...state, ...patch };
  Object.entries(patch).forEach(([key, value]) => setField(key as keyof CrtState, value));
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

document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-crt-field]").forEach((field) => {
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

byId<HTMLDivElement>("crtParamPalette").addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-param]");
  if (button?.dataset.param) appendRawParam(button.dataset.param);
});

byId<HTMLButtonElement>("clearCrt").addEventListener("click", () => {
  state = { ...DEFAULT_STATE };
  Object.entries(DEFAULT_STATE).forEach(([key, value]) => setField(key as keyof CrtState, value));
  render();
  byId<HTMLTextAreaElement>("query").focus();
});

byId<HTMLButtonElement>("copyCrtUrl").addEventListener("click", () => {
  void copyText(buildCrtQuery().display, "crt.sh URL copied.");
});

byId<HTMLButtonElement>("copyCrtCurl").addEventListener("click", () => {
  const url = buildCrtQuery().display;
  void copyText(`curl -L ${shellQuote(url)}`, "curl command copied.");
});

syncThemeToggle();
render();
byId<HTMLTextAreaElement>("query").focus();
