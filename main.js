(() => {
  // Conditional Popover API polyfill for older browsers
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    const polyfill = document.createElement("script");
    polyfill.src = "https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js";
    polyfill.defer = true;
    document.head.append(polyfill);
  }

// ---------------------------------------------------------------------------
// 1. Responsive Site Navigation (content-driven inline <-> popover switch)
// ---------------------------------------------------------------------------
const header = document.querySelector(".site-header");
const headerInner = document.querySelector(".header-inner");
const siteMenu = document.getElementById("site-menu");

if (header && headerInner && siteMenu) {
  let lastCollapsedWidth = 0;

  const updateNavLayout = () => {
    const isCurrentlyWide = header.classList.contains("is-wide");
    const currentWidth = headerInner.clientWidth;

    if (!isCurrentlyWide && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasOpen =
      siteMenu.hasAttribute("popover") && siteMenu.matches(":popover-open");

    header.classList.add("is-measuring", "is-wide");
    siteMenu.removeAttribute("popover");

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

    if (fitsInline) {
      lastCollapsedWidth = 0;
    } else {
      header.classList.remove("is-wide");
      siteMenu.setAttribute("popover", "auto");
      lastCollapsedWidth = currentWidth;
      if (wasOpen && typeof siteMenu.showPopover === "function") {
        siteMenu.showPopover();
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  };

  const navObserver = new ResizeObserver(updateNavLayout);
  navObserver.observe(headerInner);
  navObserver.observe(siteMenu);
  updateNavLayout();

  // Close mobile popover menu when selecting an in-page link
  siteMenu.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (
      link &&
      siteMenu.hasAttribute("popover") &&
      typeof siteMenu.hidePopover === "function"
    ) {
      siteMenu.hidePopover();
    }
  });
}

// ---------------------------------------------------------------------------
// 2. Active Section Highlighting (aria-current="location")
// ---------------------------------------------------------------------------
const navLinks = Array.from(
  document.querySelectorAll('.site-menu a[href^="#"]')
);
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if (sections.length > 0 && "IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;

      for (const link of navLinks) {
        if (link.getAttribute("href") === `#${visible.target.id}`) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      }
    },
    { rootMargin: "-25% 0px -60% 0px", threshold: [0.1, 0.4] }
  );

  for (const section of sections) {
    sectionObserver.observe(section);
  }
}

// ---------------------------------------------------------------------------
// 3. Accessible Quick Inquiry Form (Pre-filled SMS & Copy Fallback)
// ---------------------------------------------------------------------------
const form = document.getElementById("quick-inquiry-form");
const parentNameInput = document.getElementById("parent-name");
const athleteAgeInput = document.getElementById("athlete-age");
const packageSelect = document.getElementById("package-select");
const questionInput = document.getElementById("question-text");
const copyBtn = document.getElementById("copy-message-btn");
const formStatus = document.getElementById("form-status");

const setFieldError = (input, errorId, message, hintId = "") => {
  const errorEl = document.getElementById(errorId);
  if (!errorEl) return;

  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", hintId ? `${hintId} ${errorId}` : errorId);
    errorEl.textContent = message;
  } else {
    input.removeAttribute("aria-invalid");
    if (hintId) {
      input.setAttribute("aria-describedby", hintId);
    } else {
      input.removeAttribute("aria-describedby");
    }
    errorEl.textContent = "";
  }
};

const validateName = () => {
  const val = parentNameInput.value.trim();
  if (!val) {
    setFieldError(parentNameInput, "parent-name-error", "Please enter your name.");
    return false;
  }
  setFieldError(parentNameInput, "parent-name-error", "");
  return true;
};

const validateAge = () => {
  const val = athleteAgeInput.value.trim();
  const age = Number(val);
  if (!val || !Number.isInteger(age) || age < 6 || age > 15) {
    setFieldError(
      athleteAgeInput,
      "athlete-age-error",
      "Please enter an athlete age between 6 and 15.",
      "age-hint"
    );
    return false;
  }
  setFieldError(athleteAgeInput, "athlete-age-error", "", "age-hint");
  return true;
};

  const buildInquiryMessage = () => {
    const name = parentNameInput.value.trim();
    const age = athleteAgeInput.value.trim();
    const pkg = packageSelect.value;
    const note = questionInput.value.trim();

    let msg = `Hi NXT Gen Performance,\n\nI'm ${name}, interested in ${pkg} for my ${age}-year-old athlete.`;
    if (note) {
      msg += `\n\n${note}`;
    }
    return msg;
  };

  if (form && parentNameInput && athleteAgeInput) {
    parentNameInput.addEventListener("blur", () => {
      if (parentNameInput.value.trim().length > 0) validateName();
    });
    parentNameInput.addEventListener("input", () => {
      if (parentNameInput.getAttribute("aria-invalid") === "true") validateName();
    });

    athleteAgeInput.addEventListener("blur", () => {
      if (athleteAgeInput.value.trim().length > 0) validateAge();
    });
    athleteAgeInput.addEventListener("input", () => {
      if (athleteAgeInput.getAttribute("aria-invalid") === "true") validateAge();
    });

    const validateAll = () => {
      const nameOk = validateName();
      const ageOk = validateAge();
      if (!nameOk) {
        parentNameInput.focus();
        return false;
      }
      if (!ageOk) {
        athleteAgeInput.focus();
        return false;
      }
      return true;
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!validateAll()) return;

      const subject = `NXT Gen Performance Inquiry — ${packageSelect.value}`;
      const body = buildInquiryMessage();
      const mailtoHref = `mailto:info@nxtgenperformance.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      formStatus.textContent = "Opening your email app addressed to info@nxtgenperformance.com…";
      window.location.href = mailtoHref;
    });

    copyBtn?.addEventListener("click", async () => {
      if (!validateAll()) return;

      const message = buildInquiryMessage();
      try {
        await navigator.clipboard.writeText(message);
        formStatus.textContent = "Message copied! You can email it to info@nxtgenperformance.com.";
      } catch {
        formStatus.textContent = `Ready to email info@nxtgenperformance.com: "${message}"`;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Clickable Coach Profile Dialogs (native <dialog> + backdrop dismiss)
  // ---------------------------------------------------------------------------
  const dialogTriggers = document.querySelectorAll("[data-open-dialog]");
  for (const trigger of dialogTriggers) {
    trigger.addEventListener("click", () => {
      const targetId = trigger.getAttribute("data-open-dialog");
      const dialog = targetId ? document.getElementById(targetId) : null;
      if (dialog && typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    });
  }

  const coachDialogs = document.querySelectorAll("dialog.coach-dialog");
  for (const dialog of coachDialogs) {
    const closeBtn = dialog.querySelector("[data-close-dialog]");
    closeBtn?.addEventListener("click", () => dialog.close());

    // Backdrop click fallback for browsers without native closedby="any"
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Scroll-triggered Slide-In for "What We Run" Program Cards
  // ---------------------------------------------------------------------------
  const slideCards = Array.from(
    document.querySelectorAll(".slide-from-left, .slide-from-right")
  );
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (slideCards.length > 0 && !prefersReducedMotion && "IntersectionObserver" in window) {
    document.documentElement.classList.add("reveal-ready");

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.18 }
    );

    for (const card of slideCards) {
      revealObserver.observe(card);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Dynamic Copyright Year
  // ---------------------------------------------------------------------------
  const yearEl = document.getElementById("copyright-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
