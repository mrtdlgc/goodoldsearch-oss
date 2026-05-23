import { normalizeSite } from "./queryBuilder.js";
import { DEFAULT_SLUDGE_BLOCKLIST } from "./recipes.js";

const STORAGE_KEY = "exact-search-blocklist";
const SITE_OPERATOR_RE = /^site:/i;
const URL_RE = /^https?:\/\//i;
const DOMAIN_OR_PATH_RE =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,}(?::\d+)?(?:\/[^\s]*)?$/i;

export type BlocklistParts = {
  sites: string[];
  terms: string[];
};

const dedupe = (values: string[]): string[] => Array.from(new Set(values));

const stripExclusionPrefix = (raw: string): string =>
  raw
    .trim()
    .replace(/^NOT\s+/i, "")
    .replace(/^-+/, "")
    .trim();

const normalizeSiteCandidate = (raw: string): string => {
  const normalized = normalizeSite(raw);
  return normalized && DOMAIN_OR_PATH_RE.test(normalized) ? normalized : "";
};

export const isBlocklistSiteEntry = (entry: string): boolean =>
  Boolean(normalizeSiteCandidate(entry));

export const normalizeBlocklistEntry = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("#")) return "";

  const value = stripExclusionPrefix(trimmed);
  if (!value) return "";

  if (SITE_OPERATOR_RE.test(value)) {
    return normalizeSiteCandidate(value.replace(SITE_OPERATOR_RE, ""));
  }

  if (URL_RE.test(value) || DOMAIN_OR_PATH_RE.test(normalizeSite(value))) {
    const site = normalizeSiteCandidate(value);
    if (site) return site;
  }

  return value;
};

export const sanitizeDomain = (raw: string): string => {
  const normalized = normalizeBlocklistEntry(raw);
  return isBlocklistSiteEntry(normalized) ? normalized : "";
};

export const normalizeBlocklist = (entries: string[]): string[] =>
  dedupe(entries.map(normalizeBlocklistEntry).filter(Boolean));

export const splitBlocklistEntries = (entries: string[]): BlocklistParts => {
  const normalized = normalizeBlocklist(entries);
  const sites: string[] = [];
  const terms: string[] = [];

  for (const entry of normalized) {
    if (isBlocklistSiteEntry(entry)) {
      sites.push(normalizeSite(entry));
    } else {
      terms.push(entry);
    }
  }

  return {
    sites: dedupe(sites),
    terms: dedupe(terms),
  };
};

export const splitBlocklistText = (value: string): string[] => {
  const hasLineBreaks = /\r?\n/.test(value);
  return value.split(hasLineBreaks ? /\r?\n/ : ",");
};

export const loadBlocklist = (): string[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as unknown;
      if (Array.isArray(parsed)) return normalizeBlocklist(parsed as string[]);
    }
  } catch {
    // Ignore malformed storage and fall back to defaults.
  }
  return [...DEFAULT_SLUDGE_BLOCKLIST];
};

export const saveBlocklist = (entries: string[]): string[] => {
  const cleaned = normalizeBlocklist(entries);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // Storage can be unavailable under some privacy settings or file:// runs.
  }
  return cleaned;
};

export const resetBlocklist = (): string[] => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable under some privacy settings or file:// runs.
  }
  return [...DEFAULT_SLUDGE_BLOCKLIST];
};
