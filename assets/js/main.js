(() => {
  const root = document.documentElement;
  const body = document.body;
  const overlay = document.getElementById("overlay");
  const toastEl = document.getElementById("toast");

  let toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 2400);
  }

  async function copyText(text, successMsg) {
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {}
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } finally { document.body.removeChild(ta); }
    }
    showToast(ok ? successMsg : "Unable to copy — please select manually");
    return ok;
  }

  /* ------------------------------------------------------------------------
   * Light / Dark Theme Toggle (default: Light Alabaster Paper)
   * ---------------------------------------------------------------------- */
  const themeBtn = document.getElementById("theme-toggle");
  function syncThemeMeta() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", root.dataset.theme === "dark" ? "#0d1117" : "#f8f7f4");
  }
  function toggleTheme() {
    const toDark = root.dataset.theme !== "dark";
    if (toDark) root.dataset.theme = "dark";
    else delete root.dataset.theme;
    try { localStorage.setItem("portfolio-theme-v3", toDark ? "dark" : "light"); } catch {}
    syncThemeMeta();
    showToast(toDark ? "Dark slate mode enabled" : "Light paper mode enabled");
  }
  if (themeBtn) {
    syncThemeMeta();
    themeBtn.addEventListener("click", toggleTheme);
  }

  /* ------------------------------------------------------------------------
   * Hero Dossier Tabs
   * ---------------------------------------------------------------------- */
  const dossierTabs = Array.from(document.querySelectorAll(".dossier-tab"));
  const dossierPanels = Array.from(document.querySelectorAll(".dossier-panel"));
  dossierTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      dossierTabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      dossierPanels.forEach((p) => p.classList.toggle("is-active", p.dataset.panel === target));
    });
  });

  /* ------------------------------------------------------------------------
   * Selected Work: Filter Tabs, Search, Grid/List View Toggle
   * ---------------------------------------------------------------------- */
  const projectsGrid = document.getElementById("projects-grid");
  const cards = Array.from(document.querySelectorAll(".project-card"));
  const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
  const searchInput = document.getElementById("work-search");
  const searchClear = document.getElementById("search-clear");
  const emptyState = document.getElementById("empty-state");
  const filterNote = document.getElementById("active-filter-note");
  const filterNoteText = document.getElementById("active-filter-text");
  const viewBtns = Array.from(document.querySelectorAll(".view-btn"));

  let activeFilter = "all";
  let searchQuery = "";

  // Populate live category counts
  const counts = { all: cards.length, medical: 0, embedded: 0, vision: 0 };
  cards.forEach((c) => { if (counts[c.dataset.category] !== undefined) counts[c.dataset.category]++; });
  Object.entries(counts).forEach(([k, v]) => {
    const el = document.querySelector(`[data-count="${k}"]`);
    if (el) el.textContent = String(v);
  });

  function applyWorkFilters() {
    const q = searchQuery.trim().toLowerCase();
    let visible = 0;

    cards.forEach((card) => {
      const catOk = activeFilter === "all" || card.dataset.category === activeFilter;
      const hay = (card.textContent + " " + (card.dataset.keywords || "")).toLowerCase();
      const qOk = !q || hay.includes(q);
      const show = catOk && qOk;
      card.classList.toggle("is-hidden", !show);
      if (show) visible++;
    });

    if (emptyState) emptyState.classList.toggle("is-visible", visible === 0);
    if (searchClear) searchClear.classList.toggle("is-visible", q.length > 0);

    const hasActive = activeFilter !== "all" || q.length > 0;
    if (filterNote && filterNoteText) {
      filterNote.classList.toggle("is-visible", hasActive && visible > 0);
      if (hasActive) {
        const label = activeFilter === "all" ? "all disciplines" : activeFilter;
        filterNoteText.textContent = `Showing ${visible} project${visible === 1 ? "" : "s"} in ${label}${q ? ` matching “${searchQuery.trim()}”` : ""}`;
      }
    }
  }

  function resetFilters() {
    activeFilter = "all";
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    filterTabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.filter === "all")));
    applyWorkFilters();
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeFilter = tab.dataset.filter;
      filterTabs.forEach((t) => t.setAttribute("aria-pressed", String(t === tab)));
      applyWorkFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value;
      applyWorkFilters();
    });
  }
  if (searchClear) {
    searchClear.addEventListener("click", () => {
      searchQuery = "";
      if (searchInput) { searchInput.value = ""; searchInput.focus(); }
      applyWorkFilters();
    });
  }
  document.getElementById("reset-filters")?.addEventListener("click", resetFilters);
  document.getElementById("empty-reset")?.addEventListener("click", resetFilters);

  viewBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const isList = btn.dataset.view === "list";
      if (projectsGrid) projectsGrid.classList.toggle("is-list", isList);
      viewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });

  // Clicking a skill chip jumps to #work and filters!
  document.querySelectorAll(".skill-chip[data-search]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const term = chip.dataset.search;
      activeFilter = "all";
      filterTabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.filter === "all")));
      searchQuery = term;
      if (searchInput) searchInput.value = term;
      applyWorkFilters();
      document.getElementById("work")?.scrollIntoView({ behavior: "smooth" });
      showToast(`Filtered projects by "${term}"`);
    });
  });

  /* ------------------------------------------------------------------------
   * Experience Accordion
   * ---------------------------------------------------------------------- */
  const accItems = Array.from(document.querySelectorAll(".acc-item"));
  const accToggleAll = document.getElementById("acc-toggle-all");

  function syncToggleAllLabel() {
    if (!accToggleAll) return;
    const allOpen = accItems.every((i) => i.classList.contains("is-open"));
    accToggleAll.textContent = allOpen ? "Collapse all" : "Expand all";
  }

  accItems.forEach((item) => {
    const btn = item.querySelector(".acc-trigger");
    btn?.addEventListener("click", () => {
      const open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
      syncToggleAllLabel();
    });
  });

  accToggleAll?.addEventListener("click", () => {
    const anyClosed = accItems.some((i) => !i.classList.contains("is-open"));
    accItems.forEach((item) => {
      item.classList.toggle("is-open", anyClosed);
      item.querySelector(".acc-trigger")?.setAttribute("aria-expanded", String(anyClosed));
    });
    syncToggleAllLabel();
  });

  /* ------------------------------------------------------------------------
   * Copy Email & Inline BibTeX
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

  const emailLink = document.getElementById("email-link");
  const copyEmailBtn = document.getElementById("copy-email");
  copyEmailBtn?.addEventListener("click", async () => {
    const email = emailLink?.textContent.trim() || "kondapudisanthoshkumar@gmail.com";
    const ok = await copyText(email, "Email address copied");
    if (ok) {
      copyEmailBtn.textContent = "Copied";
      setTimeout(() => { copyEmailBtn.textContent = "Copy"; }, 2200);
    }
  });

  document.getElementById("inline-bibtex-copy")?.addEventListener("click", () => {
    copyText(BIBTEX, "IEEE BibTeX citation copied");
  });

  /* ------------------------------------------------------------------------
   * Scroll Progress Bar, Nav Scrollspy & Progressive Reveal
   * ---------------------------------------------------------------------- */
  const progressBar = document.getElementById("scroll-progress");
  const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

  if (progressBar) {
    let ticking = false;
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.transform = `scaleX(${scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0})`;
      if (window.scrollY < 260) {
        navLinks.forEach((l) => l.classList.remove("is-active"));
      }
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    onScroll();
  }

  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${e.target.id}`));
          }
        });
      },
      { rootMargin: "-30% 0px -58% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
  }

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduced) {
    const targets = document.querySelectorAll(".project-card:not(.is-lead), .skill-group, .info-card, .contact-banner");
    const rev = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("is-visible"); obs.unobserve(e.target); }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
    );
    targets.forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.96) {
        el.classList.add("reveal");
        rev.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Interactive Case Study Drawer (with Prev / Next Navigation)
   * ---------------------------------------------------------------------- */
  const CASES = [
    {
      id: "corindus",
      meta: '<span>HCLTech · 2024–Present</span><span class="badge badge-medical">Medical &amp; IVD</span><span class="badge badge-win">0 Defects</span>',
      title: "Corindus Technologies — Endovascular Robotics PCB",
      image: "assets/img/pcb-bench.jpg",
      imageAlt: "Precision PCB validation bench with oscilloscope probe",
      html: `
        <div class="drawer-stats">
          <div class="drawer-stat"><span>Outcome</span><strong>3 revisions · 0 defects</strong></div>
          <div class="drawer-stat"><span>Domain</span><strong>Safety-critical Robotics</strong></div>
          <div class="drawer-stat"><span>Analysis</span><strong>Derating, Timing, Power</strong></div>
          <div class="drawer-stat"><span>Key Fix</span><strong>Ethernet Reset Shifter IC</strong></div>
        </div>
        <div>
          <h4>Fault → Resolution Chain</h4>
          <div class="flow">
            <span class="flow-node">Ethernet Errors</span><span class="flow-arrow">→</span>
            <span class="flow-node">Reset Signal Integrity</span><span class="flow-arrow">→</span>
            <span class="flow-node">Level Shifter IC</span><span class="flow-arrow">→</span>
            <span class="flow-node">3 Revs Verified</span>
          </div>
        </div>
        <div>
          <h4>Engineering Highlights</h4>
          <ul class="clean-list">
            <li>Performed derating, stress, power, and timing analysis across robotic controller PCBs.</li>
            <li>Authored and executed functional V&amp;V test protocols for board bring-up and regression validation.</li>
            <li>Identified failed components during sustenance reviews and qualified drop-in alternate parts.</li>
          </ul>
        </div>
      `,
    },
    {
      id: "ble-wearable",
      meta: '<span>Independent · Oct–Nov 2026</span><span class="badge badge-embedded">Embedded &amp; BLE</span>',
      title: "BLE Voice-Capture Wearable (nRF52840 / Zephyr)",
      image: "assets/img/ble-wearable.jpg",
      imageAlt: "Compact wireless wearable PCB next to a 3D-printed housing and strap",
      html: `
        <div class="drawer-stats">
          <div class="drawer-stat"><span>MCU / SoC</span><strong>Seeed XIAO nRF52840</strong></div>
          <div class="drawer-stat"><span>RTOS / SDK</span><strong>Zephyr / nRF Connect</strong></div>
          <div class="drawer-stat"><span>Codebase</span><strong>Single repo · 2 board roles</strong></div>
          <div class="drawer-stat"><span>Mechanics</span><strong>54×54×23 mm + 4-part cradle</strong></div>
        </div>
        <div>
          <h4>Audio &amp; Control Signal Flow</h4>
          <div class="flow">
            <span class="flow-node">PDM Mic</span><span class="flow-arrow">→</span>
            <span class="flow-node">ADPCM</span><span class="flow-arrow">→</span>
            <span class="flow-node">BLE Notify / GATT</span><span class="flow-arrow">→</span>
            <span class="flow-node">Mobile App</span>
          </div>
        </div>
        <div>
          <h4>Key Design Decisions</h4>
          <ul class="clean-list">
            <li>One Zephyr repo supporting both voice wearable and buttonless wristband roles via Kconfig and devicetree overlays.</li>
            <li>Non-blocking custom GATT command handler and status notify characteristic driving a clean recording state machine.</li>
            <li>End-to-end verified with a companion mobile app (board picker, capture sync, acknowledgement, playback).</li>
            <li>Accompanied by parametric 3D-printed enclosures and interactive fit/tolerance visualizers.</li>
          </ul>
        </div>
      `,
    },
    {
      id: "haptic-audio",
      meta: '<span>Independent · Aug 2026</span><span class="badge badge-embedded">Embedded &amp; BLE</span>',
      title: "Haptic Bluetooth Audio Headphone Prototype",
      image: "assets/img/haptic-audio.jpg",
      imageAlt: "Black audio PCB next to 40mm headphone driver and haptic actuator",
      html: `
        <p style="font-size:14.5px;color:var(--text-2);">7-sheet procurement BOM, mic front-end design, alternates/risk register, and validation kit comparing a rapid hand-solderable Rev A build against a custom integrated Nordic BLE 5.3 architecture.</p>
        <div>
          <h4>Architecture Trade Study</h4>
          <table class="spec-table">
            <thead><tr><th>Subsystem</th><th>Modular Rev A</th><th>Integrated Nordic Path</th></tr></thead>
            <tbody>
              <tr><td><strong>Audio / RF</strong></td><td>Feasycom FSC-BT1026C (BT 5.1)</td><td>Nordic nRF5340 (BLE 5.3)</td></tr>
              <tr><td><strong>Codec / DSP</strong></td><td>Integrated module output</td><td>Cirrus Logic CS47L15 (ANC)</td></tr>
              <tr><td><strong>Haptics</strong></td><td>TI DRV2605L + dual 10mm LRAs</td><td>I²C haptic control stage</td></tr>
              <tr><td><strong>Power</strong></td><td>XIAO SAMD21 + 800mAh Li-Po</td><td>TI BQ25619 1.5A charger</td></tr>
            </tbody>
          </table>
        </div>
      `,
    },
    {
      id: "siemens",
      meta: '<span>Siemens Healthineers · POC CPS</span><span class="badge badge-medical">Medical &amp; IVD</span>',
      title: "Heater Board, Polychrometer &amp; Atellica DCA",
      image: "",
      html: `
        <div>
          <h4>Sustenance Release Workflow</h4>
          <div class="flow">
            <span class="flow-node">Change Request</span><span class="flow-arrow">→</span>
            <span class="flow-node">Impact Analysis</span><span class="flow-arrow">→</span>
            <span class="flow-node">Bench V&amp;V</span><span class="flow-arrow">→</span>
            <span class="flow-node">SAP ECO</span>
          </div>
        </div>
        <div>
          <h4>Program Scope</h4>
          <ul class="clean-list">
            <li>Device bring-up and connector testing for complex Heater Board Assembly units under Medical QMS controls.</li>
            <li>Root-cause failure analysis and hands-on debugging on optical Polychrometer hardware.</li>
            <li>Evaluated and qualified replacement parts across RFID tags, crystals, and stepper motors to retire EOL risks.</li>
            <li>Contributed to Atellica DCA OS migration proposal (Windows Embedded → Linux) via System-on-Module vetting.</li>
          </ul>
        </div>
      `,
    },
    {
      id: "yolov7",
      meta: '<span>SRMIST · IEEE INCET Jul 2023</span><span class="badge badge-vision">Vision &amp; Data</span><span class="badge badge-ieee">IEEE</span>',
      title: "Smart Attendance &amp; Student Monitoring (YOLOv7)",
      image: "",
      html: `
        <div class="drawer-stats">
          <div class="drawer-stat"><span>Role</span><strong>Team Lead &amp; Co-author</strong></div>
          <div class="drawer-stat"><span>Venue</span><strong>4th IEEE INCET, pp. 1–7</strong></div>
          <div class="drawer-stat"><span>Model</span><strong>YOLOv7 (Transfer Learning)</strong></div>
          <div class="drawer-stat"><span>DOI</span><strong>10.1109/INCET57972.2023.10170486</strong></div>
        </div>
        <div>
          <h4>Research Summary</h4>
          <ul class="clean-list">
            <li>Customized YOLOv7 layers and hyperparameters to automate classroom attendance and flag unusual activities.</li>
            <li>Evaluated convergence speed, accuracy trade-offs, and robustness across tuning experiments.</li>
          </ul>
        </div>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <h4 style="margin:0;">BibTeX Citation</h4>
            <button id="drawer-bib-copy" class="btn btn-subtle" type="button" style="padding:4px 10px;font-size:12px;">Copy BibTeX</button>
          </div>
          <pre class="code-block" id="drawer-bib-code"></pre>
        </div>
        <a class="btn btn-primary" href="https://ieeexplore.ieee.org/document/10170486" target="_blank" rel="noopener noreferrer" style="width:fit-content;">Read on IEEE Xplore ↗</a>
      `,
    },
  ];

  const drawer = document.getElementById("case-drawer");
  const drawerMeta = document.getElementById("drawer-meta");
  const drawerTitle = document.getElementById("drawer-title");
  const drawerBody = document.getElementById("drawer-body");
  const drawerCounter = document.getElementById("drawer-counter");
  const drawerPrev = document.getElementById("drawer-prev");
  const drawerNext = document.getElementById("drawer-next");
  const drawerClose = document.getElementById("drawer-close");

  let activeCaseIdx = -1;
  let lastFocused = null;

  function renderCase(idx) {
    activeCaseIdx = (idx + CASES.length) % CASES.length;
    const c = CASES[activeCaseIdx];
    drawerMeta.innerHTML = c.meta;
    drawerTitle.innerHTML = c.title;
    drawerCounter.textContent = `${activeCaseIdx + 1} / ${CASES.length}`;
    drawerBody.innerHTML = (c.image ? `<div class="drawer-hero-img"><img src="${c.image}" alt="${c.imageAlt || ""}"></div>` : "") + c.html;
    const bibEl = document.getElementById("drawer-bib-code");
    const bibBtn = document.getElementById("drawer-bib-copy");
    if (bibEl) bibEl.textContent = BIBTEX;
    if (bibBtn) bibBtn.addEventListener("click", () => copyText(BIBTEX, "IEEE BibTeX citation copied"));
  }

  function openCase(id) {
    closeCmd();
    const idx = CASES.findIndex((c) => c.id === id);
    if (idx === -1 || !drawer || !overlay) return;
    lastFocused = document.activeElement;
    renderCase(idx);
    drawer.hidden = false;
    overlay.hidden = false;
    body.classList.add("modal-open");
    requestAnimationFrame(() => {
      drawer.classList.add("is-open");
      overlay.classList.add("is-open");
      drawerClose?.focus();
    });
  }

  function closeCase() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove("is-open");
    if (!cmdModal || cmdModal.hidden) overlay?.classList.remove("is-open");
    body.classList.remove("modal-open");
    setTimeout(() => {
      drawer.hidden = true;
      if (!cmdModal || cmdModal.hidden) overlay.hidden = true;
      if (lastFocused?.focus) lastFocused.focus();
    }, 240);
  }

  document.querySelectorAll("[data-case]").forEach((btn) => {
    btn.addEventListener("click", () => openCase(btn.dataset.case));
  });
  drawerClose?.addEventListener("click", closeCase);
  drawerPrev?.addEventListener("click", () => renderCase(activeCaseIdx - 1));
  drawerNext?.addEventListener("click", () => renderCase(activeCaseIdx + 1));

  /* ------------------------------------------------------------------------
   * Command Palette (Cmd/Ctrl + K)
   * ---------------------------------------------------------------------- */
  const cmdModal = document.getElementById("cmd-modal");
  const cmdInput = document.getElementById("cmd-input");
  const cmdList = document.getElementById("cmd-list");
  const cmdOpenBtn = document.getElementById("cmd-open");

  const COMMANDS = [
    { group: "Case Studies", label: "Corindus Robotics PCB", hint: "Medical", run: () => openCase("corindus") },
    { group: "Case Studies", label: "BLE Voice-Capture Wearable (nRF52840)", hint: "Embedded", run: () => openCase("ble-wearable") },
    { group: "Case Studies", label: "Haptic Bluetooth Audio Prototype", hint: "Embedded", run: () => openCase("haptic-audio") },
    { group: "Case Studies", label: "Siemens Healthineers Programs", hint: "Medical", run: () => openCase("siemens") },
    { group: "Case Studies", label: "IEEE INCET 2023 YOLOv7 Paper", hint: "Vision", run: () => openCase("yolov7") },
    { group: "Navigate", label: "Selected Work", hint: "#work", run: () => document.getElementById("work")?.scrollIntoView({ behavior: "smooth" }) },
    { group: "Navigate", label: "Experience & Leadership", hint: "#experience", run: () => document.getElementById("experience")?.scrollIntoView({ behavior: "smooth" }) },
    { group: "Navigate", label: "Skills & Tools", hint: "#skills", run: () => document.getElementById("skills")?.scrollIntoView({ behavior: "smooth" }) },
    { group: "Navigate", label: "Research & Publications", hint: "#research", run: () => document.getElementById("research")?.scrollIntoView({ behavior: "smooth" }) },
    { group: "Navigate", label: "Education & Certifications", hint: "#education", run: () => document.getElementById("education")?.scrollIntoView({ behavior: "smooth" }) },
    { group: "Navigate", label: "Contact", hint: "#contact", run: () => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }) },
    { group: "Actions", label: "Toggle Light / Dark Theme", hint: "Theme", run: toggleTheme },
    { group: "Actions", label: "Copy Email Address", hint: "Clipboard", run: () => copyText("kondapudisanthoshkumar@gmail.com", "Email address copied") },
    { group: "Actions", label: "Copy IEEE BibTeX Citation", hint: "Clipboard", run: () => copyText(BIBTEX, "IEEE BibTeX citation copied") },
    { group: "Actions", label: "Open LinkedIn Profile", hint: "External", run: () => window.open("https://www.linkedin.com/in/santhoshkumarkondapudi/", "_blank", "noopener,noreferrer") },
    { group: "Actions", label: "Open GitHub Profile", hint: "External", run: () => window.open("https://github.com/Santhoshk190", "_blank", "noopener,noreferrer") },
  ];

  let filteredCmds = COMMANDS;
  let cmdIndex = 0;

  function renderCmdList() {
    if (!cmdList) return;
    const groups = [];
    const seen = new Map();
    filteredCmds.forEach((item, idx) => {
      if (!seen.has(item.group)) {
        const g = { name: item.group, items: [] };
        seen.set(item.group, g);
        groups.push(g);
      }
      seen.get(item.group).items.push({ item, idx });
    });

    if (!filteredCmds.length) {
      cmdList.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-3);font-size:13.5px;">No matching commands</div>`;
      return;
    }

    cmdList.innerHTML = groups.map((g) => `
      <div class="cmd-group-label">${g.name}</div>
      ${g.items.map(({ item, idx }) => `
        <button class="cmd-item${idx === cmdIndex ? " is-selected" : ""}" type="button" data-cmd-idx="${idx}">
          <span>${item.label}</span>
          <small>${item.hint}</small>
        </button>
      `).join("")}
    `).join("");

    cmdList.querySelectorAll("[data-cmd-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = filteredCmds[Number(btn.dataset.cmdIdx)];
        closeCmd();
        entry?.run();
      });
    });
  }

  function openCmd() {
    closeCase();
    if (!cmdModal || !overlay) return;
    filteredCmds = COMMANDS;
    cmdIndex = 0;
    if (cmdInput) cmdInput.value = "";
    renderCmdList();
    cmdModal.hidden = false;
    overlay.hidden = false;
    body.classList.add("modal-open");
    requestAnimationFrame(() => {
      cmdModal.classList.add("is-open");
      overlay.classList.add("is-open");
      cmdInput?.focus();
    });
  }

  function closeCmd() {
    if (!cmdModal || cmdModal.hidden) return;
    cmdModal.classList.remove("is-open");
    if (!drawer || drawer.hidden) overlay?.classList.remove("is-open");
    body.classList.remove("modal-open");
    setTimeout(() => {
      cmdModal.hidden = true;
      if (!drawer || drawer.hidden) overlay.hidden = true;
    }, 160);
  }

  cmdOpenBtn?.addEventListener("click", openCmd);
  cmdInput?.addEventListener("input", () => {
    const q = cmdInput.value.trim().toLowerCase();
    filteredCmds = COMMANDS.filter((c) => `${c.label} ${c.group} ${c.hint}`.toLowerCase().includes(q));
    cmdIndex = 0;
    renderCmdList();
  });

  overlay?.addEventListener("click", () => {
    closeCmd();
    closeCase();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdModal && !cmdModal.hidden) closeCmd();
      else openCmd();
      return;
    }
    if (e.key === "Escape") {
      if (cmdModal && !cmdModal.hidden) closeCmd();
      else if (drawer && !drawer.hidden) closeCase();
      return;
    }
    if (cmdModal && !cmdModal.hidden && filteredCmds.length) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        cmdIndex = (cmdIndex + 1) % filteredCmds.length;
        renderCmdList();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        cmdIndex = (cmdIndex - 1 + filteredCmds.length) % filteredCmds.length;
        renderCmdList();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const entry = filteredCmds[cmdIndex];
        closeCmd();
        entry?.run();
      }
      return;
    }
    if (drawer && !drawer.hidden) {
      if (e.key === "ArrowRight") renderCase(activeCaseIdx + 1);
      if (e.key === "ArrowLeft") renderCase(activeCaseIdx - 1);
    }
  });
})();
