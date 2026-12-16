import { access, copyFile, mkdir, readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const contentRoot = join(projectRoot, "src", "content");
const assetsRoot = join(projectRoot, "src", "assets", "site");
const publicRoot = join(projectRoot, "public");
const fallbackAssets = new Map([["mail-ivory-c1636b.svg", join(publicRoot, "mail-icon.svg")]]);
const assetPattern =
  /__l5e\/assets-v1\/([0-9a-f-]+)\/([^/"'\s?<>]+?\.(?:svg|png|jpe?g|gif|webp|avif|mp4|woff2?))/gi;

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nestedFiles = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? listFiles(path) : [path];
    }),
  );
  return nestedFiles.flat();
}

const contentFiles = (await listFiles(contentRoot)).filter((path) =>
  /\.(?:html|json)$/i.test(path),
);
const references = new Map();

for (const path of contentFiles) {
  const content = await readFile(path, "utf8");
  assetPattern.lastIndex = 0;
  for (const match of content.matchAll(assetPattern)) {
    const filename = decodeURIComponent(match[2]);
    references.set(`${match[1]}/${filename}`, {
      id: match[1],
      filename,
    });
  }
}

const availableAssets = new Set(await readdir(assetsRoot));
const missingAssets = [];
let copiedAssets = 0;

for (const { id, filename } of references.values()) {
  const destination = join(publicRoot, "__l5e", "assets-v1", id, filename);
  if (await fileExists(destination)) {
    copiedAssets += 1;
    continue;
  }

  const source = availableAssets.has(filename)
    ? join(assetsRoot, filename)
    : fallbackAssets.get(filename);

  if (!source) {
    missingAssets.push(filename);
    continue;
  }

  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
  copiedAssets += 1;
}

console.info(`Prepared ${copiedAssets} referenced local site assets.`);
if (missingAssets.length > 0) {
  console.warn(
    `Missing ${missingAssets.length} referenced site asset(s): ${[...new Set(missingAssets)].join(", ")}`,
  );
}

async function fileExists(path) {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}
