import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicSourceDir = path.join(projectRoot, "public");
const outputDir = path.join(projectRoot, ".output");
const publicDir = path.join(outputDir, "public");
const basePath = "/charge";
const siteUrl = (process.env["VITE_SITE_URL"] ?? "https://tatapower-ez.github.io/charge").replace(
  /\/+$/,
  "",
);

const buildEnvironment = {
  ...process.env,
  GITHUB_PAGES_BUILD: "true",
  VITE_BASE_PATH: basePath,
  VITE_SITE_URL: siteUrl,
};

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const build = spawnSync(npmCommand, ["run", "build"], {
  cwd: projectRoot,
  env: buildEnvironment,
  shell: process.platform === "win32",
  stdio: "inherit",
});

if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

if (existsSync(publicSourceDir)) {
  await cp(publicSourceDir, publicDir, { recursive: true, force: true });
}

const prefixPath = (value) =>
  value.startsWith("/") &&
  !value.startsWith("//") &&
  value !== basePath &&
  !value.startsWith(`${basePath}/`)
    ? `${basePath}${value}`
    : value;

const rewriteMarkup = (content) =>
  content
    .replace(
      /(\b(?:href|src|action|poster|content|data-src|data-cmp-filereference|data-background-image-desktop|data-background-image-mobile)\s*=\s*["'])(\/[^"']*)/gi,
      (_match, attribute, value) => `${attribute}${prefixPath(value)}`,
    )
    .replace(
      /url\((["']?)(\/[^)"']*)\1\)/gi,
      (_match, quote, value) => `url(${quote}${prefixPath(value)}${quote})`,
    );

const visitOutput = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await visitOutput(filePath);
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();
    if (![".html", ".css", ".svg"].includes(extension)) continue;
    const contents = await readFile(filePath, "utf8");
    const rewritten = rewriteMarkup(contents);
    if (rewritten !== contents) await writeFile(filePath, rewritten);
  }
};

await visitOutput(publicDir);

const indexFile = path.join(publicDir, "index.html");
const notFoundFile = path.join(publicDir, "404.html");
if (existsSync(indexFile)) {
  await cp(indexFile, notFoundFile, { force: true });
  const enquiryDir = path.join(publicDir, "ev-charger-enquiry-form");
  const enquiryIndex = path.join(enquiryDir, "index.html");
  if (!existsSync(enquiryIndex)) {
    await mkdir(enquiryDir, { recursive: true });
    await cp(indexFile, enquiryIndex, { force: true });
  }
}

const sitemapPath = path.join(publicDir, "sitemap.xml");
if (existsSync(sitemapPath)) {
  const sitemap = await readFile(sitemapPath, "utf8");
  const enquiryUrl = `${siteUrl}/ev-charger-enquiry-form/`;
  if (!sitemap.includes(enquiryUrl)) {
    const staticPage = `  <url>\n    <loc>${enquiryUrl}</loc>\n  </url>\n`;
    await writeFile(sitemapPath, sitemap.replace("</urlset>", `${staticPage}</urlset>`));
  }
}

await writeFile(
  path.join(publicDir, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
);

const homepage = await stat(indexFile);
if (homepage.size === 0) throw new Error("The GitHub Pages homepage output is empty.");
console.log(`Prepared static GitHub Pages output at ${publicDir} for ${siteUrl}/`);
