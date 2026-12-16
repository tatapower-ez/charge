(() => {
  const applicationPortalUrl = "https://tatapower-ez.github.io/apply";

  const initializeNavigation = () => {
    document.querySelectorAll(".header-navigation").forEach((header) => {
      if (header.dataset.menuInitialized === "true") return;

      const headerRight = header.querySelector(".header-right");
      const navigation = header.querySelector(".navigation-container");
      const hamburger = header.querySelector(".hamburger-icon");
      const closeMenu = header.querySelector(".nav-close-icon");
      const accessibilityButton = header.querySelector("#navigation-accessibility-tool-btn");
      const nav = navigation?.querySelector(".cmp-navigation");
      if (!headerRight || !navigation || !hamburger || !closeMenu || !nav) return;

      header.dataset.menuInitialized = "true";
      const primaryItems = Array.from(
        navigation.querySelectorAll(".cmp-navigation__item--level-0"),
      );
      const childGroups = Array.from(
        navigation.querySelectorAll(".cmp-navigation__children > .cmp-navigation__group"),
      );
      const getSubmenu = (item) =>
        item.querySelector(":scope > .cmp-navigation__group") ||
        childGroups.find((group) => group.dataset.attr === item.dataset.attr);
      const setActivePrimaryItem = (selectedItem) => {
        primaryItems.forEach((item) => {
          const isActive = item === selectedItem;
          const submenu = getSubmenu(item);
          const trigger = item.querySelector(":scope > .cmp-navigation__item-link");
          item.classList.toggle("active", isActive);
          item.classList.toggle("cmp-navigation__item--active", isActive);
          submenu?.classList.toggle("active", isActive);
          trigger?.setAttribute("role", "button");
          trigger?.setAttribute("tabindex", "0");
          trigger?.setAttribute("aria-expanded", String(isActive));

          if (submenu && trigger) {
            if (!submenu.id) {
              submenu.id = `${nav.id || "navigation"}-${item.dataset.attr || "group"}`;
            }
            trigger.setAttribute("aria-controls", submenu.id);
            trigger.removeAttribute("href");
          }
        });
      };
      setActivePrimaryItem(
        primaryItems.find((item) => item.querySelector(".cmp-navigation__item--active")) ??
          primaryItems[0],
      );

      const updateNavigationHeight = () => {
        if (!navigation.classList.contains("menu-open")) return;
        const top = Math.max(0, Math.round(navigation.getBoundingClientRect().top));
        nav.style.height = `calc(100vh - ${top}px)`;
      };
      let heightFrame = 0;
      const scheduleNavigationHeight = () => {
        if (!navigation.classList.contains("menu-open")) return;
        cancelAnimationFrame(heightFrame);
        heightFrame = requestAnimationFrame(updateNavigationHeight);
      };

      const setMenuOpen = (isOpen) => {
        headerRight.classList.toggle("menu-open", isOpen);
        navigation.classList.toggle("menu-open", isOpen);
        hamburger.setAttribute("aria-expanded", String(isOpen));
        if (isOpen) scheduleNavigationHeight();
      };
      const handleKeyDown = (event) => {
        if (event.key === "Escape") {
          setMenuOpen(false);
          return;
        }
        if (event.key !== "Enter" && event.key !== " ") return;
        if (event.target === hamburger || event.target === closeMenu) {
          event.preventDefault();
          setMenuOpen(event.target === hamburger);
          return;
        }
        const primaryItem =
          event.target instanceof Element
            ? event.target.closest(".cmp-navigation__item--level-0")
            : null;
        if (primaryItem && event.target.parentElement === primaryItem) {
          event.preventDefault();
          setActivePrimaryItem(primaryItem);
        }
      };
      const handleNavigationClick = (event) => {
        const anchor = event.target instanceof Element ? event.target.closest("a") : null;
        if (!anchor) return;
        const primaryItem = anchor.closest(".cmp-navigation__item--level-0");
        const submenu = primaryItem ? getSubmenu(primaryItem) : null;
        if (primaryItem && submenu && anchor.parentElement === primaryItem) {
          event.preventDefault();
          setActivePrimaryItem(primaryItem);
          return;
        }
        setMenuOpen(false);
      };

      [hamburger, closeMenu].forEach((control) => {
        control.setAttribute("role", "button");
        control.setAttribute("tabindex", "0");
      });
      hamburger.setAttribute("aria-label", "Open navigation menu");
      hamburger.setAttribute("aria-expanded", "false");
      const navigationId = navigation.querySelector("nav")?.id;
      if (navigationId) hamburger.setAttribute("aria-controls", navigationId);
      closeMenu.setAttribute("aria-label", "Close navigation menu");

      const navigateToApplicationPortal = () => {
        window.location.assign(applicationPortalUrl);
      };
      accessibilityButton?.addEventListener("click", navigateToApplicationPortal);
      hamburger.addEventListener("click", () => setMenuOpen(true));
      closeMenu.addEventListener("click", () => setMenuOpen(false));
      header.addEventListener("keydown", handleKeyDown);
      navigation.addEventListener("click", handleNavigationClick);
      window.addEventListener("resize", scheduleNavigationHeight);
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeNavigation, { once: true });
  } else {
    initializeNavigation();
  }
})();
