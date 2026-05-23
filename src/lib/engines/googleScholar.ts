import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { isValidDate } from "../queryBuilder.js";
import { buildWebQuery, withQuery } from "./utils.js";

const yearOf = (date: string | undefined): string | undefined => {
  if (!date || !isValidDate(date)) return undefined;
  return date.slice(0, 4);
};

export const buildGoogleScholar = (query: SearchQuery): BuiltSearch => {
  // Scholar supports quotes, site:, -site:, -term, intitle:; filetype: is
  // honored too. It uses as_ylo/as_yhi for year ranges instead of
  // after:/before:.
  const q = buildWebQuery(query, {
    date: false,
    url: false,
  });
  const ylo = yearOf(query.dateFrom);
  const yhi = yearOf(query.dateTo);
  return {
    engine: "google-scholar",
    label: "Google Scholar",
    query: q,
    url: withQuery("https://scholar.google.com/scholar", {
      q,
      hl: "en",
      ...(ylo ? { as_ylo: ylo } : {}),
      ...(yhi ? { as_yhi: yhi } : {}),
    }),
    warnings: [
      "Scholar narrows by year (as_ylo/as_yhi) rather than full dates; inurl: is dropped.",
    ],
  };
};
