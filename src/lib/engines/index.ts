export { buildArxiv } from "./arxiv.js";
export { buildBing } from "./bing.js";
export { buildBrave } from "./brave.js";
export { buildDuckDuckGo } from "./duckduckgo.js";
export { buildGithubCode } from "./githubCode.js";
export { buildGithubIssues } from "./githubIssues.js";
export { buildGoogle } from "./google.js";
export { buildGoogleScholar } from "./googleScholar.js";
export { buildGoogleVerbatim } from "./googleVerbatim.js";
export { buildHn } from "./hn.js";
export { buildKagi } from "./kagi.js";
export { buildMarginalia } from "./marginalia.js";
export { buildMojeek } from "./mojeek.js";
export { buildRedditGoogle } from "./redditGoogle.js";
export { buildStackOverflow } from "./stackoverflow.js";
export { buildWayback } from "./wayback.js";

import type { BuiltSearch, SearchQuery } from "../queryModel.js";
import { buildArxiv } from "./arxiv.js";
import { buildBing } from "./bing.js";
import { buildBrave } from "./brave.js";
import { buildDuckDuckGo } from "./duckduckgo.js";
import { buildGithubCode } from "./githubCode.js";
import { buildGithubIssues } from "./githubIssues.js";
import { buildGoogle } from "./google.js";
import { buildGoogleScholar } from "./googleScholar.js";
import { buildGoogleVerbatim } from "./googleVerbatim.js";
import { buildHn } from "./hn.js";
import { buildKagi } from "./kagi.js";
import { buildMarginalia } from "./marginalia.js";
import { buildMojeek } from "./mojeek.js";
import { buildRedditGoogle } from "./redditGoogle.js";
import { buildStackOverflow } from "./stackoverflow.js";
import { buildWayback } from "./wayback.js";

export const buildAllEngines = (query: SearchQuery): BuiltSearch[] => [
  buildGoogle(query),
  buildGoogleVerbatim(query),
  buildBrave(query),
  buildKagi(query),
  buildDuckDuckGo(query),
  buildBing(query),
  buildMarginalia(query),
  buildMojeek(query),
  buildHn(query),
  buildGithubIssues(query),
  buildGithubCode(query),
  buildStackOverflow(query),
  buildRedditGoogle(query),
  buildArxiv(query),
  buildGoogleScholar(query),
  buildWayback(query),
];
