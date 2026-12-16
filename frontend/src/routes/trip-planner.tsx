import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/trip-planner.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/trip-planner")({
  head: () => pageHead("trip-planner"),
  component: TripPlannerPage,
});

function TripPlannerPage() {
  return <SitePage slug="trip-planner" html={html} />;
}
