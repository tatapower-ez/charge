import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/dealer-locator.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/dealer-locator")({
  head: () => pageHead("dealer-locator"),
  component: DealerLocatorPage,
});

function DealerLocatorPage() {
  return <SitePage slug="dealer-locator" html={html} />;
}
