import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/public-ev-charging-in-india-charger-types-levels-locations.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/public-ev-charging-in-india-charger-types-levels-locations")(
  {
    head: () => pageHead("public-ev-charging-in-india-charger-types-levels-locations"),
    component: PublicEvChargingInIndiaChargerTypesLevelPage,
  },
);

function PublicEvChargingInIndiaChargerTypesLevelPage() {
  return <SitePage slug="public-ev-charging-in-india-charger-types-levels-locations" html={html} />;
}
