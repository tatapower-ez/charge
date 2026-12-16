import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/ev-mitra.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/ev-mitra")({
  head: () => pageHead("ev-mitra"),
  component: EvMitraPage,
});

function EvMitraPage() {
  return <SitePage slug="ev-mitra" html={html} />;
}
