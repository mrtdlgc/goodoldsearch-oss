import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildAlgoliaTextQuery, withQuery } from "./utils.js";

export const buildHn = (query: SearchQuery): BuiltSearch => {
  const q = buildAlgoliaTextQuery(query);
  return {
    engine: "hn",
    label: "Hacker News",
    query: q,
    url: withQuery("https://hn.algolia.com/", { q }),
    warnings: ["HN uses Algolia's plain query string; Boolean and web operators are omitted."],
  };
};
