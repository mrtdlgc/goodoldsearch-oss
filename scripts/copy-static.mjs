import { cp, mkdir, readdir, stat, copyFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const dist = resolve("dist");

await mkdir(dist, { recursive: true });
await copyFile(resolve("index.html"), join(dist, "index.html"));
await copyFile(resolve("advanced.html"), join(dist, "advanced.html"));
await copyFile(resolve("shodan.html"), join(dist, "shodan.html"));
await copyFile(resolve("crtsh.html"), join(dist, "crtsh.html"));
await copyFile(resolve("wayback.html"), join(dist, "wayback.html"));
await copyFile(resolve("terms.html"), join(dist, "terms.html"));
await copyFile(resolve("privacy.html"), join(dist, "privacy.html"));
await copyFile(resolve("src", "styles.css"), join(dist, "styles.css"));

const publicDir = resolve("public");

try {
  const entries = await readdir(publicDir);
  for (const entry of entries) {
    const source = join(publicDir, entry);
    const target = join(dist, entry);
    const info = await stat(source);
    if (info.isDirectory()) {
      await cp(source, target, { recursive: true });
    } else {
      await copyFile(source, target);
    }
  }
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}
