import { renderSiteFooter } from "./lib/footer.js";

type ThemeMode = "dark" | "light";

type ShodanState = {
  bannerTerms: string;
  exactPhrases: string;
  org: string;
  isp: string;
  asn: string;
  asset: string;
  net: string;
  hostname: string;
  domain: string;
  link: string;
  ip: string;
  country: string;
  region: string;
  state: string;
  postal: string;
  city: string;
  geo: string;
  port: string;
  product: string;
  version: string;
  os: string;
  cpe: string;
  device: string;
  hash: string;
  shodanModule: string;
  scan: string;
  hasIpv6: boolean;
  tag: string;
  httpTitle: string;
  httpStatus: string;
  httpServer: string;
  html: string;
  httpComponent: string;
  httpComponentCategory: string;
  httpFaviconHash: string;
  httpDomHash: string;
  httpHtmlHash: string;
  httpHeadersHash: string;
  httpRobotsHash: string;
  httpServerHash: string;
  httpTitleHash: string;
  httpSecuritytxt: string;
  httpWaf: string;
  cloudProvider: string;
  cloudRegion: string;
  cloudService: string;
  googleAnalytics: string;
  googleTagManager: string;
  googleAds: string;
  metaPixel: string;
  tiktokPixel: string;
  xPixel: string;
  sslEnabled: boolean;
  sslText: string;
  sslSubject: string;
  sslIssuer: string;
  sslVersion: string;
  sslFingerprint: string;
  jarm: string;
  sslExpired: string;
  sslAlg: string;
  sslCertExtension: string;
  sslSerial: string;
  sslPubkeyBits: string;
  sslPubkeyType: string;
  sslAlpn: string;
  sslCipherName: string;
  sslCipherBits: string;
  sslCipherVersion: string;
  sslJa3s: string;
  sslChainCount: string;
  screenshot: boolean;
  screenshotLabel: string;
  screenshotHash: string;
  hasVuln: boolean;
  vuln: string;
  sshHassh: string;
  sshType: string;
  snmpName: string;
  snmpContact: string;
  snmpLocation: string;
  bitcoinIp: string;
  bitcoinIpCount: string;
  bitcoinPort: string;
  bitcoinVersion: string;
  ntpIp: string;
  ntpIpCount: string;
  ntpMore: string;
  ntpPort: string;
  telnetDo: string;
  telnetDont: string;
  telnetOption: string;
  telnetWill: string;
  telnetWont: string;
  rawFilters: string;
};

type BuiltShodanQuery = {
  query: string;
  notes: string[];
  warnings: string[];
};

const THEME_STORAGE_KEY = "good-old-search-theme";
const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

const DEFAULT_STATE: ShodanState = {
  bannerTerms: "",
  exactPhrases: "",
  org: "",
  isp: "",
  asn: "",
  asset: "",
  net: "",
  hostname: "",
  domain: "",
  link: "",
  ip: "",
  country: "",
  region: "",
  state: "",
  postal: "",
  city: "",
  geo: "",
  port: "",
  product: "",
  version: "",
  os: "",
  cpe: "",
  device: "",
  hash: "",
  shodanModule: "",
  scan: "",
  hasIpv6: false,
  tag: "",
  httpTitle: "",
  httpStatus: "",
  httpServer: "",
  html: "",
  httpComponent: "",
  httpComponentCategory: "",
  httpFaviconHash: "",
  httpDomHash: "",
  httpHtmlHash: "",
  httpHeadersHash: "",
  httpRobotsHash: "",
  httpServerHash: "",
  httpTitleHash: "",
  httpSecuritytxt: "",
  httpWaf: "",
  cloudProvider: "",
  cloudRegion: "",
  cloudService: "",
  googleAnalytics: "",
  googleTagManager: "",
  googleAds: "",
  metaPixel: "",
  tiktokPixel: "",
  xPixel: "",
  sslEnabled: false,
  sslText: "",
  sslSubject: "",
  sslIssuer: "",
  sslVersion: "",
  sslFingerprint: "",
  jarm: "",
  sslExpired: "",
  sslAlg: "",
  sslCertExtension: "",
  sslSerial: "",
  sslPubkeyBits: "",
  sslPubkeyType: "",
  sslAlpn: "",
  sslCipherName: "",
  sslCipherBits: "",
  sslCipherVersion: "",
  sslJa3s: "",
  sslChainCount: "",
  screenshot: false,
  screenshotLabel: "",
  screenshotHash: "",
  hasVuln: false,
  vuln: "",
  sshHassh: "",
  sshType: "",
  snmpName: "",
  snmpContact: "",
  snmpLocation: "",
  bitcoinIp: "",
  bitcoinIpCount: "",
  bitcoinPort: "",
  bitcoinVersion: "",
  ntpIp: "",
  ntpIpCount: "",
  ntpMore: "",
  ntpPort: "",
  telnetDo: "",
  telnetDont: "",
  telnetOption: "",
  telnetWill: "",
  telnetWont: "",
  rawFilters: "",
};

const COUNTRY_OPTIONS = [
  ["", "Any country"],
  ["US", "United States"],
  ["GB", "United Kingdom"],
  ["CA", "Canada"],
  ["DE", "Germany"],
  ["FR", "France"],
  ["NL", "Netherlands"],
  ["TR", "Turkey"],
  ["BR", "Brazil"],
  ["IN", "India"],
  ["JP", "Japan"],
  ["SG", "Singapore"],
  ["AU", "Australia"],
];

const SCREENSHOT_LABEL_OPTIONS = [
  ["", "Any screenshot"],
  ["login", "Login page"],
  ["industrial", "Industrial control"],
  ["webcam", "Webcam"],
  ["remote", "Remote access"],
  ["printer", "Printer"],
  ["database", "Database"],
  ["mail", "Mail"],
  ["router", "Router"],
];

const BOOLEAN_OPTIONS = [
  ["", "Any"],
  ["true", "Yes"],
  ["false", "No"],
];

const FILTER_HELP = [
  ["all:", "Search across all indexed properties instead of just the banner text. Add it in raw filters."],
  ["org:", "Owner organization from Shodan's indexed banner metadata."],
  ["asset:", "Asset identifier metadata."],
  ["domain:", "Domain name metadata."],
  ["link:", "Linked hostname metadata."],
  ["asn:", "Autonomous system number, such as AS15169."],
  ["net:", "CIDR or IP range scope. Best for assets you own or administer."],
  ["geo:", "Latitude/longitude coordinate filter."],
  ["port:", "One service port. Keep complex port logic in raw filters."],
  ["product:", "Detected service or product name, such as nginx or OpenSSH."],
  ["device:", "Device type metadata when Shodan classifies it."],
  ["hash:", "Hash of the indexed service banner."],
  ["shodan.module:", "Scanner module that found the service."],
  ["scan:", "Scan ID metadata."],
  ["http.title:", "HTML title text. Quote values with spaces."],
  ["http.html:", "Indexed HTML content for HTTP services."],
  ["http.favicon.hash:", "Hash of the site favicon; useful for web stack fingerprints."],
  ["http.component:", "Detected web component or library."],
  ["cloud.provider:", "Cloud provider metadata when Shodan has it."],
  ["ssl:", "Search indexed SSL/TLS metadata."],
  ["ssl.cert.subject.cn:", "Certificate subject common name."],
  ["has_ssl:true", "Only services where Shodan saw SSL/TLS details."],
  ["ssl.jarm:", "JARM TLS fingerprint."],
  ["ssh.hassh:", "HASSH fingerprint for SSH services."],
  ["snmp.name:", "SNMP system name metadata."],
  ["screenshot.label:", "Shodan screenshot labels such as login or printer."],
  ["has_vuln:true", "Only results with known vulnerability metadata. Use in owned scope."],
  ["has_screenshot:true", "Only results with screenshot data."],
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

const quoteValue = (value: string): string => {
  const normalized = normalizeSpaces(value);
  if (!normalized) return "";
  if (normalized.startsWith('"') && normalized.endsWith('"')) return normalized;
  return /\s|:/.test(normalized) ? `"${normalized.replace(/"/g, '\\"')}"` : normalized;
};

const rawTerm = (value: string): string => {
  const normalized = normalizeSpaces(value);
  if (!normalized) return "";
  if (normalized.startsWith('"') && normalized.endsWith('"')) return normalized;
  return /\s/.test(normalized) ? quoteValue(normalized) : normalized;
};

const stripFilterPrefix = (filter: string, value: string): string => {
  const normalized = normalizeSpaces(value);
  const prefix = `${filter}:`;
  return normalized.toLowerCase().startsWith(prefix.toLowerCase())
    ? normalized.slice(prefix.length)
    : normalized;
};

const filterToken = (filter: string, value: string): string => {
  const normalized = stripFilterPrefix(filter, value);
  const token = quoteValue(normalized);
  return token ? `${filter}:${token}` : "";
};

const booleanFilter = (filter: string, enabled: boolean): string =>
  enabled ? `${filter}:true` : "";

const withQuery = (base: string, params: Record<string, string>): string => {
  const url = new URL(base);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
};

const shellQuote = (value: string): string => `'${value.replace(/'/g, "'\\''")}'`;

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app root element.");

applyTheme();

const countryOptions = renderOptions(COUNTRY_OPTIONS);
const screenshotLabelOptions = renderOptions(SCREENSHOT_LABEL_OPTIONS);
const booleanOptions = renderOptions(BOOLEAN_OPTIONS);

root.innerHTML = `
  <div class="page lab-page shodan-page">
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
            <a class="nav-link is-active" href="./shodan.html">Shodan</a>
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
        <h1>Shodan.</h1>
        <p class="tagline">A Shodan search helper for building precise queries without memorizing every filter. Best used for your own assets, exposure reviews, TLS checks, screenshots, and service inventory.</p>
      </div>
    </header>

    <main class="lab-shell">
      <form class="lab-builder" id="shodanForm">
        <section class="lab-panel lab-panel-primary" aria-label="Core Shodan query">
          <div class="row-head">
            <span class="label">Core query</span>
            <button class="ghost small" id="clearShodan" type="button">Clear</button>
          </div>
          <label class="field wide">
            <span>Banner terms</span>
            <textarea id="bannerTerms" data-shodan-field rows="3" spellcheck="false" placeholder="nginx admin panel"></textarea>
          </label>
          <label class="field wide">
            <span>Exact phrases</span>
            <textarea id="exactPhrases" data-shodan-field rows="2" spellcheck="false" placeholder="one phrase per line, e.g. default landing page"></textarea>
          </label>
        </section>

        <section class="lab-panel" aria-label="Asset scope">
          <div class="row-head">
            <span class="label">Asset scope</span>
            <span class="count">Keep this in-scope</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Organization</span>
              <input id="org" data-shodan-field type="text" placeholder="Example Corp" />
            </label>
            <label class="field">
              <span>ISP</span>
              <input id="isp" data-shodan-field type="text" placeholder="Cloudflare" />
            </label>
            <label class="field">
              <span>ASN</span>
              <input id="asn" data-shodan-field type="text" placeholder="AS15169" />
            </label>
            <label class="field">
              <span>Asset</span>
              <input id="asset" data-shodan-field type="text" placeholder="asset id" />
            </label>
            <label class="field">
              <span>Netblock</span>
              <input id="net" data-shodan-field type="text" placeholder="203.0.113.0/24" />
            </label>
            <label class="field">
              <span>Hostname</span>
              <input id="hostname" data-shodan-field type="text" placeholder="example.com" />
            </label>
            <label class="field">
              <span>Domain</span>
              <input id="domain" data-shodan-field type="text" placeholder="example.com" />
            </label>
            <label class="field">
              <span>Link</span>
              <input id="link" data-shodan-field type="text" placeholder="linked.example.com" />
            </label>
            <label class="field">
              <span>IP address</span>
              <input id="ip" data-shodan-field type="text" placeholder="203.0.113.10" />
            </label>
            <label class="field">
              <span>Country</span>
              <select id="country" data-shodan-field>${countryOptions}</select>
            </label>
            <label class="field">
              <span>Region / state</span>
              <input id="region" data-shodan-field type="text" placeholder="California" />
            </label>
            <label class="field">
              <span>State</span>
              <input id="state" data-shodan-field type="text" placeholder="CA" />
            </label>
            <label class="field">
              <span>Postal code</span>
              <input id="postal" data-shodan-field type="text" placeholder="94107" />
            </label>
            <label class="field">
              <span>City</span>
              <input id="city" data-shodan-field type="text" placeholder="Istanbul" />
            </label>
            <label class="field">
              <span>Geo coordinate</span>
              <input id="geo" data-shodan-field type="text" placeholder="37.7749,-122.4194" />
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Service fingerprint filters">
          <div class="row-head">
            <span class="label">Service fingerprint</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Port</span>
              <input id="port" data-shodan-field type="text" placeholder="443" />
            </label>
            <label class="field">
              <span>Product</span>
              <input id="product" data-shodan-field type="text" placeholder="nginx, OpenSSH, Apache httpd" />
            </label>
            <label class="field">
              <span>Version</span>
              <input id="version" data-shodan-field type="text" placeholder="1.24.0" />
            </label>
            <label class="field">
              <span>OS</span>
              <input id="os" data-shodan-field type="text" placeholder="Ubuntu" />
            </label>
            <label class="field">
              <span>CPE</span>
              <input id="cpe" data-shodan-field type="text" placeholder="cpe:/a:nginx:nginx" />
            </label>
            <label class="field">
              <span>Device type</span>
              <input id="device" data-shodan-field type="text" placeholder="router, webcam, firewall" />
            </label>
            <label class="field">
              <span>Banner hash</span>
              <input id="hash" data-shodan-field type="text" placeholder="-123456789" />
            </label>
            <label class="field">
              <span>Shodan module</span>
              <input id="shodanModule" data-shodan-field type="text" placeholder="http, ssl, ssh" />
            </label>
            <label class="field">
              <span>Scan ID</span>
              <input id="scan" data-shodan-field type="text" placeholder="scan id" />
            </label>
            <label class="field">
              <span>Tag</span>
              <input id="tag" data-shodan-field type="text" placeholder="cloud, self-signed" />
            </label>
          </div>
          <label class="toggle">
            <input id="hasIpv6" data-shodan-field type="checkbox" />
            <span>Require IPv6 metadata</span>
          </label>
        </section>

        <section class="lab-panel" aria-label="HTTP and page filters">
          <div class="row-head">
            <span class="label">HTTP and page</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>HTTP title</span>
              <input id="httpTitle" data-shodan-field type="text" placeholder="Dashboard" />
            </label>
            <label class="field">
              <span>HTTP status</span>
              <input id="httpStatus" data-shodan-field type="text" placeholder="200" />
            </label>
            <label class="field">
              <span>Server header</span>
              <input id="httpServer" data-shodan-field type="text" placeholder="nginx" />
            </label>
            <label class="field">
              <span>HTTP HTML text</span>
              <input id="html" data-shodan-field type="text" placeholder="Welcome to" />
            </label>
            <label class="field">
              <span>Component</span>
              <input id="httpComponent" data-shodan-field type="text" placeholder="jQuery, WordPress, React" />
            </label>
            <label class="field">
              <span>Component category</span>
              <input id="httpComponentCategory" data-shodan-field type="text" placeholder="cms, javascript-framework" />
            </label>
            <label class="field">
              <span>Favicon hash</span>
              <input id="httpFaviconHash" data-shodan-field type="text" placeholder="-247388890" />
            </label>
            <label class="field">
              <span>DOM hash</span>
              <input id="httpDomHash" data-shodan-field type="text" placeholder="123456789" />
            </label>
            <label class="field">
              <span>HTML hash</span>
              <input id="httpHtmlHash" data-shodan-field type="text" placeholder="123456789" />
            </label>
            <label class="field">
              <span>Headers hash</span>
              <input id="httpHeadersHash" data-shodan-field type="text" placeholder="123456789" />
            </label>
            <label class="field">
              <span>Robots hash</span>
              <input id="httpRobotsHash" data-shodan-field type="text" placeholder="123456789" />
            </label>
            <label class="field">
              <span>Server header hash</span>
              <input id="httpServerHash" data-shodan-field type="text" placeholder="123456789" />
            </label>
            <label class="field">
              <span>Title hash</span>
              <input id="httpTitleHash" data-shodan-field type="text" placeholder="123456789" />
            </label>
            <label class="field">
              <span>security.txt</span>
              <input id="httpSecuritytxt" data-shodan-field type="text" placeholder="mailto:security@example.com" />
            </label>
            <label class="field">
              <span>WAF</span>
              <input id="httpWaf" data-shodan-field type="text" placeholder="cloudflare, akamai" />
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Cloud and web tracking filters">
          <div class="row-head">
            <span class="label">Cloud and web stack</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>Cloud provider</span>
              <input id="cloudProvider" data-shodan-field type="text" placeholder="aws, azure, gcp" />
            </label>
            <label class="field">
              <span>Cloud region</span>
              <input id="cloudRegion" data-shodan-field type="text" placeholder="us-east-1" />
            </label>
            <label class="field">
              <span>Cloud service</span>
              <input id="cloudService" data-shodan-field type="text" placeholder="s3, ec2, appservice" />
            </label>
            <label class="field">
              <span>Google Analytics</span>
              <input id="googleAnalytics" data-shodan-field type="text" placeholder="UA-..., G-..." />
            </label>
            <label class="field">
              <span>Tag Manager</span>
              <input id="googleTagManager" data-shodan-field type="text" placeholder="GTM-..." />
            </label>
            <label class="field">
              <span>Google Ads</span>
              <input id="googleAds" data-shodan-field type="text" placeholder="AW-..." />
            </label>
            <label class="field">
              <span>Meta Pixel</span>
              <input id="metaPixel" data-shodan-field type="text" placeholder="pixel id" />
            </label>
            <label class="field">
              <span>TikTok Pixel</span>
              <input id="tiktokPixel" data-shodan-field type="text" placeholder="pixel id" />
            </label>
            <label class="field">
              <span>X Pixel</span>
              <input id="xPixel" data-shodan-field type="text" placeholder="pixel id" />
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="TLS certificate filters">
          <div class="row-head">
            <span class="label">TLS certificate</span>
          </div>
          <label class="toggle">
            <input id="sslEnabled" data-shodan-field type="checkbox" />
            <span>Require SSL/TLS metadata</span>
          </label>
          <div class="field-grid">
            <label class="field">
              <span>SSL text</span>
              <input id="sslText" data-shodan-field type="text" placeholder="certificate text" />
            </label>
            <label class="field">
              <span>Subject CN</span>
              <input id="sslSubject" data-shodan-field type="text" placeholder="example.com" />
            </label>
            <label class="field">
              <span>Issuer CN</span>
              <input id="sslIssuer" data-shodan-field type="text" placeholder="Let's Encrypt" />
            </label>
            <label class="field">
              <span>TLS / SSL version</span>
              <input id="sslVersion" data-shodan-field type="text" placeholder="TLSv1.2" />
            </label>
            <label class="field">
              <span>Cert fingerprint</span>
              <input id="sslFingerprint" data-shodan-field type="text" placeholder="SHA256 fingerprint" />
            </label>
            <label class="field wide">
              <span>JARM</span>
              <input id="jarm" data-shodan-field type="text" placeholder="29d29d00029d29d00042d43d000000..." />
            </label>
            <label class="field">
              <span>Expired cert</span>
              <select id="sslExpired" data-shodan-field>${booleanOptions}</select>
            </label>
            <label class="field">
              <span>Certificate algorithm</span>
              <input id="sslAlg" data-shodan-field type="text" placeholder="sha256WithRSAEncryption" />
            </label>
            <label class="field">
              <span>Certificate extension</span>
              <input id="sslCertExtension" data-shodan-field type="text" placeholder="subjectAltName" />
            </label>
            <label class="field">
              <span>Certificate serial</span>
              <input id="sslSerial" data-shodan-field type="text" placeholder="serial number" />
            </label>
            <label class="field">
              <span>Public key bits</span>
              <input id="sslPubkeyBits" data-shodan-field type="text" placeholder="2048" />
            </label>
            <label class="field">
              <span>Public key type</span>
              <input id="sslPubkeyType" data-shodan-field type="text" placeholder="rsa, ecdsa" />
            </label>
            <label class="field">
              <span>ALPN</span>
              <input id="sslAlpn" data-shodan-field type="text" placeholder="h2, http/1.1" />
            </label>
            <label class="field">
              <span>Cipher name</span>
              <input id="sslCipherName" data-shodan-field type="text" placeholder="TLS_AES_128_GCM_SHA256" />
            </label>
            <label class="field">
              <span>Cipher bits</span>
              <input id="sslCipherBits" data-shodan-field type="text" placeholder="128" />
            </label>
            <label class="field">
              <span>Cipher version</span>
              <input id="sslCipherVersion" data-shodan-field type="text" placeholder="TLSv1.3" />
            </label>
            <label class="field">
              <span>JA3S</span>
              <input id="sslJa3s" data-shodan-field type="text" placeholder="server JA3S fingerprint" />
            </label>
            <label class="field">
              <span>Chain count</span>
              <input id="sslChainCount" data-shodan-field type="text" placeholder="2" />
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Review filters">
          <div class="row-head">
            <span class="label">Review helpers</span>
            <span class="count">Defensive use</span>
          </div>
          <label class="toggle">
            <input id="screenshot" data-shodan-field type="checkbox" />
            <span>Require screenshots</span>
          </label>
          <label class="field">
            <span>Screenshot label</span>
            <select id="screenshotLabel" data-shodan-field>${screenshotLabelOptions}</select>
          </label>
          <label class="field">
            <span>Screenshot hash</span>
            <input id="screenshotHash" data-shodan-field type="text" placeholder="123456789" />
          </label>
          <label class="toggle">
            <input id="hasVuln" data-shodan-field type="checkbox" />
            <span>Require known vulnerability metadata</span>
          </label>
          <label class="field">
            <span>CVE filter</span>
            <input id="vuln" data-shodan-field type="text" placeholder="CVE-2024-12345" />
          </label>
        </section>

        <section class="lab-panel" aria-label="Protocol-specific Shodan filters">
          <div class="row-head">
            <span class="label">Protocol details</span>
            <span class="count">Niche but useful</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span>SSH HASSH</span>
              <input id="sshHassh" data-shodan-field type="text" placeholder="fingerprint" />
            </label>
            <label class="field">
              <span>SSH type</span>
              <input id="sshType" data-shodan-field type="text" placeholder="server" />
            </label>
            <label class="field">
              <span>SNMP name</span>
              <input id="snmpName" data-shodan-field type="text" placeholder="router-01" />
            </label>
            <label class="field">
              <span>SNMP contact</span>
              <input id="snmpContact" data-shodan-field type="text" placeholder="noc@example.com" />
            </label>
            <label class="field">
              <span>SNMP location</span>
              <input id="snmpLocation" data-shodan-field type="text" placeholder="datacenter" />
            </label>
            <label class="field">
              <span>Bitcoin IP</span>
              <input id="bitcoinIp" data-shodan-field type="text" placeholder="203.0.113.10" />
            </label>
            <label class="field">
              <span>Bitcoin IP count</span>
              <input id="bitcoinIpCount" data-shodan-field type="text" placeholder="25" />
            </label>
            <label class="field">
              <span>Bitcoin port</span>
              <input id="bitcoinPort" data-shodan-field type="text" placeholder="8333" />
            </label>
            <label class="field">
              <span>Bitcoin version</span>
              <input id="bitcoinVersion" data-shodan-field type="text" placeholder="/Satoshi:" />
            </label>
            <label class="field">
              <span>NTP IP</span>
              <input id="ntpIp" data-shodan-field type="text" placeholder="203.0.113.10" />
            </label>
            <label class="field">
              <span>NTP IP count</span>
              <input id="ntpIpCount" data-shodan-field type="text" placeholder="10" />
            </label>
            <label class="field">
              <span>NTP more</span>
              <input id="ntpMore" data-shodan-field type="text" placeholder="true" />
            </label>
            <label class="field">
              <span>NTP port</span>
              <input id="ntpPort" data-shodan-field type="text" placeholder="123" />
            </label>
            <label class="field">
              <span>Telnet do</span>
              <input id="telnetDo" data-shodan-field type="text" placeholder="option code" />
            </label>
            <label class="field">
              <span>Telnet don't</span>
              <input id="telnetDont" data-shodan-field type="text" placeholder="option code" />
            </label>
            <label class="field">
              <span>Telnet option</span>
              <input id="telnetOption" data-shodan-field type="text" placeholder="will, do, dont" />
            </label>
            <label class="field">
              <span>Telnet will</span>
              <input id="telnetWill" data-shodan-field type="text" placeholder="option code" />
            </label>
            <label class="field">
              <span>Telnet won't</span>
              <input id="telnetWont" data-shodan-field type="text" placeholder="option code" />
            </label>
          </div>
        </section>

        <section class="lab-panel" aria-label="Shodan presets">
          <div class="row-head">
            <span class="label">Presets</span>
          </div>
          <div class="preset-grid">
            <button class="preset-card" type="button" data-preset="owned-web">
              <strong>Owned web exposure</strong>
              <span>HTTPS services, titles, and screenshots inside your org or netblock.</span>
            </button>
            <button class="preset-card" type="button" data-preset="tls">
              <strong>TLS certificate review</strong>
              <span>Certificate subjects, issuers, fingerprints, and weak-version checks.</span>
            </button>
            <button class="preset-card" type="button" data-preset="remote">
              <strong>Remote access inventory</strong>
              <span>RDP, SSH, VPN, and admin surfaces for in-scope asset review.</span>
            </button>
            <button class="preset-card" type="button" data-preset="screens">
              <strong>Screenshot triage</strong>
              <span>Use screenshot labels to inspect visible exposed interfaces.</span>
            </button>
            <button class="preset-card" type="button" data-preset="vuln">
              <strong>Vulnerability triage</strong>
              <span>Known-vulnerability metadata, intended for owned or permitted scope.</span>
            </button>
            <button class="preset-card" type="button" data-preset="cloud">
              <strong>Cloud and ASN scope</strong>
              <span>Start from org, ISP, ASN, or CIDR before narrowing services.</span>
            </button>
            <button class="preset-card" type="button" data-preset="web-fingerprint">
              <strong>Web stack fingerprint</strong>
              <span>Favicon, framework, WAF, and page-hash fields for repeated app surfaces.</span>
            </button>
            <button class="preset-card" type="button" data-preset="protocols">
              <strong>Protocol metadata</strong>
              <span>SSH, SNMP, NTP, Telnet, and Bitcoin fields for inventory cleanup.</span>
            </button>
          </div>
        </section>

        <section class="lab-panel" aria-label="Raw Shodan filters">
          <div class="row-head">
            <span class="label">Raw filters</span>
            <span class="count">One per line</span>
          </div>
          <label class="field wide">
            <span>Manual Shodan filters</span>
            <textarea id="rawFilters" data-shodan-field rows="5" spellcheck="false" placeholder="has_ipv6:true&#10;ssl.jarm:...&#10;http.favicon.hash:-123456789"></textarea>
          </label>
          <div class="operator-palette" id="shodanFilterPalette">
            <button type="button" data-filter='all:"status page"'>all:</button>
            <button type="button" data-filter="has_ipv6:true">has_ipv6</button>
            <button type="button" data-filter="http.favicon.hash:-247388890">favicon hash</button>
            <button type="button" data-filter="http.component:WordPress">component</button>
            <button type="button" data-filter="cloud.provider:aws">cloud</button>
            <button type="button" data-filter="ssl.cert.expired:true">expired SSL</button>
            <button type="button" data-filter="ssh.hassh:">HASSH</button>
            <button type="button" data-filter="snmp.location:">SNMP</button>
            <button type="button" data-filter="tag:ics">tag</button>
            <button type="button" data-filter="vuln:CVE-YYYY-NNNN">CVE</button>
          </div>
          <p class="hint">Use raw filters for newer Shodan fields or complex patterns. The lab will keep them untouched.</p>
        </section>
      </form>

      <aside class="lab-output" aria-label="Generated Shodan query">
        <section class="query-block lab-sticky">
          <div class="row-head">
            <span class="label">Built Shodan query</span>
            <div class="row-actions">
              <button class="ghost small" id="copyQuery" type="button">Copy query</button>
              <button class="ghost small" id="copyCli" type="button">Copy CLI</button>
            </div>
          </div>
          <pre id="queryPreview" class="query-preview is-empty">Add terms or filters to build a Shodan query.</pre>
          <div class="engine-tiles dense lab-engines" id="shodanLinks"></div>
          <div class="lab-notes">
            <h2>Shodan quirks</h2>
            <ul id="queryNotes"></ul>
          </div>
          <p class="status-line" id="statusLine" role="status" aria-live="polite"></p>
        </section>
      </aside>
    </main>

    <section class="lab-panel operator-reference" aria-label="Shodan filter reference">
      <div class="row-head">
        <span class="label">Filter reference</span>
      </div>
      <div class="operator-table">
        ${FILTER_HELP.map(([filter, help]) => `<div><code>${filter}</code><span>${help}</span></div>`).join("")}
      </div>
    </section>
    ${renderSiteFooter()}
  </div>
`;

let state: ShodanState = { ...DEFAULT_STATE };

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
};

const themeToggle = byId<HTMLButtonElement>("themeToggle");
const themeToggleText = byId<HTMLSpanElement>("themeToggleText");
const queryPreview = byId<HTMLPreElement>("queryPreview");
const queryNotes = byId<HTMLUListElement>("queryNotes");
const shodanLinks = byId<HTMLDivElement>("shodanLinks");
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
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[data-shodan-field]")
    .forEach((field) => {
      if (field instanceof HTMLInputElement && field.type === "checkbox") {
        state = { ...state, [field.id]: field.checked };
      } else {
        state = { ...state, [field.id]: field.value };
      }
    });
};

const setField = (id: keyof ShodanState, value: string | boolean): void => {
  const field = byId<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(id);
  if (field instanceof HTMLInputElement && field.type === "checkbox") {
    field.checked = Boolean(value);
  } else {
    field.value = String(value);
  }
};

const appendRawFilter = (token: string): void => {
  const rawFilters = byId<HTMLTextAreaElement>("rawFilters");
  const current = rawFilters.value.trim();
  rawFilters.value = current ? `${current}\n${token}` : token;
  collectState();
  render();
  rawFilters.focus();
};

const buildQuery = (): BuiltShodanQuery => {
  const parts: string[] = [];
  const notes: string[] = [];
  const warnings: string[] = [];
  const banner = normalizeSpaces(state.bannerTerms);
  const phrases = splitLines(state.exactPhrases);

  if (banner) {
    parts.push(banner);
    notes.push("Plain words search Shodan's indexed banner/service data, not arbitrary live web pages.");
  }

  if (phrases.length) {
    parts.push(...phrases.map(rawTerm));
    notes.push(`Adds ${phrases.length} quoted exact phrase${phrases.length === 1 ? "" : "s"}.`);
  }

  const tokenMap: Array<[string, string, string]> = [
    ["org", state.org, "Limits by indexed organization owner."],
    ["isp", state.isp, "Limits by internet service provider."],
    ["asn", state.asn, "Limits by autonomous system number."],
    ["asset", state.asset, "Matches Shodan asset identifiers."],
    ["net", state.net, "Limits by CIDR/netblock."],
    ["hostname", state.hostname, "Matches hostnames and domains."],
    ["domain", state.domain, "Matches indexed domain metadata."],
    ["link", state.link, "Matches linked hostname metadata."],
    ["ip", state.ip, "Matches one indexed IP address."],
    ["country", state.country, "Limits by two-letter country code."],
    ["region", state.region, "Limits by region or state metadata."],
    ["state", state.state, "Limits by state metadata."],
    ["postal", state.postal, "Limits by postal code metadata."],
    ["city", state.city, "Limits by city metadata."],
    ["geo", state.geo, "Limits by latitude/longitude coordinate metadata."],
    ["port", state.port, "Limits to one service port."],
    ["product", state.product, "Matches Shodan's detected product field."],
    ["version", state.version, "Matches detected service version metadata."],
    ["os", state.os, "Matches detected operating-system metadata."],
    ["cpe", state.cpe, "Matches CPE identifiers when Shodan has them."],
    ["device", state.device, "Matches Shodan's device-type classification."],
    ["hash", state.hash, "Matches the hash of the indexed service banner."],
    ["shodan.module", state.shodanModule, "Matches the Shodan scanner module."],
    ["scan", state.scan, "Matches Shodan scan identifiers."],
    ["tag", state.tag, "Matches Shodan tags."],
    ["http.title", state.httpTitle, "Matches the HTTP page title."],
    ["http.status", state.httpStatus, "Matches HTTP response status."],
    ["http.server", state.httpServer, "Matches the HTTP Server header."],
    ["http.html", state.html, "Matches indexed HTTP HTML content."],
    ["http.component", state.httpComponent, "Matches detected web components."],
    ["http.component_category", state.httpComponentCategory, "Matches Shodan's web component category."],
    ["http.favicon.hash", state.httpFaviconHash, "Matches favicon hash metadata."],
    ["http.dom_hash", state.httpDomHash, "Matches DOM hash metadata."],
    ["http.html_hash", state.httpHtmlHash, "Matches HTML hash metadata."],
    ["http.headers_hash", state.httpHeadersHash, "Matches HTTP headers hash metadata."],
    ["http.robots_hash", state.httpRobotsHash, "Matches robots.txt hash metadata."],
    ["http.server_hash", state.httpServerHash, "Matches HTTP server-header hash metadata."],
    ["http.title_hash", state.httpTitleHash, "Matches HTTP title hash metadata."],
    ["http.securitytxt", state.httpSecuritytxt, "Matches security.txt metadata."],
    ["http.waf", state.httpWaf, "Matches web application firewall metadata."],
    ["cloud.provider", state.cloudProvider, "Matches cloud provider metadata."],
    ["cloud.region", state.cloudRegion, "Matches cloud region metadata."],
    ["cloud.service", state.cloudService, "Matches cloud service metadata."],
    ["google_analytics", state.googleAnalytics, "Matches Google Analytics identifiers."],
    ["google_tag_manager", state.googleTagManager, "Matches Google Tag Manager identifiers."],
    ["google_ads", state.googleAds, "Matches Google Ads identifiers."],
    ["meta_pixel", state.metaPixel, "Matches Meta Pixel identifiers."],
    ["tiktok_pixel", state.tiktokPixel, "Matches TikTok Pixel identifiers."],
    ["x_pixel", state.xPixel, "Matches X Pixel identifiers."],
    ["ssl", state.sslText, "Matches indexed SSL/TLS text metadata."],
    ["ssl.cert.subject.cn", state.sslSubject, "Matches certificate subject common name."],
    ["ssl.cert.issuer.cn", state.sslIssuer, "Matches certificate issuer common name."],
    ["ssl.version", state.sslVersion, "Matches SSL/TLS version metadata."],
    ["ssl.cert.fingerprint", state.sslFingerprint, "Matches certificate fingerprint metadata."],
    ["ssl.jarm", state.jarm, "Matches JARM TLS fingerprint metadata."],
    ["ssl.cert.expired", state.sslExpired, "Matches expired or unexpired certificate metadata."],
    ["ssl.cert.alg", state.sslAlg, "Matches certificate signature algorithm metadata."],
    ["ssl.cert.extension", state.sslCertExtension, "Matches certificate extension metadata."],
    ["ssl.cert.serial", state.sslSerial, "Matches certificate serial metadata."],
    ["ssl.cert.pubkey.bits", state.sslPubkeyBits, "Matches certificate public-key size."],
    ["ssl.cert.pubkey.type", state.sslPubkeyType, "Matches certificate public-key type."],
    ["ssl.alpn", state.sslAlpn, "Matches ALPN protocol metadata."],
    ["ssl.cipher.name", state.sslCipherName, "Matches negotiated cipher name metadata."],
    ["ssl.cipher.bits", state.sslCipherBits, "Matches negotiated cipher bit size."],
    ["ssl.cipher.version", state.sslCipherVersion, "Matches cipher protocol version."],
    ["ssl.ja3s", state.sslJa3s, "Matches JA3S TLS server fingerprint metadata."],
    ["ssl.chain_count", state.sslChainCount, "Matches certificate chain length metadata."],
    ["screenshot.label", state.screenshotLabel, "Matches Shodan's screenshot labels."],
    ["screenshot.hash", state.screenshotHash, "Matches screenshot perceptual/hash metadata."],
    ["vuln", state.vuln, "Matches a specific CVE in vulnerability metadata."],
    ["ssh.hassh", state.sshHassh, "Matches SSH HASSH fingerprint metadata."],
    ["ssh.type", state.sshType, "Matches SSH service type metadata."],
    ["snmp.name", state.snmpName, "Matches SNMP system-name metadata."],
    ["snmp.contact", state.snmpContact, "Matches SNMP contact metadata."],
    ["snmp.location", state.snmpLocation, "Matches SNMP location metadata."],
    ["bitcoin.ip", state.bitcoinIp, "Matches Bitcoin peer IP metadata."],
    ["bitcoin.ip_count", state.bitcoinIpCount, "Matches Bitcoin peer IP count metadata."],
    ["bitcoin.port", state.bitcoinPort, "Matches Bitcoin peer port metadata."],
    ["bitcoin.version", state.bitcoinVersion, "Matches Bitcoin version metadata."],
    ["ntp.ip", state.ntpIp, "Matches NTP peer IP metadata."],
    ["ntp.ip_count", state.ntpIpCount, "Matches NTP peer IP count metadata."],
    ["ntp.more", state.ntpMore, "Matches NTP more metadata."],
    ["ntp.port", state.ntpPort, "Matches NTP peer port metadata."],
    ["telnet.do", state.telnetDo, "Matches Telnet DO option metadata."],
    ["telnet.dont", state.telnetDont, "Matches Telnet DONT option metadata."],
    ["telnet.option", state.telnetOption, "Matches Telnet option metadata."],
    ["telnet.will", state.telnetWill, "Matches Telnet WILL option metadata."],
    ["telnet.wont", state.telnetWont, "Matches Telnet WONT option metadata."],
  ];

  for (const [filter, value, note] of tokenMap) {
    const token = filterToken(filter, value);
    if (token) {
      parts.push(token);
      notes.push(note);
    }
  }

  const boolTokens = [
    booleanFilter("has_ssl", state.sslEnabled),
    booleanFilter("has_ipv6", state.hasIpv6),
    booleanFilter("has_screenshot", state.screenshot),
    booleanFilter("has_vuln", state.hasVuln),
  ].filter(Boolean);
  parts.push(...boolTokens);

  if (state.sslEnabled) notes.push("Requires services where Shodan collected SSL/TLS fields.");
  if (state.hasIpv6) notes.push("Requires results where Shodan indexed IPv6 metadata.");
  if (state.screenshot) notes.push("Requires screenshot metadata, useful for visual triage.");
  if (state.hasVuln) notes.push("Requires known vulnerability metadata.");

  const raw = splitLines(state.rawFilters);
  if (raw.length) {
    parts.push(...raw);
    notes.push(`Appends ${raw.length} raw Shodan filter${raw.length === 1 ? "" : "s"} unchanged.`);
  }

  if (state.vuln || state.hasVuln) {
    warnings.push("Use vulnerability filters only for assets you own, administer, or have explicit permission to assess.");
    warnings.push("Shodan marks vuln searching as restricted on some plans and contexts, so website results and CLI/API behavior can differ.");
  }
  if (state.tag) {
    warnings.push("Shodan marks tag searching as restricted on some plans and contexts.");
  }
  if (state.screenshot || state.screenshotLabel) {
    warnings.push("Screenshots can expose sensitive interfaces; keep review and reporting in a permitted scope.");
  }
  if (
    !state.org &&
    !state.asn &&
    !state.asset &&
    !state.net &&
    !state.ip &&
    !state.hostname &&
    !state.domain &&
    (state.vuln || state.hasVuln || state.screenshotLabel)
  ) {
    warnings.push("Add an org, netblock, hostname, or IP scope before using sensitive triage filters.");
  }
  if (state.cloudProvider || state.cloudRegion || state.cloudService) {
    notes.push("Cloud filters depend on Shodan's provider metadata; combine them with org, ASN, netblock, or hostname for cleaner ownership review.");
  }
  if (parts.some((part) => /\s+:\s+|\s+:|:\s+/.test(part))) {
    warnings.push("Shodan filters need no spaces around the colon: use filter:value.");
  }
  if (parts.length) {
    notes.push("Some Shodan filters and searches may consume query credits depending on your account and endpoint.");
  }

  return {
    query: parts.join(" "),
    notes,
    warnings,
  };
};

const renderLinks = (query: string): void => {
  const hasQuery = query.trim().length > 0;
  const screenshotQuery = [query, "has_screenshot:true"].filter(Boolean).join(" ");
  const vulnQuery = [query, "has_vuln:true"].filter(Boolean).join(" ");
  const links = [
    {
      label: "Shodan Search",
      note: "Main web search",
      url: withQuery("https://www.shodan.io/search", { query }),
      enabled: hasQuery,
    },
    {
      label: "Screenshot Query",
      note: "Adds has_screenshot:true",
      url: withQuery("https://www.shodan.io/search", { query: screenshotQuery }),
      enabled: hasQuery,
    },
    {
      label: "Vulnerability Query",
      note: "Adds has_vuln:true",
      url: withQuery("https://www.shodan.io/search", { query: vulnQuery }),
      enabled: hasQuery,
    },
  ];

  shodanLinks.innerHTML = links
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
  const built = buildQuery();
  const hasQuery = built.query.trim().length > 0;

  queryPreview.textContent = hasQuery ? built.query : "Add terms or filters to build a Shodan query.";
  queryPreview.classList.toggle("is-empty", !hasQuery);
  renderLinks(built.query);

  const notes = [...built.notes, ...built.warnings.map((warning) => `Warning: ${warning}`)];
  queryNotes.innerHTML = notes.length
    ? notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")
    : "<li>Start with an org, netblock, hostname, product, port, or exact banner phrase.</li>";

  byId<HTMLButtonElement>("copyQuery").disabled = !hasQuery;
  byId<HTMLButtonElement>("copyCli").disabled = !hasQuery;
};

const applyPreset = (preset: string): void => {
  const presetPatches: Record<string, Partial<ShodanState>> = {
    "owned-web": {
      port: "443",
      sslEnabled: true,
      screenshot: true,
      httpTitle: "login",
    },
    tls: {
      sslEnabled: true,
      sslVersion: "TLSv1.2",
      port: "443",
    },
    remote: {
      port: "22",
      product: "OpenSSH",
    },
    screens: {
      screenshot: true,
      screenshotLabel: "login",
    },
    vuln: {
      hasVuln: true,
    },
    cloud: {
      cloudProvider: "aws",
      isp: "Amazon",
    },
    "web-fingerprint": {
      port: "443",
      sslEnabled: true,
      httpComponent: "WordPress",
      httpWaf: "cloudflare",
    },
    protocols: {
      port: "22",
      sshType: "server",
    },
  };
  const patches = presetPatches[preset] ?? {};

  state = { ...state, ...patches };
  Object.entries(patches).forEach(([key, value]) => setField(key as keyof ShodanState, value));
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
  .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[data-shodan-field]")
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

byId<HTMLDivElement>("shodanFilterPalette").addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
  if (button?.dataset.filter) appendRawFilter(button.dataset.filter);
});

byId<HTMLButtonElement>("clearShodan").addEventListener("click", () => {
  state = { ...DEFAULT_STATE };
  Object.entries(DEFAULT_STATE).forEach(([key, value]) => setField(key as keyof ShodanState, value));
  render();
  byId<HTMLTextAreaElement>("bannerTerms").focus();
});

byId<HTMLButtonElement>("copyQuery").addEventListener("click", () => {
  void copyText(buildQuery().query, "Shodan query copied.");
});

byId<HTMLButtonElement>("copyCli").addEventListener("click", () => {
  const query = buildQuery().query;
  void copyText(`shodan search ${shellQuote(query)}`, "Shodan CLI command copied.");
});

syncThemeToggle();
render();
byId<HTMLTextAreaElement>("bannerTerms").focus();
