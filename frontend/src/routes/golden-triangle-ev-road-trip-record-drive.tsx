import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/golden-triangle-ev-road-trip-record-drive.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/golden-triangle-ev-road-trip-record-drive")({
  head: () => pageHead("golden-triangle-ev-road-trip-record-drive"),
  component: GoldenTriangleEvRoadTripRecordDrivePage,
});

function GoldenTriangleEvRoadTripRecordDrivePage() {
  return <SitePage slug="golden-triangle-ev-road-trip-record-drive" html={html} />;
}
