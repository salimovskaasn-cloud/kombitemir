/* ==========================================================================
   Kombi Təmiri — lightweight i18n engine (no dependencies)
   - Centralized translations in assets/js/locales/{az,ru,en}.js
   - Applies text, HTML, alt, aria-label, placeholder and select options
   - Updates <title>, meta description, Open Graph, canonical, hreflang, JSON-LD
   - Smooth fade switch without page reload (?lang= + history.replaceState)
   ========================================================================== */
(function () {
  "use strict";

  var config = window.SITE_CONFIG || {
    brand: "Kombi Təmiri",
    siteUrl: "https://salimovskaasn-cloud.github.io/kombitemir",
    phoneDisplay: "+994 77 584 03 43",
    defaultLanguage: "az",
    languages: ["az", "ru", "en"]
  };
  var translations = window.TRANSLATIONS || {};
  var languages = config.languages || ["az", "ru", "en"];
  var defaultLanguage = config.defaultLanguage || "az";
  var storageKey = "kombi-lang";
  var root = document.documentElement;
  var currentLang = defaultLanguage;
  var switching = false;
  var switchToken = 0;

  /* ---------- Helpers ---------- */
  function normalizeSiteUrl() {
    return String(config.siteUrl || "").replace(/\/+$/, "");
  }

  function isSupported(lang) {
    return typeof lang === "string" && languages.indexOf(lang) > -1 && !!translations[lang];
  }

  /** Resolve "services.items.kombi-clean.title" inside a translation object. */
  function lookup(lang, path) {
    var dict = translations[lang];
    if (!dict) return undefined;
    var parts = String(path).split(".");
    var node = dict;
    for (var i = 0; i < parts.length; i++) {
      if (node === null || node === undefined) return undefined;
      node = node[parts[i]];
    }
    return node;
  }

  /** Replace {placeholders} in a string. */
  function interpolate(template, vars) {
    if (typeof template !== "string") return "";
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, function (match, key) {
      return Object.prototype.hasOwnProperty.call(vars, key) && vars[key] !== undefined && vars[key] !== null
        ? String(vars[key])
        : match;
    });
  }

  function stripHtml(value) {
    return String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }

  function setMeta(attr, key, value) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (el && value !== undefined) el.setAttribute("content", value);
  }

  function pageUrl(lang) {
    var base = normalizeSiteUrl() + "/";
    return lang === defaultLanguage ? base : base + "?lang=" + lang;
  }

  function storeLanguage(lang) {
    try {
      window.localStorage.setItem(storageKey, lang);
    } catch (error) {
      /* Private mode / file protocol — ignore */
    }
  }

  function readUrlLanguage() {
    try {
      var value = new URLSearchParams(window.location.search).get("lang");
      return value ? value.toLowerCase() : null;
    } catch (error) {
      return null;
    }
  }

  function updateUrl(lang) {
    try {
      var url = new URL(window.location.href);
      if (lang === defaultLanguage) url.searchParams.delete("lang");
      else url.searchParams.set("lang", lang);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (error) {
      /* file:// or sandboxed history — ignore */
    }
  }

  /* ---------- DOM application ---------- */
  function applyTextNodes(t) {
    var nodes, i, value;

    nodes = document.querySelectorAll("[data-i18n]");
    for (i = 0; i < nodes.length; i++) {
      value = lookup(currentLang, nodes[i].getAttribute("data-i18n"));
      if (typeof value !== "string") continue;
      if (nodes[i].getAttribute("data-i18n") === "footer.rights") {
        value = interpolate(value, { year: new Date().getFullYear(), brand: config.brand });
      }
      nodes[i].textContent = value;
    }

    nodes = document.querySelectorAll("[data-i18n-html]");
    for (i = 0; i < nodes.length; i++) {
      value = lookup(currentLang, nodes[i].getAttribute("data-i18n-html"));
      if (typeof value === "string") nodes[i].innerHTML = value;
    }
  }

  function applyAttributes(t) {
    var nodes, i, value;

    nodes = document.querySelectorAll("[data-i18n-alt]");
    for (i = 0; i < nodes.length; i++) {
      value = lookup(currentLang, nodes[i].getAttribute("data-i18n-alt"));
      if (typeof value === "string") nodes[i].setAttribute("alt", value);
    }

    nodes = document.querySelectorAll("[data-i18n-aria]");
    for (i = 0; i < nodes.length; i++) {
      value = lookup(currentLang, nodes[i].getAttribute("data-i18n-aria"));
      if (typeof value === "string") nodes[i].setAttribute("aria-label", value);
    }

    nodes = document.querySelectorAll("[data-i18n-title]");
    for (i = 0; i < nodes.length; i++) {
      value = lookup(currentLang, nodes[i].getAttribute("data-i18n-title"));
      if (typeof value === "string") nodes[i].setAttribute("title", value);
    }

    nodes = document.querySelectorAll("[data-i18n-placeholder]");
    for (i = 0; i < nodes.length; i++) {
      value = lookup(currentLang, nodes[i].getAttribute("data-i18n-placeholder"));
      if (typeof value === "string") nodes[i].setAttribute("placeholder", value);
    }

    /* Gallery buttons get a descriptive localized label.
       It includes the visible tag and title so the accessible name
       always matches the visible text (WCAG 2.5.3). */
    var openLabel = lookup(currentLang, "gallery.open");
    nodes = document.querySelectorAll(".gallery-item[data-gallery-index]");
    for (i = 0; i < nodes.length; i++) {
      var index = nodes[i].getAttribute("data-gallery-index");
      var title = lookup(currentLang, "gallery.items." + index + ".title");
      var tag = lookup(currentLang, "gallery.items." + index + ".tag");
      if (openLabel && title) {
        nodes[i].setAttribute("aria-label", openLabel + ": " + (tag ? tag + " " : "") + title);
      }
    }
  }

  function applyLanguageButtons() {
    var buttons = document.querySelectorAll(".lang-btn[data-lang]");
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute("data-lang") === currentLang;
      buttons[i].classList.toggle("is-active", active);
      buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function applyMeta(t) {
    var base = normalizeSiteUrl();
    var description = interpolate(t.meta.description, { phone: config.phoneDisplay });
    var name = t.meta.title;

    document.title = name;

    setMeta("name", "description", description);
    setMeta("name", "author", config.brand);
    setMeta("property", "og:title", t.meta.ogTitle || name);
    setMeta("property", "og:description", t.meta.ogDescription || description);
    setMeta("property", "og:url", pageUrl(currentLang));
    setMeta("property", "og:site_name", config.brand);
    setMeta("property", "og:locale", t.meta.locale);
    setMeta("name", "twitter:title", t.meta.ogTitle || name);
    setMeta("name", "twitter:description", t.meta.ogDescription || description);

    var canonical = document.getElementById("canonical-link") || document.head.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", pageUrl(currentLang));

    var alternates = document.head.querySelectorAll('link[rel="alternate"][hreflang]');
    for (var i = 0; i < alternates.length; i++) {
      var code = alternates[i].getAttribute("hreflang");
      if (code === "x-default") alternates[i].setAttribute("href", pageUrl(defaultLanguage));
      else if (languages.indexOf(code) > -1) alternates[i].setAttribute("href", pageUrl(code));
    }

    var ogImage = document.head.querySelector('meta[property="og:image"]');
    if (ogImage) ogImage.setAttribute("content", base + "/assets/images/og-cover.jpg");
    var twitterImage = document.head.querySelector('meta[name="twitter:image"]');
    if (twitterImage) twitterImage.setAttribute("content", base + "/assets/images/og-cover.jpg");
    setMeta("property", "og:image:alt", config.brand + " — " + stripHtml(t.brand.tagline));
  }

  function applyStructuredData(t) {
    var node = document.getElementById("structured-data");
    if (!node) return;
    try {
      var data = JSON.parse(node.textContent);
      var base = normalizeSiteUrl() + "/";
      var graph = data["@graph"] || [];
      for (var i = 0; i < graph.length; i++) {
        var item = graph[i];
        if (item["@type"] === "Plumber") {
          item.name = config.brand;
          item.description = stripHtml(t.services.lead);
          item.url = base;
          item["@id"] = base + "#business";
          item.telephone = String(config.phoneHref || "").replace(/^tel:/, "");
          item.image = base + "assets/images/og-cover.jpg";
          item.logo = base + "assets/icons/icon-512.png";
          item.areaServed = { "@type": "City", name: currentLang === "en" ? "Baku" : (currentLang === "ru" ? "Баку" : "Bakı") };
          item.address = {
            "@type": "PostalAddress",
            addressLocality: currentLang === "en" ? "Baku" : (currentLang === "ru" ? "Баку" : "Bakı"),
            addressCountry: "AZ"
          };
          if (item.hasOfferCatalog) {
            item.hasOfferCatalog.name = stripHtml(t.services.eyebrow) + " — " + config.brand;
            var keys = Object.keys(t.services.items || {});
            item.hasOfferCatalog.itemListElement = keys.map(function (key) {
              return { "@type": "Offer", itemOffered: { "@type": "Service", name: t.services.items[key].title } };
            });
          }
        } else if (item["@type"] === "WebSite") {
          item.name = config.brand;
          item.url = base + (currentLang === defaultLanguage ? "" : "?lang=" + currentLang);
          item["@id"] = base + "#website";
          item.inLanguage = currentLang;
          item.publisher = { "@id": base + "#business" };
        }
      }
      node.textContent = JSON.stringify(data);
    } catch (error) {
      /* Malformed JSON-LD should never break the page. */
    }
  }

  /** Apply a language to the whole document. */
  function applyLanguage(lang, meta) {
    if (!isSupported(lang)) lang = defaultLanguage;
    currentLang = lang;
    var t = translations[lang];

    root.setAttribute("lang", lang);
    applyTextNodes(t);
    applyAttributes(t);
    applyLanguageButtons();
    applyMeta(t);
    applyStructuredData(t);
  }

  /* ---------- Public fade-switch API ---------- */
  function setLanguage(lang, options) {
    options = options || {};
    lang = String(lang || "").toLowerCase();
    if (!isSupported(lang) || switching) return false;

    var animate = options.animate !== false && root.classList.contains("js");
    var reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (error) {
      reduced = false;
    }

    var commit = function () {
      applyLanguage(lang);
      updateUrl(lang);
      storeLanguage(lang);
      try {
        document.dispatchEvent(new CustomEvent("site:languagechange", { detail: { lang: lang, translations: translations[lang] } }));
      } catch (error) {
        /* very old browsers: ignore */
      }
    };

    if (lang === currentLang) {
      applyLanguage(lang);
      return true;
    }

    if (!animate || reduced) {
      commit();
      return true;
    }

    /* Fade out → swap all text → fade back in */
    switching = true;
    var token = ++switchToken;
    root.classList.add("is-switching");
    window.setTimeout(function () {
      if (token !== switchToken) return;
      commit();
      /* Let the browser paint the swapped copy while fully faded out. */
      window.setTimeout(function () {
        if (token !== switchToken) return;
        root.classList.remove("is-switching");
        switching = false;
      }, 50);
    }, 220);
    /* Safety: never leave the page faded out. */
    window.setTimeout(function () {
      if (token !== switchToken) return;
      root.classList.remove("is-switching");
      switching = false;
    }, 1200);
    return true;
  }

  /* ---------- Boot ---------- */
  function detectInitialLanguage() {
    /* URL is the single source of truth: "/" is always Azerbaijani (default),
       "/?lang=ru" or "/?lang=en" opens the translated version. */
    var fromUrl = readUrlLanguage();
    if (isSupported(fromUrl)) return fromUrl;
    return defaultLanguage;
  }

  function boot() {
    var lang = detectInitialLanguage();
    applyLanguage(lang);
    root.classList.remove("is-switching");
  }

  window.SiteI18n = {
    get lang() {
      return currentLang;
    },
    get defaultLanguage() {
      return defaultLanguage;
    },
    get languages() {
      return languages.slice();
    },
    t: function () {
      return translations[currentLang] || translations[defaultLanguage] || {};
    },
    lookup: function (path, lang) {
      return lookup(lang || currentLang, path);
    },
    interpolate: interpolate,
    isSupported: isSupported,
    setLanguage: setLanguage,
    applyLanguage: applyLanguage,
    pageUrl: pageUrl,
    storageKey: storageKey
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
