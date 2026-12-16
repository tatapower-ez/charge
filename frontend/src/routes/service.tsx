import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/service.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/service")({
  head: () => pageHead("service"),
  component: ServicePage,
});

function ServicePage() {
  return <SitePage slug="service" html={html} />;
}
