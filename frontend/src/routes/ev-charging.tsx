import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/ev-charging.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/ev-charging")({
  head: () => pageHead("ev-charging"),
  component: EvChargingPage,
});

function EvChargingPage() {
  return <SitePage slug="ev-charging" html={html} />;
}
