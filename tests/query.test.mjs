import assert from "node:assert/strict";

import {
  buildGenericQuery,
  excludeSiteToken,
  quotePhrase,
  siteToken,
} from "../dist/assets/lib/queryBuilder.js";
import {
  buildAllEngines,
  buildArxiv,
  buildGoogle,
  buildGoogleVerbatim,
  buildGithubIssues,
  buildHn,
  buildRedditGoogle,
  buildStackOverflow,
} from "../dist/assets/lib/engines/index.js";
import { defaultQuery } from "../dist/assets/lib/queryModel.js";
import { applyRecipe, DEFAULT_SLUDGE_BLOCKLIST } from "../dist/assets/lib/recipes.js";
import { decodeQuery, encodeQuery } from "../dist/assets/lib/shareUrl.js";
import {
  normalizeBlocklist,
  splitBlocklistEntries,
} from "../dist/assets/lib/blocklist.js";

const tests = [];

const test = (name, fn) => {
  tests.push({ name, fn });
};

const baseQuery = () => ({
  ...defaultQuery(),
  text: "crypto.hash is not a function",
  exactPhrase: true,
});

test("quotes exact phrases without double wrapping", () => {
  assert.equal(quotePhrase("hello world"), '"hello world"');
  assert.equal(quotePhrase("hello\n  world"), '"hello world"');
  assert.equal(quotePhrase('"hello world"'), '"hello world"');
  assert.equal(quotePhrase(""), "");
});

test("normalizes site operators", () => {
  assert.equal(siteToken("https://www.example.com/docs/"), "site:example.com/docs");
  assert.equal(siteToken("site:github.com"), "site:github.com");
  assert.equal(excludeSiteToken("medium.com"), "-site:medium.com");
  assert.equal(excludeSiteToken("-site:medium.com"), "-site:medium.com");
  assert.equal(excludeSiteToken("NOT site:quora.com"), "-site:quora.com");
});

test("normalizes and splits blocklist domains, URLs, and terms", () => {
  assert.deepEqual(
    normalizeBlocklist([
      "https://www.example.com/docs/page?x=1",
      "-site:medium.com",
      "beginner guide",
      '"exact spam phrase"',
      "bad domain.com",
      "# ignored comment",
      "medium.com",
    ]),
    [
      "example.com/docs/page",
      "medium.com",
      "beginner guide",
      '"exact spam phrase"',
      "bad domain.com",
    ]
  );

  assert.deepEqual(
    splitBlocklistEntries([
      "https://www.example.com/docs/page?x=1",
      "-site:medium.com",
      "beginner guide",
      '"exact spam phrase"',
      "bad domain.com",
    ]),
    {
      sites: ["example.com/docs/page", "medium.com"],
      terms: ["beginner guide", '"exact spam phrase"', "bad domain.com"],
    }
  );
});

test("builds a complete generic web query", () => {
  const query = {
    ...baseQuery(),
    mustInclude: ["node"],
    anyOf: ["vite", "vitest"],
    excludeTerms: ["beginner guide"],
    includeSites: ["github.com"],
    excludeSites: ["medium.com", "dev.to"],
    filetype: "pdf",
    dateFrom: "2024-01-01",
    dateTo: "2025-01-01",
    titleContains: "release notes",
    urlContains: "docs",
  };

  assert.equal(
    buildGenericQuery(query),
    '"crypto.hash is not a function" node (vite OR vitest) -"beginner guide" site:github.com -site:medium.com -site:dev.to filetype:pdf after:2024-01-01 before:2025-01-01 intitle:"release notes" inurl:docs'
  );
});

test("tolerates pasted operator syntax in advanced fields", () => {
  const query = {
    ...baseQuery(),
    includeSites: ["site:github.com"],
    excludeSites: ["-site:medium.com", "NOT site:quora.com"],
    filetype: "filetype:.pdf",
    titleContains: "intitle:release notes",
    urlContains: "inurl:docs",
  };

  assert.equal(
    buildGenericQuery(query),
    '"crypto.hash is not a function" site:github.com -site:medium.com -site:quora.com filetype:pdf intitle:"release notes" inurl:docs'
  );
});

test("omits invalid date operators from generated queries", () => {
  const query = {
    ...baseQuery(),
    dateFrom: "2024-99-99",
    dateTo: "2025-02-30",
  };

  assert.equal(buildGenericQuery(query), '"crypto.hash is not a function"');
});

test("recipes apply defaults without mutating the original query", () => {
  const original = baseQuery();
  original.exactPhrase = false;
  const result = applyRecipe(original, "exclude-sludge");

  // exclude-sludge is orthogonal to phrase matching, so it must not flip
  // the user's exactPhrase toggle back on.
  assert.equal(result.exactPhrase, false);
  for (const domain of DEFAULT_SLUDGE_BLOCKLIST) {
    assert.ok(result.excludeSites.includes(domain));
  }
  assert.deepEqual(original.excludeSites, []);
});

test("only literal-phrase recipes force exactPhrase on", () => {
  const start = { ...baseQuery(), exactPhrase: false };
  assert.equal(applyRecipe(start, "exact").exactPhrase, true);
  assert.equal(applyRecipe(start, "old-google").exactPhrase, true);
  assert.equal(applyRecipe(start, "technical-error").exactPhrase, true);
  assert.equal(applyRecipe(start, "forums").exactPhrase, false);
  assert.equal(applyRecipe(start, "old-web").exactPhrase, false);
  assert.equal(applyRecipe(start, "docs").exactPhrase, false);
  assert.equal(applyRecipe(start, "exclude-sludge").exactPhrase, false);
});

test("recipe options can provide a saved sludge blocklist", () => {
  const result = applyRecipe(baseQuery(), "exclude-sludge", {
    sludgeBlocklist: ["example.com/docs", "quora.com"],
    sludgeExcludeTerms: ["beginner guide", '"exact spam phrase"'],
  });

  assert.deepEqual(result.excludeSites, ["example.com/docs", "quora.com"]);
  assert.deepEqual(result.excludeTerms, ["beginner guide", '"exact spam phrase"']);
});

test("saved sludge terms can be used without default domains", () => {
  const result = applyRecipe(baseQuery(), "exclude-sludge", {
    sludgeBlocklist: [],
    sludgeExcludeTerms: ["ai overview"],
  });

  assert.deepEqual(result.excludeSites, []);
  assert.deepEqual(result.excludeTerms, ["ai overview"]);
});

test("share URLs round trip common fields", () => {
  const query = {
    ...baseQuery(),
    recipe: "technical-error",
    excludeSites: ["medium.com", "dev.to"],
    dateFrom: "2024-01-01",
    subreddit: "typescript",
    stackOverflowTags: ["node.js"],
    arxivField: "abs",
  };

  const decoded = decodeQuery(encodeQuery(query));
  assert.equal(decoded.text, query.text);
  assert.equal(decoded.recipe, query.recipe);
  assert.deepEqual(decoded.excludeSites, query.excludeSites);
  assert.equal(decoded.dateFrom, query.dateFrom);
  assert.deepEqual(decoded.stackOverflowTags, query.stackOverflowTags);
  assert.equal(decoded.arxivField, query.arxivField);
});

test("share URL decode is defensive", () => {
  const decoded = decodeQuery("q=test&r=nope&from=not-a-date");
  assert.equal(decoded.text, "test");
  assert.equal(decoded.recipe, "exact");
  assert.equal(decoded.dateFrom, undefined);
});

test("supported engines produce valid URLs", () => {
  const query = {
    ...baseQuery(),
    subreddit: "selfhosted",
    stackOverflowTags: ["node.js", "vite"],
  };
  const engines = buildAllEngines(query);
  assert.equal(engines.length, 16);

  for (const engine of engines) {
    assert.doesNotThrow(() => new URL(engine.url));
    assert.ok(engine.query.length > 0, `${engine.engine} query should not be empty`);
  }
});

test("Google and Google Verbatim use expected params", () => {
  const google = new URL(buildGoogle(baseQuery()).url);
  const verbatim = new URL(buildGoogleVerbatim(baseQuery()).url);

  assert.equal(google.searchParams.get("pws"), "0");
  assert.equal(google.searchParams.get("udm"), "14");
  assert.equal(google.searchParams.get("q"), '"crypto.hash is not a function"');
  assert.equal(verbatim.searchParams.get("tbs"), "li:1");
  assert.equal(verbatim.searchParams.get("pws"), "0");
  // Verbatim intentionally omits udm=14: its tbs=li:1 endpoint already
  // skips AI Overview, and combining the two breaks verbatim mode.
  assert.equal(verbatim.searchParams.get("udm"), null);
});

test("vertical engines use their own syntax", () => {
  const query = {
    ...baseQuery(),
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
  };

  const githubIssues = buildGithubIssues(query);
  assert.ok(githubIssues.query.includes("is:issue"));
  assert.ok(githubIssues.query.includes("created:>=2024-01-01"));
  assert.ok(githubIssues.query.includes('NOT "beginner guide"'));
  assert.ok(!githubIssues.query.includes("site:"));
  assert.ok(!githubIssues.query.includes("filetype:"));

  const stackOverflow = buildStackOverflow(query);
  assert.ok(stackOverflow.query.includes("[node.js]"));
  assert.ok(stackOverflow.query.includes("[vite]"));
  assert.ok(stackOverflow.query.includes("created:2024-01-01..2025-01-01"));
  assert.ok(!stackOverflow.query.includes(" OR "));
  assert.ok(!stackOverflow.query.includes("site:"));

  const reddit = buildRedditGoogle(query);
  assert.ok(new URL(reddit.url).searchParams.get("q")?.includes("site:reddit.com/r/typescript"));

  const arxiv = new URL(buildArxiv({ ...query, arxivField: "abs" }).url);
  assert.equal(arxiv.hostname, "arxiv.org");
  assert.equal(arxiv.searchParams.get("searchtype"), "abstract");

  const hn = buildHn(query);
  assert.ok(hn.query.includes("vite"));
  assert.ok(hn.query.includes("vitest"));
  assert.ok(!hn.query.includes(" OR "));
  assert.ok(!hn.query.includes("site:"));
});

let failed = 0;

for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`not ok - ${name}`);
    console.error(error);
  }
}

if (failed > 0) {
  console.error(`${failed}/${tests.length} tests failed.`);
  process.exit(1);
}

console.log(`${tests.length}/${tests.length} tests passed.`);
