/* ==========================================================================
   TERMORA — interactions
   Header, mobile menu, language switch, scroll reveal, scroll spy, lightbox,
   service pre-selection, WhatsApp request form, floating WhatsApp button.
   ========================================================================== */
(function () {
  "use strict";

  var config = window.SITE_CONFIG || {
    brand: "TERMORA",
    siteUrl: "https://termora.az",
    phoneDisplay: "+994 77 584 03 43",
    phoneHref: "tel:+994775840343",
    whatsappNumber: "994775840343",
    defaultLanguage: "az"
  };
  var I18n = window.SiteI18n;

  function $(selector, ctx) {
    return (ctx || document).querySelector(selector);
  }
  function $$(selector, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(selector));
  }
  function t() {
    return I18n ? I18n.t() : (window.TRANSLATIONS && window.TRANSLATIONS[config.defaultLanguage]) || {};
  }
  function interpolate(template, vars) {
    if (I18n) return I18n.interpolate(template, vars);
    return String(template || "").replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] !== undefined ? String(vars[k]) : m;
    });
  }

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (error) {
    reduceMotion = false;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  /* ======================================================================
     WhatsApp helpers
     ====================================================================== */
  function waHref(message) {
    var number = String(config.whatsappNumber || "").replace(/\D/g, "");
    var base = "https://wa.me/" + number;
    return message ? base + "?text=" + encodeURIComponent(message) : base;
  }
  function defaultWaHref() {
    var tr = t();
    var text = tr.contact && tr.contact.form ? tr.contact.form.defaultWa : "";
    return waHref(text);
  }
  function refreshWaLinks() {
    var href = defaultWaHref();
    $$("[data-wa-link]").forEach(function (link) {
      link.setAttribute("href", href);
    });
  }
  function refreshPhoneLinks() {
    $$("[data-phone-link]").forEach(function (link) {
      link.setAttribute("href", config.phoneHref);
    });
    $$("[data-phone-text]").forEach(function (node) {
      node.textContent = config.phoneDisplay;
    });
  }

  /* ======================================================================
     Color theme: dark (default) / warm light
     ====================================================================== */
  var THEME_KEY = "termora-theme";
  var rootEl = document.documentElement;
  var themeToggle = $("#theme-toggle");
  var themeSegmentButtons = $$("[data-theme-set]");
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function currentTheme() {
    return rootEl.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function themeLabel(theme) {
    var labels = (t() || {}).theme || {};
    return theme === "light"
      ? (labels.switchToDark || "Tünd temaya keç")
      : (labels.switchToLight || "İşıqlı temaya keç");
  }

  function syncThemeControls() {
    var theme = currentTheme();
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
      themeToggle.setAttribute("aria-label", themeLabel(theme));
      themeToggle.setAttribute("title", themeLabel(theme));
    }
    themeSegmentButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-theme-set") === theme ? "true" : "false");
    });
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "light" ? "#fff8f1" : "#111413");
    }
  }

  function setTheme(theme, animate) {
    theme = theme === "light" ? "light" : "dark";
    if (animate && !reduceMotion) {
      rootEl.classList.add("theme-anim");
      window.setTimeout(function () { rootEl.classList.remove("theme-anim"); }, 420);
    }
    if (theme === "light") rootEl.setAttribute("data-theme", "light");
    else rootEl.removeAttribute("data-theme");
    try { window.localStorage.setItem(THEME_KEY, theme); } catch (error) { /* ignore */ }
    syncThemeControls();
  }

  function initTheme() {
    syncThemeControls();
    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        setTheme(currentTheme() === "light" ? "dark" : "light", true);
      });
    }
    themeSegmentButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        setTheme(button.getAttribute("data-theme-set"), true);
      });
    });
  }

  /* ======================================================================
     Header scroll state + scroll spy + floating WhatsApp
     ====================================================================== */
  var header = $("#site-header");
  var floatWa = $("#float-wa");
  var contactSection = $("#contact");
  var navLinks = $$(".nav-pill__link[data-nav]");
  var spySections = ["home", "services", "about", "gallery", "contact"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);
  var contactInView = false;
  var scrollTicking = false;

  function updateFloatingWa() {
    if (!floatWa) return;
    var y = window.scrollY || window.pageYOffset || 0;
    var show = y > 460 && !contactInView && !state.menuOpen && !state.lightboxOpen;
    floatWa.classList.toggle("is-visible", show);
    floatWa.setAttribute("aria-hidden", show ? "false" : "true");
    floatWa.tabIndex = show ? 0 : -1;
  }

  function updateScrollState() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle("is-scrolled", y > 24);

    if (contactSection) {
      var rect = contactSection.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      contactInView = rect.top < vh * 0.72 && rect.bottom > vh * 0.12;
    }

    if (spySections.length && navLinks.length) {
      var probe = y + Math.min((window.innerHeight || 800) * 0.34, 320);
      var activeId = spySections[0].id;
      for (var i = 0; i < spySections.length; i++) {
        if (spySections[i].offsetTop <= probe) activeId = spySections[i].id;
      }
      var doc = document.documentElement;
      if (window.innerHeight + y >= doc.scrollHeight - 4) {
        activeId = spySections[spySections.length - 1].id;
      }
      for (var j = 0; j < navLinks.length; j++) {
        var isActive = navLinks[j].getAttribute("data-nav") === activeId;
        navLinks[j].classList.toggle("is-active", isActive);
        if (isActive) navLinks[j].setAttribute("aria-current", "location");
        else navLinks[j].removeAttribute("aria-current");
      }
    }

    updateFloatingWa();
  }

  function requestScrollUpdate() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      scrollTicking = false;
      updateScrollState();
    });
  }

  /* ======================================================================
     State shared between modules
     ====================================================================== */
  var state = {
    menuOpen: false,
    lightboxOpen: false
  };

  function syncBodyLock() {
    var locked = state.menuOpen || state.lightboxOpen;
    document.body.classList.toggle("no-scroll", locked);
  }

  /* ======================================================================
     Scroll reveal
     ====================================================================== */
  function initReveal() {
    var elements = $$(".reveal");
    if (!elements.length) return;

    if (!("IntersectionObserver" in window) || reduceMotion) {
      elements.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

    elements.forEach(function (el) { observer.observe(el); });
  }

  /* ======================================================================
     Mobile menu
     ====================================================================== */
  var menu = $("#mobile-menu");
  var menuToggle = $("#menu-toggle");
  var menuLinks = menu ? $$("a", menu) : [];

  function setMenu(open, returnFocus) {
    if (!menu || !menuToggle) return;
    state.menuOpen = !!open;
    menu.classList.toggle("is-open", state.menuOpen);
    menu.setAttribute("aria-hidden", state.menuOpen ? "false" : "true");
    menuToggle.setAttribute("aria-expanded", state.menuOpen ? "true" : "false");
    menuToggle.setAttribute("aria-label", t().a11y[state.menuOpen ? "closeMenu" : "openMenu"]);
    syncBodyLock();
    updateFloatingWa();

    if (state.menuOpen) {
      var first = menuLinks[0];
      if (first) {
        try { first.focus({ preventScroll: true }); } catch (error) { first.focus(); }
      }
    } else if (returnFocus && menuToggle) {
      menuToggle.focus({ preventScroll: true });
    }
  }

  function initMenu() {
    if (!menu || !menuToggle) return;

    menuToggle.addEventListener("click", function () {
      setMenu(!state.menuOpen, false);
    });

    menuLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false, false);
      });
    });

    /* Close when resizing up to the desktop navigation. */
    var resizeTimer;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (state.menuOpen && window.innerWidth > 1080) setMenu(false, false);
      }, 120);
    });
  }

  function trapMenuFocus(event) {
    if (!state.menuOpen || state.lightboxOpen || !menu || !menuToggle) return;
    var focusables = [menuToggle].concat(menuLinks).filter(function (el) {
      return el && el.offsetParent !== null;
    });
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !menu.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ======================================================================
     Language switcher
     ====================================================================== */
  function initLanguageSwitch() {
    $$(".lang-btn[data-lang]").forEach(function (button) {
      button.addEventListener("click", function () {
        var lang = button.getAttribute("data-lang");
        if (!I18n) return;
        if (state.menuOpen) setMenu(false, false);
        I18n.setLanguage(lang, { animate: true });
      });
    });
  }

  /* ======================================================================
     Service card CTA → preselect form service and scroll to contact
     ====================================================================== */
  function initServiceCtas() {
    var select = $("#service");
    if (!select) return;

    $$("[data-service]").forEach(function (button) {
      button.addEventListener("click", function () {
        var key = button.getAttribute("data-service");
        var exists = Array.prototype.some.call(select.options, function (option) {
          return option.value === key;
        });
        if (exists) {
          select.value = key;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          var field = select.closest(".field");
          if (field) {
            field.classList.add("is-highlight");
            window.setTimeout(function () { field.classList.remove("is-highlight"); }, 2400);
          }
        }

        var contact = $("#contact");
        if (contact) {
          contact.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }
        window.setTimeout(function () {
          try { select.focus({ preventScroll: true }); } catch (error) { select.focus(); }
        }, reduceMotion ? 0 : 620);
      });
    });
  }

  /* ======================================================================
     Contact form → validation → ready WhatsApp message
     ====================================================================== */
  var form = $("#contact-form");
  var formStatus = $("#form-status");
  var lastWaUrl = "";

  function fieldOf(input) {
    return input ? input.closest(".field") : null;
  }

  function setError(input, key) {
    if (!input) return;
    var field = fieldOf(input);
    var errorNode = document.querySelector('[data-error-for="' + input.id + '"]');
    var tr = t();
    if (key) {
      if (field) field.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
      if (errorNode) {
        errorNode.setAttribute("data-error-key", key);
        errorNode.textContent = (tr.contact && tr.contact.form && tr.contact.form.errors && tr.contact.form.errors[key]) || "";
      }
    } else {
      if (field) field.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
      if (errorNode) {
        errorNode.removeAttribute("data-error-key");
        errorNode.textContent = "";
      }
    }
  }

  function readForm() {
    var name = $("#name");
    var phone = $("#phone");
    var service = $("#service");
    var message = $("#message");
    return {
      name: name,
      phone: phone,
      service: service,
      message: message,
      values: {
        name: name ? name.value.trim() : "",
        phone: phone ? phone.value.trim() : "",
        service: service ? service.value : "",
        message: message ? message.value.trim() : ""
      }
    };
  }

  function validateForm(showErrors) {
    var f = readForm();
    var result = { name: null, phone: null, service: null };
    var v = f.values;

    if (v.name.length < 2) result.name = "name";

    var digits = v.phone.replace(/\D/g, "");
    var phonePattern = /^[+\d][\d\s\-()]{5,23}$/;
    if (!phonePattern.test(v.phone) || digits.length < 7 || digits.length > 15) result.phone = "phone";

    var serviceValid = false;
    if (f.service) {
      serviceValid = Array.prototype.some.call(f.service.options, function (option) {
        return option.value && option.value === v.service;
      });
    }
    if (!serviceValid) result.service = "service";

    if (showErrors) {
      setError(f.name, result.name);
      setError(f.phone, result.phone);
      setError(f.service, result.service);
    }
    return { valid: !result.name && !result.phone && !result.service, errors: result, fields: f };
  }

  function hideStatus() {
    if (!formStatus) return;
    formStatus.classList.remove("is-visible");
    formStatus.innerHTML = "";
    lastWaUrl = "";
  }

  function showStatus(url) {
    if (!formStatus) return;
    var tr = t();
    var template = tr.contact && tr.contact.form ? tr.contact.form.statusHtml : "";
    formStatus.innerHTML = interpolate(template, { url: escapeHtml(url) });
    formStatus.classList.add("is-visible");
  }

  function refreshFormLanguage() {
    /* Re-render visible errors in the new language. */
    $$(".field__error[data-error-key]").forEach(function (node) {
      var tr = t();
      var key = node.getAttribute("data-error-key");
      var text = tr.contact && tr.contact.form && tr.contact.form.errors ? tr.contact.form.errors[key] : "";
      if (text) node.textContent = text;
    });
    if (lastWaUrl) showStatus(lastWaUrl);
  }

  function initForm() {
    if (!form) return;
    var name = $("#name");
    var phone = $("#phone");
    var service = $("#service");
    var message = $("#message");

    [name, phone, service, message].forEach(function (input) {
      if (!input) return;
      var eventName = input.tagName === "SELECT" ? "change" : "input";
      input.addEventListener(eventName, function () {
        setError(input, null);
        if (lastWaUrl) hideStatus();
      });
      input.addEventListener("blur", function () {
        /* Validate a single field only after the user has interacted with it. */
        if (input === name && name.value.trim().length > 0 && name.value.trim().length < 2) setError(name, "name");
        if (input === phone && phone.value.trim().length > 0) {
          var f = validateForm(false);
          setError(phone, f.errors.phone);
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      hideStatus();

      var check = validateForm(true);
      if (!check.valid) {
        var firstKey = check.errors.name ? "name" : check.errors.phone ? "phone" : "service";
        var target = check.fields[firstKey];
        if (target) {
          try { target.focus({ preventScroll: false }); } catch (error) { target.focus(); }
        }
        return;
      }

      var tr = t();
      var f = check.fields;
      var serviceLabel = "";
      if (f.service && f.service.selectedIndex > -1) {
        serviceLabel = f.service.options[f.service.selectedIndex].textContent.trim();
      }
      var messageValue = f.values.message || "—";

      var text = interpolate(tr.contact.form.messageTemplate, {
        name: f.values.name,
        phone: f.values.phone,
        service: serviceLabel,
        message: messageValue
      });
      var url = waHref(text);
      lastWaUrl = url;
      showStatus(url);

      var opened = null;
      try {
        opened = window.open(url, "_blank", "noopener,noreferrer");
      } catch (error) {
        opened = null;
      }
      if (opened) {
        try { opened.opener = null; } catch (error) { /* ignore */ }
      }
    });
  }

  /* ======================================================================
     Gallery lightbox
     ====================================================================== */
  var lightbox = $("#lightbox");
  var lbImg = $("#lightbox-img");
  var lbTag = $("#lightbox-tag");
  var lbTitle = $("#lightbox-title");
  var lbCounter = $("#lightbox-counter");
  var lbClose = $(".lightbox__close");
  var lbPrev = $("#lightbox-prev");
  var lbNext = $("#lightbox-next");
  var galleryButtons = $$(".gallery-item[data-gallery-index]");
  var slides = [];
  var lbIndex = 0;
  var lbLastFocus = null;
  var touchStartX = 0;
  var touchStartY = 0;

  function buildSlides() {
    slides = galleryButtons.map(function (button) {
      var img = $("img", button);
      return {
        src: img ? img.getAttribute("src") : "",
        width: img ? img.getAttribute("width") : "",
        height: img ? img.getAttribute("height") : "",
        index: button.getAttribute("data-gallery-index"),
        button: button
      };
    });
  }

  function renderSlide(direction) {
    if (!slides.length || !lbImg) return;
    var slide = slides[lbIndex];
    var tr = t();
    var item = (tr.gallery && tr.gallery.items && tr.gallery.items[slide.index]) || {};

    lbImg.setAttribute("src", slide.src);
    lbImg.setAttribute("alt", item.alt || "");
    if (slide.width) lbImg.setAttribute("width", slide.width);
    if (slide.height) lbImg.setAttribute("height", slide.height);
    if (lbTag) lbTag.textContent = item.tag || "";
    if (lbTitle) lbTitle.textContent = item.title || "";
    if (lbCounter) lbCounter.textContent = (lbIndex + 1) + " / " + slides.length;

    /* Small swap animation */
    lbImg.classList.remove("is-swapping");
    void lbImg.offsetWidth;
    lbImg.classList.add("is-swapping");

    /* Preload neighbours for instant navigation */
    [1, -1].forEach(function (offset) {
      var next = slides[(lbIndex + offset + slides.length) % slides.length];
      if (next && next.src) {
        var preload = new Image();
        preload.src = next.src;
      }
    });
    void direction;
  }

  function openLightbox(index, trigger) {
    if (!lightbox || !slides.length) return;
    lbIndex = ((index % slides.length) + slides.length) % slides.length;
    lbLastFocus = trigger || null;
    state.lightboxOpen = true;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    renderSlide();
    syncBodyLock();
    updateFloatingWa();
    if (lbClose) {
      try { lbClose.focus({ preventScroll: true }); } catch (error) { lbClose.focus(); }
    }
  }

  function closeLightbox() {
    if (!lightbox || !state.lightboxOpen) return;
    state.lightboxOpen = false;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    syncBodyLock();
    updateFloatingWa();
    if (lbLastFocus && typeof lbLastFocus.focus === "function") {
      lbLastFocus.focus({ preventScroll: true });
    }
    lbLastFocus = null;
  }

  function stepLightbox(delta) {
    if (!state.lightboxOpen || !slides.length) return;
    lbIndex = (lbIndex + delta + slides.length) % slides.length;
    renderSlide(delta);
  }

  function initLightbox() {
    if (!lightbox || !galleryButtons.length) return;
    buildSlides();
    if (lbCounter) lbCounter.textContent = "1 / " + slides.length;

    galleryButtons.forEach(function (button, i) {
      button.addEventListener("click", function () {
        openLightbox(i, button);
      });
    });

    $$("[data-lightbox-close]", lightbox).forEach(function (node) {
      node.addEventListener("click", closeLightbox);
    });
    if (lbPrev) lbPrev.addEventListener("click", function () { stepLightbox(-1); });
    if (lbNext) lbNext.addEventListener("click", function () { stepLightbox(1); });

    /* Keyboard: Esc close, arrows navigate, Tab trapped inside the dialog. */
    document.addEventListener("keydown", function (event) {
      if (state.lightboxOpen) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeLightbox();
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          stepLightbox(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          stepLightbox(1);
        } else if (event.key === "Tab") {
          var focusables = [lbClose, lbPrev, lbNext].filter(Boolean);
          if (!focusables.length) return;
          event.preventDefault();
          var current = focusables.indexOf(document.activeElement);
          var nextIndex;
          if (event.shiftKey) nextIndex = current <= 0 ? focusables.length - 1 : current - 1;
          else nextIndex = current === -1 || current === focusables.length - 1 ? 0 : current + 1;
          focusables[nextIndex].focus();
        }
        return;
      }

      if (event.key === "Escape" && state.menuOpen) {
        event.preventDefault();
        setMenu(false, true);
        return;
      }
      if (event.key === "Tab" && state.menuOpen) {
        trapMenuFocus(event);
      }
    });

    /* Swipe navigation on touch screens */
    var dialog = $(".lightbox__dialog", lightbox) || lightbox;
    dialog.addEventListener("touchstart", function (event) {
      if (!state.lightboxOpen || !event.touches || !event.touches.length) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    }, { passive: true });
    dialog.addEventListener("touchend", function (event) {
      if (!state.lightboxOpen || !event.changedTouches || !event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - touchStartX;
      var dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  /* ======================================================================
     Language change sync
     ====================================================================== */
  function onLanguageChange() {
    refreshWaLinks();
    refreshFormLanguage();
    syncThemeControls();
    if (menuToggle) {
      menuToggle.setAttribute("aria-label", t().a11y[state.menuOpen ? "closeMenu" : "openMenu"]);
    }
    if (state.lightboxOpen) {
      var label = t().a11y && t().a11y.lightbox;
      if (label && lightbox) lightbox.setAttribute("aria-label", label);
      renderSlide();
    }
    updateScrollState();
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  function boot() {
    refreshPhoneLinks();
    refreshWaLinks();

    initTheme();
    initLanguageSwitch();
    initReveal();
    initMenu();
    initServiceCtas();
    initForm();
    initLightbox();

    document.addEventListener("site:languagechange", onLanguageChange);

    window.addEventListener("scroll", requestScrollUpdate, { passive: true });
    window.addEventListener("resize", requestScrollUpdate, { passive: true });
    window.addEventListener("load", requestScrollUpdate);
    updateScrollState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
