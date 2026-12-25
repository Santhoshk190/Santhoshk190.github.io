(() => {
  const VALID = new Set(["all", "hardware", "vision"]);
  const body = document.body;
  const root = document.documentElement;

  const lensButtons = Array.from(document.querySelectorAll("[data-lens]"));
  const projectsGrid = document.getElementById("projects-grid");
  const toggleBtn = document.getElementById("toggle-projects");
  const copyBtn = document.getElementById("copy-email");
  const emailLink = document.getElementById("email-link");
  const focusJson = document.getElementById("now-focus");
  const copyJsonBtn = document.getElementById("copy-json");
  const jsonCodeEl = document.getElementById("now-json-code");
  const themeBtn = document.getElementById("theme-toggle");
  const progressBar = document.getElementById("scroll-progress");

  const drawer = document.getElementById("spec-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  const drawerClose = document.getElementById("drawer-close");
  const drawerMeta = document.getElementById("drawer-meta");
  const drawerTitle = document.getElementById("drawer-title");
  const drawerBody = document.getElementById("drawer-body");

  const FOCUS_MAP = {
    all: '["hardware", "vision", "data"]',
    hardware: '"medical device hardware"',
    vision: '"computer vision + data"',
  };

  /* ------------------------------------------------------------------------
   * Dynamic Lens Counts & Switching
   * ---------------------------------------------------------------------- */
  if (projectsGrid) {
    const uniqueHw = projectsGrid.querySelectorAll('.project[data-track="hardware"]').length;
    const uniqueCv = projectsGrid.querySelectorAll('.project[data-track="vision"]:not(.feat-vision-only)').length;
    const cAll = document.getElementById("count-all");
    const cHw = document.getElementById("count-hardware");
    const cCv = document.getElementById("count-vision");
    if (cAll) cAll.textContent = String(uniqueHw + uniqueCv);
    if (cHw) cHw.textContent = String(uniqueHw);
    if (cCv) cCv.textContent = String(uniqueCv);
  }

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

  const initialFocus = new URLSearchParams(window.location.search).get("focus");
  setFocus(initialFocus || "all", false);

  lensButtons.forEach((btn) => {
    btn.addEventListener("click", () => setFocus(btn.dataset.lens, true));
  });

  /* ------------------------------------------------------------------------
   * Dark / Light Theme Toggle
   * ---------------------------------------------------------------------- */
  function updateThemeMeta() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", root.dataset.theme === "light" ? "#f6f8fb" : "#0a0e13");
    }
  }

  if (themeBtn) {
    updateThemeMeta();
    themeBtn.addEventListener("click", () => {
      const nextLight = root.dataset.theme !== "light";
      if (nextLight) {
        root.dataset.theme = "light";
      } else {
        delete root.dataset.theme;
      }
      try {
        localStorage.setItem("portfolio-theme", nextLight ? "light" : "dark");
      } catch {}
      updateThemeMeta();
    });
  }

  /* ------------------------------------------------------------------------
   * Expand / Collapse Projects
   * ---------------------------------------------------------------------- */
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

  /* ------------------------------------------------------------------------
   * Clipboard helper + Email & JSON copy buttons
   * ---------------------------------------------------------------------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      return document.execCommand("copy");
    } finally {
      document.body.removeChild(ta);
    }
  }

  function wireCopyButton(btn, getText, idleLabel = "Copy") {
    if (!btn) return;
    let timer;
    btn.addEventListener("click", async () => {
      const ok = await copyText(getText());
      btn.textContent = ok ? "Copied" : "Failed";
      btn.classList.toggle("is-copied", ok);
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.textContent = idleLabel;
        btn.classList.remove("is-copied");
      }, 2200);
    });
  }

  wireCopyButton(copyBtn, () => (emailLink ? emailLink.textContent.trim() : ""), "Copy");
  wireCopyButton(copyJsonBtn, () => (jsonCodeEl ? jsonCodeEl.innerText.trim() : ""), "Copy");

  /* ------------------------------------------------------------------------
   * Scroll Progress Bar & Nav Scrollspy
   * ---------------------------------------------------------------------- */
  if (progressBar) {
    let ticking = false;
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progressBar.style.transform = `scaleX(${pct})`;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateProgress();
          if (window.scrollY < 260) {
            navLinks.forEach((link) => link.classList.remove("is-active"));
          }
        });
        ticking = true;
      }
    }, { passive: true });
    updateProgress();
  }

  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const observedSections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && observedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === id);
            });
          }
        });
      },
      { rootMargin: "-32% 0px -56% 0px", threshold: 0 }
    );
    observedSections.forEach((s) => navObserver.observe(s));
  }

  /* ------------------------------------------------------------------------
   * Subtle Scroll Reveal (progressive enhancement — visible by default)
   * ---------------------------------------------------------------------- */
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !prefersReduced) {
    const revealTargets = document.querySelectorAll("section.block .wrap > .kicker, section.block .wrap > h2, .project:not(.is-featured), .job, .cards-2 .card, .skills .card, .edu .card, .contact-box");
    const revObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
    revealTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.96) {
        el.classList.add("reveal");
        revObs.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Slide-Over Engineering Spec Drawer
   * ---------------------------------------------------------------------- */
  const BIBTEX = `@inproceedings{deepa2023student,
  author    = {Deepa, T. and Krishna, K. T. and Chandra, P. S. and Kumar, K. S.},
  title     = {An Intelligent Computer Vision-based Application for Student Monitoring in Classroom},
  booktitle = {2023 4th International Conference for Emerging Technology (INCET)},
  year      = {2023},
  pages     = {1--7},
  address   = {Belgaum, India},
  doi       = {10.1109/INCET57972.2023.10170486}
}`;

  const SPECS = {
    corindus: {
      meta: '<span>HCLTech · 2024–Present</span><span class="tag tag-hw">Hardware</span><span class="tag tag-live">Zero Defects</span>',
      title: "Corindus Technologies — Endovascular Robotics PCB",
      html: `
        <div class="drawer-kv">
          <div class="drawer-stat"><span>Outcome</span><strong>3 revisions · 0 defects</strong></div>
          <div class="drawer-stat"><span>Compliance</span><strong>Safety-critical V&amp;V</strong></div>
          <div class="drawer-stat"><span>Analysis</span><strong>Derating, Timing, Power</strong></div>
          <div class="drawer-stat"><span>Key Fix</span><strong>Ethernet Reset Shifter IC</strong></div>
        </div>
        <div>
          <h4>Fault → Resolution Chain</h4>
          <div class="flow">
            <span class="flow-step">Ethernet Errors</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">Reset Signal Integrity</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">Level Shifter IC</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">3 Revs Verified</span>
          </div>
        </div>
        <div>
          <h4>Engineering Highlights</h4>
          <ul class="drawer-list">
            <li>Performed derating, stress, power, and timing analysis across safety-critical robotic controller PCBs.</li>
            <li>Authored and executed functional verification test protocols covering board bring-up and regression checks.</li>
            <li>Identified failed components during sustenance reviews and qualified suitable alternate parts.</li>
          </ul>
        </div>
        <div class="chips">
          <span class="chip">Altium Designer</span>
          <span class="chip">LTspice</span>
          <span class="chip">Oscilloscope</span>
          <span class="chip">SiliconExpert</span>
          <span class="chip">Medical QMS</span>
        </div>
      `,
    },
    "ble-wearable": {
      meta: '<span>Independent Build · Oct – Nov 2026</span><span class="tag tag-hw">Hardware</span><span class="tag tag-live">Prototype</span>',
      title: "BLE Voice-Capture Wearable (nRF52840 / Zephyr)",
      html: `
        <div class="drawer-kv">
          <div class="drawer-stat"><span>MCU / SoC</span><strong>Seeed XIAO nRF52840</strong></div>
          <div class="drawer-stat"><span>RTOS / SDK</span><strong>Zephyr / nRF Connect</strong></div>
          <div class="drawer-stat"><span>Architecture</span><strong>Single repo · 2 board roles</strong></div>
          <div class="drawer-stat"><span>Enclosure</span><strong>54×54×23 mm + 4-part cradle</strong></div>
        </div>
        <div>
          <h4>Audio &amp; Control Signal Path</h4>
          <div class="flow">
            <span class="flow-step">PDM Mic</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">ADPCM</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">BLE Notify / GATT</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">Companion App</span>
          </div>
        </div>
        <div>
          <h4>Key Design Decisions</h4>
          <ul class="drawer-list">
            <li>Dual-role build toggled via Kconfig and devicetree overlay — existing voice wearable build stays untouched while adding a buttonless wristband BLE controller role.</li>
            <li>Non-blocking custom GATT command handler and status notify characteristic driving a clean recording state machine.</li>
            <li>Verified end-to-end with a companion mobile app featuring a board picker, capture sync, acknowledgement, and playback.</li>
            <li>Paired with parametric 3D-printed enclosure iterations and interactive 3D fit/tolerance visualizers.</li>
          </ul>
        </div>
      `,
    },
    "haptic-audio": {
      meta: '<span>Independent Build · Aug 2026</span><span class="tag tag-hw">Hardware</span>',
      title: "Haptic Bluetooth Audio Headphone Prototype (Rev A)",
      html: `
        <p style="font-size:14px;color:var(--text-2);line-height:1.6;">
          7-sheet procurement BOM, alternate/risk analysis, mic front-end design, and validation kit comparing a hand-solderable modular Rev A prototype against a custom integrated Nordic BLE 5.3 design.
        </p>
        <div>
          <h4>Architecture Comparison</h4>
          <table class="compare-table">
            <thead>
              <tr><th>Subsystem</th><th>Modular Rev A</th><th>Integrated Nordic Path</th></tr>
            </thead>
            <tbody>
              <tr><td><strong>Audio / RF</strong></td><td>Feasycom FSC-BT1026C (BT 5.1)</td><td>Nordic nRF5340 (Dual-Core BLE 5.3)</td></tr>
              <tr><td><strong>Codec / DSP</strong></td><td>Integrated module output</td><td>Cirrus Logic CS47L15 (ANC DSP)</td></tr>
              <tr><td><strong>Haptics</strong></td><td>TI DRV2605L + dual 10mm LRAs</td><td>I²C haptic control stage</td></tr>
              <tr><td><strong>MCU / Power</strong></td><td>XIAO SAMD21 + 800mAh Li-Po</td><td>TI BQ25619 1.5A I²C charger</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h4>Deliverables</h4>
          <ul class="drawer-list">
            <li>Procurement BOM with package constraints chosen for rapid bench assembly (0805 passives, VSSOP-10, castellated modules).</li>
            <li>Risk &amp; alternates register covering supply lead times, mic design considerations, and validation test kit checklist.</li>
          </ul>
        </div>
      `,
    },
    siemens: {
      meta: '<span>Siemens Healthineers · POC CPS</span><span class="tag tag-hw">Hardware</span>',
      title: "Heater Board Bring-Up, Polychrometer Debug &amp; ECOs",
      html: `
        <div>
          <h4>Sustenance Engineering Workflow</h4>
          <div class="flow">
            <span class="flow-step">Change Request</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">Impact Analysis</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">Bench V&amp;V</span>
            <span class="flow-arrow">→</span>
            <span class="flow-step">SAP ECO Release</span>
          </div>
        </div>
        <div>
          <h4>Program Scope</h4>
          <ul class="drawer-list">
            <li>Device bring-up and connector testing for complex Heater Board Assembly units under Medical QMS controls.</li>
            <li>Root-cause failure analysis and hands-on debugging on optical Polychrometer hardware.</li>
            <li>Evaluated and validated replacement parts for RFID tags, crystals, and stepper motors to retire component obsolescence risks.</li>
            <li>Supported OS migration proposal (Windows Embedded → Linux) on Atellica DCA via System-on-Module (SOM) vetting.</li>
          </ul>
        </div>
      `,
    },
    yolov7: {
      meta: '<span>SRMIST · IEEE INCET Jul 2023</span><span class="tag tag-cv">Vision</span><span class="tag tag-ieee">IEEE</span>',
      title: "Smart Attendance &amp; Student Monitoring (YOLOv7)",
      html: `
        <div class="drawer-kv">
          <div class="drawer-stat"><span>Role</span><strong>Team Lead &amp; Co-author</strong></div>
          <div class="drawer-stat"><span>Venue</span><strong>4th IEEE INCET, pp. 1–7</strong></div>
          <div class="drawer-stat"><span>Architecture</span><strong>YOLOv7 (Transfer Learning)</strong></div>
          <div class="drawer-stat"><span>DOI</span><strong>10.1109/INCET57972.2023.10170486</strong></div>
        </div>
        <div>
          <h4>Research Summary</h4>
          <ul class="drawer-list">
            <li>Applied transfer learning to YOLOv7, customizing network layers and parameters for classroom attendance automation and unusual-activity detection.</li>
            <li>Executed structured hyperparameter tuning experiments studying convergence behavior, accuracy trade-offs, and robustness.</li>
          </ul>
        </div>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <h4 style="margin:0;">BibTeX Citation</h4>
            <button id="copy-bibtex" class="term-copy" type="button">Copy BibTeX</button>
          </div>
          <pre class="bibtex-box" id="bibtex-code"></pre>
        </div>
        <a class="btn btn-primary" href="https://ieeexplore.ieee.org/document/10170486" target="_blank" rel="noopener noreferrer" style="width:fit-content;">
          Read on IEEE Xplore ↗
        </a>
      `,
    },
  };

  let lastTrigger = null;

  function openDrawer(key, triggerEl) {
    const data = SPECS[key];
    if (!data || !drawer || !backdrop) return;
    lastTrigger = triggerEl || document.activeElement;
    drawerMeta.innerHTML = data.meta;
    drawerTitle.innerHTML = data.title;
    drawerBody.innerHTML = data.html;

    const bibEl = document.getElementById("bibtex-code");
    const bibBtn = document.getElementById("copy-bibtex");
    if (bibEl) bibEl.textContent = BIBTEX;
    if (bibBtn) wireCopyButton(bibBtn, () => BIBTEX, "Copy BibTeX");

    drawer.hidden = false;
    backdrop.hidden = false;
    body.classList.add("drawer-open");
    requestAnimationFrame(() => {
      drawer.classList.add("is-open");
      backdrop.classList.add("is-open");
      drawerClose.focus();
    });
  }

  function closeDrawer() {
    if (!drawer || !backdrop || drawer.hidden) return;
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    body.classList.remove("drawer-open");
    setTimeout(() => {
      drawer.hidden = true;
      backdrop.hidden = true;
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    }, 260);
  }

  document.querySelectorAll("[data-drawer]").forEach((btn) => {
    btn.addEventListener("click", () => openDrawer(btn.dataset.drawer, btn));
  });

  if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
  if (backdrop) backdrop.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer && !drawer.hidden) closeDrawer();
  });
})();
