import { buildGenericQuery } from "../queryBuilder.js";
import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { withQuery } from "./utils.js";

export const buildGoogleVerbatim = (query: SearchQuery): BuiltSearch => {
  const q = buildGenericQuery(query);
  return {
    engine: "google-verbatim",
    label: "Google Verbatim",
    query: q,
    url: withQuery("https://www.google.com/search", {
      q,
      tbs: "li:1",
      pws: "0",
      hl: "en",
    }),
    warnings: ["Verbatim mode is stricter, but Google can still behave unexpectedly."],
  };
};
