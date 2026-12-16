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
  env: { ...buildEnvironment, PORT: String(port), HOST: "127.0.0.1", NITRO_PORT: String(port), NITRO_HOST: "127.0.0.1" },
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

try {
  await waitForServer();
  const routes = ["/", "/ev-charger-enquiry-form/", "/trip-planner/", "/service/", "/contact-us/"];
  for (const route of routes) {
    let res = await fetch(`http://127.0.0.1:${port}${basePath}${route}`);
    if (!res.ok && route !== "/") {
      res = await fetch(`http://127.0.0.1:${port}${basePath}/`);
    }
    const html = await res.text();
    const targetFile =
      route === "/"
        ? path.join(publicDir, "index.html")
        : path.join(publicDir, route.replace(/^\/|\/$/g, ""), "index.html");
    await mkdir(path.dirname(targetFile), { recursive: true });
    await writeFile(targetFile, html, "utf8");
  }
} finally {
  server.kill("SIGTERM");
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
await cp(indexFile, path.join(publicDir, "404.html"), { force: true });

await writeFile(
  path.join(publicDir, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
);

const homepage = await stat(indexFile);
if (homepage.size === 0) throw new Error("The GitHub Pages homepage output is empty.");
console.log(`Prepared static GitHub Pages output at ${publicDir} for ${siteUrl}/`);
