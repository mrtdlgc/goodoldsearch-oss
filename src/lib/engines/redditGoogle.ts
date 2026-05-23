import { buildGenericQuery, normalizeSite } from "../queryBuilder.js";
import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { withQuery } from "./utils.js";

const normalizeSubreddit = (subreddit: string): string =>
  subreddit.trim().replace(/^\/?r\//i, "").replace(/^\/+|\/+$/g, "");

export const buildRedditGoogle = (query: SearchQuery): BuiltSearch => {
  const target = query.subreddit?.trim()
    ? `reddit.com/r/${normalizeSubreddit(query.subreddit)}`
    : "reddit.com";

  const patched: SearchQuery = {
    ...query,
    includeSites: [...query.includeSites, normalizeSite(target)],
  };

  const q = buildGenericQuery(patched);
  return {
    engine: "reddit-google",
    label: "Reddit via Google",
    query: q,
    url: withQuery("https://www.google.com/search", {
      q,
      tbs: "li:1",
      pws: "0",
      hl: "en",
    }),
    warnings: ["This uses Google's Reddit index, which may be incomplete or delayed."],
  };
};
