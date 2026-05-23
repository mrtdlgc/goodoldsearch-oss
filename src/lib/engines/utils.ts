import {
  compact,
  excludeTermToken,
  operatorToken,
  quotePhrase,
  searchToken,
  siteToken,
  isValidDate,
  normalizeFiletype,
} from "../queryBuilder.js";
import type { SearchQuery } from "../queryModel.js";

export const withQuery = (base: string, params: Record<string, string>): string => {
  const url = new URL(base);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
};

type TextQueryOptions = {
  anyOf?: "or" | "plain" | "skip";
  excludeTerms?: "dash" | "not" | "skip";
  quoteText?: boolean;
};

const buildTextQuery = (
  query: SearchQuery,
  {
    anyOf = "or",
    excludeTerms = "dash",
    quoteText = query.exactPhrase,
  }: TextQueryOptions = {}
): string => {
  const parts: string[] = [];

  if (query.text.trim()) {
    parts.push(quoteText ? quotePhrase(query.text) : query.text.trim());
  }

  parts.push(...compact(query.mustInclude).map(searchToken));

  const anyOfTerms = compact(query.anyOf).map(searchToken);
  if (anyOf === "or") {
    if (anyOfTerms.length === 1) parts.push(anyOfTerms[0]);
    if (anyOfTerms.length > 1) parts.push(`(${anyOfTerms.join(" OR ")})`);
  } else if (anyOf === "plain") {
    parts.push(...anyOfTerms);
  }

  const excludes = compact(query.excludeTerms).map(searchToken);
  if (excludeTerms === "dash") {
    parts.push(...compact(query.excludeTerms).map(excludeTermToken));
  } else if (excludeTerms === "not") {
    parts.push(...excludes.map((term) => `NOT ${term}`));
  }

  return parts.filter(Boolean).join(" ");
};

type WebQueryOptions = TextQueryOptions & {
  date?: boolean;
  excludeSites?: "dash" | "not" | "skip";
  filetype?: boolean;
  includeSites?: boolean;
  title?: boolean;
  url?: boolean;
};

export const buildWebQuery = (
  query: SearchQuery,
  {
    date = false,
    excludeSites = "dash",
    filetype = true,
    includeSites = true,
    title = true,
    url = true,
    ...textOptions
  }: WebQueryOptions = {}
): string => {
  const parts: string[] = [buildTextQuery(query, textOptions)];

  if (includeSites) {
    parts.push(...compact(query.includeSites).map(siteToken));
  }

  const excludedSites = compact(query.excludeSites).map(siteToken);
  if (excludeSites === "dash") {
    parts.push(...excludedSites.map((site) => `-${site}`));
  } else if (excludeSites === "not") {
    parts.push(...excludedSites.map((site) => `NOT ${site}`));
  }

  if (filetype && query.filetype?.trim()) {
    const normalizedFiletype = normalizeFiletype(query.filetype);
    if (normalizedFiletype) parts.push(`filetype:${normalizedFiletype}`);
  }
  if (date && query.dateFrom?.trim() && isValidDate(query.dateFrom.trim())) {
    parts.push(`after:${query.dateFrom.trim()}`);
  }
  if (date && query.dateTo?.trim() && isValidDate(query.dateTo.trim())) {
    parts.push(`before:${query.dateTo.trim()}`);
  }
  if (title && query.titleContains?.trim()) {
    parts.push(operatorToken("intitle", query.titleContains));
  }
  if (url && query.urlContains?.trim()) {
    parts.push(operatorToken("inurl", query.urlContains));
  }

  return parts.filter(Boolean).join(" ");
};

export const buildAlgoliaTextQuery = (query: SearchQuery): string =>
  buildTextQuery(query, {
    anyOf: "plain",
    excludeTerms: "skip",
    quoteText: false,
  });

export const buildGithubQuery = (
  query: SearchQuery,
  kind: "code" | "issues"
): string => {
  const parts = [
    buildTextQuery(query, {
      anyOf: "or",
      excludeTerms: "not",
      quoteText: query.exactPhrase,
    }),
  ];

  if (kind === "issues") {
    parts.push("is:issue");
    if (query.dateFrom && isValidDate(query.dateFrom)) {
      parts.push(`created:>=${query.dateFrom}`);
    }
    if (query.dateTo && isValidDate(query.dateTo)) {
      parts.push(`created:<=${query.dateTo}`);
    }
  }

  return parts.filter(Boolean).join(" ");
};

export const buildStackOverflowQuery = (query: SearchQuery): string => {
  const tags = query.stackOverflowTags
    .map((tag) => tag.trim().replace(/^\[|\]$/g, ""))
    .filter(Boolean)
    .map((tag) => `[${tag}]`);

  const parts = [
    buildTextQuery(query, {
      anyOf: "plain",
      excludeTerms: "dash",
      quoteText: query.exactPhrase,
    }),
    ...tags,
  ];
  const dateFrom = query.dateFrom && isValidDate(query.dateFrom) ? query.dateFrom : undefined;
  const dateTo = query.dateTo && isValidDate(query.dateTo) ? query.dateTo : undefined;
  if (dateFrom || dateTo) {
    parts.push(`created:${dateFrom ?? "*"}..${dateTo ?? "*"}`);
  }

  return parts.filter(Boolean).join(" ");
};

export const buildArxivUiQuery = (query: SearchQuery): string =>
  buildTextQuery(query, {
    anyOf: "plain",
    excludeTerms: "skip",
    quoteText: query.exactPhrase,
  });
