import { useEffect, useRef } from "react";
import pagesJson from "@/content/pages.json";
import headerHtml from "@/content/site-header.html?raw";
import { prefixRootRelativeUrls, sitePath } from "@/lib/site-url";

const APPLICATION_PORTAL_URL = "https://tatapower-ez.github.io/apply";

declare global {
  interface Window {
    initializeSiteLanguage?: (root: HTMLElement) => void;
  }
}

const searchablePages = Object.entries(pagesJson)
  .filter(([slug]) => slug !== "page_404")
  .map(([slug, page]) => ({
    title: page.title,
    href: sitePath(
      slug === "ezcharge" ? "/" : slug === "rip-planner" ? "/trip-planner" : `/${slug}`,
    ),
  }));

// Shared site header, kept as the original markup so the original CSS applies unchanged.
export function SiteHeader() {
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    const headerRight = header?.querySelector<HTMLElement>(".header-right");
    const navigation = header?.querySelector<HTMLElement>(".navigation-container");
    const hamburger = header?.querySelector<HTMLElement>(".hamburger-icon");
    const closeMenu = header?.querySelector<HTMLElement>(".nav-close-icon");
    const accessibilityButton = header?.querySelector<HTMLButtonElement>(
      "#navigation-accessibility-tool-btn",
    );
    const search = header?.querySelector<HTMLElement>(".search");
    const openButton = search?.querySelector<HTMLButtonElement>(".search-icon");
    const closeButton = search?.querySelector<HTMLButtonElement>(".search-close-icon");
    const input = search?.querySelector<HTMLInputElement>("#global-nav-search");
    const keywords = search?.querySelector<HTMLElement>(".search-keywords");
    const results = search?.querySelector<HTMLElement>(".search-results");
    const resultsList = results?.querySelector<HTMLUListElement>("ul");
    const nav = navigation?.querySelector<HTMLElement>(".cmp-navigation");
    const primaryItems = Array.from(
      navigation?.querySelectorAll<HTMLLIElement>(".cmp-navigation__item--level-0") ?? [],
    );
    const childGroups = Array.from(
      navigation?.querySelectorAll<HTMLUListElement>(
        ".cmp-navigation__children > .cmp-navigation__group",
      ) ?? [],
    );
    const getSubmenu = (item: HTMLLIElement) =>
      item.querySelector<HTMLElement>(":scope > .cmp-navigation__group") ??
      childGroups.find((group) => group.dataset["attr"] === item.dataset["attr"]);

    const setActivePrimaryItem = (selectedItem: HTMLLIElement | undefined) => {
      primaryItems.forEach((item) => {
        const isActive = item === selectedItem;
        const submenu = getSubmenu(item);
        const trigger = item.querySelector<HTMLAnchorElement>(
          ":scope > .cmp-navigation__item-link",
        );
        item.classList.toggle("active", isActive);
        item.classList.toggle("cmp-navigation__item--active", isActive);
        submenu?.classList.toggle("active", isActive);
        trigger?.setAttribute("aria-expanded", String(isActive));

        if (submenu && trigger) {
          if (!submenu.id) {
            submenu.id = `${nav?.id ?? "navigation"}-${item.dataset["attr"] ?? "group"}`;
          }
          trigger.setAttribute("aria-controls", submenu.id);
        }
      });
    };

    const currentPrimaryItem =
      primaryItems.find((item) => item.querySelector(".cmp-navigation__item--active")) ??
      primaryItems[0];
    setActivePrimaryItem(currentPrimaryItem);

    const updateNavigationHeight = () => {
      if (!navigation || !nav) return;
      const top = Math.max(0, Math.round(navigation.getBoundingClientRect().top));
      nav.style.height = `calc(100vh - ${top}px)`;
    };
    let heightFrame = 0;
    const scheduleNavigationHeight = () => {
      if (!navigation?.classList.contains("menu-open")) return;
      cancelAnimationFrame(heightFrame);
      heightFrame = requestAnimationFrame(updateNavigationHeight);
    };

    const setMenuOpen = (isOpen: boolean) => {
      headerRight?.classList.toggle("menu-open", isOpen);
      navigation?.classList.toggle("menu-open", isOpen);
      hamburger?.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) scheduleNavigationHeight();
    };

    const onNavigationClick = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>("a");
      if (!anchor) return;

      const primaryItem = anchor.closest<HTMLLIElement>(".cmp-navigation__item--level-0");
      const submenu = primaryItem ? getSubmenu(primaryItem) : undefined;
      if (primaryItem && submenu && anchor.parentElement === primaryItem) {
        event.preventDefault();
        setActivePrimaryItem(primaryItem);
        return;
      }

      setMenuOpen(false);
    };

    const onMenuKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }

      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target;
      if (target === hamburger || target === closeMenu) {
        event.preventDefault();
        setMenuOpen(target === hamburger);
        return;
      }

      if (!(target instanceof Element)) return;
      const primaryItem = target.closest<HTMLLIElement>(".cmp-navigation__item--level-0");
      if (primaryItem && target.parentElement === primaryItem) {
        event.preventDefault();
        setActivePrimaryItem(primaryItem);
      }
    };

    [hamburger, closeMenu].forEach((control) => {
      if (!control) return;
      control.setAttribute("role", "button");
      control.setAttribute("tabindex", "0");
    });
    hamburger?.setAttribute("aria-label", "Open navigation menu");
    const navigationId = navigation?.querySelector("nav")?.id;
    if (navigationId) hamburger?.setAttribute("aria-controls", navigationId);
    hamburger?.setAttribute("aria-expanded", "false");
    closeMenu?.setAttribute("aria-label", "Close navigation menu");
    const onHamburgerClick = () => setMenuOpen(true);
    const onCloseMenuClick = () => setMenuOpen(false);
    const onApplicationButtonClick = () => window.location.assign(APPLICATION_PORTAL_URL);
    hamburger?.addEventListener("click", onHamburgerClick);
    closeMenu?.addEventListener("click", onCloseMenuClick);
    accessibilityButton?.addEventListener("click", onApplicationButtonClick);
    navigation?.addEventListener("click", onNavigationClick);
    header?.addEventListener("keydown", onMenuKeyDown);
    window.addEventListener("resize", scheduleNavigationHeight);

    let languageScript: HTMLScriptElement | null = null;
    const initializeLanguage = () => {
      if (header) window.initializeSiteLanguage?.(header);
    };
    const existingLanguageScript =
      document.querySelector<HTMLScriptElement>("#site-language-script");
    if (existingLanguageScript) {
      if (existingLanguageScript.dataset["loaded"] === "true") {
        initializeLanguage();
      } else {
        languageScript = existingLanguageScript;
        languageScript.addEventListener("load", initializeLanguage, { once: true });
      }
    } else {
      languageScript = document.createElement("script");
      languageScript.id = "site-language-script";
      languageScript.src = sitePath("/site-language.js");
      languageScript.async = true;
      languageScript.addEventListener(
        "load",
        () => {
          languageScript?.setAttribute("data-loaded", "true");
          initializeLanguage();
        },
        { once: true },
      );
      languageScript.addEventListener(
        "error",
        () => console.error("Unable to load the website language selector."),
        { once: true },
      );
      document.body.append(languageScript);
    }

    const cleanupMenu = () => {
      setMenuOpen(false);
      cancelAnimationFrame(heightFrame);
      hamburger?.removeEventListener("click", onHamburgerClick);
      closeMenu?.removeEventListener("click", onCloseMenuClick);
      accessibilityButton?.removeEventListener("click", onApplicationButtonClick);
      languageScript?.removeEventListener("load", initializeLanguage);
      navigation?.removeEventListener("click", onNavigationClick);
      header?.removeEventListener("keydown", onMenuKeyDown);
      window.removeEventListener("resize", scheduleNavigationHeight);
    };

    if (!search || !openButton || !closeButton || !input || !keywords || !results || !resultsList) {
      return cleanupMenu;
    }

    openButton.setAttribute("aria-expanded", "false");
    results.setAttribute("aria-live", "polite");

    const quickLinks = Array.from(keywords.querySelectorAll<HTMLAnchorElement>("a")).map(
      (link) => ({
        title: link.textContent?.trim() ?? "",
        href: link.href,
      }),
    );
    const searchableItems = new Map(
      [...quickLinks, ...searchablePages].map((item) => [item.href, item]),
    );

    const renderResults = () => {
      const query = input.value.trim().toLocaleLowerCase();
      resultsList.replaceChildren();

      if (!query) {
        search.classList.remove("on-search");
        results.classList.add("hide");
        return;
      }

      search.classList.add("on-search");
      const matches = Array.from(searchableItems.values())
        .filter((item) => item.title.toLocaleLowerCase().includes(query))
        .slice(0, 8);

      if (matches.length === 0) {
        const message = document.createElement("li");
        message.className = "search-no-results";
        message.textContent = "No results found";
        resultsList.append(message);
      } else {
        matches.forEach((item) => {
          const listItem = document.createElement("li");
          const link = document.createElement("a");
          link.href = item.href;
          link.textContent = item.title;
          listItem.append(link);
          resultsList.append(listItem);
        });
      }

      results.classList.remove("hide");
    };

    const openSearch = () => {
      search.classList.add("active");
      openButton.setAttribute("aria-expanded", "true");
      input.focus();
    };

    const closeSearch = () => {
      search.classList.remove("active", "on-search");
      openButton.setAttribute("aria-expanded", "false");
      input.value = "";
      renderResults();
      input.blur();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeSearch();
      } else if (event.key === "Enter") {
        resultsList.querySelector<HTMLAnchorElement>("a")?.click();
      }
    };

    openButton.addEventListener("click", openSearch);
    closeButton.addEventListener("click", closeSearch);
    input.addEventListener("input", renderResults);
    input.addEventListener("keydown", onKeyDown);

    return () => {
      cleanupMenu();
      openButton.removeEventListener("click", openSearch);
      closeButton.removeEventListener("click", closeSearch);
      input.removeEventListener("input", renderResults);
      input.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div
      ref={headerRef}
      className="experiencefragment aem-GridColumn aem-GridColumn--default--12"
      dangerouslySetInnerHTML={{ __html: prefixRootRelativeUrls(headerHtml) }}
    />
  );
}
