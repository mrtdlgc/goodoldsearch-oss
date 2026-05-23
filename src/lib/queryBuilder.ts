import type { SearchQuery } from "./queryModel.js";

const trim = (value: string) => value.trim();
const normalizeSpaces = (value: string): string => trim(value).replace(/\s+/g, " ");

export const compact = (values: string[]): string[] =>
  values.map(normalizeSpaces).filter(Boolean);

export const quotePhrase = (value: string): string => {
  const v = normalizeSpaces(value);
  if (!v) return "";
  if (v.startsWith('"') && v.endsWith('"')) return v;
  return `"${v.replace(/"/g, '\\"')}"`;
};

export const searchToken = (value: string): string => {
  const v = normalizeSpaces(value);
  if (!v) return "";
  if (v.startsWith('"') && v.endsWith('"')) return v;
  return /\s/.test(v) ? quotePhrase(v) : v;
};

export const normalizeSite = (site: string): string =>
  normalizeSpaces(site)
    .replace(/^NOT\s+/i, "")
    .replace(/^-+/, "")
    .replace(/^site:/i, "")
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");

export const siteToken = (site: string): string => {
  const normalized = normalizeSite(site);
  return normalized ? `site:${normalized}` : "";
};

export const excludeSiteToken = (site: string): string => {
  const token = siteToken(site);
  return token ? `-${token}` : "";
};

export const excludeTermToken = (term: string): string => {
  const token = searchToken(term);
  return token ? `-${token}` : "";
};

export const normalizeFiletype = (filetype: string): string =>
  normalizeSpaces(filetype).replace(/^filetype:/i, "").replace(/^\./, "");

export const operatorToken = (operator: string, value: string): string => {
  const token = searchToken(
    normalizeSpaces(value).replace(new RegExp(`^${operator}:`, "i"), "")
  );
  return token ? `${operator}:${token}` : "";
};

export const isValidDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const buildPlainQuery = (query: SearchQuery): string => {
  const parts: string[] = [];

  if (query.text.trim()) {
    parts.push(query.exactPhrase ? quotePhrase(query.text) : query.text.trim());
  }

  parts.push(...compact(query.mustInclude).map(searchToken));

  const anyOf = compact(query.anyOf).map(searchToken);
  if (anyOf.length === 1) parts.push(anyOf[0]);
  if (anyOf.length > 1) parts.push(`(${anyOf.join(" OR ")})`);

  parts.push(...compact(query.excludeTerms).map(excludeTermToken));

  return parts.filter(Boolean).join(" ");
};

export const buildGenericQuery = (query: SearchQuery): string => {
  const parts: string[] = [buildPlainQuery(query)];

  parts.push(...compact(query.includeSites).map(siteToken));
  parts.push(...compact(query.excludeSites).map(excludeSiteToken));

  if (query.filetype?.trim()) {
    const filetype = normalizeFiletype(query.filetype);
    if (filetype) parts.push(`filetype:${filetype}`);
  }
  if (query.dateFrom?.trim() && isValidDate(query.dateFrom.trim())) {
    parts.push(`after:${query.dateFrom.trim()}`);
  }
  if (query.dateTo?.trim() && isValidDate(query.dateTo.trim())) {
    parts.push(`before:${query.dateTo.trim()}`);
  }
  if (query.titleContains?.trim()) {
    parts.push(operatorToken("intitle", query.titleContains));
  }
  if (query.urlContains?.trim()) {
    parts.push(operatorToken("inurl", query.urlContains));
  }

  return parts.filter(Boolean).join(" ");
};
