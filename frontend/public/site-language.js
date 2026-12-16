(() => {
  const languageNames = {
    en: ["English", "EN"],
    hi: ["Hindi", "HI"],
    bn: ["Bengali", "BN"],
  };
  const excludedText =
    "script, style, noscript, textarea, input, select, option, .language-toggle, .language-menu, .site-translation-widget, [aria-hidden='true']";
  const originalText = new WeakMap();
  let translationRun = 0;

  const setStatus = (root, message) => {
    const status = root.querySelector(".language-status");
    if (status) status.textContent = message;
  };

  const updateLanguageLabels = (root, language) => {
    const labels = languageNames[language] ?? languageNames.en;
    const desktopLabel = root.querySelector(".language-desktop-label");
    const mobileLabel = root.querySelector(".language-mobile-label");
    const select = root.querySelector("#site-language-select");
    if (desktopLabel) desktopLabel.textContent = labels[0];
    if (mobileLabel) mobileLabel.textContent = labels[1];
    if (select) select.value = language;
  };

  const closeLanguageMenus = (except) => {
    document.querySelectorAll(".language-switcher").forEach((root) => {
      if (root === except) return;
      const button = root.querySelector(".language-toggle");
      const menu = root.querySelector(".language-menu");
      if (button && menu) {
        button.setAttribute("aria-expanded", "false");
        menu.hidden = true;
      }
    });
  };

  const collectText = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node = walker.nextNode();
    while (node) {
      const parent = node.parentElement;
      const currentValue = node.nodeValue ?? "";
      const value = originalText.get(node) ?? currentValue;
      if (parent && !parent.closest(excludedText) && value.trim()) {
        originalText.set(node, value);
        node.nodeValue = value;
        const content = value.trim();
        const parts = [];
        let start = 0;
        while (start < content.length) {
          let end = Math.min(start + 4500, content.length);
          if (end < content.length) {
            const boundary = content.lastIndexOf(" ", end);
            if (boundary > start) end = boundary;
          }
          parts.push(content.slice(start, end));
          start = end;
          while (content[start] === " ") start += 1;
        }
        nodes.push({ node, original: value, parts });
      }
      node = walker.nextNode();
    }
    return nodes;
  };

  const translatePage = async (root, language) => {
    const run = ++translationRun;
    const items = collectText();
    const segments = items.flatMap((item, itemIndex) =>
      item.parts.map((text, partIndex) => ({ itemIndex, partIndex, text })),
    );
    const batches = [];
    for (let index = 0; index < segments.length; index += 30) {
      batches.push(segments.slice(index, index + 30));
    }
    const translatedParts = items.map((item) => new Array(item.parts.length));

    try {
      for (let index = 0; index < batches.length; index += 1) {
        if (run !== translationRun) return;
        const batch = batches[index];
        const response = await fetch("/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            q: batch.map((item) => item.text),
            source: "en",
            target: language,
            format: "text",
          }),
        });

        if (!response.ok) {
          throw new Error(`Translation service returned HTTP ${response.status}.`);
        }

        const result = await response.json();
        if (
          !Array.isArray(result.translatedText) ||
          result.translatedText.length !== batch.length
        ) {
          throw new Error("Translation service returned an unexpected response.");
        }

        batch.forEach((item, itemIndex) => {
          const translated = result.translatedText[itemIndex];
          if (typeof translated !== "string") {
            throw new Error("Translation service returned invalid translated text.");
          }
          translatedParts[item.itemIndex][item.partIndex] = translated;
        });
        setStatus(
          root,
          `Translating ${languageNames[language][0]} (${index + 1}/${batches.length})...`,
        );
      }

      items.forEach((item, index) => {
        const leading = item.original.match(/^\s*/)?.[0] ?? "";
        const trailing = item.original.match(/\s*$/)?.[0] ?? "";
        item.node.nodeValue = `${leading}${translatedParts[index].join(" ")}${trailing}`;
      });
      document.documentElement.lang = language;
      setStatus(root, `Page displayed in ${languageNames[language][0]}.`);
    } catch (error) {
      if (run !== translationRun) return;
      console.error("Website translation failed.", error);
      setStatus(root, "Translation is unavailable. Please try again later.");
    }
  };

  window.initializeSiteLanguage = (root) => {
    if (!root || root.dataset.languageInitialized === "true") return;
    root.dataset.languageInitialized = "true";

    const selectedLanguage = window.localStorage.getItem("site-language") ?? "en";
    updateLanguageLabels(root, selectedLanguage);
    if (selectedLanguage === "hi" || selectedLanguage === "bn") {
      document.documentElement.lang = selectedLanguage;
      void translatePage(root, selectedLanguage);
    }
  };

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest(".language-toggle");
    if (button) {
      const root = button.closest(".language-switcher");
      const menu = root?.querySelector(".language-menu");
      if (!root || !menu) return;
      const isOpen = button.getAttribute("aria-expanded") !== "true";
      closeLanguageMenus(root);
      button.setAttribute("aria-expanded", String(isOpen));
      menu.hidden = !isOpen;
      return;
    }

    if (!target.closest(".language-switcher")) closeLanguageMenus();
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement) || target.id !== "site-language-select") return;

    const root = target.closest(".language-switcher");
    if (!root || !languageNames[target.value]) return;

    window.localStorage.setItem("site-language", target.value);
    updateLanguageLabels(root, target.value);

    if (target.value === "en") {
      translationRun += 1;
      document.documentElement.lang = "en";
      window.location.reload();
      return;
    }

    document.documentElement.lang = target.value;
    void translatePage(root, target.value);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLanguageMenus();
  });

  document.querySelectorAll(".language-switcher").forEach((root) => {
    window.initializeSiteLanguage(root);
  });
})();
