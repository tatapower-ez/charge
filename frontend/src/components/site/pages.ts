import pagesJson from "@/content/pages.json";
import { sitePath, siteUrl } from "@/lib/site-url";

export type PageMeta = {
  title: string;
  description: string;
  css: string[];
  bodyClass: string;
  contentClass: string;
  keywords?: string;
  breadcrumbClass?: string;
  breadcrumbHtml?: string;
};

const pages = pagesJson as Record<string, PageMeta>;

export function getPage(slug: string): PageMeta {
  const page = pages[slug];
  if (!page) throw new Error(`Unknown page: ${slug}`);
  return page;
}

export function pageHead(slug: string) {
  const page = getPage(slug);
  const pagePath =
    slug === "ezcharge" ? "/" : slug === "rip-planner" ? "/trip-planner" : `/${slug}`;
  const canonicalUrl = `${siteUrl}${sitePath(pagePath)}`;

  return {
    meta: [
      { title: page.title },
      { name: "description", content: page.description },
      ...(page.keywords ? [{ name: "keywords", content: page.keywords }] : []),
      { name: "robots", content: "index,follow" },
      { property: "og:title", content: page.title },
      { property: "og:description", content: page.description },
      { property: "og:url", content: canonicalUrl },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl },
      ...page.css.map((href) => ({ rel: "stylesheet", href: sitePath(href) })),
      { rel: "stylesheet", href: sitePath("/site-overrides.css") },
    ],
  };
}
