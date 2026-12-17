import { spawn, spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicSourceDir = path.join(projectRoot, "public");
const outputDir = path.join(projectRoot, ".output");
const publicDir = path.join(outputDir, "public");
const serverEntry = path.join(outputDir, "server", "index.mjs");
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

await mkdir(publicDir, { recursive: true });
if (existsSync(publicSourceDir)) {
  await cp(publicSourceDir, publicDir, { recursive: true, force: true });
}

const port = 41739;
const server = spawn(process.execPath, [serverEntry], {
  cwd: projectRoot,
  env: {
    ...buildEnvironment,
    PORT: String(port),
    HOST: "127.0.0.1",
    NITRO_PORT: String(port),
    NITRO_HOST: "127.0.0.1",
  },
  stdio: "pipe",
});

const waitForServer = async () => {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}${basePath}/`);
      if (res.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Timed out waiting for built Nitro server.");
};

const normalizeRoute = (raw) => {
  let clean = raw.split("#")[0].split("?")[0];
  if (clean === basePath) clean = "/";
  else if (clean.startsWith(`${basePath}/`)) clean = clean.slice(basePath.length);
  clean = clean.replace(/\/index\.html$/i, "/");
  if (!clean.startsWith("/") || clean.startsWith("//")) return null;
  if (/\.(html|js|css|png|jpg|jpeg|webp|svg|ico|json|xml|txt|woff2?|ttf|pdf)$/i.test(clean)) return null;
  return clean.endsWith("/") ? clean : `${clean}/`;
};

const discoveredRoutes = new Set([
  "/",
  "/ev-charger-enquiry-form/",
  "/trip-planner/",
  "/service/",
  "/contact-us/",
  "/ev-mitra/",
  "/ev-charging/",
  "/ez-charge-tab/",
  "/blog/",
]);

const extractLinks = (html) => {
  const regex = /href=["'](\/[^"'#?]+)["']/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const normalized = normalizeRoute(match[1]);
    if (normalized) discoveredRoutes.add(normalized);
  }
};

try {
  await waitForServer();
  const rendered = new Set();
  while (rendered.size < discoveredRoutes.size) {
    for (const route of Array.from(discoveredRoutes)) {
      if (rendered.has(route)) continue;
      rendered.add(route);
      let res = await fetch(`http://127.0.0.1:${port}${basePath}${route}`);
      if (!res.ok && route !== "/") {
        res = await fetch(`http://127.0.0.1:${port}${basePath}/`);
      }
      const html = await res.text();
      extractLinks(html);
      const targetFile =
        route === "/"
          ? path.join(publicDir, "index.html")
          : path.join(publicDir, route.replace(/^\/|\/$/g, ""), "index.html");
      await mkdir(path.dirname(targetFile), { recursive: true });
      await writeFile(targetFile, html, "utf8");
    }
  }
  console.log(`Prerendered ${rendered.size} routes:`, Array.from(rendered));
} finally {
  server.kill("SIGTERM");
}

const prefixPath = (value) => {
  if (value.startsWith("/etc.clientlibs/")) {
    return `/charge${value}`;
  }
  if (value.startsWith("/charge/etc.clientlibs/")) {
    return `${value}`;
  }
  const prefixed =
    value.startsWith("/") &&
    !value.startsWith("//") &&
    value !== basePath &&
    !value.startsWith(`${basePath}/`)
      ? `${basePath}${value}`
      : value;
  return prefixed.replace(/^(\/charge\/[^"'#?]+)\/index\.html([#?].*)?$/i, "$1/$2");
};

const rewriteMarkup = (content) =>
  content
    .replace(
      /(?:\.\.\/)+etc\.clientlibs\//gi,
      "/charge/etc.clientlibs/",
    )
    .replace(
      /(\b(?:href|src|action|poster|content|data-src|data-cmp-filereference|data-background-image-desktop|data-background-image-mobile)\s*=\s*["'])(\/[^"']*)/gi,
      (_match, attribute, value) => `${attribute}${prefixPath(value)}`,
    )
    .replace(
      /url\((["']?|&quot;|&#39;|&#x27;)(\/[^)"'&]*)\1\)/gi,
      (_match, quote, value) => `url(${quote}${prefixPath(value)}${quote})`,
    )
    .replace(
      /(["'])(\/(?:site-assets|assets|images|img|media)\/[^"']+)\1/gi,
      (_match, quote, value) => `${quote}${prefixPath(value)}${quote}`,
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
    if (![".html", ".css", ".svg", ".js"].includes(extension)) continue;
    const contents = await readFile(filePath, "utf8");
    const rewritten = rewriteMarkup(contents);
    if (rewritten !== contents) await writeFile(filePath, rewritten);
  }
};

await visitOutput(publicDir);

const indexFile = path.join(publicDir, "index.html");
await cp(indexFile, path.join(publicDir, "404.html"), { force: true });

const urlsXml = Array.from(discoveredRoutes)
  .map((r) => `  <url>\n    <loc>${siteUrl}${r}</loc>\n  </url>`)
  .join("\n");
await writeFile(
  path.join(publicDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`,
);

await writeFile(
  path.join(publicDir, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
);

const homepage = await stat(indexFile);
if (homepage.size === 0) throw new Error("The GitHub Pages homepage output is empty.");

  // Preserve standalone static ev-charger-enquiry-form so prerendering never overwrites it with a React 404 shell.
  await cp(path.join(publicSourceDir, "ev-charger-enquiry-form"), path.join(publicDir, "ev-charger-enquiry-form"), { recursive: true, force: true });
  console.log(`Prepared static GitHub Pages output at ${publicDir} for ${siteUrl}/`);
