import { buildAllEngines } from "../dist/assets/lib/engines/index.js";
import { defaultQuery } from "../dist/assets/lib/queryModel.js";
import { applyRecipe } from "../dist/assets/lib/recipes.js";
import { buildGenericQuery } from "../dist/assets/lib/queryBuilder.js";
import { encodeQuery, decodeQuery } from "../dist/assets/lib/shareUrl.js";

const live = process.argv.includes("--live");
const strictLive = process.argv.includes("--strict-live");

const expectedHosts = new Map([
  ["google", "www.google.com"],
  ["google-verbatim", "www.google.com"],
  ["bing", "www.bing.com"],
  ["brave", "search.brave.com"],
  ["duckduckgo", "duckduckgo.com"],
  ["kagi", "kagi.com"],
  ["marginalia", "search.marginalia.nu"],
  ["mojeek", "www.mojeek.com"],
  ["hn", "hn.algolia.com"],
  ["github-code", "github.com"],
  ["github-issues", "github.com"],
  ["stackoverflow", "stackoverflow.com"],
  ["reddit-google", "www.google.com"],
  ["arxiv", "arxiv.org"],
  ["google-scholar", "scholar.google.com"],
  ["wayback", "archive.org"],
]);

const query = applyRecipe(
  {
    ...defaultQuery(),
    text: "TypeError: crypto.hash is not a function",
    mustInclude: ["node"],
    anyOf: ["vite", "vitest"],
    excludeTerms: ["beginner guide"],
    includeSites: ["github.com"],
    excludeSites: ["medium.com"],
    filetype: "pdf",
    dateFrom: "2024-01-01",
    dateTo: "2025-01-01",
    titleContains: "release notes",
    urlContains: "docs",
    subreddit: "typescript",
    stackOverflowTags: ["node.js", "vite"],
    arxivField: "abs",
  },
  "technical-error"
);

const engines = buildAllEngines(query);
const engineById = new Map(engines.map((engine) => [engine.engine, engine]));
const ids = new Set(engines.map((engine) => engine.engine));
const failures = [];

const getEngine = (id) => {
  const engine = engineById.get(id);
  if (!engine) failures.push(`${id}: missing engine`);
  return engine;
};

const assertIncludes = (engine, tokens) => {
  for (const token of tokens) {
    if (!engine.query.includes(token)) {
      failures.push(`${engine.engine}: expected query to include ${token}`);
    }
  }
};

const assertExcludes = (engine, tokens) => {
  for (const token of tokens) {
    if (engine.query.includes(token)) {
      failures.push(`${engine.engine}: query should not include ${token}`);
    }
  }
};

for (const [id, host] of expectedHosts) {
  const engine = getEngine(id);
  if (!engine) continue;

  let url;
  try {
    url = new URL(engine.url);
  } catch {
    failures.push(`${id}: invalid URL ${engine.url}`);
    continue;
  }

  if (url.hostname !== host) failures.push(`${id}: expected host ${host}, got ${url.hostname}`);
  if (!engine.query.trim()) failures.push(`${id}: generated query is empty`);
}

if (ids.size !== expectedHosts.size) {
  failures.push(`expected ${expectedHosts.size} engines, got ${ids.size}`);
}

const webGoogle = getEngine("google");
if (webGoogle) {
  assertIncludes(webGoogle, [
    '"TypeError: crypto.hash is not a function"',
    "(vite OR vitest)",
    '-"beginner guide"',
    "site:github.com",
    "-site:medium.com",
    "filetype:pdf",
    "after:2024-01-01",
    "before:2025-01-01",
    'intitle:"release notes"',
    "inurl:docs",
  ]);
}

const googleVerbatim = getEngine("google-verbatim");
if (googleVerbatim) {
  const url = new URL(googleVerbatim.url);
  if (url.searchParams.get("tbs") !== "li:1") {
    failures.push("google-verbatim: expected tbs=li:1");
  }
  if (url.searchParams.get("pws") !== "0") {
    failures.push("google-verbatim: expected pws=0");
  }
}

const bing = getEngine("bing");
if (bing) {
  assertIncludes(bing, [
    '"TypeError: crypto.hash is not a function"',
    "(vite OR vitest)",
    'NOT "beginner guide"',
    "site:github.com",
    "NOT site:medium.com",
    "filetype:pdf",
    'intitle:"release notes"',
  ]);
  assertExcludes(bing, ["after:", "before:", "inurl:"]);
}

const brave = getEngine("brave");
if (brave) {
  assertIncludes(brave, [
    "(vite OR vitest)",
    "site:github.com",
    "NOT site:medium.com",
    "filetype:pdf",
    'intitle:"release notes"',
    "inurl:docs",
  ]);
  assertExcludes(brave, ["after:", "before:"]);
}

const duckduckgo = getEngine("duckduckgo");
if (duckduckgo) {
  assertIncludes(duckduckgo, [
    '"TypeError: crypto.hash is not a function"',
    "vite",
    "vitest",
    '-"beginner guide"',
    "site:github.com",
    "-site:medium.com",
    "filetype:pdf",
    'intitle:"release notes"',
    "inurl:docs",
  ]);
  assertExcludes(duckduckgo, [" OR ", "after:", "before:"]);
}

const kagi = getEngine("kagi");
if (kagi) {
  assertIncludes(kagi, [
    "(vite OR vitest)",
    "site:github.com",
    "-site:medium.com",
    "filetype:pdf",
    'intitle:"release notes"',
    "inurl:docs",
  ]);
  assertExcludes(kagi, ["after:", "before:"]);
}

const hn = getEngine("hn");
if (hn) {
  assertIncludes(hn, ["TypeError: crypto.hash is not a function", "node", "vite", "vitest"]);
  assertExcludes(hn, ['"', " OR ", "-", "site:", "filetype:", "after:", "before:", "intitle:", "inurl:"]);
}

const githubIssues = getEngine("github-issues");
if (githubIssues) {
  assertIncludes(githubIssues, [
    '"TypeError: crypto.hash is not a function"',
    "(vite OR vitest)",
    'NOT "beginner guide"',
    "is:issue",
    "created:>=2024-01-01",
    "created:<=2025-01-01",
  ]);
  assertExcludes(githubIssues, ["site:", "filetype:", "after:", "before:", "intitle:", "inurl:"]);
}

const githubCode = getEngine("github-code");
if (githubCode) {
  assertIncludes(githubCode, [
    '"TypeError: crypto.hash is not a function"',
    "(vite OR vitest)",
    'NOT "beginner guide"',
  ]);
  assertExcludes(githubCode, ["is:issue", "created:", "site:", "filetype:", "after:", "before:", "intitle:", "inurl:"]);
}

const stackoverflow = getEngine("stackoverflow");
if (stackoverflow) {
  assertIncludes(stackoverflow, [
    '"TypeError: crypto.hash is not a function"',
    "vite",
    "vitest",
    '-"beginner guide"',
    "[node.js]",
    "[vite]",
    "created:2024-01-01..2025-01-01",
  ]);
  assertExcludes(stackoverflow, [" OR ", "site:", "filetype:", "after:", "before:", "intitle:", "inurl:"]);
}

const redditGoogle = getEngine("reddit-google");
if (redditGoogle) {
  assertIncludes(redditGoogle, [
    "site:reddit.com/r/typescript",
    "site:github.com",
    "-site:medium.com",
    "after:2024-01-01",
    "before:2025-01-01",
  ]);
}

const arxiv = getEngine("arxiv");
if (arxiv) {
  const url = new URL(arxiv.url);
  if (url.searchParams.get("searchtype") !== "abstract") {
    failures.push("arxiv: expected searchtype=abstract");
  }
  assertIncludes(arxiv, ['"TypeError: crypto.hash is not a function"', "node", "vite", "vitest"]);
  assertExcludes(arxiv, ["site:", "filetype:", "after:", "before:", "intitle:", "inurl:", " OR ", "-"]);
}

const generic = buildGenericQuery(applyRecipe({ ...defaultQuery(), text: "manual" }, "docs"));
if (!generic.includes("filetype:pdf")) failures.push("docs recipe did not add filetype:pdf");

const oldWeb = buildGenericQuery(applyRecipe({ ...defaultQuery(), text: "RAG" }, "old-web"));
if (!oldWeb.includes("before:2022-01-01")) failures.push("old-web recipe did not add before:2022-01-01");

const sludge = buildGenericQuery(
  applyRecipe({ ...defaultQuery(), text: "best router" }, "exclude-sludge", {
    sludgeBlocklist: ["medium.com", "quora.com/docs"],
    sludgeExcludeTerms: ["beginner guide"],
  })
);
if (
  !sludge.includes("-site:medium.com") ||
  !sludge.includes("-site:quora.com/docs") ||
  !sludge.includes('-"beginner guide"')
) {
  failures.push("exclude-sludge recipe did not include custom site and term filters");
}

const encoded = encodeQuery(query);
const decoded = decodeQuery(encoded);
if (decoded.text !== query.text || decoded.recipe !== query.recipe) {
  failures.push("share URL encode/decode round trip lost core query state");
}

if (failures.length) {
  console.error("Engine query-type smoke failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Engine query-type smoke passed for ${engines.length}/${expectedHosts.size} engines.`);

for (const engine of engines) {
  const url = new URL(engine.url);
  console.log(`${engine.engine.padEnd(16)} ${url.hostname.padEnd(22)} ${engine.query}`);
}

if (live) {
  console.log("\nLive reachability smoke:");
  const controllerTimeoutMs = 12000;
  let liveFailures = 0;

  for (const engine of engines) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), controllerTimeoutMs);
    try {
      const response = await fetch(engine.url, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent":
            "Mozilla/5.0 (compatible; ExactSearchBuilderSmoke/1.0; +https://localhost)",
          accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });
      const statusOk = response.status >= 200 && response.status < 500;
      if (!statusOk) liveFailures += 1;
      console.log(
        `${engine.engine.padEnd(16)} ${String(response.status).padEnd(4)} ${statusOk ? "reachable" : "check"}`
      );
    } catch (error) {
      liveFailures += 1;
      console.log(`${engine.engine.padEnd(16)} WARN ${error?.name ?? "fetch failed"}`);
    } finally {
      clearTimeout(timeout);
    }
  }

  if (liveFailures > 0) {
    const message = `Live smoke had ${liveFailures} external reachability warning(s).`;
    if (strictLive) {
      console.error(message);
      process.exit(1);
    }
    console.warn(`${message} Query-type smoke still passed.`);
  }

  process.exit(0);
}
