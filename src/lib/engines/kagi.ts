import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildWebQuery, withQuery } from "./utils.js";

export const buildKagi = (query: SearchQuery): BuiltSearch => {
  const q = buildWebQuery(query, {
    date: false,
  });
  return {
    engine: "kagi",
    label: "Kagi",
    query: q,
    url: withQuery("https://kagi.com/search", { q }),
    warnings: ["Kagi supports filetype:, site:, inurl:, intitle:, quotes, Boolean operators, +, and -; Google date operators are omitted."],
  };
};
