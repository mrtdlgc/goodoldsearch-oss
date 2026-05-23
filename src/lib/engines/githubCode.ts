import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildGithubQuery, withQuery } from "./utils.js";

export const buildGithubCode = (query: SearchQuery): BuiltSearch => {
  const q = buildGithubQuery(query, "code");
  return {
    engine: "github-code",
    label: "GitHub Code",
    query: q,
    url: withQuery("https://github.com/search", { q, type: "code" }),
    warnings: [
      "GitHub code search supports qualifiers like repo:, org:, path:, and language:.",
    ],
  };
};
