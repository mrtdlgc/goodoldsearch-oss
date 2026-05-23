export type RecipeId =
  | "exact"
  | "old-google"
  | "technical-error"
  | "forums"
  | "old-web"
  | "docs"
  | "exclude-sludge";

export type EngineId =
  | "google"
  | "google-verbatim"
  | "bing"
  | "brave"
  | "duckduckgo"
  | "kagi"
  | "marginalia"
  | "mojeek"
  | "hn"
  | "github-code"
  | "github-issues"
  | "stackoverflow"
  | "reddit-google"
  | "arxiv"
  | "google-scholar"
  | "wayback";

export type SearchQuery = {
  text: string;
  recipe: RecipeId;
  exactPhrase: boolean;
  mustInclude: string[];
  anyOf: string[];
  excludeTerms: string[];
  includeSites: string[];
  excludeSites: string[];
  filetype?: string;
  dateFrom?: string;
  dateTo?: string;
  titleContains?: string;
  urlContains?: string;
  subreddit?: string;
  stackOverflowTags: string[];
  githubScope?: "code" | "issues" | "repos";
  arxivField?: "all" | "ti" | "abs" | "au";
};

export type BuiltSearch = {
  engine: EngineId;
  label: string;
  query: string;
  url: string;
  warnings: string[];
};

export const defaultQuery = (): SearchQuery => ({
  text: "",
  recipe: "exact",
  exactPhrase: true,
  mustInclude: [],
  anyOf: [],
  excludeTerms: [],
  includeSites: [],
  excludeSites: [],
  stackOverflowTags: [],
  githubScope: "issues",
  arxivField: "all",
});

export const RECIPE_LABELS: Record<RecipeId, string> = {
  exact: "Exact",
  "old-google": "Old Google",
  "technical-error": "Technical Error",
  forums: "Forums",
  "old-web": "Old Web",
  docs: "PDFs / Docs",
  "exclude-sludge": "Exclude Sludge",
};
