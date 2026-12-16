import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/ez-charge-tab.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/ez-charge-tab")({
  head: () => pageHead("ez-charge-tab"),
  component: EzChargeTabPage,
});

function EzChargeTabPage() {
  return <SitePage slug="ez-charge-tab" html={html} />;
}
