const configuredBasePath = import.meta.env["VITE_BASE_PATH"]?.trim() || "/";

export const basePath =
  configuredBasePath === "/" ? "" : `/${configuredBasePath.replace(/^\/+|\/+$/g, "")}`;
export const siteUrl = (
  import.meta.env["VITE_SITE_URL"]?.trim() || "https://tatapower-ez.github.io/charge"
).replace(/\/+$/, "");

export function sitePath(path: string) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(path)) return path;

  const absolutePath = path.startsWith("/") ? path : `/${path}`;
  if (!basePath || absolutePath === basePath || absolutePath.startsWith(`${basePath}/`)) {
    return absolutePath;
  }
  return `${basePath}${absolutePath}`;
}

export function prefixRootRelativeUrls(markup: string) {
  if (!basePath) return markup;

  const prefixPath = (path: string) =>
    path.startsWith("/") &&
    !path.startsWith("//") &&
    path !== basePath &&
    !path.startsWith(`${basePath}/`)
      ? `${basePath}${path}`
      : path;

  return markup
    .replace(
      /(\b(?:href|src|action|poster|content|data-src|data-cmp-filereference|data-background-image-desktop|data-background-image-mobile)\s*=\s*["'])(\/[^"']*)/gi,
      (_match, attribute: string, path: string) => `${attribute}${prefixPath(path)}`,
    )
    .replace(
      /url\((["']?)(\/[^)"']*)\1\)/gi,
      (_match, quote: string, path: string) => `url(${quote}${prefixPath(path)}${quote})`,
    );
}
