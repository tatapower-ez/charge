import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/how-to-start-an-ev-charging-station-franchise-in-india.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/how-to-start-an-ev-charging-station-franchise-in-india")({
  head: () => pageHead("how-to-start-an-ev-charging-station-franchise-in-india"),
  component: HowToStartAnEvChargingStationFranchiseInPage,
});

function HowToStartAnEvChargingStationFranchiseInPage() {
  return <SitePage slug="how-to-start-an-ev-charging-station-franchise-in-india" html={html} />;
}
