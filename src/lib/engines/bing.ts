import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildWebQuery, withQuery } from "./utils.js";

export const buildBing = (query: SearchQuery): BuiltSearch => {
  const q = buildWebQuery(query, {
    date: false,
    excludeSites: "not",
    excludeTerms: "not",
    url: false,
  });
  return {
    engine: "bing",
    label: "Bing",
    query: q,
    url: withQuery("https://www.bing.com/search", { q }),
    warnings: [
      "Bing supports filetype:, intitle:, inbody:, site:, and Boolean-style filters, but not Google after:/before: operators.",
    ],
  };
};
