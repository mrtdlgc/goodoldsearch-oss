import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildAlgoliaTextQuery, withQuery } from "./utils.js";

export const buildWayback = (query: SearchQuery): BuiltSearch => {
  // The Internet Archive's search endpoint takes a plain query; it does
  // not parse web search operators. Use the same plain-text shape as
  // Algolia (text + must + any + drops quotes and Booleans).
  const text = buildAlgoliaTextQuery(query);
  const q = text ? `mediatype:web AND (${text})` : "mediatype:web";
  return {
    engine: "wayback",
    label: "Wayback Machine",
    query: q,
    url: withQuery("https://archive.org/search", { query: q }),
    warnings: [
      "Wayback searches the Internet Archive's web captures; URL-style operators (site:, filetype:, dates) are dropped.",
    ],
  };
};
