import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/ezcharge.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/")({
  head: () => pageHead("ezcharge"),
  component: HomePage,
});

function HomePage() {
  return <SitePage slug="ezcharge" html={html} />;
}
