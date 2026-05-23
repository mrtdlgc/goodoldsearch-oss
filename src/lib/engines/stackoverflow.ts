import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildStackOverflowQuery, withQuery } from "./utils.js";

export const buildStackOverflow = (query: SearchQuery): BuiltSearch => {
  const q = buildStackOverflowQuery(query);
  return {
    engine: "stackoverflow",
    label: "Stack Overflow",
    query: q,
    url: withQuery("https://stackoverflow.com/search", { q }),
    warnings: [
      "Stack Overflow search has its own syntax and ignores most web-only operators.",
    ],
  };
};
