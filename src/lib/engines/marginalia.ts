import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildWebQuery, withQuery } from "./utils.js";

export const buildMarginalia = (query: SearchQuery): BuiltSearch => {
  // Marginalia's index is small-web focused and supports basic text plus
  // site: filters. Date, filetype, intitle:, inurl: are dropped.
  const q = buildWebQuery(query, {
    anyOf: "plain",
    excludeTerms: "dash",
    excludeSites: "skip",
    date: false,
    filetype: false,
    title: false,
    url: false,
  });
  return {
    engine: "marginalia",
    label: "Marginalia",
    query: q,
    url: withQuery("https://search.marginalia.nu/search", { query: q }),
    warnings: [
      "Marginalia indexes small, non-commercial, mostly text-only sites — most web operators are ignored.",
    ],
  };
};
