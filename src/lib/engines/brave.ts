import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildWebQuery, withQuery } from "./utils.js";

export const buildBrave = (query: SearchQuery): BuiltSearch => {
  const q = buildWebQuery(query, {
    date: false,
    excludeSites: "not",
  });
  return {
    engine: "brave",
    label: "Brave",
    query: q,
    url: withQuery("https://search.brave.com/search", { q }),
    warnings: [
      "Brave supports filetype:, intitle:, inurl:, site:, +, -, AND, OR, and NOT; Google date operators are omitted.",
    ],
  };
};
