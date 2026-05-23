import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildArxivUiQuery, withQuery } from "./utils.js";

const FIELD_TO_SEARCH_TYPE: Record<NonNullable<SearchQuery["arxivField"]>, string> = {
  all: "all",
  ti: "title",
  abs: "abstract",
  au: "author",
};

export const buildArxiv = (query: SearchQuery): BuiltSearch => {
  const field = query.arxivField ?? "all";
  const q = buildArxivUiQuery(query);
  return {
    engine: "arxiv",
    label: "arXiv",
    query: q,
    url: withQuery("https://arxiv.org/search/", {
      query: q,
      searchtype: FIELD_TO_SEARCH_TYPE[field],
      source: "header",
    }),
    warnings: ["arXiv uses a selected search type instead of general web operators."],
  };
};
