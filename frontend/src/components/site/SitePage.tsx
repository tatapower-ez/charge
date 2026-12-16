import { useEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { useRouter } from "@tanstack/react-router";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { getPage } from "./pages";
import { basePath, prefixRootRelativeUrls, sitePath } from "@/lib/site-url";

const INTERNAL = new Set([
  "/",
  "/contact-us",
  "/dealer-locator",
  "/ev-charging",
  "/ev-mitra",
  "/ez-charge-tab",
  "/golden-triangle-ev-road-trip-record-drive",
  "/how-to-start-an-ev-charging-station-franchise-in-india",
  "/public-ev-charging-in-india-charger-types-levels-locations",
  "/trip-planner",
  "/service",
]);

export function SitePage({ slug, html }: { slug: string; html: string }) {
  const page = getPage(slug);
  const router = useRouter();
  const pageRef = useRef<HTMLDivElement>(null);
  const hasEmbeddedFooter = html.includes("cmp-experiencefragment--footer");

  // The original CSS targets classes on <body>, so mirror them there.
  useEffect(() => {
    const classes = page.bodyClass.split(" ").filter(Boolean);
    document.body.classList.add(...classes);
    return () => document.body.classList.remove(...classes);
  }, [page.bodyClass]);

  useEffect(() => {
    const localImageReferences = pageRef.current?.querySelectorAll<HTMLElement>(
      ".cmp-image[data-cmp-filereference]",
    );

    localImageReferences?.forEach((imageContainer) => {
      const assetPath = imageContainer.dataset["cmpFilereference"];
      if (!assetPath?.startsWith(sitePath("/__l5e/assets-v1/"))) return;

      imageContainer.querySelectorAll<HTMLImageElement>("img").forEach((image) => {
        image.src = assetPath;
        image.removeAttribute("srcset");
      });
      imageContainer.querySelectorAll("picture source").forEach((source) => {
        source.removeAttribute("srcset");
      });
    });
  }, [html]);

  useEffect(() => {
    const containers = Array.from(
      pageRef.current?.querySelectorAll<HTMLElement>(
        "[data-background-image-desktop], [data-background-image-mobile]",
      ) ?? [],
    );
    if (containers.length === 0) return;

    const media = window.matchMedia("(max-width: 767px)");
    const previousStyles = containers.map((container) => ({
      container,
      backgroundImage: container.style.backgroundImage,
      backgroundPosition: container.style.backgroundPosition,
      backgroundRepeat: container.style.backgroundRepeat,
      backgroundSize: container.style.backgroundSize,
    }));
    const updateBackgrounds = () => {
      containers.forEach((container) => {
        const source = media.matches
          ? (container.dataset["backgroundImageMobile"] ??
            container.dataset["backgroundImageDesktop"])
          : (container.dataset["backgroundImageDesktop"] ??
            container.dataset["backgroundImageMobile"]);
        if (!source) return;

        const imageUrl = new URL(source, window.location.origin);
        if (imageUrl.protocol !== "https:" && imageUrl.origin !== window.location.origin) {
          console.error("A site background image URL was rejected.");
          return;
        }

        container.style.backgroundImage = `url(${JSON.stringify(imageUrl.href)})`;
        container.style.backgroundPosition = "center";
        container.style.backgroundRepeat = "no-repeat";
        container.style.backgroundSize = "cover";
      });
    };

    updateBackgrounds();
    media.addEventListener("change", updateBackgrounds);

    return () => {
      media.removeEventListener("change", updateBackgrounds);
      previousStyles.forEach(
        ({ container, backgroundImage, backgroundPosition, backgroundRepeat, backgroundSize }) => {
          container.style.backgroundImage = backgroundImage;
          container.style.backgroundPosition = backgroundPosition;
          container.style.backgroundRepeat = backgroundRepeat;
          container.style.backgroundSize = backgroundSize;
        },
      );
    };
  }, [html]);

  useEffect(() => {
    const mapContainers = Array.from(
      pageRef.current?.querySelectorAll<HTMLElement>("[data-tomtom-map]") ?? [],
    );
    const locatorMap = pageRef.current?.querySelector<HTMLElement>(".chargingstation #map");
    if (locatorMap && !mapContainers.includes(locatorMap)) {
      mapContainers.push(locatorMap);
    }
    if (mapContainers.length === 0) return;

    const apiKey = import.meta.env["VITE_TOMTOM_API_KEY"]?.trim();
    const showStatus = (container: HTMLElement, message: string) => {
      const status = document.createElement("p");
      status.className = "tomtom-map-panel__status";
      status.setAttribute("role", "status");
      status.textContent = message;
      container.replaceChildren(status);
    };

    if (!apiKey) {
      mapContainers.forEach((container) => {
        showStatus(
          container,
          "TomTom Maps is not configured. Set VITE_TOMTOM_API_KEY and rebuild the frontend.",
        );
      });
      return;
    }

    const cleanups = mapContainers.map((container) => {
      let isActive = true;
      let disposeMap = () => {};
      let locationWatchId: number | undefined;
      const isLocatorMap = container === locatorMap;
      const locationButton = isLocatorMap
        ? pageRef.current?.querySelector<HTMLButtonElement>("#getLocation")
        : undefined;
      const locationSearch = isLocatorMap
        ? pageRef.current?.querySelector<HTMLInputElement>("#searchLocation")
        : undefined;
      const locationInfo = isLocatorMap
        ? pageRef.current?.querySelector<HTMLElement>(
            ".chargingstation .location-search .info-text",
          )
        : undefined;
      const searchStatus = isLocatorMap
        ? pageRef.current?.querySelector<HTMLElement>("#suggestions")
        : undefined;
      const defaultLocationInfo =
        locationInfo?.textContent?.trim() ??
        "Allow location access in your browser to show your live position.";
      let currentPosition: [number, number] | undefined;
      let searchPosition: [number, number] | undefined;
      const mapCanvas = document.createElement("div");
      mapCanvas.className = "tomtom-map-panel__canvas";
      mapCanvas.setAttribute("role", "application");
      mapCanvas.setAttribute(
        "aria-label",
        container.dataset["mapTitle"] ??
          (isLocatorMap ? "Interactive charging station map" : "TomTom map"),
      );
      container.replaceChildren(mapCanvas);

      const initializeMap = async () => {
        try {
          const [{ TomTomConfig }, { TomTomMap }, { discoverOnePlace }] = await Promise.all([
            import("@tomtom-org/maps-sdk/core"),
            import("@tomtom-org/maps-sdk/map"),
            import("@tomtom-org/maps-sdk/services"),
          ]);
          if (!isActive) return;

          TomTomConfig.instance.put({ apiKey, language: "en-GB" });
          const map = new TomTomMap({
            mapLibre: {
              container: mapCanvas,
              center: [78.9629, 20.5937],
              zoom: 5,
            },
          });
          const userSourceId = "tomtom-current-position";
          const searchSourceId = "tomtom-search-position";
          const pointCollection = (coordinates?: [number, number]) => ({
            type: "FeatureCollection" as const,
            features: coordinates
              ? [
                  {
                    type: "Feature" as const,
                    geometry: { type: "Point" as const, coordinates },
                    properties: {},
                  },
                ]
              : [],
          });
          const setSourcePosition = (sourceId: string, coordinates?: [number, number]) => {
            const source = map.mapLibreMap.getSource(sourceId);
            if (!source || !("setData" in source) || typeof source.setData !== "function") {
              return;
            }
            source.setData(pointCollection(coordinates));
          };
          const updatePositionMarkers = () => {
            setSourcePosition(userSourceId, currentPosition);
            setSourcePosition(searchSourceId, searchPosition);
          };
          const addPositionLayers = () => {
            if (!isLocatorMap || map.mapLibreMap.getSource(userSourceId)) return;
            map.mapLibreMap.addSource(userSourceId, {
              type: "geojson",
              data: pointCollection(),
            });
            map.mapLibreMap.addSource(searchSourceId, {
              type: "geojson",
              data: pointCollection(),
            });
            map.mapLibreMap.addLayer({
              id: "tomtom-current-position-layer",
              type: "circle",
              source: userSourceId,
              paint: {
                "circle-radius": 8,
                "circle-color": "#1a559c",
                "circle-stroke-color": "#ffffff",
                "circle-stroke-width": 3,
              },
            });
            map.mapLibreMap.addLayer({
              id: "tomtom-search-position-layer",
              type: "circle",
              source: searchSourceId,
              paint: {
                "circle-radius": 8,
                "circle-color": "#d64b38",
                "circle-stroke-color": "#ffffff",
                "circle-stroke-width": 3,
              },
            });
            updatePositionMarkers();
          };
          const onMapLoad = () => addPositionLayers();
          if (map.mapLibreMap.isStyleLoaded()) {
            addPositionLayers();
          } else {
            map.mapLibreMap.on("load", onMapLoad);
          }
          let hasFailed = false;
          const handleMapError = () => {
            if (!isActive || hasFailed) return;
            hasFailed = true;
            showStatus(
              container,
              "The TomTom map could not load. Check the key restrictions, enabled products, and network connection.",
            );
            disposeMap();
          };
          disposeMap = () => {
            map.mapLibreMap.off("load", onMapLoad);
            map.mapLibreMap.off("error", handleMapError);
            map.mapLibreMap.remove();
          };
          map.mapLibreMap.on("error", handleMapError);

          const stopLocationWatch = () => {
            if (locationWatchId !== undefined) {
              navigator.geolocation.clearWatch(locationWatchId);
              locationWatchId = undefined;
            }
            if (locationButton) {
              locationButton.textContent = "GIVE LOCATION ACCESS";
              locationButton.setAttribute("aria-pressed", "false");
            }
          };
          const onLocationError = (error: GeolocationPositionError) => {
            stopLocationWatch();
            const message =
              error.code === error.PERMISSION_DENIED
                ? "Location access was denied. Allow it in your browser settings and try again."
                : error.code === error.POSITION_UNAVAILABLE
                  ? "Your device could not determine its location."
                  : "Getting your location took too long. Please try again.";
            if (locationInfo) locationInfo.textContent = message;
          };
          const onLocationUpdate = (position: GeolocationPosition) => {
            if (!isActive) return;
            currentPosition = [position.coords.longitude, position.coords.latitude];
            map.mapLibreMap.flyTo({ center: currentPosition, zoom: 14 });
            updatePositionMarkers();
            if (locationInfo) {
              locationInfo.textContent = "Your live location is shown on the map.";
            }
          };
          const onLocationClick = () => {
            if (locationWatchId !== undefined) {
              stopLocationWatch();
              if (locationInfo) locationInfo.textContent = defaultLocationInfo;
              return;
            }
            if (!navigator.geolocation) {
              if (locationInfo) {
                locationInfo.textContent = "Location access is not available in this browser.";
              }
              return;
            }
            if (locationInfo) {
              locationInfo.textContent = "Waiting for your browser's location permission...";
            }
            locationButton?.setAttribute("aria-pressed", "true");
            if (locationButton) locationButton.textContent = "STOP LOCATION ACCESS";
            locationWatchId = navigator.geolocation.watchPosition(
              onLocationUpdate,
              onLocationError,
              { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
            );
          };
          const onLocationSearch = async (event: KeyboardEvent) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            const query = locationSearch?.value.trim();
            if (!query) {
              if (searchStatus) searchStatus.textContent = "Enter a location to search.";
              return;
            }
            if (searchStatus) searchStatus.textContent = "Searching for that location...";
            try {
              const place = await discoverOnePlace(query);
              if (!isActive) return;
              const [longitude, latitude] = place.geometry.coordinates;
              if (typeof longitude !== "number" || typeof latitude !== "number") {
                throw new Error("The location search returned no coordinates.");
              }
              searchPosition = [longitude, latitude];
              map.mapLibreMap.flyTo({ center: searchPosition, zoom: 13 });
              updatePositionMarkers();
              if (searchStatus) {
                searchStatus.textContent =
                  place.properties?.address?.freeformAddress ?? `Showing ${query}`;
              }
            } catch (error) {
              if (!isActive) return;
              console.error("Unable to find the requested map location.", error);
              if (searchStatus) {
                searchStatus.textContent =
                  "That location could not be found. Check the spelling and try again.";
              }
            }
          };

          locationButton?.addEventListener("click", onLocationClick);
          locationButton?.setAttribute("aria-pressed", "false");
          locationSearch?.addEventListener("keydown", onLocationSearch);

          const cleanupListeners = () => {
            stopLocationWatch();
            locationButton?.removeEventListener("click", onLocationClick);
            locationSearch?.removeEventListener("keydown", onLocationSearch);
          };
          const previousDisposeMap = disposeMap;
          disposeMap = () => {
            cleanupListeners();
            previousDisposeMap();
          };
        } catch (error) {
          if (!isActive) return;
          console.error("Unable to initialize the TomTom map.", error);
          showStatus(
            container,
            "The TomTom map could not initialize. Check the API key and network connection.",
          );
        }
      };

      void initializeMap();

      return () => {
        isActive = false;
        disposeMap();
      };
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [html]);

  useEffect(() => {
    const buttons = Array.from(
      pageRef.current?.querySelectorAll<HTMLButtonElement>(
        "#main-content .footer-accordion-toggle",
      ) ?? [],
    );
    const cleanups: Array<() => void> = [];

    buttons.forEach((button) => {
      const list = button
        .closest(".titleandlist__links__block")
        ?.querySelector<HTMLUListElement>(".titleandlist__links__list");
      if (!list) return;

      const toggleList = () => {
        list.hidden = !list.hidden;
        button.setAttribute("aria-expanded", String(!list.hidden));
      };

      button.addEventListener("click", toggleList);
      cleanups.push(() => button.removeEventListener("click", toggleList));
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [html]);

  useEffect(() => {
    if (slug !== "public-ev-charging-in-india-charger-types-levels-locations") return;

    const pageElement = pageRef.current;
    if (!pageElement) return;

    const links = Array.from(
      pageElement.querySelectorAll<HTMLAnchorElement>(
        "#main-content .stepper-form-container a[data-target]",
      ),
    );
    const cleanups: Array<() => void> = [];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    links.forEach((link) => {
      const targetSelector = link.dataset["target"];
      if (!targetSelector?.startsWith("#")) {
        console.error("Public EV stepper link is missing a section target.", link);
        return;
      }

      const target = pageElement.querySelector<HTMLElement>(targetSelector);
      if (!target) {
        console.error(`Public EV stepper target "${targetSelector}" was not found.`);
        return;
      }

      const previousHref = link.getAttribute("href");
      const previousControls = link.getAttribute("aria-controls");
      const previousScrollMargin = target.style.scrollMarginTop;
      link.setAttribute("href", targetSelector);
      link.setAttribute("aria-controls", target.id);
      target.style.scrollMarginTop = "96px";
      if (window.location.hash === targetSelector) {
        link.setAttribute("aria-current", "location");
        target.scrollIntoView({ behavior: "auto", block: "start" });
      }

      const handleClick = (event: MouseEvent) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }

        event.preventDefault();
        window.history.pushState(null, "", targetSelector);
        target.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });

        links.forEach((candidate) => {
          if (candidate === link) {
            candidate.setAttribute("aria-current", "location");
          } else {
            candidate.removeAttribute("aria-current");
          }
        });
      };

      link.addEventListener("click", handleClick);
      cleanups.push(() => {
        link.removeEventListener("click", handleClick);
        if (previousHref === null) link.removeAttribute("href");
        else link.setAttribute("href", previousHref);
        if (previousControls === null) link.removeAttribute("aria-controls");
        else link.setAttribute("aria-controls", previousControls);
        target.style.scrollMarginTop = previousScrollMargin;
        link.removeAttribute("aria-current");
      });
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [html, slug]);

  useEffect(() => {
    if (slug !== "public-ev-charging-in-india-charger-types-levels-locations") return;

    const pageElement = pageRef.current;
    const section = pageElement?.querySelector<HTMLElement>("#big-public");
    const carousel = section?.querySelector<HTMLElement>(".employee-bio-inner.owl-carousel");
    const viewport = carousel?.parentElement;
    if (!section || !carousel || !viewport) return;

    const slides = Array.from(carousel.querySelectorAll<HTMLElement>(":scope > li.item"));
    const controls = Array.from(
      section.querySelectorAll<HTMLAnchorElement>(".manual-carousel a[data-slide]"),
    );
    if (slides.length < 2) return;

    let activeIndex = Math.max(
      0,
      slides.findIndex((slide) => slide.classList.contains("active")),
    );
    let pointerStart: { x: number; y: number } | null = null;
    const originalTransform = carousel.style.transform;
    carousel.id = "public-charging-network-highlights";
    carousel.setAttribute("role", "region");
    carousel.setAttribute("aria-label", "Public charging network highlights");
    carousel.setAttribute("aria-roledescription", "carousel");
    controls.forEach((control) => {
      control.setAttribute("aria-controls", carousel.id);
    });

    const showSlide = (nextIndex: number) => {
      activeIndex = (nextIndex + slides.length) % slides.length;
      carousel.style.transform = `translateX(-${activeIndex * 100}%)`;
      slides.forEach((slide, index) => {
        const isActive = index === activeIndex;
        slide.classList.toggle("active", isActive);
        slide.setAttribute("aria-hidden", String(!isActive));
        slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
        slide.setAttribute("aria-roledescription", "slide");
      });
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const control = target.closest<HTMLAnchorElement>(".manual-carousel a[data-slide]");
      if (!control || !controls.includes(control)) return;
      event.preventDefault();
      showSlide(activeIndex + (control.dataset["slide"] === "next" ? 1 : -1));
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== " ") return;
      const target = event.target;
      if (!(target instanceof Element)) return;

      const control = target.closest<HTMLAnchorElement>(".manual-carousel a[data-slide]");
      if (!control || !controls.includes(control)) return;
      event.preventDefault();
      control.click();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest(".manual-carousel")) return;
      pointerStart = { x: event.clientX, y: event.clientY };
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!pointerStart) return;
      const deltaX = event.clientX - pointerStart.x;
      const deltaY = event.clientY - pointerStart.y;
      pointerStart = null;
      if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY)) return;
      showSlide(activeIndex + (deltaX < 0 ? 1 : -1));
    };

    showSlide(activeIndex);
    section.addEventListener("click", handleClick);
    section.addEventListener("keydown", handleKeyDown);
    viewport.addEventListener("pointerdown", handlePointerDown);
    viewport.addEventListener("pointerup", handlePointerUp);

    return () => {
      section.removeEventListener("click", handleClick);
      section.removeEventListener("keydown", handleKeyDown);
      viewport.removeEventListener("pointerdown", handlePointerDown);
      viewport.removeEventListener("pointerup", handlePointerUp);
      carousel.style.transform = originalTransform;
      carousel.removeAttribute("role");
      carousel.removeAttribute("aria-label");
      carousel.removeAttribute("aria-roledescription");
      controls.forEach((control) => control.removeAttribute("aria-controls"));
      slides.forEach((slide) => {
        slide.classList.remove("active");
        slide.removeAttribute("aria-hidden");
        slide.removeAttribute("aria-label");
        slide.removeAttribute("aria-roledescription");
      });
    };
  }, [html, slug]);

  useEffect(() => {
    const carousel = pageRef.current?.querySelector<HTMLElement>(
      ".hero-banner-blue #progressCarousel",
    );
    if (!carousel) return;

    const slides = Array.from(carousel.querySelectorAll<HTMLElement>(".carousel-item"));
    const indicators = Array.from(
      carousel.querySelectorAll<HTMLElement>(".carousel-indicators [data-slide-to]"),
    );
    if (slides.length < 2) return;

    const interval = Number(carousel.dataset["interval"]) || 7000;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let activeIndex = Math.max(
      0,
      slides.findIndex((slide) => slide.classList.contains("active")),
    );
    let rotationTimer: number | undefined;
    let touchStart: { x: number; y: number } | null = null;

    carousel.setAttribute("aria-label", "Featured EV charging updates");
    carousel.setAttribute("aria-roledescription", "carousel");

    const showSlide = (nextIndex: number) => {
      activeIndex = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, index) => {
        const isActive = index === activeIndex;
        slide.classList.toggle("active", isActive);
        slide.setAttribute("aria-hidden", String(!isActive));
        slide.setAttribute("aria-roledescription", "slide");
        slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
      });
      indicators.forEach((indicator, index) => {
        const isActive = index === activeIndex;
        indicator.classList.toggle("active", isActive);
        indicator.setAttribute("aria-current", String(isActive));
      });
    };

    const stopRotation = () => {
      if (rotationTimer !== undefined) {
        window.clearInterval(rotationTimer);
        rotationTimer = undefined;
      }
    };

    const startRotation = () => {
      if (reducedMotion || rotationTimer !== undefined) return;
      rotationTimer = window.setInterval(() => showSlide(activeIndex + 1), interval);
    };

    const restartRotation = () => {
      stopRotation();
      startRotation();
    };

    const handleClick = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const control = target.closest<HTMLAnchorElement>(
        ".carousel-control-prev, .carousel-control-next",
      );
      if (control && carousel.contains(control)) {
        event.preventDefault();
        showSlide(activeIndex + (control.classList.contains("carousel-control-next") ? 1 : -1));
        restartRotation();
        return;
      }

      const indicator = target.closest<HTMLElement>("[data-slide-to]");
      if (indicator && carousel.contains(indicator)) {
        event.preventDefault();
        const index = Number(indicator.dataset["slideTo"]);
        if (Number.isInteger(index)) {
          showSlide(index);
          restartRotation();
        }
      }
    };

    const handleIndicatorKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const indicator = event.currentTarget as HTMLElement;
      const index = Number(indicator.dataset["slideTo"]);
      if (Number.isInteger(index)) {
        showSlide(index);
        restartRotation();
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      touchStart = touch ? { x: touch.screenX, y: touch.screenY } : null;
    };

    const handleTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (!touch || !touchStart) return;
      const deltaX = touch.screenX - touchStart.x;
      const deltaY = touch.screenY - touchStart.y;
      touchStart = null;
      if (Math.abs(deltaX) < 50 || Math.abs(deltaX) < Math.abs(deltaY)) return;
      showSlide(activeIndex + (deltaX < 0 ? 1 : -1));
      restartRotation();
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node) || !carousel.contains(event.relatedTarget)) {
        startRotation();
      }
    };

    showSlide(activeIndex);
    indicators.forEach((indicator) => {
      indicator.setAttribute("role", "button");
      indicator.setAttribute("tabindex", "0");
      indicator.addEventListener("keydown", handleIndicatorKeyDown);
    });

    carousel.addEventListener("click", handleClick);
    carousel.addEventListener("mouseenter", stopRotation);
    carousel.addEventListener("mouseleave", startRotation);
    carousel.addEventListener("focusin", stopRotation);
    carousel.addEventListener("focusout", handleFocusOut);
    carousel.addEventListener("touchstart", handleTouchStart, { passive: true });
    carousel.addEventListener("touchend", handleTouchEnd, { passive: true });
    startRotation();

    return () => {
      stopRotation();
      carousel.removeEventListener("click", handleClick);
      carousel.removeEventListener("mouseenter", stopRotation);
      carousel.removeEventListener("mouseleave", startRotation);
      carousel.removeEventListener("focusin", stopRotation);
      carousel.removeEventListener("focusout", handleFocusOut);
      carousel.removeEventListener("touchstart", handleTouchStart);
      carousel.removeEventListener("touchend", handleTouchEnd);
      indicators.forEach((indicator) => {
        indicator.removeEventListener("keydown", handleIndicatorKeyDown);
      });
    };
  }, [html]);

  useEffect(() => {
    const pageElement = pageRef.current;
    const widgets = Array.from(
      pageElement?.querySelectorAll<HTMLElement>("#main-content .employeebio") ?? [],
    );
    const cleanups: Array<() => void> = [];

    widgets.forEach((widget, index) => {
      const viewport = widget.querySelector<HTMLElement>(".employee-bio");
      const track = viewport?.querySelector<HTMLElement>(".employee-bio-inner.owl-carousel");
      const items = Array.from(track?.querySelectorAll<HTMLElement>(":scope > li.item") ?? []);
      const controls = Array.from(
        widget.querySelectorAll<HTMLElement>(".manual-carousel [data-slide]"),
      );
      if (!viewport || !track || items.length < 2 || controls.length === 0) return;

      const previousViewport = {
        id: viewport.getAttribute("id"),
        role: viewport.getAttribute("role"),
        label: viewport.getAttribute("aria-label"),
        description: viewport.getAttribute("aria-roledescription"),
      };
      const viewportId = previousViewport.id ?? `employee-bio-carousel-${slug}-${index + 1}`;
      viewport.id = viewportId;
      viewport.setAttribute("role", "region");
      viewport.setAttribute(
        "aria-label",
        widget.querySelector(".article-list-heading")?.textContent?.trim() ||
          "Featured information",
      );
      viewport.setAttribute("aria-roledescription", "carousel");

      const previousControls = controls.map((control) => ({
        control,
        role: control.getAttribute("role"),
        tabIndex: control.getAttribute("tabindex"),
        controls: control.getAttribute("aria-controls"),
        label: control.getAttribute("aria-label"),
      }));
      controls.forEach((control) => {
        control.setAttribute("role", "button");
        control.setAttribute("tabindex", "0");
        control.setAttribute("aria-controls", viewportId);
        if (!control.hasAttribute("aria-label")) {
          control.setAttribute(
            "aria-label",
            control.dataset["slide"] === "next" ? "Next slide" : "Previous slide",
          );
        }
      });

      const scrollToSlide = (direction: number) => {
        const currentWidth = items[0]?.getBoundingClientRect().width ?? viewport.clientWidth;
        if (currentWidth <= 0) return;
        const currentIndex = Math.min(
          items.length - 1,
          Math.max(0, Math.round(viewport.scrollLeft / currentWidth)),
        );
        const nextIndex = (currentIndex + direction + items.length) % items.length;
        const nextItem = items[nextIndex];
        if (!nextItem) return;

        const viewportRect = viewport.getBoundingClientRect();
        const itemRect = nextItem.getBoundingClientRect();
        const maxScroll = viewport.scrollWidth - viewport.clientWidth;
        const nextScroll = Math.min(
          maxScroll,
          Math.max(0, viewport.scrollLeft + itemRect.left - viewportRect.left),
        );
        viewport.scrollTo({
          left: nextScroll,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        });
      };

      const handleClick = (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const control = target.closest<HTMLElement>(".manual-carousel [data-slide]");
        if (!control || !controls.includes(control)) return;
        event.preventDefault();
        scrollToSlide(control.dataset["slide"] === "next" ? 1 : -1);
      };

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const target = event.target;
        if (!(target instanceof Element)) return;
        const control = target.closest<HTMLElement>(".manual-carousel [data-slide]");
        if (!control || !controls.includes(control)) return;
        event.preventDefault();
        control.click();
      };

      widget.addEventListener("click", handleClick);
      widget.addEventListener("keydown", handleKeyDown);
      cleanups.push(() => {
        widget.removeEventListener("click", handleClick);
        widget.removeEventListener("keydown", handleKeyDown);
        if (previousViewport.id === null) viewport.removeAttribute("id");
        else viewport.setAttribute("id", previousViewport.id);
        if (previousViewport.role === null) viewport.removeAttribute("role");
        else viewport.setAttribute("role", previousViewport.role);
        if (previousViewport.label === null) viewport.removeAttribute("aria-label");
        else viewport.setAttribute("aria-label", previousViewport.label);
        if (previousViewport.description === null) {
          viewport.removeAttribute("aria-roledescription");
        } else {
          viewport.setAttribute("aria-roledescription", previousViewport.description);
        }
        previousControls.forEach(
          ({ control: element, role, tabIndex, controls: controlsId, label }) => {
            if (role === null) element.removeAttribute("role");
            else element.setAttribute("role", role);
            if (tabIndex === null) element.removeAttribute("tabindex");
            else element.setAttribute("tabindex", tabIndex);
            if (controlsId === null) element.removeAttribute("aria-controls");
            else element.setAttribute("aria-controls", controlsId);
            if (label === null) element.removeAttribute("aria-label");
            else element.setAttribute("aria-label", label);
          },
        );
      });
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [html, slug]);

  useEffect(() => {
    const mainContent = pageRef.current?.querySelector<HTMLElement>("#main-content");
    if (
      !mainContent ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }

    const cardSelector = [
      ".trip-planner-card",
      ".articles-wrapper",
      ".panel-thumbnail.codeCard",
      ".cmp-accordion__item",
      ".tomtom-map-panel",
    ].join(", ");
    const cards = new Set(mainContent.querySelectorAll<HTMLElement>(cardSelector));
    const targets = Array.from(
      mainContent.querySelectorAll<HTMLElement>(`h1, h2, .employee-bio-content, ${cardSelector}`),
    );
    if (targets.length === 0) return;

    const previousMotionReady = mainContent.getAttribute("data-site-motion-ready");
    const previousOrder = new Map<HTMLElement, string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("site-motion-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    mainContent.dataset["siteMotionReady"] = "true";
    targets.forEach((target, index) => {
      target.classList.add("site-motion-reveal");
      if (cards.has(target)) target.classList.add("site-motion-card");
      previousOrder.set(target, target.style.getPropertyValue("--site-motion-order"));
      target.style.setProperty("--site-motion-order", String(index % 4));
      observer.observe(target);
    });

    return () => {
      observer.disconnect();
      if (previousMotionReady === null) {
        mainContent.removeAttribute("data-site-motion-ready");
      } else {
        mainContent.setAttribute("data-site-motion-ready", previousMotionReady);
      }

      targets.forEach((target) => {
        target.classList.remove("site-motion-reveal", "site-motion-visible", "site-motion-card");
        const order = previousOrder.get(target);
        if (!order) {
          target.style.removeProperty("--site-motion-order");
        } else {
          target.style.setProperty("--site-motion-order", order);
        }
      });
    };
  }, [html]);

  // Links inside the original markup are plain anchors; route in-app ones without a reload.
  const onClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    const language = window.localStorage.getItem("site-language");
    if (language === "hi" || language === "bn") return;
    const href = a.getAttribute("href") ?? "";
    const destination = new URL(href, window.location.href);
    if (destination.origin !== window.location.origin) return;
    const path = destination.pathname;
    const routePath =
      basePath && (path === basePath || path.startsWith(`${basePath}/`))
        ? path.slice(basePath.length) || "/"
        : path;
    if (INTERNAL.has(routePath)) {
      e.preventDefault();
      void router.navigate({ href: `${routePath}${destination.search}${destination.hash}` });
    }
  };

  return (
    <div ref={pageRef} className={page.bodyClass} data-page-slug={slug} onClick={onClick}>
      <div className="root container responsivegrid">
        <div className="cmp-container">
          <div className="aem-Grid aem-Grid--12 aem-Grid--default--12">
            <SiteHeader />
            {page.breadcrumbHtml && (
              <div
                className={`${page.breadcrumbClass ?? ""} dark`}
                dangerouslySetInnerHTML={{ __html: page.breadcrumbHtml }}
              />
            )}
            <div
              id="main-content"
              className={page.contentClass}
              dangerouslySetInnerHTML={{ __html: prefixRootRelativeUrls(html) }}
            />
            {!hasEmbeddedFooter && <SiteFooter />}
          </div>
        </div>
      </div>
    </div>
  );
}
