import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildWebQuery, withQuery } from "./utils.js";

export const buildMojeek = (query: SearchQuery): BuiltSearch => {
  // Mojeek runs its own crawler and supports quotes, site:, -site:,
  // filetype:, intitle:, inurl:, and Boolean operators. It does not honor
  // Google-style after:/before: dates.
  const q = buildWebQuery(query, {
    date: false,
  });
  return {
    engine: "mojeek",
    label: "Mojeek",
    query: q,
    url: withQuery("https://www.mojeek.com/search", { q }),
    warnings: [
      "Mojeek uses its own independent index; Google after:/before: operators are omitted.",
    ],
  };
};
