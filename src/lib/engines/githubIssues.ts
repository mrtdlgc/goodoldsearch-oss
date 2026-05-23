import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildGithubQuery, withQuery } from "./utils.js";

export const buildGithubIssues = (query: SearchQuery): BuiltSearch => {
  const q = buildGithubQuery(query, "issues");
  return {
    engine: "github-issues",
    label: "GitHub Issues",
    query: q,
    url: withQuery("https://github.com/search", { q, type: "issues" }),
    warnings: [
      "GitHub issue search ignores web-only operators such as site: and filetype:.",
    ],
  };
};
