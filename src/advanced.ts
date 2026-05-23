import {
  excludeSiteToken,
  excludeTermToken,
  isValidDate,
  normalizeFiletype,
  operatorToken,
  quotePhrase,
  searchToken,
  siteToken,
} from "./lib/queryBuilder.js";
import { renderSiteFooter } from "./lib/footer.js";

type ThemeMode = "dark" | "light";
type PagePartMode = "single" | "all";

type LabState = {
  baseTerms: string;
  exactPhrases: string;
  anyOf: string;
  excludeTerms: string;
  includeSites: string;
  excludeSites: string;
  filetypes: string;
  titleTerms: string;
  titleMode: PagePartMode;
  urlTerms: string;
  urlMode: PagePartMode;
  textTerms: string;
  textMode: PagePartMode;
  rangeFrom: string;
  rangeTo: string;
  rangeUnit: string;
  afterDate: string;
  beforeDate: string;
  language: string;
  region: string;
  lastUpdate: string;
  termLocation: string;
  usageRights: string;
  imageSize: string;
  imageSrc: string;
  rawOperators: string;
  webOnly: boolean;
  verbatim: boolean;
};

const LANGUAGES = [
  ["", "Any language"],
  ["lang_en", "English"],
  ["lang_es", "Spanish"],
  ["lang_fr", "French"],
  ["lang_de", "German"],
  ["lang_it", "Italian"],
  ["lang_pt", "Portuguese"],
  ["lang_tr", "Turkish"],
  ["lang_ja", "Japanese"],
  ["lang_ko", "Korean"],
  ["lang_zh-CN", "Chinese (Simplified)"],
  ["lang_zh-TW", "Chinese (Traditional)"],
  ["lang_ar", "Arabic"],
  ["lang_ru", "Russian"],
];

const REGIONS = [
  ["", "Any region"],
  ["countryUS", "United States"],
  ["countryGB", "United Kingdom"],
  ["countryCA", "Canada"],
  ["countryAU", "Australia"],
  ["countryDE", "Germany"],
  ["countryFR", "France"],
  ["countryES", "Spain"],
  ["countryIT", "Italy"],
  ["countryBR", "Brazil"],
  ["countryTR", "Turkey"],
  ["countryIN", "India"],
  ["countryJP", "Japan"],
];

const LAST_UPDATE_OPTIONS = [
  ["", "Anytime"],
  ["d", "Past 24 hours"],
  ["w", "Past week"],
  ["m", "Past month"],
  ["y", "Past year"],
];

const TERM_LOCATION_OPTIONS = [
  ["", "Anywhere"],
  ["title", "Title"],
  ["body", "Body text"],
  ["url", "URL"],
  ["links", "Links to the page"],
];

const USAGE_RIGHT_OPTIONS = [
  ["", "Not filtered"],
  ["(cc_publicdomain|cc_attribute|cc_sharealike|cc_noncommercial|cc_nonderived)", "Free to use or share"],
  ["(cc_publicdomain|cc_attribute|cc_sharealike|cc_nonderived).-(cc_noncommercial)", "Free to use or share commercially"],
  ["(cc_publicdomain|cc_attribute|cc_sharealike|cc_noncommercial).-(cc_nonderived)", "Free to use, share, or modify"],
  ["(cc_publicdomain|cc_attribute|cc_sharealike).-(cc_noncommercial|cc_nonderived)", "Free to use, share, or modify commercially"],
];

const LEGACY_OPERATOR_WARNINGS: Array<{ pattern: RegExp; message: string }> = [
  {
    pattern: /\bcache:/i,
    message: "cache: no longer works in Google Search; use the Wayback Machine instead.",
  },
  {
    pattern: /\brelated:/i,
    message: "related: is not in Google's current operator docs; Google now surfaces related results in the results UI.",
  },
  {
    pattern: /\bdefine:/i,
    message: "define: is a dictionary shortcut, not a reliable result filter.",
  },
  {
    pattern: /\bsource:/i,
    message: "source: is not a reliable general web operator; it only makes sense in some news contexts.",
  },
  {
    pattern: /\b(all)?inanchor:/i,
    message: "inanchor/allinanchor are legacy operators and are not in Google's current Search operator docs.",
  },
  {
    pattern: /\bAROUND\(\d+\)/i,
    message: "AROUND(n) is a legacy proximity trick and is not documented as a current Google Search operator.",
  },
];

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

const normalizeSpaces = (value: string): string => value.trim().replace(/\s+/g, " ");

const splitEntries = (value: string): string[] =>
  value
    .split(/[\n,]+/)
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

const optionLabel = (options: string[][], value: string): string =>
  options.find(([optionValue]) => optionValue === value)?.[1] ?? value;

const withQuery = (base: string, params: Record<string, string>): string => {
  const url = new URL(base);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
};

const normalizeImageSize = (value: string): string =>
  normalizeSpaces(value).replace(/^imagesize:/i, "").replace(/\s*x\s*/i, "x").toLowerCase();

const normalizeImageSrc = (value: string): string =>
  normalizeSpaces(value).replace(/^src:/i, "");

const isValidImageSize = (value: string): boolean => /^\d+x\d+$/i.test(value);

const isValidImageSrc = (value: string): boolean => /^https?:\/\/\S+$/i.test(value);

const isValidGoogleDate = (value: string): boolean => {
  if (/^\d{4}$/.test(value)) return true;
  if (isValidDate(value)) return true;
  return /^\d{4}\/\d{2}\/\d{2}$/.test(value) && isValidDate(value.replace(/\//g, "-"));
};

const formatRangeToken = (from: string, to: string, unit: string): string => {
  if (!unit) return `${from}..${to}`;
  if (/^\$/.test(unit)) return `${unit}${from}..${unit}${to}`;
  return `${from}..${to} ${unit}`;
};

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app root element.");

applyTheme();

const languageOptions = renderOptions(LANGUAGES);
const regionOptions = renderOptions(REGIONS);
const lastUpdateOptions = renderOptions(LAST_UPDATE_OPTIONS);
const termLocationOptions = renderOptions(TERM_LOCATION_OPTIONS);
const usageRightsOptions = renderOptions(USAGE_RIGHT_OPTIONS);

root.innerHTML = `
  <div class="page lab-page">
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
            <a class="nav-link is-active" href="./advanced.html">Advanced Lab</a>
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
      <div class="masthead lab-masthead">
        <h1>Advanced Search Lab.</h1>
        <p class="tagline">Build operator-heavy searches without memorizing the syntax. A Good Old Search workbench for source hunting, old pages, docs, forums, and precise research runs.</p>
      </div>
    </header>

    <main class="lab-shell">
      <form class="lab-builder" id="labForm">
        <section class="lab-panel lab-panel-primary" aria-label="Core query">
          <div class="row-head">
            <span class="label">Core query</span>
            <button class="ghost small" id="clearLab" type="button">Clear</button>
          </div>
          <label class="field wide">
            <span>Search words</span>
            <textarea id="baseTerms" data-lab-field rows="3" spellcheck="false" placeholder="privacy preserving analytics"></textarea>
          </label>
          <div class="field-grid">
            <label class="field">
              <span>Exact phrases</span>
              <textarea id="exactPhrases" data-lab-field rows="3" spellcheck="false" placeholder="one phrase per line"></textarea>
            </label>
            <label class="field">
              <span>Any of</span>
              <textarea id="anyOf" data-lab-field rows="3" spellcheck="false" placeholder="docs, reference, manual"></textarea>
            </label>
            <label class="field">
              <span>Exclude terms</span>
              <textarea id="excludeTerms" data-lab-field rows="3" spellcheck="false" placeholder="beginner, sponsored, template"></textarea>
            </label>
            <label class="field">
              <span>Raw operator line</span>
              <textarea id="rawOperators" data-lab-field rows="3" spellcheck="false" placeholder='site:example.com filetype:pdf before:2024-01-01'></textarea>
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Scope filters">
          <div class="row-head">
            <span class="label">Scope</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Include sites</span>
              <textarea id="includeSites" data-lab-field rows="3" spellcheck="false" placeholder="example.com, docs.example.com/path"></textarea>
            </label>
            <label class="field">
              <span>Exclude sites</span>
              <textarea id="excludeSites" data-lab-field rows="3" spellcheck="false" placeholder="pinterest.com, quora.com"></textarea>
            </label>
            <label class="field">
              <span>Filetypes</span>
              <input id="filetypes" data-lab-field type="text" placeholder="pdf, docx, ppt, xls" />
            </label>
            <div class="range-fields">
              <label class="field">
                <span>Range from</span>
                <input id="rangeFrom" data-lab-field type="text" placeholder="10" />
              </label>
              <label class="field">
                <span>Range to</span>
                <input id="rangeTo" data-lab-field type="text" placeholder="35" />
              </label>
              <label class="field">
                <span>Unit</span>
                <input id="rangeUnit" data-lab-field type="text" placeholder="lb, $, km" />
              </label>
            </div>
            <div class="date-pair">
              <label class="field">
                <span>After</span>
                <input id="afterDate" data-lab-field type="text" placeholder="2020 or 2020-01-01" />
              </label>
              <label class="field">
                <span>Before</span>
                <input id="beforeDate" data-lab-field type="text" placeholder="2024 or 2024-01-01" />
              </label>
            </div>
          </div>
        </section>

        <section class="lab-panel" aria-label="Google Advanced Search filters">
          <div class="row-head">
            <span class="label">Google filters</span>
            <span class="count">URL parameters</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Language</span>
              <select id="language" data-lab-field>${languageOptions}</select>
            </label>
            <label class="field">
              <span>Region</span>
              <select id="region" data-lab-field>${regionOptions}</select>
            </label>
            <label class="field">
              <span>Last update</span>
              <select id="lastUpdate" data-lab-field>${lastUpdateOptions}</select>
            </label>
            <label class="field">
              <span>Terms appearing</span>
              <select id="termLocation" data-lab-field>${termLocationOptions}</select>
            </label>
            <label class="field">
              <span>Usage rights</span>
              <select id="usageRights" data-lab-field>${usageRightsOptions}</select>
            </label>
          </div>
          <p class="hint">These come from Google Advanced Search and apply only to Google links.</p>
        </section>

        <section class="lab-panel" aria-label="Page part filters">
          <div class="row-head">
            <span class="label">Page parts</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Title contains</span>
              <input id="titleTerms" data-lab-field type="text" placeholder="release notes" />
            </label>
            <label class="field">
              <span>Title mode</span>
              <select id="titleMode" data-lab-field>
                <option value="single">phrase</option>
                <option value="all">all words</option>
              </select>
            </label>
            <label class="field">
              <span>URL contains</span>
              <input id="urlTerms" data-lab-field type="text" placeholder="docs api reference" />
            </label>
            <label class="field">
              <span>URL mode</span>
              <select id="urlMode" data-lab-field>
                <option value="single">phrase</option>
                <option value="all">all words</option>
              </select>
            </label>
            <label class="field">
              <span>Body text contains</span>
              <input id="textTerms" data-lab-field type="text" placeholder="deprecated migration" />
            </label>
            <label class="field">
              <span>Text mode</span>
              <select id="textMode" data-lab-field>
                <option value="single">phrase</option>
                <option value="all">all words</option>
              </select>
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Google Images filters">
          <div class="row-head">
            <span class="label">Google Images</span>
            <span class="count">Image-only operators</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Exact image size</span>
              <input id="imageSize" data-lab-field type="text" placeholder="1200x800" />
            </label>
            <label class="field">
              <span>Image src URL</span>
              <input id="imageSrc" data-lab-field type="text" placeholder="https://example.com/media/image.jpg" />
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Presets">
          <div class="row-head">
            <span class="label">Presets</span>
          </div>
          <div class="preset-grid">
            <button class="preset-card" type="button" data-preset="docs">
              <strong>Official docs</strong>
              <span>Prefer docs/reference pages and remove shallow explainers.</span>
            </button>
            <button class="preset-card" type="button" data-preset="manuals">
              <strong>Manuals and files</strong>
              <span>PDF, doc, spreadsheet, slide, and long-form file searches.</span>
            </button>
            <button class="preset-card" type="button" data-preset="forums">
              <strong>Human threads</strong>
              <span>Reddit, HN, Stack Overflow, and practical discussion surfaces.</span>
            </button>
            <button class="preset-card" type="button" data-preset="oldweb">
              <strong>Older web</strong>
              <span>Push results before 2022 for pre-AI docs and older writing.</span>
            </button>
            <button class="preset-card" type="button" data-preset="research">
              <strong>Research sweep</strong>
              <span>Academic PDFs, public institutions, and evidence-heavy pages.</span>
            </button>
            <button class="preset-card" type="button" data-preset="dev">
              <strong>Developer trail</strong>
              <span>Issues, releases, changelogs, docs, and support answers.</span>
            </button>
          </div>
        </section>

        <section class="lab-panel" aria-label="Operator palette">
          <div class="row-head">
            <span class="label">Operator palette</span>
            <span class="count">Current docs first</span>
          </div>
          <div class="operator-palette" id="operatorPalette">
            <button type="button" data-token='"exact phrase"'>"phrase"</button>
            <button type="button" data-token='(alpha OR beta)'>OR group</button>
            <button type="button" data-token='-unwanted'>-term</button>
            <button type="button" data-token='site:example.com'>site:</button>
            <button type="button" data-token='-site:example.com'>-site:</button>
            <button type="button" data-token='filetype:pdf'>filetype:</button>
            <button type="button" data-token='intitle:"release notes"'>intitle:</button>
            <button type="button" data-token='inurl:docs'>inurl:</button>
            <button type="button" data-token='intext:"migration guide"'>intext:</button>
            <button type="button" data-token='after:2020-01-01'>after:</button>
            <button type="button" data-token='before:2024-01-01'>before:</button>
            <button type="button" data-token='10..35 lb'>10..35</button>
            <button type="button" data-token='imagesize:1200x800'>imagesize:</button>
            <button type="button" data-token='src:https://example.com/media/image.jpg'>src:</button>
          </div>
          <p class="hint">I removed dead and legacy cheat-sheet operators from the palette. You can still type raw operators manually, but the lab will warn when they are no longer reliable.</p>
        </section>
      </form>

      <aside class="lab-output" aria-label="Generated advanced query">
        <section class="query-block lab-sticky">
          <div class="row-head">
            <span class="label">Built query</span>
            <div class="row-actions">
              <button class="ghost small" id="copyLabQuery" type="button">Copy query</button>
              <button class="ghost small" id="copyGoogleUrl" type="button">Copy Google URL</button>
            </div>
          </div>
          <pre id="labQueryPreview" class="query-preview is-empty">Add terms or operators to build a dork.</pre>
          <div class="lab-switches">
            <label class="toggle">
              <input id="webOnly" data-lab-field type="checkbox" checked />
              <span>Google Web tab</span>
            </label>
            <label class="toggle">
              <input id="verbatim" data-lab-field type="checkbox" checked />
              <span>Verbatim link</span>
            </label>
          </div>
          <div class="engine-tiles dense lab-engines" id="labEngines"></div>
          <div class="lab-notes">
            <h2>What this query is doing</h2>
            <ul id="labExplain"></ul>
          </div>
          <p class="status-line" id="statusLine" role="status" aria-live="polite"></p>
        </section>
      </aside>
    </main>

    <section class="lab-panel operator-reference" aria-label="Operator reference">
      <div class="row-head">
        <span class="label">Reference</span>
      </div>
      <div class="operator-table">
        <div><code>"phrase"</code><span>Exact wording.</span></div>
        <div><code>OR</code><span>Either term or group.</span></div>
        <div><code>-term</code><span>Exclude a word or phrase.</span></div>
        <div><code>site:</code><span>Limit to a domain or path.</span></div>
        <div><code>filetype:</code><span>Find PDFs, docs, slides, sheets, and more.</span></div>
        <div><code>intitle:</code><span>Best-effort title placement.</span></div>
        <div><code>inurl:</code><span>Best-effort URL/path placement.</span></div>
        <div><code>intext:</code><span>Best-effort body-text placement.</span></div>
        <div><code>after:/before:</code><span>Google date filters.</span></div>
        <div><code>10..35 lb</code><span>Numeric range with optional unit.</span></div>
        <div><code>imagesize:</code><span>Exact dimensions in Google Images.</span></div>
        <div><code>src:</code><span>Image URL references in Google Images.</span></div>
        <div><code>lr/cr/as_qdr</code><span>Google Advanced URL filters.</span></div>
        <div><code>as_occt</code><span>Google terms-appearing filter.</span></div>
        <div><code>cache:</code><span>Removed by Google. Not generated.</span></div>
      </div>
    </section>
    ${renderSiteFooter()}
  </div>
`;

let state: LabState = {
  baseTerms: "",
  exactPhrases: "",
  anyOf: "",
  excludeTerms: "",
  includeSites: "",
  excludeSites: "",
  filetypes: "",
  titleTerms: "",
  titleMode: "single",
  urlTerms: "",
  urlMode: "single",
  textTerms: "",
  textMode: "single",
  rangeFrom: "",
  rangeTo: "",
  rangeUnit: "",
  afterDate: "",
  beforeDate: "",
  language: "",
  region: "",
  lastUpdate: "",
  termLocation: "",
  usageRights: "",
  imageSize: "",
  imageSrc: "",
  rawOperators: "",
  webOnly: true,
  verbatim: true,
};

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
};

const themeToggle = byId<HTMLButtonElement>("themeToggle");
const themeToggleText = byId<HTMLSpanElement>("themeToggleText");
const queryPreview = byId<HTMLPreElement>("labQueryPreview");
const labEngines = byId<HTMLDivElement>("labEngines");
const labExplain = byId<HTMLUListElement>("labExplain");
const statusLine = byId<HTMLParagraphElement>("statusLine");
const rawOperators = byId<HTMLTextAreaElement>("rawOperators");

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
  const fields = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "[data-lab-field]"
  );
  fields.forEach((field) => {
    if (field instanceof HTMLInputElement && field.type === "checkbox") {
      state = { ...state, [field.id]: field.checked };
    } else {
      state = { ...state, [field.id]: field.value };
    }
  });
};

const setField = (id: keyof LabState, value: string | boolean): void => {
  const field = byId<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(id);
  if (field instanceof HTMLInputElement && field.type === "checkbox") {
    field.checked = Boolean(value);
  } else {
    field.value = String(value);
  }
};

const appendRawOperator = (token: string): void => {
  const current = rawOperators.value.trim();
  rawOperators.value = current ? `${current}\n${token}` : token;
  collectState();
  render();
  rawOperators.focus();
};

const buildPagePartTokens = (
  mode: PagePartMode,
  operator: "intitle" | "inurl" | "intext",
  value: string
): string[] => {
  const entries = splitEntries(value);
  if (!entries.length) return [];
  if (mode === "all") {
    return entries.flatMap((entry) =>
      normalizeSpaces(entry)
        .split(" ")
        .filter(Boolean)
        .map((word) => operatorToken(operator, word))
    );
  }
  return entries.map((entry) => operatorToken(operator, entry));
};

const buildImageOperators = (): { tokens: string[]; warnings: string[] } => {
  const tokens: string[] = [];
  const warnings: string[] = [];
  const imageSize = normalizeImageSize(state.imageSize);
  const imageSrc = normalizeImageSrc(state.imageSrc);

  if (imageSize) {
    if (isValidImageSize(imageSize)) {
      tokens.push(`imagesize:${imageSize}`);
    } else {
      warnings.push("Image size is ignored until it uses width x height, like 1200x800.");
    }
  }

  if (imageSrc) {
    if (isValidImageSrc(imageSrc)) {
      tokens.push(`src:${imageSrc}`);
    } else {
      warnings.push("Image src is ignored until it is a full http or https image URL.");
    }
  }

  return { tokens, warnings };
};

const buildGoogleAdvancedParams = (): Record<string, string> => ({
  ...(state.language ? { lr: state.language } : {}),
  ...(state.region ? { cr: state.region } : {}),
  ...(state.lastUpdate ? { as_qdr: state.lastUpdate } : {}),
  ...(state.termLocation ? { as_occt: state.termLocation } : {}),
  ...(state.usageRights ? { as_rights: state.usageRights } : {}),
});

const googleFilterCount = (): number => Object.keys(buildGoogleAdvancedParams()).length;

const buildImageSearchQuery = (query: string): string =>
  [query.trim(), ...buildImageOperators().tokens].filter(Boolean).join(" ");

const buildLabQuery = (): { query: string; explain: string[]; warnings: string[] } => {
  const parts: string[] = [];
  const explain: string[] = [];
  const warnings: string[] = [];

  const base = normalizeSpaces(state.baseTerms);
  if (base) {
    parts.push(base);
    explain.push("Searches the main words as ordinary Google terms.");
  }

  const phrases = splitEntries(state.exactPhrases);
  if (phrases.length) {
    parts.push(...phrases.map(quotePhrase));
    explain.push(`Requires ${phrases.length} exact phrase${phrases.length === 1 ? "" : "s"}.`);
  }

  const anyOf = splitEntries(state.anyOf).map(searchToken);
  if (anyOf.length === 1) {
    parts.push(anyOf[0]);
    explain.push("Adds one optional-style term.");
  } else if (anyOf.length > 1) {
    parts.push(`(${anyOf.join(" OR ")})`);
    explain.push(`Builds an OR group across ${anyOf.length} alternatives.`);
  }

  const excludes = splitEntries(state.excludeTerms);
  if (excludes.length) {
    parts.push(...excludes.map(excludeTermToken));
    explain.push(`Excludes ${excludes.length} term${excludes.length === 1 ? "" : "s"} or phrase${excludes.length === 1 ? "" : "s"}.`);
  }

  const sites = splitEntries(state.includeSites);
  if (sites.length) {
    parts.push(...sites.map(siteToken));
    explain.push(`Limits results to ${sites.length} site/domain scope${sites.length === 1 ? "" : "s"}.`);
  }

  const blockedSites = splitEntries(state.excludeSites);
  if (blockedSites.length) {
    parts.push(...blockedSites.map(excludeSiteToken));
    explain.push(`Removes ${blockedSites.length} unwanted site/domain scope${blockedSites.length === 1 ? "" : "s"}.`);
  }

  const filetypes = splitEntries(state.filetypes)
    .map(normalizeFiletype)
    .filter(Boolean)
    .map((filetype) => `filetype:${filetype}`);
  if (filetypes.length === 1) {
    parts.push(filetypes[0]);
    explain.push("Restricts results to one file type.");
  } else if (filetypes.length > 1) {
    parts.push(`(${filetypes.join(" OR ")})`);
    explain.push(`Searches across ${filetypes.length} file types.`);
  }

  const rangeFrom = normalizeSpaces(state.rangeFrom);
  const rangeTo = normalizeSpaces(state.rangeTo);
  const rangeUnit = normalizeSpaces(state.rangeUnit);
  if (rangeFrom || rangeTo) {
    if (rangeFrom && rangeTo) {
      parts.push(formatRangeToken(rangeFrom, rangeTo, rangeUnit));
      explain.push("Adds a numeric range with Google's two-period range syntax.");
    } else {
      warnings.push("Number range is ignored until it has both start and end values.");
    }
  } else if (rangeUnit) {
    warnings.push("Range unit is ignored until it has both start and end values.");
  }

  const titleTokens = buildPagePartTokens(state.titleMode, "intitle", state.titleTerms);
  if (titleTokens.length) {
    parts.push(...titleTokens);
    explain.push("Requires matching words in the page title.");
  }

  const urlTokens = buildPagePartTokens(state.urlMode, "inurl", state.urlTerms);
  if (urlTokens.length) {
    parts.push(...urlTokens);
    explain.push("Requires matching words in the result URL.");
  }

  const textTokens = buildPagePartTokens(state.textMode, "intext", state.textTerms);
  if (textTokens.length) {
    parts.push(...textTokens);
    explain.push("Requires matching words in visible page text.");
  }

  if (state.afterDate.trim()) {
    if (isValidGoogleDate(state.afterDate.trim())) {
      parts.push(`after:${state.afterDate.trim()}`);
      explain.push(`Keeps pages after ${state.afterDate.trim()}.`);
    } else {
      warnings.push("After date is ignored until it uses YYYY, YYYY-MM-DD, or YYYY/MM/DD.");
    }
  }

  if (state.beforeDate.trim()) {
    if (isValidGoogleDate(state.beforeDate.trim())) {
      parts.push(`before:${state.beforeDate.trim()}`);
      explain.push(`Keeps pages before ${state.beforeDate.trim()}.`);
    } else {
      warnings.push("Before date is ignored until it uses YYYY, YYYY-MM-DD, or YYYY/MM/DD.");
    }
  }

  if (state.language) {
    explain.push(`Google links filter language to ${optionLabel(LANGUAGES, state.language)}.`);
  }

  if (state.region) {
    explain.push(`Google links filter region to ${optionLabel(REGIONS, state.region)}.`);
  }

  if (state.lastUpdate) {
    explain.push(`Google links filter last update to ${optionLabel(LAST_UPDATE_OPTIONS, state.lastUpdate).toLowerCase()}.`);
  }

  if (state.termLocation) {
    explain.push(`Google links look for terms appearing in ${optionLabel(TERM_LOCATION_OPTIONS, state.termLocation).toLowerCase()}.`);
  }

  if (state.usageRights) {
    explain.push(`Google links filter usage rights to ${optionLabel(USAGE_RIGHT_OPTIONS, state.usageRights).toLowerCase()}.`);
  }

  const imageOperators = buildImageOperators();
  if (imageOperators.tokens.length) {
    explain.push("Adds Google Images-only operators to the Google Images link.");
  }
  warnings.push(...imageOperators.warnings);

  const raw = state.rawOperators
    .split(/\r?\n/)
    .map(normalizeSpaces)
    .filter(Boolean);
  if (raw.length) {
    parts.push(...raw);
    explain.push(`Appends ${raw.length} raw operator line${raw.length === 1 ? "" : "s"}.`);
    for (const line of raw) {
      for (const legacy of LEGACY_OPERATOR_WARNINGS) {
        if (legacy.pattern.test(line) && !warnings.includes(legacy.message)) {
          warnings.push(legacy.message);
        }
      }
    }
  }

  if (titleTokens.length || urlTokens.length || textTokens.length) {
    warnings.push("Title, URL, and body-text operators are useful, but less strongly documented than site:, filetype:, dates, quotes, and exclusions.");
  }

  return {
    query: parts.filter(Boolean).join(" "),
    explain,
    warnings,
  };
};

type EngineLink = {
  label: string;
  url: string;
  note: string;
  enabled: boolean;
};

const buildEngineLinks = (query: string): EngineLink[] => {
  const hasWebQuery = query.trim().length > 0;
  const imageQuery = buildImageSearchQuery(query);
  const hasImageQuery = imageQuery.length > 0;
  const advancedParams = buildGoogleAdvancedParams();
  const filterCount = googleFilterCount();
  const googleFilterNote = filterCount
    ? `${filterCount} advanced filter${filterCount === 1 ? "" : "s"}`
    : "personalization off";
  const nonGoogleNote = filterCount ? "Query only; ignores Google filters" : "Good operator coverage";

  return [
    {
      label: "Google",
      url: withQuery("https://www.google.com/search", {
        q: query,
        hl: "en",
        pws: "0",
        ...advancedParams,
        ...(state.webOnly ? { udm: "14" } : {}),
      }),
      note: state.webOnly ? `Web tab, ${googleFilterNote}` : googleFilterNote,
      enabled: hasWebQuery,
    },
    {
      label: "Google Verbatim",
      url: withQuery("https://www.google.com/search", {
        q: query,
        hl: "en",
        pws: "0",
        ...advancedParams,
        ...(state.verbatim ? { tbs: "li:1" } : {}),
      }),
      note: state.verbatim ? `Verbatim, ${googleFilterNote}` : `Google, ${googleFilterNote}`,
      enabled: hasWebQuery,
    },
    {
      label: "Google Images",
      url: withQuery("https://www.google.com/search", {
        q: imageQuery,
        hl: "en",
        tbm: "isch",
        ...advancedParams,
      }),
      note: buildImageOperators().tokens.length ? "Image operators included" : "Image search",
      enabled: hasImageQuery,
    },
    {
      label: "Brave",
      url: withQuery("https://search.brave.com/search", { q: query }),
      note: nonGoogleNote,
      enabled: hasWebQuery,
    },
    {
      label: "Kagi",
      url: withQuery("https://kagi.com/search", { q: query }),
      note: filterCount ? "Query only; ignores Google filters" : "May require login",
      enabled: hasWebQuery,
    },
    {
      label: "DuckDuckGo",
      url: withQuery("https://duckduckgo.com/", { q: query }),
      note: filterCount ? "Query only; ignores Google filters" : "May soften Boolean syntax",
      enabled: hasWebQuery,
    },
    {
      label: "Bing",
      url: withQuery("https://www.bing.com/search", { q: query }),
      note: filterCount ? "Query only; ignores Google filters" : "Different operator behavior",
      enabled: hasWebQuery,
    },
  ];
};

const render = (): void => {
  const built = buildLabQuery();
  const hasQuery = built.query.trim().length > 0;
  const engines = buildEngineLinks(built.query);
  const googleEnabled = engines[0]?.enabled ?? false;

  queryPreview.textContent = hasQuery ? built.query : "Add terms or operators to build a dork.";
  queryPreview.classList.toggle("is-empty", !hasQuery);

  labEngines.innerHTML = engines
    .map(
      (engine) => `
        <div class="engine-tile ${engine.enabled ? "" : "is-disabled"}">
          ${
            engine.enabled
              ? `<a class="engine-link" href="${escapeHtml(engine.url)}" target="_blank" rel="noopener noreferrer">`
              : `<span class="engine-link" aria-disabled="true">`
          }
            <span class="engine-label">${escapeHtml(engine.label)}</span>
            <code class="engine-query">${escapeHtml(engine.note)}</code>
          ${engine.enabled ? "</a>" : "</span>"}
        </div>
      `
    )
    .join("");

  const notes = [...built.explain, ...built.warnings.map((warning) => `Warning: ${warning}`)];
  labExplain.innerHTML = notes.length
    ? notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")
    : "<li>No operators yet. Start with words, a site, a filetype, or a preset.</li>";

  byId<HTMLButtonElement>("copyLabQuery").disabled = !hasQuery;
  byId<HTMLButtonElement>("copyGoogleUrl").disabled = !googleEnabled;
};

const applyPreset = (preset: string): void => {
  const patches: Partial<LabState> = {
    docs: {
      urlTerms: "docs reference api guide",
      titleTerms: "documentation reference",
      excludeTerms: "beginner, top 10, sponsored",
    },
    manuals: {
      filetypes: "pdf, doc, docx, ppt, pptx, xls, xlsx",
      titleTerms: "manual guide reference specification",
    },
    forums: {
      includeSites: "reddit.com, news.ycombinator.com, stackoverflow.com, superuser.com",
      excludeTerms: "sponsored, promoted",
    },
    oldweb: {
      beforeDate: "2022-01-01",
      excludeTerms: "ai overview, generated by ai",
    },
    research: {
      includeSites: ".edu, .gov, arxiv.org, scholar.google.com",
      filetypes: "pdf",
      titleTerms: "study research paper report",
    },
    dev: {
      includeSites: "github.com, stackoverflow.com, docs.github.com",
      urlTerms: "issues releases changelog docs",
      titleTerms: "issue release changelog migration",
    },
  }[preset] ?? {};

  state = { ...state, ...patches };
  Object.entries(patches).forEach(([key, value]) => {
    setField(key as keyof LabState, value);
  });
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

document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
  "[data-lab-field]"
).forEach((field) => {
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

byId<HTMLDivElement>("operatorPalette").addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-token]");
  if (button?.dataset.token) appendRawOperator(button.dataset.token);
});

byId<HTMLButtonElement>("clearLab").addEventListener("click", () => {
  state = {
    baseTerms: "",
    exactPhrases: "",
    anyOf: "",
    excludeTerms: "",
    includeSites: "",
    excludeSites: "",
    filetypes: "",
    titleTerms: "",
    titleMode: "single",
    urlTerms: "",
    urlMode: "single",
    textTerms: "",
    textMode: "single",
    rangeFrom: "",
    rangeTo: "",
    rangeUnit: "",
    afterDate: "",
    beforeDate: "",
    language: "",
    region: "",
    lastUpdate: "",
    termLocation: "",
    usageRights: "",
    imageSize: "",
    imageSrc: "",
    rawOperators: "",
    webOnly: true,
    verbatim: true,
  };
  Object.entries(state).forEach(([key, value]) => setField(key as keyof LabState, value));
  render();
  byId<HTMLTextAreaElement>("baseTerms").focus();
});

byId<HTMLButtonElement>("copyLabQuery").addEventListener("click", () => {
  void copyText(buildLabQuery().query, "Query copied.");
});

byId<HTMLButtonElement>("copyGoogleUrl").addEventListener("click", () => {
  const query = buildLabQuery().query;
  const google = buildEngineLinks(query)[0];
  void copyText(google.url, "Google URL copied.");
});

syncThemeToggle();
render();
byId<HTMLTextAreaElement>("baseTerms").focus();
