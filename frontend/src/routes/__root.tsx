import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import page404Html from "@/content/pages/page_404.html?raw";
import { getPage } from "@/components/site/pages";
import { prefixRootRelativeUrls, sitePath, siteUrl } from "@/lib/site-url";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

const siteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Tata Power EZ CHARGE",
  url: `${siteUrl}/`,
  inLanguage: "en-IN",
  publisher: {
    "@type": "Organization",
    name: "Tata Power",
  },
};

function NotFoundComponent() {
  const page = getPage("page_404");

  useEffect(() => {
    document.title = page.title;
    document.body.classList.add("page-not-found");
    const stylesheets = [appCss, ...page.css.map(sitePath)].map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.append(link);
      return link;
    });

    return () => {
      stylesheets.forEach((link) => link.remove());
      document.body.classList.remove("page-not-found");
    };
  }, [page.css, page.title]);

  return <div dangerouslySetInnerHTML={{ __html: prefixRootRelativeUrls(page404Html) }} />;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <>
      <link rel="stylesheet" href={appCss} />
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            This page didn't load
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Something went wrong on our end. You can try refreshing or head back home.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => {
                router.invalidate();
                reset();
              }}
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Try again
            </button>
            <a
              href={sitePath("/")}
              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              Go home
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Tata Power EZ CHARGE | EV Charging Stations & Home Chargers" },
      {
        name: "description",
        content:
          "Find Tata Power EZ CHARGE EV charging stations across India. Explore home, public and fleet charging, and submit an enquiry to request an EV charger installation.",
      },
      {
        name: "google-site-verification",
        content: "cDb0TEUAdY6Z-w45whAKkJ8nAKjhPOCrPsrjLxbuBGc",
      },
      { property: "og:title", content: "Tata Power EZ CHARGE" },
      {
        property: "og:description",
        content:
          "Find Tata Power EZ CHARGE EV charging stations across India. Explore home, public and fleet charging, and submit an enquiry to request an EV charger installation.",
      },
      { property: "og:url", content: `${siteUrl}/` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "icon", href: sitePath("/favicon-96.png"), type: "image/png", sizes: "96x96" },
      { rel: "icon", href: sitePath("/favicon.png"), type: "image/png", sizes: "16x16" },
      { rel: "stylesheet", href: sitePath("/site-overrides.css") },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteSchema) }}
        />
      </head>
      <body>
        {children}
        <script src={sitePath("/site-footer-scripts.js")} defer />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
