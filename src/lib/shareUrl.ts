import { isValidDate } from "./queryBuilder.js";
import { defaultQuery, type RecipeId, type SearchQuery } from "./queryModel.js";

const VALID_RECIPES: RecipeId[] = [
  "exact",
  "old-google",
  "technical-error",
  "forums",
  "old-web",
  "docs",
  "exclude-sludge",
];

const VALID_ARXIV_FIELDS: NonNullable<SearchQuery["arxivField"]>[] = [
  "all",
  "ti",
  "abs",
  "au",
];

const splitParam = (value: string | null): string[] =>
  value
    ? value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

const setArray = (
  params: URLSearchParams,
  key: string,
  values: string[]
): void => {
  if (values.length) params.set(key, values.join(","));
};

export const encodeQuery = (query: SearchQuery): string => {
  const params = new URLSearchParams();

  if (query.text) params.set("q", query.text);
  if (query.recipe !== "exact") params.set("r", query.recipe);
  if (!query.exactPhrase) params.set("exact", "0");
  setArray(params, "must", query.mustInclude);
  setArray(params, "any", query.anyOf);
  setArray(params, "not", query.excludeTerms);
  setArray(params, "site", query.includeSites);
  setArray(params, "xsite", query.excludeSites);
  if (query.filetype) params.set("ft", query.filetype);
  if (query.dateFrom) params.set("from", query.dateFrom);
  if (query.dateTo) params.set("to", query.dateTo);
  if (query.titleContains) params.set("title", query.titleContains);
  if (query.urlContains) params.set("url", query.urlContains);
  if (query.subreddit) params.set("sub", query.subreddit);
  setArray(params, "so", query.stackOverflowTags);
  if (query.arxivField && query.arxivField !== "all") {
    params.set("arxiv", query.arxivField);
  }

  return params.toString();
};

export const decodeQuery = (search: string): SearchQuery => {
  const params = new URLSearchParams(search);
  const q = defaultQuery();

  const text = params.get("q");
  if (text) q.text = text;

  const recipe = params.get("r");
  if (recipe && (VALID_RECIPES as string[]).includes(recipe)) {
    q.recipe = recipe as RecipeId;
  }

  if (params.get("exact") === "0") q.exactPhrase = false;

  q.mustInclude = splitParam(params.get("must"));
  q.anyOf = splitParam(params.get("any"));
  q.excludeTerms = splitParam(params.get("not"));
  q.includeSites = splitParam(params.get("site"));
  q.excludeSites = splitParam(params.get("xsite"));

  const ft = params.get("ft");
  if (ft) q.filetype = ft;

  const from = params.get("from");
  if (from && isValidDate(from)) q.dateFrom = from;

  const to = params.get("to");
  if (to && isValidDate(to)) q.dateTo = to;

  const title = params.get("title");
  if (title) q.titleContains = title;

  const url = params.get("url");
  if (url) q.urlContains = url;

  const sub = params.get("sub");
  if (sub) q.subreddit = sub;

  q.stackOverflowTags = splitParam(params.get("so"));

  const arxiv = params.get("arxiv");
  if (
    arxiv &&
    (VALID_ARXIV_FIELDS as string[]).includes(arxiv)
  ) {
    q.arxivField = arxiv as SearchQuery["arxivField"];
  }

  return q;
};

export const buildShareUrl = (query: SearchQuery, location: Location): string => {
  const encoded = encodeQuery(query);
  const base = `${location.origin}${location.pathname}`;
  return encoded ? `${base}?${encoded}` : base;
};
