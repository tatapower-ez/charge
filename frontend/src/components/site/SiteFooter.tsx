import { useEffect, useRef } from "react";
import footerHtml from "@/content/site-footer.html?raw";
import { prefixRootRelativeUrls } from "@/lib/site-url";

// Shared site footer, kept as the original markup so the original CSS applies unchanged.
export function SiteFooter() {
  const footerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const button = footerRef.current?.querySelector<HTMLButtonElement>(".footer-accordion-toggle");
    const list = button
      ?.closest(".titleandlist__links__block")
      ?.querySelector<HTMLUListElement>(".titleandlist__links__list");

    if (!button || !list) return;

    const toggleList = () => {
      list.hidden = !list.hidden;
      button.setAttribute("aria-expanded", String(!list.hidden));
    };

    button.addEventListener("click", toggleList);
    
  useEffect(() => {
    if (typeof document === "undefined") return;
    const base = "/charge";
    const ensureScript = (src: string) => {
      if (document.querySelector(`script[src="${src}"]`)) return;
      const s = document.createElement("script");
      s.src = src;
      s.defer = true;
      document.body.appendChild(s);
    };
    ensureScript(`${base}/site-footer-scripts.js`);
  }, []);

  return () => button.removeEventListener("click", toggleList);
  }, []);

  return (
    <div
      ref={footerRef}
      className="experiencefragment aem-GridColumn aem-GridColumn--default--12"
      dangerouslySetInnerHTML={{ __html: prefixRootRelativeUrls(footerHtml) }}
    />
  );
}
