import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildWebQuery, withQuery } from "./utils.js";

export const buildDuckDuckGo = (query: SearchQuery): BuiltSearch => {
  const q = buildWebQuery(query, {
    anyOf: "plain",
    date: false,
  });
  return {
    engine: "duckduckgo",
    label: "DuckDuckGo",
    query: q,
    url: withQuery("https://duckduckgo.com/", { q }),
    warnings: ["DuckDuckGo supports quotes, site:, -site:, filetype:, intitle:, and inurl:; date and Boolean OR are omitted."],
  };
};
