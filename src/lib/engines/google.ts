import { buildGenericQuery } from "../queryBuilder.js";
import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { withQuery } from "./utils.js";

export const buildGoogle = (query: SearchQuery): BuiltSearch => {
  const q = buildGenericQuery(query);
  return {
    engine: "google",
    label: "Google",
    query: q,
    // udm=14 forces Google's "Web" tab, which omits AI Overview and the
    // generative panels. pws=0 disables personalization.
    url: withQuery("https://www.google.com/search", {
      q,
      udm: "14",
      pws: "0",
      hl: "en",
    }),
    warnings: [
      "Google may match quoted terms in hidden metadata, URLs, or stale indexed content. udm=14 forces the Web tab to skip AI Overview.",
    ],
  };
};
