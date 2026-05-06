(function () {
  var storageKey = "site-theme";

  function readSavedTheme() {
    try {
      return localStorage.getItem(storageKey);
    } catch (error) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(storageKey, theme);
    } catch (error) {
    }
  }

  function getSystemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function getPreferredTheme() {
    var savedTheme = readSavedTheme();

    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    return getSystemTheme();
  }

  document.documentElement.setAttribute("data-theme", getPreferredTheme());

  function onReady(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
      return;
    }

    callback();
  }

  function initNavDropdowns() {
    var dropdowns = document.querySelectorAll(".nav-dropdown");

    if (!dropdowns.length) {
      return;
    }

    document.addEventListener("click", function (event) {
      dropdowns.forEach(function (dropdown) {
        if (!dropdown.contains(event.target)) {
          dropdown.removeAttribute("open");
        }
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        dropdowns.forEach(function (dropdown) {
          dropdown.removeAttribute("open");
        });
      }
    });
  }

  function initThemeToggle() {
    var root = document.documentElement;
    var toggle = document.getElementById("theme-toggle");

    if (!toggle) {
      return;
    }

    var labelElement = toggle.querySelector(".theme-label");
    var systemThemeQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    var lang = root.lang === "nl" ? "nl" : "en";

    var labels = {
      nl: {
        dark: "Donkere modus",
        light: "Lichte modus",
        toDark: "Schakel naar donkere modus",
        toLight: "Schakel naar lichte modus"
      },
      en: {
        dark: "Dark mode",
        light: "Light mode",
        toDark: "Switch to dark mode",
        toLight: "Switch to light mode"
      }
    };

    function applyTheme(theme, persistChoice) {
      var isDark = theme === "dark";

      root.setAttribute("data-theme", theme);
      toggle.setAttribute("aria-pressed", String(isDark));
      toggle.setAttribute("aria-label", isDark ? labels[lang].toLight : labels[lang].toDark);
      toggle.title = isDark ? labels[lang].toLight : labels[lang].toDark;

      if (labelElement) {
        labelElement.textContent = isDark ? labels[lang].dark : labels[lang].light;
      }

      if (persistChoice) {
        saveTheme(theme);
      }
    }

    applyTheme(getPreferredTheme(), false);

    toggle.addEventListener("click", function () {
      var nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(nextTheme, true);
    });

    if (!systemThemeQuery) {
      return;
    }

    var syncWithSystem = function () {
      var persistedTheme = readSavedTheme();

      if (persistedTheme !== "light" && persistedTheme !== "dark") {
        applyTheme(getSystemTheme(), false);
      }
    };

    if (typeof systemThemeQuery.addEventListener === "function") {
      systemThemeQuery.addEventListener("change", syncWithSystem);
    } else if (typeof systemThemeQuery.addListener === "function") {
      systemThemeQuery.addListener(syncWithSystem);
    }
  }

  function initQuickHelper() {
    var select = document.getElementById("quick-helper-select");
    var link = document.getElementById("quick-helper-link");

    if (!select || !link) {
      return;
    }

    var updateLink = function () {
      link.setAttribute("href", select.value);
    };

    select.addEventListener("change", updateLink);
    updateLink();
  }

  function initFaqSearch() {
    var searchWrappers = document.querySelectorAll(".faq-search-wrap");

    if (!searchWrappers.length) {
      return;
    }

    var normalize = function (value) {
      return (value || "").toLowerCase().trim();
    };

    searchWrappers.forEach(function (wrapper) {
      var input = wrapper.querySelector(".faq-search-input");
      var emptyState = wrapper.querySelector(".faq-search-empty");
      var faqList = wrapper.nextElementSibling;

      if (!input || !faqList || !faqList.classList.contains("faq-list")) {
        return;
      }

      var items = Array.prototype.slice.call(faqList.querySelectorAll(".faq-item"));

      var updateResults = function () {
        var query = normalize(input.value);
        var visibleCount = 0;

        items.forEach(function (item) {
          var summary = item.querySelector("summary");
          var answer = item.querySelector("p");
          var text = normalize((summary ? summary.textContent : "") + " " + (answer ? answer.textContent : ""));
          var matches = !query || text.indexOf(query) !== -1;

          item.style.display = matches ? "" : "none";

          if (!matches) {
            item.removeAttribute("open");
          }

          if (matches) {
            visibleCount += 1;
          }
        });

        if (emptyState) {
          emptyState.hidden = visibleCount > 0;
        }
      };

      input.addEventListener("input", updateResults);
      updateResults();
    });
  }

  function getTodayIsoDate() {
    var today = new Date();
    var month = String(today.getMonth() + 1).padStart(2, "0");
    var day = String(today.getDate()).padStart(2, "0");

    return String(today.getFullYear()) + "-" + month + "-" + day;
  }

  function initAppointmentDateField() {
    var appointmentDateInput = document.getElementById("appointment-date");

    if (!appointmentDateInput) {
      return;
    }

    appointmentDateInput.setAttribute("min", getTodayIsoDate());
  }

  function isStaticSite() {
    return document.documentElement.getAttribute("data-site-mode") === "static";
  }

  function upsertFormMessage(form, className, text) {
    if (!form || !text) {
      return;
    }

    var selector = "." + className;
    var message = form.querySelector(selector);

    if (!message) {
      message = document.createElement("div");
      message.className = "success-message " + className;
      message.setAttribute("role", "status");
      message.setAttribute("aria-live", "polite");

      var anchor = form.querySelector(".form-grid");

      if (anchor) {
        form.insertBefore(message, anchor);
      } else {
        form.appendChild(message);
      }
    }

    message.textContent = text;
  }

  function getStaticFormMessages(lang, emailAddress) {
    if (lang === "nl") {
      return {
        subject: "Website aanvraag",
        callback: "Laat je gegevens achter en we nemen contact met je op voor een terugbelverzoek.",
        mailClient: "Je e-mailprogramma wordt geopend met je aanvraag. Als dat niet gebeurt, stuur je bericht naar " + emailAddress + ".",
        labels: {
          name: "Naam",
          phone: "Telefoon",
          email: "E-mail",
          city: "Plaats",
          pest: "Ongedierte",
          urgency: "Urgentie",
          appointment_date: "Gewenste datum",
          appointment_time: "Gewenste tijd",
          contact_preference: "Voorkeur contact",
          message: "Bericht"
        }
      };
    }

    return {
      subject: "Website enquiry",
      callback: "Leave your details and we will contact you for a callback request.",
      mailClient: "Your email app is opening with your request. If that does not happen, send your message to " + emailAddress + ".",
      labels: {
        name: "Name",
        phone: "Phone",
        email: "Email",
        city: "City",
        pest: "Pest",
        urgency: "Urgency",
        appointment_date: "Preferred date",
        appointment_time: "Preferred time",
        contact_preference: "Contact preference",
        message: "Message"
      }
    };
  }

  function buildMailtoBody(form, labels) {
    var formData = new FormData(form);
    var fieldOrder = [
      "name",
      "phone",
      "email",
      "city",
      "pest",
      "urgency",
      "appointment_date",
      "appointment_time",
      "contact_preference",
      "message"
    ];
    var lines = [];

    fieldOrder.forEach(function (fieldName) {
      var value = formData.get(fieldName);

      if (typeof value !== "string") {
        return;
      }

      value = value.trim();

      if (!value) {
        return;
      }

      lines.push(labels[fieldName] + ": " + value);
    });

    return lines.join("\n");
  }

  function initStaticContactForm() {
    if (!isStaticSite()) {
      return;
    }

    var form = document.querySelector(".contact-form");

    if (!form) {
      return;
    }

    var lang = document.documentElement.lang === "nl" ? "nl" : "en";
    var emailAddress = form.getAttribute("data-contact-email") || "";
    var companyName = form.getAttribute("data-company-name") || "Website";
    var messages = getStaticFormMessages(lang, emailAddress);
    var params = typeof URLSearchParams === "function" ? new URLSearchParams(window.location.search) : null;

    if (params && params.get("callback") === "1") {
      upsertFormMessage(form, "callback-message", messages.callback);
    }

    if (params && params.get("submitted") === "1") {
      upsertFormMessage(form, "static-message", messages.mailClient);
    }

    form.addEventListener("submit", function (event) {
      var mailtoBody;
      var mailtoUrl;

      if (!emailAddress) {
        return;
      }

      event.preventDefault();

      mailtoBody = buildMailtoBody(form, messages.labels);
      mailtoUrl = "mailto:" + emailAddress
        + "?subject=" + encodeURIComponent(messages.subject + " - " + companyName)
        + "&body=" + encodeURIComponent(mailtoBody);

      upsertFormMessage(form, "static-message", messages.mailClient);

      if (window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", window.location.pathname + "?submitted=1");
      }

      window.location.href = mailtoUrl;
    });
  }

  function initRevealAnimations() {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var selectors = [
      ".hero-content",
      ".section-heading",
      ".hero-panel",
      ".info-card",
      ".trust-badge-card",
      ".quick-helper-card",
      ".service-card",
      ".step-card",
      ".review-card",
      ".case-card",
      ".area-card",
      ".detail-card",
      ".contact-card",
      ".contact-form",
      ".faq-item",
      ".cta-card",
      ".about-box"
    ];

    var targets = [];

    selectors.forEach(function (selector) {
      document.querySelectorAll(selector).forEach(function (element) {
        targets.push(element);
      });
    });

    if (!targets.length) {
      return;
    }

    targets.forEach(function (element, index) {
      element.classList.add("reveal-item");
      element.style.setProperty("--reveal-delay", String((index % 6) * 95) + "ms");
    });

    if (reduceMotion || !("IntersectionObserver" in window)) {
      targets.forEach(function (element) {
        element.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.22,
        rootMargin: "0px 0px -5% 0px"
      }
    );

    targets.forEach(function (element) {
      observer.observe(element);
    });

    requestAnimationFrame(function () {
      targets.forEach(function (element) {
        var rect = element.getBoundingClientRect();

        if (rect.top < window.innerHeight * 0.9) {
          element.classList.add("is-visible");
          observer.unobserve(element);
        }
      });
    });
  }

  onReady(function () {
    initNavDropdowns();
    initThemeToggle();
    initQuickHelper();
    initFaqSearch();
    initAppointmentDateField();
    initStaticContactForm();
    initRevealAnimations();
  });
})();