import { writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const dist = resolve("dist");

const normalizeBaseUrl = (value) => {
  const trimmed = value.replace(/\/+$/, "");
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};
const baseUrl = normalizeBaseUrl(process.env.PUBLIC_SITE_URL ?? process.env.SITE_URL ?? "https://goodoldsearch.com");

const escapeXml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const urls = [
  { loc: `${baseUrl}/`, changefreq: "weekly", priority: "1.0" },
  { loc: `${baseUrl}/advanced.html`, changefreq: "weekly", priority: "0.9" },
  { loc: `${baseUrl}/shodan.html`, changefreq: "weekly", priority: "0.9" },
  { loc: `${baseUrl}/crtsh.html`, changefreq: "weekly", priority: "0.9" },
  { loc: `${baseUrl}/wayback.html`, changefreq: "weekly", priority: "0.9" },
  { loc: `${baseUrl}/terms.html`, changefreq: "yearly", priority: "0.3" },
  { loc: `${baseUrl}/privacy.html`, changefreq: "yearly", priority: "0.3" }
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((url) => {
    const lines = [`    <loc>${escapeXml(url.loc)}</loc>`];
    if (url.lastmod) lines.push(`    <lastmod>${escapeXml(url.lastmod)}</lastmod>`);
    if (url.changefreq) lines.push(`    <changefreq>${url.changefreq}</changefreq>`);
    if (url.priority) lines.push(`    <priority>${url.priority}</priority>`);
    return `  <url>\n${lines.join("\n")}\n  </url>`;
  })
  .join("\n")}
</urlset>
`;

const robots = `User-agent: *
Allow: /
Disallow: /assets/*.map$
Sitemap: ${baseUrl}/sitemap.xml
`;

await writeFile(join(dist, "sitemap.xml"), sitemap);
await writeFile(join(dist, "robots.txt"), robots);
