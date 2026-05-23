import type { RecipeId, SearchQuery } from "./queryModel.js";

export const DEFAULT_SLUDGE_BLOCKLIST = [
  "pinterest.com",
  "quora.com",
  "medium.com",
  "dev.to",
  "forbes.com",
  "wikihow.com",
];

export type ApplyRecipeOptions = {
  sludgeBlocklist?: string[];
  sludgeExcludeTerms?: string[];
};

const unique = (values: string[]): string[] =>
  Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));

export const applyRecipe = (
  query: SearchQuery,
  recipe: RecipeId,
  options: ApplyRecipeOptions = {}
): SearchQuery => {
  const next: SearchQuery = {
    ...query,
    recipe,
    mustInclude: [...query.mustInclude],
    anyOf: [...query.anyOf],
    excludeTerms: [...query.excludeTerms],
    includeSites: [...query.includeSites],
    excludeSites: [...query.excludeSites],
    stackOverflowTags: [...query.stackOverflowTags],
  };

  // Only recipes whose defining behavior is literal-phrase search force
  // exactPhrase. Recipes that are orthogonal to it (old-web, docs,
  // exclude-sludge) leave the user's toggle alone.
  if (recipe === "exact" || recipe === "old-google" || recipe === "technical-error") {
    next.exactPhrase = true;
  }

  if (recipe === "technical-error") {
    next.githubScope = "issues";
  }

  if (recipe === "old-web") {
    if (!next.dateTo) next.dateTo = "2022-01-01";
  }

  if (recipe === "docs") {
    if (!next.filetype) next.filetype = "pdf";
  }

  if (recipe === "exclude-sludge") {
    const blocklist = options.sludgeBlocklist ?? DEFAULT_SLUDGE_BLOCKLIST;
    next.excludeSites = unique([...next.excludeSites, ...blocklist]);
    next.excludeTerms = unique([
      ...next.excludeTerms,
      ...(options.sludgeExcludeTerms ?? []),
    ]);
  }

  return next;
};

export const RECIPE_DESCRIPTIONS: Record<RecipeId, string> = {
  exact:
    "Quotes the whole input for a literal phrase search. Best when you already know the exact wording.",
  "old-google":
    "Quotes the phrase, disables personalization on Google links, and puts stricter engines first.",
  "technical-error":
    "Quotes the full error and pushes developer destinations like GitHub Issues, Stack Overflow, and Hacker News.",
  forums:
    "Keeps the query literal and prioritizes human discussion: Reddit through Google, HN, and Stack Overflow.",
  "old-web":
    "Adds a before: date filter so you can find older docs, historical pages, and pre-AI-era writing.",
  docs:
    "Starts with filetype:pdf for manuals, official documents, papers, and long-form references.",
  "exclude-sludge":
    "Adds editable exclusions for low-value domains, paths, and recurring junk terms.",
};
