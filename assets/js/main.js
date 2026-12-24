(() => {
  const VALID = new Set(["all", "hardware", "vision"]);
  const body = document.body;
  const lensButtons = Array.from(document.querySelectorAll("[data-lens]"));
  const projectsGrid = document.getElementById("projects-grid");
  const toggleBtn = document.getElementById("toggle-projects");
  const copyBtn = document.getElementById("copy-email");
  const emailLink = document.getElementById("email-link");
  const focusJson = document.getElementById("now-focus");

  const FOCUS_MAP = {
    all: '["hardware", "vision", "data"]',
    hardware: '"medical device hardware"',
    vision: '"computer vision + data"',
  };

  function setFocus(next, syncUrl = true) {
    const focus = VALID.has(next) ? next : "all";
    body.dataset.focus = focus;

    lensButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lens === focus));
    });

    if (focusJson) {
      focusJson.textContent = FOCUS_MAP[focus] || FOCUS_MAP.all;
    }

    if (syncUrl && window.history && window.history.replaceState) {
      const url = new URL(window.location.href);
      if (focus === "all") {
        url.searchParams.delete("focus");
      } else {
        url.searchParams.set("focus", focus);
      }
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }

  // Initialize from URL query parameter
  const initialFocus = new URLSearchParams(window.location.search).get("focus");
  setFocus(initialFocus || "all", false);

  lensButtons.forEach((btn) => {
    btn.addEventListener("click", () => setFocus(btn.dataset.lens, true));
  });

  // Expand / collapse extra projects in All mode
  if (toggleBtn && projectsGrid) {
    const extraCount = projectsGrid.querySelectorAll(".project.is-extra").length;
    toggleBtn.textContent = `Show ${extraCount} more projects`;

    toggleBtn.addEventListener("click", () => {
      const expanded = projectsGrid.classList.toggle("expanded");
      toggleBtn.setAttribute("aria-expanded", String(expanded));
      toggleBtn.textContent = expanded
        ? "Show fewer projects"
        : `Show ${extraCount} more projects`;
    });
  }

  // Copy email button
  if (copyBtn && emailLink) {
    const email = emailLink.textContent.trim();
    let timer;
    copyBtn.addEventListener("click", async () => {
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
          copied = true;
        }
      } catch {
        copied = false;
      }

      if (!copied) {
        const ta = document.createElement("textarea");
        ta.value = email;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
          copied = document.execCommand("copy");
        } finally {
          document.body.removeChild(ta);
        }
      }

      copyBtn.textContent = copied ? "Copied" : "Select email";
      copyBtn.classList.toggle("is-copied", copied);
      clearTimeout(timer);
      timer = setTimeout(() => {
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("is-copied");
      }, 2200);
    });
  }
})();
