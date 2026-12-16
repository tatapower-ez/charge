import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isGitHubPagesBuild = process.env["GITHUB_PAGES_BUILD"] === "true";
const siteUrl = process.env["VITE_SITE_URL"] ?? "https://tatapower-ez.github.io/charge";

export default defineConfig({
  vite: { base: isGitHubPagesBuild ? "/charge/" : "/" },
  nitro: { preset: isGitHubPagesBuild ? "static" : "node-server" },
  tanstackStart: {
    prerender: isGitHubPagesBuild ? { enabled: true, crawlLinks: true } : undefined,
    sitemap: { host: siteUrl },
  },
});
