import { createFileRoute } from "@tanstack/react-router";
import html from "@/content/pages/contact-us.html?raw";
import { SitePage } from "@/components/site/SitePage";
import { pageHead } from "@/components/site/pages";

export const Route = createFileRoute("/contact-us")({
  head: () => pageHead("contact-us"),
  component: ContactUsPage,
});

function ContactUsPage() {
  return <SitePage slug="contact-us" html={html} />;
}
