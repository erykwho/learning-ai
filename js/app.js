/* ==========================================================================
   Guia Interativo de IA — Interactive Logic & Dynamic SVG Graphics
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.GUIDE_DATA;
  if (!DATA) return;

  /* ------------------------------------------------------------------------
     1. Theme Toggle (Light Editorial Default + Dark Mode)
     ------------------------------------------------------------------------ */
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
  const themeIcon = document.getElementById("theme-icon");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const root = document.documentElement;

  const SUN_ICON_SVG =
    '<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />';
  const MOON_ICON_SVG =
    '<path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />';

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeLabel) {
      themeLabel.textContent = theme === "dark" ? "Claro" : "Escuro";
    }
    if (themeIcon) {
      themeIcon.innerHTML = theme === "dark" ? SUN_ICON_SVG : MOON_ICON_SVG;
    }
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(theme === "dark"));
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "dark" ? "#111418" : "#faf8f4");
    }
    try {
      localStorage.setItem("ia-guia-theme", theme);
    } catch (_) {}
  }

  (function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem("ia-guia-theme");
    } catch (_) {}
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    } else {
      applyTheme("light");
    }
  })();

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeSearch(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function bindTablistKeyboard(container, itemSelector, onActivate) {
    if (!container) return;
    container.addEventListener("keydown", (e) => {
      const items = Array.from(container.querySelectorAll(itemSelector));
      if (!items.length) return;
      const current = e.target.closest(itemSelector);
      const idx = items.indexOf(current);
      if (idx === -1) return;

      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = items.length - 1;
      else return;

      e.preventDefault();
      const target = items[nextIdx];
      onActivate(target, nextIdx);
      target.focus();
    });
  }

  async function copyTextWithFeedback(text, btn) {
    if (!btn || !text) return;
    const original = btn.dataset.originalLabel || btn.textContent;
    btn.dataset.originalLabel = original;
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    btn.textContent = "Copiado!";
    btn.classList.add("is-copied");
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("is-copied");
    }, 1800);
  }

  /* ------------------------------------------------------------------------
     2. Mobile TOC Drawer + Reading Progress + ScrollSpy
     ------------------------------------------------------------------------ */
  const tocSidebar = document.getElementById("toc-sidebar");
  const tocBackdrop = document.getElementById("toc-backdrop");
  const tocOpenBtn = document.getElementById("toc-mobile-open");
  const tocCloseBtn = document.getElementById("toc-mobile-close");
  const tocLinks = Array.from(document.querySelectorAll(".toc-link"));
  const sections = Array.from(document.querySelectorAll("section.guide-section[id]"));
  const progressBar = document.getElementById("reading-progress");
  const progressPct = document.getElementById("header-progress-pct");
  const curveBars = Array.from(document.querySelectorAll(".curve-bar"));
  const curveCaption = document.getElementById("curve-caption");

  const CURVE_LABELS = [
    "Fundamentos: entendendo o básico sem fórmulas",
    "História viva: como saímos de 2017 até os agentes",
    "Prática 1: usando o ecossistema Google hoje",
    "Prática 2: entendendo agentes, skills e MCP",
    "Mão na massa: criando com o Google Antigravity",
    "Sistemas reais: do prompt ao servidor sem quebrar",
    "Bônus opcional: panorama dos outros ecossistemas",
    "Próximos passos: seu plano e glossário de bolso"
  ];

  function toggleDrawer(open) {
    if (!tocSidebar || !tocBackdrop) return;
    tocSidebar.classList.toggle("is-open", open);
    tocBackdrop.classList.toggle("is-open", open);
    if (tocOpenBtn) {
      tocOpenBtn.setAttribute("aria-expanded", String(open));
    }
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (tocOpenBtn) tocOpenBtn.addEventListener("click", () => toggleDrawer(true));
  if (tocCloseBtn) tocCloseBtn.addEventListener("click", () => toggleDrawer(false));
  if (tocBackdrop) tocBackdrop.addEventListener("click", () => toggleDrawer(false));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && tocSidebar && tocSidebar.classList.contains("is-open")) {
      toggleDrawer(false);
      if (tocOpenBtn) tocOpenBtn.focus();
    }
  });

  tocLinks.forEach((link) => {
    link.addEventListener("click", () => toggleDrawer(false));
  });

  function updateReadingState() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))) : 0;

    if (progressBar) progressBar.style.width = pct + "%";
    if (progressPct) progressPct.textContent = pct + "% lido";

    // Active section ScrollSpy
    let activeIndex = 0;
    const triggerY = scrollTop + 150;
    sections.forEach((sec, idx) => {
      if (sec.offsetTop <= triggerY) {
        activeIndex = idx;
      }
    });

    const activeId = sections[activeIndex] ? sections[activeIndex].id : "";
    tocLinks.forEach((link) => {
      const matches = link.getAttribute("href") === "#" + activeId;
      link.classList.toggle("is-active", matches);
    });

    curveBars.forEach((bar, idx) => {
      bar.classList.toggle("is-done", idx <= activeIndex);
    });
    if (curveCaption && CURVE_LABELS[activeIndex]) {
      curveCaption.textContent = CURVE_LABELS[activeIndex];
    }
  }

  window.addEventListener("scroll", updateReadingState, { passive: true });
  window.addEventListener("resize", updateReadingState, { passive: true });
  updateReadingState();

  /* ------------------------------------------------------------------------
     3. Widget 1 — Prompt & Context Window Simulator
     ------------------------------------------------------------------------ */
  const promptTabsEl = document.getElementById("prompt-sim-tabs");
  const promptTextEl = document.getElementById("sim-prompt-text");
  const promptCopyBtn = document.getElementById("sim-copy-btn");
  const promptOutputEl = document.getElementById("sim-output-text");
  const promptMetricsEl = document.getElementById("sim-metrics");
  const promptTakeawayEl = document.getElementById("sim-takeaway");
  const promptMeterNoteEl = document.getElementById("sim-meter-note");
  const segTask = document.getElementById("seg-task");
  const segCtx = document.getElementById("seg-ctx");
  const segRules = document.getElementById("seg-rules");

  function renderPromptLevel(levelId) {
    const item = DATA.promptLevels.find((p) => p.id === levelId) || DATA.promptLevels[0];
    if (!item) return;

    if (promptTabsEl) {
      Array.from(promptTabsEl.querySelectorAll(".pill-tab")).forEach((btn) => {
        const active = btn.dataset.level === item.id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }

    if (promptTextEl) promptTextEl.textContent = item.prompt;
    if (promptOutputEl) promptOutputEl.innerHTML = item.outputHtml;
    if (promptTakeawayEl) promptTakeawayEl.textContent = item.takeaway;
    if (promptMeterNoteEl) promptMeterNoteEl.textContent = item.meterNote;

    if (segTask) segTask.style.width = item.meters.task + "%";
    if (segCtx) segCtx.style.width = item.meters.context + "%";
    if (segRules) segRules.style.width = item.meters.rules + "%";

    if (promptMetricsEl) {
      promptMetricsEl.innerHTML = item.metrics
        .map((m) => `<span class="metric-chip metric-${m.tone}">${m.text}</span>`)
        .join("");
    }
  }

  if (promptCopyBtn && promptTextEl) {
    promptCopyBtn.addEventListener("click", () => {
      copyTextWithFeedback(promptTextEl.textContent.trim(), promptCopyBtn);
    });
  }

  if (promptTabsEl) {
    promptTabsEl.innerHTML = DATA.promptLevels
      .map(
        (lvl, idx) =>
          `<button type="button" class="pill-tab${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${
            idx === 0
          }" data-level="${lvl.id}">${lvl.label}</button>`
      )
      .join("");

    promptTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-tab");
      if (btn && btn.dataset.level) {
        renderPromptLevel(btn.dataset.level);
      }
    });
    bindTablistKeyboard(promptTabsEl, ".pill-tab", (btn) => {
      if (btn.dataset.level) renderPromptLevel(btn.dataset.level);
    });
    renderPromptLevel(DATA.promptLevels[0].id);
  }

  /* ------------------------------------------------------------------------
     4. Widget 2 — 5 Eras Interactive Evolution + Layered Architecture SVG
     ------------------------------------------------------------------------ */
  const eraTrackEl = document.getElementById("era-timeline-track");
  const eraSvgEl = document.getElementById("era-layered-svg");
  const eraDetailsEl = document.getElementById("era-details");
  const eraPrevBtn = document.getElementById("era-prev-btn");
  const eraNextBtn = document.getElementById("era-next-btn");
  const eraCounterEl = document.getElementById("era-counter");

  let currentEraIdx = 0;

  function buildEraLayeredSvg(eraNumber) {
    // Progressive stack architecture SVG growing upward from 2017 base
    const layers = [
      {
        era: 5,
        y: 34,
        h: 48,
        fill: "var(--accent-green-soft)",
        stroke: "var(--accent-green)",
        title: "Camada 5 · Plugins (MCP), Sandboxes & Sidecars",
        sub: "Conecta a serviços reais com cápsulas e segurança"
      },
      {
        era: 4,
        y: 90,
        h: 48,
        fill: "var(--accent-green-soft)",
        stroke: "var(--accent-green)",
        title: "Camada 4 · Agentes, Harness & Skills",
        sub: "Planeja, age, consulta manuais e corrige erros"
      },
      {
        era: 3,
        y: 146,
        h: 48,
        fill: "var(--accent-amber-soft)",
        stroke: "var(--accent-amber)",
        title: "Camada 3 · Regras Globais, RAG & Raciocínio",
        sub: "Gems, Gemini Notebook, visão/áudio e pensamento passo a passo"
      },
      {
        era: 2,
        y: 202,
        h: 48,
        fill: "var(--accent-blue-soft)",
        stroke: "var(--accent-blue)",
        title: "Camada 2 · LLMs em Escala & Chat Popular",
        sub: "GPT/ChatGPT, Gemini, Claude e Llama em linguagem natural"
      },
      {
        era: 1,
        y: 258,
        h: 50,
        fill: "var(--accent-blue-soft)",
        stroke: "var(--accent-blue)",
        title: "Camada 1 · Motor Transformer (Google, 2017)",
        sub: "Atenção paralela — a fundação de toda IA moderna"
      }
    ];

    const layerMarkup = layers
      .map((l) => {
        const unlocked = l.era <= eraNumber;
        const isCurrent = l.era === eraNumber;
        const opacity = unlocked ? 1 : 0.25;
        const strokeDash = unlocked ? "" : 'stroke-dasharray="5 5"';
        const strokeWidth = isCurrent ? 2.4 : 1.3;
        const badgeText = isCurrent ? "NOVO" : unlocked ? "ATIVA" : "FUTURO";

        return `
          <g style="opacity:${opacity}; transition: opacity 0.25s ease;">
            <rect x="14" y="${l.y}" width="432" height="${l.h}" rx="10"
              fill="${unlocked ? l.fill : "var(--bg-surface)"}"
              stroke="${unlocked ? l.stroke : "var(--border-strong)"}"
              stroke-width="${strokeWidth}" ${strokeDash} />
            <text x="26" y="${l.y + 20}" fill="var(--ink-primary)" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${l.title}</text>
            <text x="26" y="${l.y + 36}" fill="var(--ink-secondary)" font-size="10.2" font-family="Plus Jakarta Sans, sans-serif">${l.sub}</text>
            <rect x="382" y="${l.y + 8}" width="54" height="17" rx="8.5"
              fill="${isCurrent ? l.stroke : "var(--bg-surface)"}" opacity="${isCurrent ? 0.96 : 0.85}" />
            <text x="409" y="${l.y + 19.5}" text-anchor="middle"
              fill="${isCurrent ? "var(--ink-inverse)" : "var(--ink-muted)"}"
              font-size="8.2" font-weight="700" font-family="JetBrains Mono, monospace">${badgeText}</text>
          </g>
        `;
      })
      .join("");

    return `
      <svg class="era-svg" viewBox="0 0 460 322" role="img" aria-label="Camadas evolutivas da Inteligência Artificial até a Era ${eraNumber}">
        <text x="230" y="19" text-anchor="middle" fill="var(--ink-muted)" font-size="10" font-weight="600" font-family="JetBrains Mono, monospace">↑ CADA ERA ADICIONA UMA CAMADA SOBRE A ANTERIOR</text>
        ${layerMarkup}
      </svg>
    `;
  }

  function renderEra(idx) {
    currentEraIdx = Math.max(0, Math.min(DATA.eras.length - 1, idx));
    const era = DATA.eras[currentEraIdx];

    if (eraTrackEl) {
      Array.from(eraTrackEl.querySelectorAll(".era-btn")).forEach((btn, i) => {
        const active = i === currentEraIdx;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    if (eraSvgEl) {
      eraSvgEl.innerHTML = buildEraLayeredSvg(era.id);
    }

    if (eraDetailsEl) {
      const badgeClass = era.scopeType === "agent" ? "tag-agent" : "tag-model";
      const refsHtml =
        era.refs && era.refs.length
          ? `
            <div class="era-inline-refs">
              <p class="era-inline-refs-label">Referências desta era</p>
              <div class="era-ref-chips">
                ${era.refs
                  .map(
                    (r) =>
                      `<a class="era-ref-chip" href="${r.url}" target="_blank" rel="noopener noreferrer">${r.label} ↗</a>`
                  )
                  .join("")}
              </div>
            </div>
          `
          : "";

      eraDetailsEl.innerHTML = `
        <div class="era-meta-row">
          <span class="era-badge ${badgeClass}">${era.scope}</span>
          <span class="lang-tag">${era.year}</span>
        </div>
        <h3 class="era-heading">${era.title}</h3>
        <p class="era-summary">${era.summary}</p>
        <div class="era-analogy"><strong>Analogia:</strong> ${era.analogy}</div>
        <ul class="era-milestones">
          ${era.milestones.map((m) => `<li>${m}</li>`).join("")}
        </ul>
        ${refsHtml}
      `;
    }

    if (eraPrevBtn) eraPrevBtn.disabled = currentEraIdx === 0;
    if (eraNextBtn) eraNextBtn.disabled = currentEraIdx === DATA.eras.length - 1;
    if (eraCounterEl) eraCounterEl.textContent = `Era ${era.id} de ${DATA.eras.length}`;
  }

  if (eraTrackEl) {
    eraTrackEl.innerHTML = DATA.eras
      .map(
        (era, idx) => `
          <button type="button" class="era-btn${idx === 0 ? " is-active" : ""}" data-idx="${idx}" aria-pressed="${
          idx === 0
        }">
            <span class="era-btn-year">${era.year}</span>
            <span class="era-btn-title">${era.shortTitle}</span>
          </button>
        `
      )
      .join("");

    eraTrackEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".era-btn");
      if (btn) renderEra(Number(btn.dataset.idx));
    });

    if (eraPrevBtn) eraPrevBtn.addEventListener("click", () => renderEra(currentEraIdx - 1));
    if (eraNextBtn) eraNextBtn.addEventListener("click", () => renderEra(currentEraIdx + 1));

    renderEra(0);
  }

  /* ------------------------------------------------------------------------
     5. Widget 3 — Google Ecosystem Compass
     ------------------------------------------------------------------------ */
  const compassGoalsEl = document.getElementById("compass-goals");
  const compassResultEl = document.getElementById("compass-result");

  const RUNG_NAMES = ["1. Google Gemini", "2. Gemini Notebook", "3. AI Studio", "4. Antigravity"];

  function renderCompass(goalId) {
    const item = DATA.compassGoals.find((g) => g.id === goalId) || DATA.compassGoals[0];
    if (!item) return;

    if (compassGoalsEl) {
      Array.from(compassGoalsEl.querySelectorAll(".goal-btn")).forEach((btn) => {
        const active = btn.dataset.goal === item.id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    if (compassResultEl) {
      const ladderHtml = RUNG_NAMES.map(
        (name, idx) => `<div class="ladder-rung${idx + 1 === item.rung ? " is-current" : ""}">${name}</div>`
      ).join("");

      compassResultEl.innerHTML = `
        <div class="compass-result-top">
          <h4 class="compass-tool-name">${item.tool}</h4>
          <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="nav-step-btn" style="text-decoration:none;">${item.urlLabel} ↗</a>
        </div>
        <div class="compass-ladder" aria-label="Degrau na escada de autonomia Google">${ladderHtml}</div>
        <p class="compass-desc">${item.description}</p>
        <p class="compass-tip"><strong>Dica prática:</strong> ${item.tip}</p>
      `;
    }
  }

  if (compassGoalsEl) {
    compassGoalsEl.innerHTML = DATA.compassGoals
      .map(
        (g, idx) =>
          `<button type="button" class="goal-btn${idx === 0 ? " is-active" : ""}" data-goal="${
            g.id
          }" aria-pressed="${idx === 0}">${g.goal}</button>`
      )
      .join("");

    compassGoalsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".goal-btn");
      if (btn && btn.dataset.goal) renderCompass(btn.dataset.goal);
    });
    renderCompass(DATA.compassGoals[0].id);
  }

  /* ------------------------------------------------------------------------
     6. Widget 4 — Agent X-Ray Anatomy & Task Loop Simulator
     ------------------------------------------------------------------------ */
  const agentPillsEl = document.getElementById("agent-xray-pills");
  const agentSvgWrap = document.getElementById("agent-xray-svg-wrap");
  const agentInspectorEl = document.getElementById("agent-inspector");
  const loopStatusEl = document.getElementById("agent-loop-status");
  const loopStepBtn = document.getElementById("agent-loop-step-btn");
  const loopResetBtn = document.getElementById("agent-loop-reset-btn");

  const AGENT_PILL_ORDER = [
    { key: "harness", label: "Harness (Mesa)" },
    { key: "model", label: "Modelo (Cérebro)" },
    { key: "skills", label: "Skills (Manuais)" },
    { key: "mcp", label: "Plugins / MCP" },
    { key: "sandbox", label: "Sandbox" },
    { key: "sidecar", label: "Sidecar" }
  ];

  let activeAgentPart = "harness";
  let loopStepIdx = -1;

  function renderAgentSvg(selectedKey) {
    if (!agentSvgWrap) return;

    const strokeFor = (key, defaultColor) =>
      selectedKey === key ? defaultColor : "var(--border-strong)";
    const fillFor = (key, softColor) =>
      selectedKey === key ? softColor : "var(--bg-surface)";
    const widthFor = (key) => (selectedKey === key ? "2.5" : "1.3");

    agentSvgWrap.innerHTML = `
      <svg viewBox="0 0 460 310" role="img" aria-label="Diagrama clicável das peças internas de um agente de IA">
        <!-- Outer Harness Frame -->
        <g class="xray-node" data-part="harness" tabindex="0" role="button" aria-label="Inspecionar Harness">
          <rect x="12" y="12" width="436" height="286" rx="16"
            fill="${selectedKey === "harness" ? "var(--accent-blue-soft)" : "var(--bg-surface)"}"
            stroke="${strokeFor("harness", "var(--accent-blue)")}"
            stroke-width="${widthFor("harness")}" />
          <text x="28" y="34" fill="var(--accent-blue)" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">HARNESS · MESA DE OPERAÇÕES (EX: ANTIGRAVITY)</text>
        </g>

        <!-- Connectors -->
        <line x1="154" y1="108" x2="188" y2="108" stroke="var(--border-strong)" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="274" y1="108" x2="306" y2="108" stroke="var(--border-strong)" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="230" y1="154" x2="230" y2="186" stroke="var(--border-strong)" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="154" y1="226" x2="306" y2="226" stroke="var(--border-strong)" stroke-width="1.6" stroke-dasharray="4 3"/>

        <!-- Skills -->
        <g class="xray-node" data-part="skills" tabindex="0" role="button" aria-label="Inspecionar Skills">
          <rect x="28" y="64" width="126" height="88" rx="11"
            fill="${fillFor("skills", "var(--accent-amber-soft)")}"
            stroke="${strokeFor("skills", "var(--accent-amber)")}"
            stroke-width="${widthFor("skills")}" />
          <text x="40" y="90" fill="var(--accent-amber)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">MANUAIS</text>
          <text x="40" y="110" fill="var(--ink-primary)" font-size="13.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Skills</text>
          <text x="40" y="128" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">Receitas sob</text>
          <text x="40" y="141" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">demanda</text>
        </g>

        <!-- Model (Center Brain) -->
        <g class="xray-node" data-part="model" tabindex="0" role="button" aria-label="Inspecionar Modelo">
          <rect x="188" y="60" width="86" height="94" rx="12"
            fill="${fillFor("model", "var(--accent-blue-soft)")}"
            stroke="${strokeFor("model", "var(--accent-blue)")}"
            stroke-width="${widthFor("model")}" />
          <text x="231" y="88" text-anchor="middle" fill="var(--accent-blue)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">CÉREBRO</text>
          <text x="231" y="110" text-anchor="middle" fill="var(--ink-primary)" font-size="13.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Modelo</text>
          <text x="231" y="128" text-anchor="middle" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">(Gemini)</text>
          <text x="231" y="143" text-anchor="middle" fill="var(--ink-muted)" font-size="9.5" font-family="Plus Jakarta Sans, sans-serif">Planeja &amp; age</text>
        </g>

        <!-- Plugins / MCP -->
        <g class="xray-node" data-part="mcp" tabindex="0" role="button" aria-label="Inspecionar Plugins e MCP">
          <rect x="306" y="64" width="126" height="88" rx="11"
            fill="${fillFor("mcp", "var(--accent-green-soft)")}"
            stroke="${strokeFor("mcp", "var(--accent-green)")}"
            stroke-width="${widthFor("mcp")}" />
          <text x="318" y="90" fill="var(--accent-green)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">USB-C DA IA</text>
          <text x="318" y="110" fill="var(--ink-primary)" font-size="13" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Plugins / MCP</text>
          <text x="318" y="128" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">Drive, Sheets,</text>
          <text x="318" y="141" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">GitHub, Banco</text>
        </g>

        <!-- Sandbox / Cápsula -->
        <g class="xray-node" data-part="sandbox" tabindex="0" role="button" aria-label="Inspecionar Sandbox">
          <rect x="28" y="186" width="214" height="92" rx="11"
            fill="${fillFor("sandbox", "var(--accent-green-soft)")}"
            stroke="${strokeFor("sandbox", "var(--accent-green)")}"
            stroke-width="${widthFor("sandbox")}" />
          <text x="40" y="210" fill="var(--accent-green)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">SALA DE TESTES ISOLADA</text>
          <text x="40" y="230" fill="var(--ink-primary)" font-size="13.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Sandbox / Cápsula</text>
          <text x="40" y="248" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">Executa scripts e testa código</text>
          <text x="40" y="262" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">sem risco ao seu computador</text>
        </g>

        <!-- Sidecar -->
        <g class="xray-node" data-part="sidecar" tabindex="0" role="button" aria-label="Inspecionar Sidecar">
          <rect x="258" y="186" width="174" height="92" rx="11"
            fill="${fillFor("sidecar", "var(--accent-amber-soft)")}"
            stroke="${strokeFor("sidecar", "var(--accent-amber)")}"
            stroke-width="${widthFor("sidecar")}" />
          <text x="270" y="210" fill="var(--accent-amber)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">BASTIDORES SEGUROS</text>
          <text x="270" y="230" fill="var(--ink-primary)" font-size="13.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Sidecar</text>
          <text x="270" y="248" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">Guarda-chaves invisível</text>
          <text x="270" y="262" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">que protege suas senhas</text>
        </g>
      </svg>
    `;
  }

  function selectAgentPart(partKey, restoreFocus) {
    const info = DATA.agentParts[partKey];
    if (!info) return;
    activeAgentPart = partKey;
    renderAgentSvg(partKey);

    if (agentPillsEl) {
      Array.from(agentPillsEl.querySelectorAll(".arch-pill-btn")).forEach((btn) => {
        const active = btn.dataset.part === partKey;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    if (restoreFocus && agentSvgWrap) {
      const activeNode = agentSvgWrap.querySelector(`.xray-node[data-part="${partKey}"]`);
      if (activeNode) activeNode.focus();
    }

    if (agentInspectorEl) {
      agentInspectorEl.innerHTML = `
        <p class="agent-inspector-role">${info.role}</p>
        <h4>${info.name}</h4>
        <p>${info.description}</p>
        <div class="agent-inspector-example">${info.example}</div>
      `;
    }
  }

  if (agentPillsEl) {
    agentPillsEl.innerHTML = AGENT_PILL_ORDER.map(
      (p) => `<button type="button" class="arch-pill-btn" data-part="${p.key}" aria-pressed="false">${p.label}</button>`
    ).join("");

    agentPillsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".arch-pill-btn");
      if (btn && btn.dataset.part) {
        selectAgentPart(btn.dataset.part);
      }
    });
  }

  if (agentSvgWrap) {
    agentSvgWrap.addEventListener("click", (e) => {
      const node = e.target.closest(".xray-node");
      if (node && node.dataset.part) {
        selectAgentPart(node.dataset.part);
      }
    });

    agentSvgWrap.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const node = e.target.closest(".xray-node");
        if (node && node.dataset.part) {
          e.preventDefault();
          selectAgentPart(node.dataset.part, true);
        }
      }
    });

    selectAgentPart(activeAgentPart);
  }

  function updateLoopUI() {
    if (!loopStatusEl || !loopStepBtn) return;
    if (loopStepIdx < 0) {
      loopStatusEl.innerHTML =
        "<strong>Simulador de tarefa:</strong> clique para assistir o agente ler recibos no Drive e preencher o Google Sheets passo a passo.";
      loopStepBtn.textContent = "Iniciar simulação →";
      if (loopResetBtn) loopResetBtn.hidden = true;
      return;
    }

    const step = DATA.agentLoopSteps[loopStepIdx];
    selectAgentPart(step.part);
    loopStatusEl.innerHTML = `<strong>${step.title}:</strong> ${step.text}`;
    if (loopStepIdx >= DATA.agentLoopSteps.length - 1) {
      loopStepBtn.textContent = "Repetir simulação ↻";
    } else {
      loopStepBtn.textContent = `Próximo passo (${loopStepIdx + 2}/${DATA.agentLoopSteps.length}) →`;
    }
    if (loopResetBtn) loopResetBtn.hidden = false;
  }

  if (loopStepBtn) {
    loopStepBtn.addEventListener("click", () => {
      loopStepIdx = loopStepIdx >= DATA.agentLoopSteps.length - 1 ? 0 : loopStepIdx + 1;
      updateLoopUI();
    });
  }

  if (loopResetBtn) {
    loopResetBtn.addEventListener("click", () => {
      loopStepIdx = -1;
      selectAgentPart("harness");
      updateLoopUI();
    });
  }

  /* ------------------------------------------------------------------------
     7. Copy Prompt Buttons (Antigravity Recipes & Tricks)
     ------------------------------------------------------------------------ */
  document.querySelectorAll(".copy-btn[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-copy-target");
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return;
      copyTextWithFeedback(targetEl.textContent.trim(), btn);
    });
  });

  /* ------------------------------------------------------------------------
     8. Widget 6 — Prompt-to-Server Interactive Lifecycle & Rollback Simulator
     ------------------------------------------------------------------------ */
  const pipeNodesEl = document.getElementById("pipeline-nodes");
  const pipeSvgWrapEl = document.getElementById("pipe-visual-svg");
  const pipeDetailEl = document.getElementById("pipe-detail-card");
  const pipePrevBtn = document.getElementById("pipe-prev-btn");
  const pipeNextBtn = document.getElementById("pipe-next-btn");
  const pipeBugBtn = document.getElementById("pipe-bug-btn");

  let pipeIdx = 0;
  let pipeMode = "normal"; // "normal" | "bug" | "recovered"

  function renderPipelineSvg() {
    if (!pipeSvgWrapEl) return;

    // Top row: delivery flow Prompt -> Sandbox -> GitHub -> Preview -> Vercel -> Usuário
    // Bottom connected node under Vercel: Neon (Banco SQL) read/written by the Server
    const topNodes = [
      { idx: 0, x: 52, label: "1. Prompt", sub: "Você" },
      { idx: 1, x: 170, label: "2. Sandbox", sub: "Testes" },
      { idx: 2, x: 288, label: "3. GitHub", sub: "v1 / v2" },
      { idx: 3, x: 406, label: "4. Preview", sub: "Link teste" },
      { idx: 5, x: 524, label: "6. Vercel", sub: "Servidor" },
      { idx: 6, x: 642, label: "7. Usuário", sub: "URL final" }
    ];
    const dbNode = { idx: 4, x: 524, y: 118, label: "5. Neon", sub: "Banco SQL" };

    function styleForNode(stepIdx) {
      let fill = "var(--bg-surface)";
      let stroke = "var(--border-strong)";
      let badge = "";
      let badgeColor = "var(--accent-green)";

      if (pipeMode === "normal") {
        if (stepIdx === pipeIdx) {
          fill = "var(--accent-blue-soft)";
          stroke = "var(--accent-blue)";
        } else if (stepIdx < pipeIdx) {
          stroke = "var(--accent-blue)";
        }
      } else if (pipeMode === "bug") {
        if (stepIdx === 5 || stepIdx === 6) {
          fill = "var(--accent-red-soft)";
          stroke = "var(--accent-red)";
          badge = stepIdx === 5 ? "ERRO v2" : "AFETADO";
          badgeColor = "var(--accent-red)";
        } else if (stepIdx === 2 || stepIdx === 4) {
          fill = "var(--accent-green-soft)";
          stroke = "var(--accent-green)";
          badge = stepIdx === 2 ? "v1 SALVA" : "INTACTO";
          badgeColor = "var(--accent-green)";
        }
      } else if (pipeMode === "recovered") {
        if (stepIdx === 2 || stepIdx === 4 || stepIdx === 5 || stepIdx === 6) {
          fill = "var(--accent-green-soft)";
          stroke = "var(--accent-green)";
          badge = stepIdx === 5 ? "v1 NO AR" : stepIdx === 4 ? "INTACTO" : "";
          badgeColor = "var(--accent-green)";
        }
      }
      return { fill, stroke, badge, badgeColor };
    }

    const topArrows = topNodes
      .slice(0, -1)
      .map((c, i) => {
        const next = topNodes[i + 1];
        let color = "var(--border-strong)";
        let width = 1.8;
        if (pipeMode === "normal" && pipeIdx >= next.idx) {
          color = "var(--accent-blue)";
          width = 2.3;
        } else if (pipeMode === "bug" && c.idx === 5) {
          color = "var(--accent-red)";
          width = 2.6;
        } else if (pipeMode === "recovered" && c.idx === 5) {
          color = "var(--accent-green)";
          width = 2.4;
        }
        return `<line x1="${c.x + 39}" y1="60" x2="${next.x - 45}" y2="60" stroke="${color}" stroke-width="${width}" stroke-linecap="round" />
                <polygon points="${next.x - 46},56 ${next.x - 39},60 ${next.x - 46},64" fill="${color}" />`;
      })
      .join("");

    // Bidirectional Server <-> Database vertical link (Vercel <-> Neon)
    let dbLinkColor = "var(--border-strong)";
    let dbLinkW = 1.8;
    if (pipeMode === "normal" && (pipeIdx === 4 || pipeIdx >= 5)) {
      dbLinkColor = "var(--accent-blue)";
      dbLinkW = 2.3;
    } else if (pipeMode === "bug" || pipeMode === "recovered") {
      dbLinkColor = "var(--accent-green)";
      dbLinkW = 2.2;
    }
    const dbConnector = `
      <line x1="524" y1="88" x2="524" y2="112" stroke="${dbLinkColor}" stroke-width="${dbLinkW}" stroke-dasharray="4 3" />
      <polygon points="520,90 524,83 528,90" fill="${dbLinkColor}" />
      <polygon points="520,110 524,117 528,110" fill="${dbLinkColor}" />
      <text x="534" y="104" fill="var(--ink-muted)" font-size="8.8" font-weight="600" font-family="JetBrains Mono, monospace">lê / grava (.env)</text>
    `;

    const topNodesMarkup = topNodes
      .map((c) => {
        const st = styleForNode(c.idx);
        return `
          <g class="pipe-svg-node" data-pipe-idx="${c.idx}" tabindex="0" role="button" aria-label="Etapa ${c.label}">
            ${
              st.badge
                ? `<text x="${c.x}" y="30" text-anchor="middle" fill="${st.badgeColor}" font-size="8.6" font-weight="700" font-family="JetBrains Mono, monospace">${st.badge}</text>`
                : ""
            }
            <rect x="${c.x - 39}" y="38" width="78" height="44" rx="9" fill="${st.fill}" stroke="${st.stroke}" stroke-width="${
          st.stroke === "var(--border-strong)" ? 1.3 : 2.2
        }" />
            <text x="${c.x}" y="58" text-anchor="middle" fill="var(--ink-primary)" font-size="10.8" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${c.label}</text>
            <text x="${c.x}" y="73" text-anchor="middle" fill="var(--ink-muted)" font-size="9.2" font-family="Plus Jakarta Sans, sans-serif">${c.sub}</text>
          </g>
        `;
      })
      .join("");

    const dbSt = styleForNode(dbNode.idx);
    const dbNodeMarkup = `
      <g class="pipe-svg-node" data-pipe-idx="${dbNode.idx}" tabindex="0" role="button" aria-label="Etapa ${dbNode.label}">
        <rect x="${dbNode.x - 42}" y="${dbNode.y}" width="84" height="42" rx="9" fill="${dbSt.fill}" stroke="${dbSt.stroke}" stroke-width="${
      dbSt.stroke === "var(--border-strong)" ? 1.3 : 2.2
    }" />
        <text x="${dbNode.x}" y="${dbNode.y + 19}" text-anchor="middle" fill="var(--ink-primary)" font-size="10.8" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${dbNode.label}</text>
        <text x="${dbNode.x}" y="${dbNode.y + 33}" text-anchor="middle" fill="var(--ink-muted)" font-size="9.2" font-family="Plus Jakarta Sans, sans-serif">${dbNode.sub}</text>
        ${
          dbSt.badge
            ? `<text x="${dbNode.x + 50}" y="${dbNode.y + 25}" text-anchor="start" fill="${dbSt.badgeColor}" font-size="8.8" font-weight="700" font-family="JetBrains Mono, monospace">${dbSt.badge}</text>`
            : ""
        }
      </g>
    `;

    const bottomNote =
      pipeMode === "recovered"
        ? `
          <path d="M 288 84 Q 388 148, 496 86" fill="none" stroke="var(--accent-green)" stroke-width="2.4" stroke-dasharray="6 4" />
          <polygon points="491,87 498,83 498,91" fill="var(--accent-green)" />
          <rect x="282" y="122" width="184" height="20" rx="10" fill="var(--accent-green)" />
          <text x="374" y="135.5" text-anchor="middle" fill="var(--ink-inverse)" font-size="9.2" font-weight="700" font-family="JetBrains Mono, monospace">ROLLBACK v1 EM 1 CLIQUE ↺</text>
          <text x="20" y="176" text-anchor="start" fill="var(--accent-green)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">✓ VERSÃO v1 RESTAURADA DO GITHUB · BANCO NEON 100% PRESERVADO</text>
        `
        : pipeMode === "bug"
        ? `
          <text x="20" y="140" text-anchor="start" fill="var(--accent-red)" font-size="9.8" font-weight="700" font-family="JetBrains Mono, monospace">⚠ BUG NA v2 DETECTADO EM PRODUÇÃO</text>
          <text x="20" y="156" text-anchor="start" fill="var(--accent-green)" font-size="9.3" font-weight="600" font-family="JetBrains Mono, monospace">✓ GitHub guarda v1 segura e Banco Neon (ao lado) segue intacto</text>
        `
        : `
          <text x="20" y="140" text-anchor="start" fill="var(--ink-muted)" font-size="9.5" font-weight="600" font-family="JetBrains Mono, monospace">ETAPA ATUAL: ${pipeIdx + 1} DE 7 · CLIQUE EM QUALQUER BLOCO ACIMA</text>
          <text x="20" y="156" text-anchor="start" fill="var(--ink-secondary)" font-size="9.6" font-family="Plus Jakarta Sans, sans-serif">O código flui até a Vercel (Servidor), que lê e grava os dados no Banco Neon separado.</text>
        `;

    pipeSvgWrapEl.innerHTML = `
      <svg viewBox="0 0 692 184" role="img" aria-label="Diagrama visual do fluxo do prompt ao servidor com Banco Neon conectado à Vercel">
        ${topArrows}
        ${dbConnector}
        ${topNodesMarkup}
        ${dbNodeMarkup}
        ${bottomNote}
      </svg>
    `;
  }

  function renderPipeline() {
    if (!pipeNodesEl || !pipeDetailEl) return;

    Array.from(pipeNodesEl.querySelectorAll(".pipe-step")).forEach((btn, idx) => {
      btn.classList.remove("is-active", "is-bug", "is-safe");
      if (pipeMode === "bug") {
        if (idx === 5 || idx === 6) btn.classList.add("is-bug");
        if (idx === 2 || idx === 4) btn.classList.add("is-safe");
      } else if (pipeMode === "recovered") {
        if (idx === 2 || idx === 4 || idx === 5 || idx === 6) btn.classList.add("is-safe");
      } else {
        if (idx === pipeIdx) btn.classList.add("is-active");
      }
    });

    renderPipelineSvg();

    pipeDetailEl.classList.remove("is-bug-panel", "is-recovered-panel");

    if (pipeMode === "bug") {
      pipeDetailEl.classList.add("is-bug-panel");
      pipeDetailEl.innerHTML = `
        <div class="pipe-detail-top">
          <h4>Ops! A versão v2 subiu com um erro no botão de salvar</h4>
          <span class="pipe-tool-pill">Estado: Alerta em Produção</span>
        </div>
        <p>Sem versionamento nem banco separado, isso viraria pânico. Mas como seu sistema segue o fluxo profissional, olhe o que está protegido em verde acima: o <strong>GitHub (Etapa 3)</strong> ainda guarda a versão v1 intacta e o <strong>Banco Neon (Etapa 5)</strong> preservou todos os dados sem perder nada.</p>
        <div class="pipe-shield"><strong>Próximo passo:</strong> clique em "Voltar para v1 (Rollback em 1 clique)" para restaurar o site no ar instantaneamente enquanto o Antigravity corrige a v2 com calma.</div>
      `;
      if (pipeBugBtn) {
        pipeBugBtn.textContent = "Voltar para v1 (Rollback em 1 clique) ↺";
        pipeBugBtn.className = "primary-action-btn";
      }
      return;
    }

    if (pipeMode === "recovered") {
      pipeDetailEl.classList.add("is-recovered-panel");
      pipeDetailEl.innerHTML = `
        <div class="pipe-detail-top">
          <h4>Rollback concluído em segundos — sistema 100% no ar!</h4>
          <span class="pipe-tool-pill">Estado: Versão v1 Restaurada</span>
        </div>
        <p>A Vercel reapontou a URL oficial para a versão v1 ("foto congelada") guardada no GitHub. Todos os dados no banco Neon continuaram intactos. Agora você pede ao Antigravity para corrigir o erro num novo rascunho (<em>branch</em>), confere no <strong>Preview</strong> e só publica quando estiver perfeito.</p>
        <div class="pipe-shield"><strong>É isso que separa um protótipo frágil de um sistema profissional:</strong> errar deixa de ser desastre e vira rotina reversível.</div>
      `;
      if (pipeBugBtn) {
        pipeBugBtn.textContent = "Voltar ao modo normal";
        pipeBugBtn.className = "nav-step-btn";
      }
      return;
    }

    const step = DATA.pipelineSteps[pipeIdx];
    pipeDetailEl.innerHTML = `
      <div class="pipe-detail-top">
        <h4>${step.title}</h4>
        <span class="pipe-tool-pill">${step.tool}</span>
      </div>
      <p>${step.description}</p>
      <div class="pipe-shield">${step.shield}</div>
    `;

    if (pipePrevBtn) pipePrevBtn.disabled = pipeIdx === 0;
    if (pipeNextBtn) pipeNextBtn.disabled = pipeIdx === DATA.pipelineSteps.length - 1;
    if (pipeBugBtn) {
      pipeBugBtn.textContent = "Simular bug em produção!";
      pipeBugBtn.className = "danger-action-btn";
    }
  }

  if (pipeNodesEl) {
    pipeNodesEl.innerHTML = DATA.pipelineSteps
      .map(
        (step, idx) => `
          <button type="button" class="pipe-step" data-idx="${idx}">
            <span class="pipe-num">${step.id}</span>
            <span class="pipe-name">${step.short}</span>
          </button>
        `
      )
      .join("");

    pipeNodesEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".pipe-step");
      if (btn) {
        pipeMode = "normal";
        pipeIdx = Number(btn.dataset.idx);
        renderPipeline();
      }
    });

    if (pipeSvgWrapEl) {
      pipeSvgWrapEl.addEventListener("click", (e) => {
        const node = e.target.closest(".pipe-svg-node");
        if (node && node.dataset.pipeIdx !== undefined) {
          pipeMode = "normal";
          pipeIdx = Number(node.dataset.pipeIdx);
          renderPipeline();
        }
      });
      pipeSvgWrapEl.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const node = e.target.closest(".pipe-svg-node");
        if (node && node.dataset.pipeIdx !== undefined) {
          e.preventDefault();
          pipeMode = "normal";
          pipeIdx = Number(node.dataset.pipeIdx);
          renderPipeline();
        }
      });
    }

    if (pipePrevBtn) {
      pipePrevBtn.addEventListener("click", () => {
        pipeMode = "normal";
        pipeIdx = Math.max(0, pipeIdx - 1);
        renderPipeline();
      });
    }

    if (pipeNextBtn) {
      pipeNextBtn.addEventListener("click", () => {
        pipeMode = "normal";
        pipeIdx = Math.min(DATA.pipelineSteps.length - 1, pipeIdx + 1);
        renderPipeline();
      });
    }

    if (pipeBugBtn) {
      pipeBugBtn.addEventListener("click", () => {
        if (pipeMode === "normal") {
          pipeMode = "bug";
        } else if (pipeMode === "bug") {
          pipeMode = "recovered";
        } else {
          pipeMode = "normal";
        }
        renderPipeline();
      });
    }

    renderPipeline();
  }

  /* ------------------------------------------------------------------------
     9. Persistent Action Checklist (localStorage)
     ------------------------------------------------------------------------ */
  const checklistEl = document.getElementById("action-checklist");
  const checklistSummaryEl = document.getElementById("checklist-summary");

  function loadChecks() {
    try {
      return JSON.parse(localStorage.getItem("ia-guia-checks") || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveChecks(state) {
    try {
      localStorage.setItem("ia-guia-checks", JSON.stringify(state));
    } catch (_) {}
  }

  function renderChecklist() {
    if (!checklistEl) return;
    const state = loadChecks();
    let doneCount = 0;

    checklistEl.innerHTML = DATA.checklist
      .map((item) => {
        const checked = Boolean(state[item.id]);
        if (checked) doneCount += 1;
        return `
          <li>
            <label class="checklist-item${checked ? " is-checked" : ""}">
              <input type="checkbox" data-check-id="${item.id}" ${checked ? "checked" : ""} />
              <span class="checklist-text">
                <strong>${item.title}</strong>
                <span>${item.desc}</span>
              </span>
            </label>
          </li>
        `;
      })
      .join("");

    if (checklistSummaryEl) {
      checklistSummaryEl.textContent = `${doneCount} de ${DATA.checklist.length} passos concluídos (salvo automaticamente no seu navegador)`;
    }
  }

  if (checklistEl) {
    checklistEl.addEventListener("change", (e) => {
      const input = e.target.closest("input[data-check-id]");
      if (!input) return;
      const state = loadChecks();
      state[input.dataset.checkId] = input.checked;
      saveChecks(state);
      renderChecklist();
    });
    renderChecklist();
  }

  /* ------------------------------------------------------------------------
     10. Searchable & Filterable Pocket Glossary (Accent-Insensitive + Expand)
     ------------------------------------------------------------------------ */
  const glossarySearchEl = document.getElementById("glossary-search");
  const glossaryTabsEl = document.getElementById("glossary-tabs");
  const glossaryGridEl = document.getElementById("glossary-grid");
  const glossaryFooterEl = document.getElementById("glossary-footer");

  const GLOSSARY_INITIAL_COUNT = 10;
  let glossaryCat = "Todos";
  let glossaryQuery = "";
  let glossaryExpanded = false;

  function hydrateGlossaryTabCounts() {
    if (!glossaryTabsEl || !DATA.glossary) return;
    const counts = { Todos: DATA.glossary.length };
    DATA.glossary.forEach((item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    Array.from(glossaryTabsEl.querySelectorAll(".pill-tab")).forEach((btn) => {
      const cat = btn.dataset.cat;
      if (cat && counts[cat] !== undefined) {
        btn.textContent = `${cat} (${counts[cat]})`;
      }
      btn.setAttribute("aria-pressed", String(cat === glossaryCat));
    });
  }

  function renderGlossary() {
    if (!glossaryGridEl) return;
    const q = normalizeSearch(glossaryQuery.trim());

    const filtered = DATA.glossary.filter((item) => {
      const catOk = glossaryCat === "Todos" || item.category === glossaryCat;
      const textOk =
        !q ||
        normalizeSearch(item.term).includes(q) ||
        normalizeSearch(item.def).includes(q) ||
        normalizeSearch(item.category).includes(q);
      return catOk && textOk;
    });

    if (filtered.length === 0) {
      glossaryGridEl.innerHTML = `<p style="color:var(--ink-muted); font-size:14.5px; margin:8px 0;">Nenhum termo encontrado para "${escapeHtml(glossaryQuery)}".</p>`;
      if (glossaryFooterEl) glossaryFooterEl.innerHTML = "";
      return;
    }

    const canCollapse = glossaryCat === "Todos" && !q && filtered.length > GLOSSARY_INITIAL_COUNT;
    let visibleItems = filtered;
    if (canCollapse && !glossaryExpanded) {
      const f = filtered.filter((i) => i.category === "Fundamentos").slice(0, 4);
      const a = filtered.filter((i) => i.category === "Agentes").slice(0, 3);
      const s = filtered.filter((i) => i.category === "Sistemas").slice(0, 3);
      visibleItems = [...f, ...a, ...s];
    }

    glossaryGridEl.innerHTML = visibleItems
      .map(
        (item) => `
          <article class="glossary-card">
            <div class="glossary-card-head">
              <span class="glossary-term">${escapeHtml(item.term)}</span>
              <span class="glossary-cat">${escapeHtml(item.category)}</span>
            </div>
            <p class="glossary-def">${escapeHtml(item.def)}</p>
          </article>
        `
      )
      .join("");

    if (glossaryFooterEl) {
      if (canCollapse) {
        glossaryFooterEl.innerHTML = `
          <span class="glossary-count-note">Mostrando ${visibleItems.length} termos essenciais de ${filtered.length} no glossário</span>
          <button type="button" class="nav-step-btn" id="glossary-toggle-btn" aria-expanded="${String(glossaryExpanded)}">
            ${glossaryExpanded ? `Mostrar menos (${GLOSSARY_INITIAL_COUNT} essenciais)` : `Mostrar todos os ${filtered.length} termos ↓`}
          </button>
        `;
      } else {
        glossaryFooterEl.innerHTML =
          q || glossaryCat !== "Todos"
            ? `<span class="glossary-count-note">${filtered.length} termo${filtered.length === 1 ? "" : "s"} encontrado${filtered.length === 1 ? "" : "s"}</span>`
            : "";
      }
    }
  }

  if (glossaryFooterEl) {
    glossaryFooterEl.addEventListener("click", (e) => {
      const btn = e.target.closest("#glossary-toggle-btn");
      if (!btn) return;
      glossaryExpanded = !glossaryExpanded;
      renderGlossary();
    });
  }

  if (glossarySearchEl) {
    glossarySearchEl.addEventListener("input", (e) => {
      glossaryQuery = e.target.value;
      renderGlossary();
    });
  }

  if (glossaryTabsEl) {
    hydrateGlossaryTabCounts();
    glossaryTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-tab");
      if (!btn || !btn.dataset.cat) return;
      glossaryCat = btn.dataset.cat;
      Array.from(glossaryTabsEl.querySelectorAll(".pill-tab")).forEach((b) => {
        const active = b.dataset.cat === glossaryCat;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderGlossary();
    });
  }

  renderGlossary();

  /* ------------------------------------------------------------------------
     11. Section 02 — Filterable Complete Era Reference Library
     ------------------------------------------------------------------------ */
  const eraLibTabsEl = document.getElementById("era-library-tabs");
  const eraLibGridEl = document.getElementById("era-library-grid");
  let activeEraFilter = "5"; // Default to Era 5 (latest era focus), 1-click access to all eras

  function renderEraLibrary(filterKey) {
    if (!eraLibGridEl || !DATA.eraLibrary) return;
    activeEraFilter = filterKey;

    if (eraLibTabsEl) {
      Array.from(eraLibTabsEl.querySelectorAll(".filter-mini-btn")).forEach((btn) => {
        const active = btn.dataset.eraFilter === filterKey;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    const items =
      filterKey === "all"
        ? DATA.eraLibrary
        : DATA.eraLibrary.filter((item) => item.eraGroup === filterKey);

    eraLibGridEl.innerHTML = items
      .map(
        (item) => `
          <a class="resource-card" href="${item.url}" target="_blank" rel="noopener noreferrer">
            <div class="resource-top">
              <span class="resource-kind${item.isVideo ? " is-video" : ""}">${item.kind}</span>
              <span class="lang-tag">${item.lang}</span>
            </div>
            <span class="resource-name">${item.title}</span>
            <span class="resource-note">${item.note}</span>
          </a>
        `
      )
      .join("");
  }

  if (eraLibTabsEl && eraLibGridEl) {
    eraLibTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-mini-btn");
      if (btn && btn.dataset.eraFilter) {
        renderEraLibrary(btn.dataset.eraFilter);
      }
    });
    renderEraLibrary(activeEraFilter);
  }

  /* ------------------------------------------------------------------------
     12. Widget 8 — Other AI Ecosystems Explorer (Optional Section 07)
     ------------------------------------------------------------------------ */
  const ecoTabsEl = document.getElementById("eco-tabs");
  const ecoPanelEl = document.getElementById("eco-panel");

  function renderEcosystem(ecoId) {
    if (!ecoPanelEl || !DATA.ecosystems) return;
    const eco = DATA.ecosystems.find((e) => e.id === ecoId) || DATA.ecosystems[0];
    if (!eco) return;

    if (ecoTabsEl) {
      Array.from(ecoTabsEl.querySelectorAll(".pill-tab")).forEach((btn) => {
        const active = btn.dataset.eco === eco.id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }

    ecoPanelEl.innerHTML = `
      <div class="eco-panel-head">
        <h4 class="eco-panel-title">${eco.name}</h4>
        <span class="eco-tagline">${eco.tagline}</span>
      </div>
      <p class="eco-summary">${eco.summary}</p>
      <div class="eco-grid">
        <div class="eco-box">
          <p class="eco-box-label">Famílias de Modelos</p>
          <ul>
            ${eco.models.map((m) => `<li>${m}</li>`).join("")}
          </ul>
        </div>
        <div class="eco-box">
          <p class="eco-box-label">O que usam na prática (Apps &amp; Harnesses)</p>
          <ul>
            ${eco.tools.map((t) => `<li>${t}</li>`).join("")}
          </ul>
        </div>
      </div>
      <p class="eco-strength">${eco.strength}</p>
    `;
  }

  if (ecoTabsEl && ecoPanelEl && DATA.ecosystems) {
    ecoTabsEl.innerHTML = DATA.ecosystems
      .map(
        (eco, idx) =>
          `<button type="button" class="pill-tab${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${
            idx === 0
          }" data-eco="${eco.id}">${eco.tab}</button>`
      )
      .join("");

    ecoTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-tab");
      if (btn && btn.dataset.eco) {
        renderEcosystem(btn.dataset.eco);
      }
    });
    bindTablistKeyboard(ecoTabsEl, ".pill-tab", (btn) => {
      if (btn.dataset.eco) renderEcosystem(btn.dataset.eco);
    });
    renderEcosystem(DATA.ecosystems[0].id);
  }

  /* ------------------------------------------------------------------------
     13. Section 05 — Antigravity Visual Tour Carousel, Interactive Hotspots & Lightbox
     ------------------------------------------------------------------------ */
  const tourWidgetEl = document.getElementById("widget-antigravity-tour");
  const tourTabsEl = document.getElementById("tour-step-tabs");
  const tourFrameMetaEl = document.getElementById("tour-frame-meta");
  const tourImgEl = document.getElementById("tour-slide-img");
  const tourImgTriggerEl = document.getElementById("tour-img-trigger");
  const tourHotspotsLayerEl = document.getElementById("tour-hotspots-layer");
  const tourPinsToggleBtn = document.getElementById("tour-pins-toggle");
  const tourZoomBtn = document.getElementById("tour-zoom-btn");
  const tourPrevBtn = document.getElementById("tour-prev-btn");
  const tourNextBtn = document.getElementById("tour-next-btn");
  const tourDotsEl = document.getElementById("tour-dots");
  const tourCaptionEl = document.getElementById("tour-caption-box");

  const lbModalEl = document.getElementById("tour-lightbox");
  const lbStepEl = document.getElementById("lightbox-step-pill");
  const lbTitleEl = document.getElementById("lightbox-title");
  const lbImgEl = document.getElementById("lightbox-img");
  const lbHotspotsLayerEl = document.getElementById("lightbox-hotspots-layer");
  const lbPinsToggleBtn = document.getElementById("lightbox-pins-toggle");
  const lbPinsEl = document.getElementById("lightbox-pins-inline");
  const lbCloseBtn = document.getElementById("lightbox-close");
  const lbPrevBtn = document.getElementById("lightbox-prev-btn");
  const lbNextBtn = document.getElementById("lightbox-next-btn");

  const tourSlides = Array.isArray(DATA.antigravityTour) ? DATA.antigravityTour : [];
  let tourIdx = 0;
  let lockedTourPinNum = null;
  let hoverTourPinNum = null;
  let showTourPins = true;
  let lastTriggerBeforeLb = null;

  function getActiveTourPinNum() {
    return hoverTourPinNum || lockedTourPinNum;
  }

  function slideHasHotspots(slide) {
    return Boolean(
      slide &&
        Array.isArray(slide.pins) &&
        slide.pins.some((p) => typeof p.x === "number" && typeof p.y === "number")
    );
  }

  function buildHotspotsHtml(slide) {
    if (!slideHasHotspots(slide) || !showTourPins) return "";
    const currentPin = getActiveTourPinNum();

    const boxesHtml = slide.pins
      .filter((p) => p.box && typeof p.box.x === "number")
      .map((pin) => {
        const num = String(pin.num);
        const isActive = currentPin === num;
        return `<span class="tour-hotspot-box${isActive ? " is-active" : ""}" data-pin-num="${escapeHtml(
          num
        )}" style="left:${pin.box.x}%;top:${pin.box.y}%;width:${pin.box.w}%;height:${pin.box.h}%;" aria-hidden="true"></span>`;
      })
      .join("");

    const pinsHtml = slide.pins
      .filter((p) => typeof p.x === "number" && typeof p.y === "number")
      .map((pin) => {
        const num = String(pin.num);
        const isActive = currentPin === num;
        const safeLabel = escapeHtml(pin.label);
        return `
          <button
            type="button"
            class="tour-hotspot-pin${isActive ? " is-active" : ""}"
            data-pin-num="${escapeHtml(num)}"
            style="left:${pin.x}%;top:${pin.y}%;"
            aria-label="Destacar item ${escapeHtml(num)}: ${safeLabel}"
            aria-pressed="${String(lockedTourPinNum === num)}"
            title="${escapeHtml(num)}. ${safeLabel}"
          >
            <span class="tour-hotspot-pin-num">${escapeHtml(num)}</span>
          </button>
        `;
      })
      .join("");

    return boxesHtml + pinsHtml;
  }

  function syncTourPinHighlight() {
    const activePin = getActiveTourPinNum();

    [tourHotspotsLayerEl, lbHotspotsLayerEl].forEach((layer) => {
      if (!layer) return;
      Array.from(layer.querySelectorAll(".tour-hotspot-pin, .tour-hotspot-box")).forEach((el) => {
        const match = activePin !== null && el.dataset.pinNum === activePin;
        el.classList.toggle("is-active", match);
        if (el.classList.contains("tour-hotspot-pin")) {
          el.setAttribute("aria-pressed", String(lockedTourPinNum !== null && el.dataset.pinNum === lockedTourPinNum));
        }
      });
    });

    if (tourCaptionEl) {
      Array.from(tourCaptionEl.querySelectorAll(".tour-pin-item[data-pin-num]")).forEach((card) => {
        const match = activePin !== null && card.dataset.pinNum === activePin;
        card.classList.toggle("is-highlighted", match);
      });
    }

    if (lbPinsEl) {
      Array.from(lbPinsEl.querySelectorAll(".lightbox-pin-chip[data-pin-num]")).forEach((chip) => {
        const match = activePin !== null && chip.dataset.pinNum === activePin;
        chip.classList.toggle("is-highlighted", match);
        if (chip.tagName === "BUTTON") {
          chip.setAttribute("aria-pressed", String(lockedTourPinNum !== null && chip.dataset.pinNum === lockedTourPinNum));
        }
      });
    }
  }

  function toggleLockedTourPin(pinNum) {
    const num = pinNum ? String(pinNum) : null;
    lockedTourPinNum = lockedTourPinNum === num ? null : num;
    if (lockedTourPinNum === null) {
      hoverTourPinNum = null;
    }
    syncTourPinHighlight();
  }

  function syncPinsToggleButtons(hasPins) {
    [tourPinsToggleBtn, lbPinsToggleBtn].forEach((btn) => {
      if (!btn) return;
      btn.hidden = !hasPins;
      btn.setAttribute("aria-pressed", String(showTourPins));
      btn.innerHTML = `<span>${showTourPins ? "Ocultar pinos" : "Mostrar pinos"}</span>`;
    });
  }

  function renderTourHotspots(slide) {
    const hasPins = slideHasHotspots(slide);
    syncPinsToggleButtons(hasPins);

    const markup = buildHotspotsHtml(slide);
    if (tourHotspotsLayerEl) {
      tourHotspotsLayerEl.innerHTML = markup;
      tourHotspotsLayerEl.hidden = !hasPins || !showTourPins;
    }
    if (lbHotspotsLayerEl && lbModalEl && !lbModalEl.hidden) {
      lbHotspotsLayerEl.innerHTML = markup;
      lbHotspotsLayerEl.hidden = !hasPins || !showTourPins;
    }
  }

  function renderTourSlide(index) {
    if (!tourSlides.length) return;
    const total = tourSlides.length;
    tourIdx = ((index % total) + total) % total;
    lockedTourPinNum = null;
    hoverTourPinNum = null;
    const slide = tourSlides[tourIdx];
    const hasPins = slideHasHotspots(slide);

    if (tourTabsEl) {
      Array.from(tourTabsEl.querySelectorAll(".tour-tab-btn")).forEach((btn, idx) => {
        const active = idx === tourIdx;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }

    if (tourFrameMetaEl) {
      const frameTag = slide.frameTag || (hasPins ? "Print real · Pinos interativos" : "Tela ilustrativa");
      tourFrameMetaEl.textContent = `Passo ${slide.step} de ${total} · ${frameTag}`;
    }

    if (tourImgEl) {
      tourImgEl.src = slide.img;
      tourImgEl.alt = slide.alt;
    }

    renderTourHotspots(slide);

    if (tourDotsEl) {
      Array.from(tourDotsEl.querySelectorAll(".tour-dot")).forEach((dot, idx) => {
        const active = idx === tourIdx;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });
    }

    if (tourPrevBtn) tourPrevBtn.disabled = tourIdx === 0;
    if (tourNextBtn) tourNextBtn.disabled = tourIdx === total - 1;

    if (tourCaptionEl) {
      tourCaptionEl.innerHTML = `
        <h4 class="tour-caption-title">${slide.title}</h4>
        <p class="tour-caption-intro">${slide.intro}</p>
        <div class="tour-pins-grid">
          ${slide.pins
            .map(
              (pin) => `
                <div class="tour-pin-item${hasPins ? " is-interactive" : ""}" data-pin-num="${escapeHtml(
                String(pin.num)
              )}"${hasPins ? ' tabindex="0" role="button"' : ""}>
                  <div class="tour-pin-head">
                    <span class="tour-pin-badge" aria-hidden="true">${escapeHtml(String(pin.num))}</span>
                    <span class="tour-pin-label">${pin.label}</span>
                  </div>
                  <p class="tour-pin-text">${pin.text}</p>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    }

    // Keep lightbox synced if currently open
    if (lbModalEl && !lbModalEl.hidden) {
      syncLightbox(slide, total);
    }
  }

  function syncLightbox(slide, total) {
    const hasPins = slideHasHotspots(slide);
    const activePin = getActiveTourPinNum();
    syncPinsToggleButtons(hasPins);
    if (lbStepEl) lbStepEl.textContent = `Passo ${slide.step} de ${total} · Tour Visual do Google Antigravity`;
    if (lbTitleEl) lbTitleEl.textContent = slide.title;
    if (lbImgEl) {
      lbImgEl.src = slide.img;
      lbImgEl.alt = slide.alt;
    }
    if (lbHotspotsLayerEl) {
      lbHotspotsLayerEl.innerHTML = buildHotspotsHtml(slide);
      lbHotspotsLayerEl.hidden = !hasPins || !showTourPins;
    }
    if (lbPinsEl) {
      lbPinsEl.innerHTML = slide.pins
        .map((pin) => {
          const num = escapeHtml(String(pin.num));
          const highlighted = activePin === String(pin.num);
          if (hasPins) {
            return `<button type="button" class="lightbox-pin-chip is-interactive${
              highlighted ? " is-highlighted" : ""
            }" data-pin-num="${num}" aria-pressed="${String(lockedTourPinNum === String(pin.num))}"><span class="tour-pin-badge">${num}</span><strong>${
              pin.label
            }</strong></button>`;
          }
          return `<span class="lightbox-pin-chip"><span class="tour-pin-badge">${num}</span><strong>${pin.label}</strong></span>`;
        })
        .join("");
    }
    if (lbPrevBtn) lbPrevBtn.disabled = tourIdx === 0;
    if (lbNextBtn) lbNextBtn.disabled = tourIdx === total - 1;
  }

  function openTourLightbox(triggerEl) {
    if (!lbModalEl || !tourSlides.length) return;
    lastTriggerBeforeLb = triggerEl || document.activeElement;
    syncLightbox(tourSlides[tourIdx], tourSlides.length);
    lbModalEl.hidden = false;
    document.body.style.overflow = "hidden";
    if (lbCloseBtn) lbCloseBtn.focus();
  }

  function closeTourLightbox() {
    if (!lbModalEl || lbModalEl.hidden) return;
    lbModalEl.hidden = true;
    document.body.style.overflow = "";
    if (lastTriggerBeforeLb && typeof lastTriggerBeforeLb.focus === "function") {
      lastTriggerBeforeLb.focus();
    }
  }

  if (tourWidgetEl && tourSlides.length) {
    if (tourTabsEl) {
      tourTabsEl.innerHTML = tourSlides
        .map(
          (s, idx) =>
            `<button type="button" class="tour-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${
              idx === 0
            }" data-tour-idx="${idx}">${s.shortTab}</button>`
        )
        .join("");

      tourTabsEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".tour-tab-btn");
        if (btn && btn.dataset.tourIdx !== undefined) {
          renderTourSlide(Number(btn.dataset.tourIdx));
        }
      });
      bindTablistKeyboard(tourTabsEl, ".tour-tab-btn", (btn) => {
        if (btn.dataset.tourIdx !== undefined) renderTourSlide(Number(btn.dataset.tourIdx));
      });
    }

    if (tourDotsEl) {
      tourDotsEl.innerHTML = tourSlides
        .map(
          (s, idx) =>
            `<button type="button" class="tour-dot${idx === 0 ? " is-active" : ""}" data-tour-idx="${idx}" aria-label="Ir para o passo ${
              s.step
            }: ${s.shortTab}"></button>`
        )
        .join("");

      tourDotsEl.addEventListener("click", (e) => {
        const dot = e.target.closest(".tour-dot");
        if (dot && dot.dataset.tourIdx !== undefined) {
          renderTourSlide(Number(dot.dataset.tourIdx));
        }
      });
    }

    if (tourPrevBtn) {
      tourPrevBtn.addEventListener("click", () => {
        if (tourIdx > 0) renderTourSlide(tourIdx - 1);
      });
    }

    if (tourNextBtn) {
      tourNextBtn.addEventListener("click", () => {
        if (tourIdx < tourSlides.length - 1) renderTourSlide(tourIdx + 1);
      });
    }

    function toggleTourPinsVisibility() {
      showTourPins = !showTourPins;
      if (!showTourPins) {
        lockedTourPinNum = null;
        hoverTourPinNum = null;
      }
      renderTourHotspots(tourSlides[tourIdx]);
      syncTourPinHighlight();
    }

    if (tourPinsToggleBtn) {
      tourPinsToggleBtn.addEventListener("click", toggleTourPinsVisibility);
    }
    if (lbPinsToggleBtn) {
      lbPinsToggleBtn.addEventListener("click", toggleTourPinsVisibility);
    }

    if (tourZoomBtn) {
      tourZoomBtn.addEventListener("click", () => openTourLightbox(tourZoomBtn));
    }

    // Bind interactive hotspot clicks/hover inside carousel & lightbox layers
    function bindHotspotLayerEvents(layerEl) {
      if (!layerEl) return;
      layerEl.addEventListener("click", (e) => {
        const pinBtn = e.target.closest(".tour-hotspot-pin[data-pin-num]");
        if (!pinBtn) return;
        e.stopPropagation();
        toggleLockedTourPin(pinBtn.dataset.pinNum);
      });
      layerEl.addEventListener("mouseover", (e) => {
        const pinBtn = e.target.closest(".tour-hotspot-pin[data-pin-num]");
        if (pinBtn) {
          hoverTourPinNum = pinBtn.dataset.pinNum;
          syncTourPinHighlight();
        }
      });
      layerEl.addEventListener("mouseout", (e) => {
        const pinBtn = e.target.closest(".tour-hotspot-pin[data-pin-num]");
        if (pinBtn && hoverTourPinNum === pinBtn.dataset.pinNum) {
          hoverTourPinNum = null;
          syncTourPinHighlight();
        }
      });
    }
    bindHotspotLayerEvents(tourHotspotsLayerEl);
    bindHotspotLayerEvents(lbHotspotsLayerEl);

    // Bidirectional highlight from legend cards
    if (tourCaptionEl) {
      tourCaptionEl.addEventListener("click", (e) => {
        const card = e.target.closest(".tour-pin-item.is-interactive[data-pin-num]");
        if (!card) return;
        if (!showTourPins) {
          showTourPins = true;
          renderTourHotspots(tourSlides[tourIdx]);
        }
        toggleLockedTourPin(card.dataset.pinNum);
      });
      tourCaptionEl.addEventListener("mouseover", (e) => {
        const card = e.target.closest(".tour-pin-item.is-interactive[data-pin-num]");
        if (card && showTourPins) {
          hoverTourPinNum = card.dataset.pinNum;
          syncTourPinHighlight();
        }
      });
      tourCaptionEl.addEventListener("mouseout", (e) => {
        const card = e.target.closest(".tour-pin-item.is-interactive[data-pin-num]");
        if (card && !card.contains(e.relatedTarget) && hoverTourPinNum === card.dataset.pinNum) {
          hoverTourPinNum = null;
          syncTourPinHighlight();
        }
      });
      tourCaptionEl.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const card = e.target.closest(".tour-pin-item.is-interactive[data-pin-num]");
        if (!card) return;
        e.preventDefault();
        if (!showTourPins) {
          showTourPins = true;
          renderTourHotspots(tourSlides[tourIdx]);
        }
        toggleLockedTourPin(card.dataset.pinNum);
      });
    }

    // Bidirectional highlight from lightbox footer chips
    if (lbPinsEl) {
      lbPinsEl.addEventListener("click", (e) => {
        const chip = e.target.closest(".lightbox-pin-chip.is-interactive[data-pin-num]");
        if (!chip) return;
        if (!showTourPins) {
          showTourPins = true;
          renderTourHotspots(tourSlides[tourIdx]);
        }
        toggleLockedTourPin(chip.dataset.pinNum);
      });
    }

    if (tourImgTriggerEl) {
      tourImgTriggerEl.addEventListener("click", (e) => {
        if (e.target.closest(".tour-hotspot-pin")) return;
        openTourLightbox(tourImgTriggerEl);
      });

      tourImgTriggerEl.addEventListener("keydown", (e) => {
        if (e.target !== tourImgTriggerEl) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openTourLightbox(tourImgTriggerEl);
        }
      });

      // Touch swipe navigation on mobile
      let swipeStartX = 0;
      tourImgTriggerEl.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches && e.touches.length === 1) {
            swipeStartX = e.touches[0].clientX;
          }
        },
        { passive: true }
      );
      tourImgTriggerEl.addEventListener(
        "touchend",
        (e) => {
          if (!swipeStartX || !e.changedTouches || !e.changedTouches.length) return;
          const deltaX = e.changedTouches[0].clientX - swipeStartX;
          swipeStartX = 0;
          if (Math.abs(deltaX) > 48) {
            if (deltaX < 0 && tourIdx < tourSlides.length - 1) {
              renderTourSlide(tourIdx + 1);
            } else if (deltaX > 0 && tourIdx > 0) {
              renderTourSlide(tourIdx - 1);
            }
          }
        },
        { passive: true }
      );
    }

    // Keyboard navigation when focused inside carousel
    tourWidgetEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" && tourIdx < tourSlides.length - 1) {
        e.preventDefault();
        renderTourSlide(tourIdx + 1);
      } else if (e.key === "ArrowLeft" && tourIdx > 0) {
        e.preventDefault();
        renderTourSlide(tourIdx - 1);
      }
    });

    if (lbCloseBtn) lbCloseBtn.addEventListener("click", closeTourLightbox);
    if (lbPrevBtn) {
      lbPrevBtn.addEventListener("click", () => {
        if (tourIdx > 0) renderTourSlide(tourIdx - 1);
      });
    }
    if (lbNextBtn) {
      lbNextBtn.addEventListener("click", () => {
        if (tourIdx < tourSlides.length - 1) renderTourSlide(tourIdx + 1);
      });
    }
    if (lbModalEl) {
      lbModalEl.addEventListener("click", (e) => {
        if (e.target === lbModalEl) closeTourLightbox();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (!lbModalEl || lbModalEl.hidden) return;
      if (e.key === "Escape") {
        closeTourLightbox();
      } else if (e.key === "ArrowRight" && tourIdx < tourSlides.length - 1) {
        e.preventDefault();
        renderTourSlide(tourIdx + 1);
      } else if (e.key === "ArrowLeft" && tourIdx > 0) {
        e.preventDefault();
        renderTourSlide(tourIdx - 1);
      }
    });

    renderTourSlide(0);
  }

  /* ------------------------------------------------------------------------
     14. Section 06 — Widget 5: Interactive 3 Pillars Deep Explorer (with SVG Diagrams)
     ------------------------------------------------------------------------ */
  const pillarTabsEl = document.getElementById("pillar-tabs");
  const pillarPanelEl = document.getElementById("pillar-panel");

  function buildPillarSvg(pillarId) {
    if (pillarId === "versionamento") {
      return `
        <svg viewBox="0 0 680 212" role="img" aria-label="Esquema visual do versionamento Git e GitHub com linha principal, branch de rascunho, Pull Request e Merge">
          <text x="20" y="22" fill="var(--accent-blue)" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">LINHA PRINCIPAL (main / master — versão oficial no ar)</text>

          <!-- Main branch line -->
          <line x1="108" y1="68" x2="212" y2="68" stroke="var(--accent-blue)" stroke-width="3" stroke-linecap="round" />
          <line x1="248" y1="68" x2="555" y2="68" stroke="var(--accent-blue)" stroke-width="3" stroke-linecap="round" />

          <!-- Parallel feature branch path -->
          <path d="M 230 86 C 230 138, 255 144, 282 144" fill="none" stroke="var(--accent-amber)" stroke-width="2.6" stroke-linecap="round" />
          <line x1="402" y1="144" x2="424" y2="144" stroke="var(--accent-amber)" stroke-width="2.6" />
          <polygon points="420,139 428,144 420,149" fill="var(--accent-amber)" />
          <path d="M 544 144 C 570 144, 575 130, 575 90" fill="none" stroke="var(--accent-green)" stroke-width="2.6" stroke-linecap="round" />
          <polygon points="570,94 575,85 580,94" fill="var(--accent-green)" />

          <!-- v1 Commit -->
          <circle cx="90" cy="68" r="18" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="2.2" />
          <text x="90" y="72" text-anchor="middle" fill="var(--ink-primary)" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">v1</text>
          <text x="90" y="102" text-anchor="middle" fill="var(--ink-muted)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">Commit inicial</text>

          <!-- v2 Commit (Live) -->
          <circle cx="230" cy="68" r="18" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="2.4" />
          <text x="230" y="72" text-anchor="middle" fill="var(--accent-blue)" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">v2</text>
          <text x="230" y="42" text-anchor="middle" fill="var(--ink-secondary)" font-size="10.5" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">Site no ar ✓</text>

          <!-- v3 Merge -->
          <circle cx="575" cy="68" r="20" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="2.6" />
          <text x="575" y="72" text-anchor="middle" fill="var(--accent-green)" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">v3</text>
          <text x="575" y="40" text-anchor="middle" fill="var(--accent-green)" font-size="10.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Merge aprovado ✓</text>

          <!-- Branch label -->
          <text x="20" y="140" fill="var(--accent-amber)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">BRANCH (RASCUNHO)</text>
          <text x="20" y="156" fill="var(--ink-muted)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">cópia isolada para testar</text>

          <!-- Branch step 1: Commit -->
          <rect x="282" y="122" width="120" height="44" rx="9" fill="var(--bg-surface)" stroke="var(--accent-amber)" stroke-width="1.8" />
          <text x="342" y="141" text-anchor="middle" fill="var(--ink-primary)" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Commit de teste</text>
          <text x="342" y="156" text-anchor="middle" fill="var(--ink-muted)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">novo filtro criado</text>

          <!-- Branch step 2: PR -->
          <rect x="428" y="122" width="116" height="44" rx="9" fill="var(--accent-amber-soft)" stroke="var(--accent-amber)" stroke-width="1.8" />
          <text x="486" y="141" text-anchor="middle" fill="var(--ink-primary)" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Pull Request</text>
          <text x="486" y="156" text-anchor="middle" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">revisão lado a lado</text>

          <!-- Footer note -->
          <rect x="20" y="180" width="640" height="24" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="340" y="196" text-anchor="middle" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">
            Máquina do Tempo: cada commit fica guardado — se algo der errado na v3, você volta para a v2 em segundos.
          </text>
        </svg>
      `;
    }

    if (pillarId === "banco") {
      return `
        <svg viewBox="0 0 680 222" role="img" aria-label="Esquema visual de banco de dados relacional mostrando duas tabelas ligadas por ID e operações CRUD">
          <!-- App box -->
          <rect x="14" y="34" width="136" height="122" rx="11" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.8" />
          <text x="82" y="58" text-anchor="middle" fill="var(--accent-blue)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">SEU SISTEMA</text>
          <text x="82" y="80" text-anchor="middle" fill="var(--ink-primary)" font-size="13" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Tela Web / App</text>
          <text x="82" y="102" text-anchor="middle" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">Pede e envia dados</text>
          <text x="82" y="117" text-anchor="middle" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">sem guardar nada fixo</text>
          <rect x="28" y="128" width="108" height="18" rx="5" fill="var(--bg-surface)" stroke="var(--accent-blue-mid)" />
          <text x="82" y="140" text-anchor="middle" fill="var(--accent-blue)" font-size="9.2" font-weight="700" font-family="JetBrains Mono, monospace">via .env secreto</text>

          <!-- Arrows App <-> DB -->
          <line x1="154" y1="78" x2="212" y2="78" stroke="var(--accent-blue)" stroke-width="2.2" />
          <polygon points="208,73 218,78 208,83" fill="var(--accent-blue)" />
          <text x="184" y="69" text-anchor="middle" fill="var(--accent-blue)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">SQL (CRUD)</text>

          <line x1="218" y1="112" x2="160" y2="112" stroke="var(--accent-green)" stroke-width="2.2" />
          <polygon points="164,107 154,112 164,117" fill="var(--accent-green)" />
          <text x="184" y="128" text-anchor="middle" fill="var(--accent-green)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">Registros</text>

          <!-- Table 1: itens -->
          <rect x="222" y="18" width="238" height="148" rx="10" fill="var(--bg-surface)" stroke="var(--accent-green)" stroke-width="1.8" />
          <rect x="222" y="18" width="238" height="28" rx="10" fill="var(--accent-green-soft)" />
          <text x="234" y="36" fill="var(--accent-green)" font-size="10.2" font-weight="700" font-family="JetBrains Mono, monospace">TABELA: itens (Neon / Postgres)</text>
          <!-- Columns -->
          <line x1="222" y1="68" x2="460" y2="68" stroke="var(--border-subtle)" />
          <text x="234" y="61" fill="var(--ink-muted)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">ID</text>
          <text x="262" y="61" fill="var(--ink-muted)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">título</text>
          <text x="364" y="61" fill="var(--ink-muted)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">nota</text>
          <text x="412" y="61" fill="var(--accent-amber)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">cat_id</text>

          <!-- Row 1 (highlighted relation) -->
          <rect x="228" y="74" width="226" height="24" rx="5" fill="var(--accent-amber-soft)" />
          <text x="234" y="90" fill="var(--ink-primary)" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">1</text>
          <text x="262" y="90" fill="var(--ink-primary)" font-size="11" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">Interestelar</text>
          <text x="364" y="90" fill="var(--accent-amber)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">★★★★★</text>
          <text x="426" y="90" fill="var(--accent-amber)" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">2</text>

          <!-- Row 2 -->
          <text x="234" y="118" fill="var(--ink-secondary)" font-size="11" font-family="JetBrains Mono, monospace">2</text>
          <text x="262" y="118" fill="var(--ink-secondary)" font-size="11" font-family="Plus Jakarta Sans, sans-serif">Correr 5 km</text>
          <text x="364" y="118" fill="var(--accent-green)" font-size="10.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Feito ✓</text>
          <text x="426" y="118" fill="var(--ink-muted)" font-size="11" font-family="JetBrains Mono, monospace">3</text>

          <!-- Row 3 -->
          <text x="234" y="144" fill="var(--ink-secondary)" font-size="11" font-family="JetBrains Mono, monospace">3</text>
          <text x="262" y="144" fill="var(--ink-secondary)" font-size="11" font-family="Plus Jakarta Sans, sans-serif">Design do Dia</text>
          <text x="364" y="144" fill="var(--accent-amber)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">★★★★★</text>
          <text x="426" y="144" fill="var(--ink-muted)" font-size="11" font-family="JetBrains Mono, monospace">1</text>

          <!-- Relation Connector (generous gutter 460..526) -->
          <path d="M 460 86 C 492 86, 492 116, 520 116" fill="none" stroke="var(--accent-amber)" stroke-width="2.2" stroke-dasharray="4 3" />
          <polygon points="516,111 524,116 516,121" fill="var(--accent-amber)" />
          <text x="493" y="75" text-anchor="middle" fill="var(--accent-amber)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">liga ID</text>

          <!-- Table 2: categorias -->
          <rect x="526" y="34" width="140" height="122" rx="10" fill="var(--bg-surface)" stroke="var(--accent-amber)" stroke-width="1.8" />
          <rect x="526" y="34" width="140" height="26" rx="10" fill="var(--accent-amber-soft)" />
          <text x="536" y="51" fill="var(--accent-amber)" font-size="9.8" font-weight="700" font-family="JetBrains Mono, monospace">TABELA: categorias</text>
          <text x="538" y="74" fill="var(--ink-muted)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">ID</text>
          <text x="572" y="74" fill="var(--ink-muted)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">nome</text>
          <line x1="526" y1="80" x2="666" y2="80" stroke="var(--border-subtle)" />
          <text x="538" y="98" fill="var(--ink-secondary)" font-size="11" font-family="JetBrains Mono, monospace">1</text>
          <text x="572" y="98" fill="var(--ink-secondary)" font-size="11" font-family="Plus Jakarta Sans, sans-serif">Livro</text>
          <rect x="532" y="105" width="128" height="22" rx="5" fill="var(--accent-amber-soft)" />
          <text x="538" y="120" fill="var(--accent-amber)" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">2</text>
          <text x="572" y="120" fill="var(--ink-primary)" font-size="11" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Filme</text>
          <text x="538" y="144" fill="var(--ink-secondary)" font-size="11" font-family="JetBrains Mono, monospace">3</text>
          <text x="572" y="144" fill="var(--ink-secondary)" font-size="11" font-family="Plus Jakarta Sans, sans-serif">Meta</text>

          <!-- Bottom CRUD bar -->
          <rect x="14" y="182" width="152" height="28" rx="7" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="90" y="200" text-anchor="middle" fill="var(--ink-primary)" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">C · Criar (INSERT)</text>

          <rect x="178" y="182" width="152" height="28" rx="7" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="254" y="200" text-anchor="middle" fill="var(--ink-primary)" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">R · Ler (SELECT)</text>

          <rect x="342" y="182" width="156" height="28" rx="7" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="420" y="200" text-anchor="middle" fill="var(--ink-primary)" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">U · Editar (UPDATE)</text>

          <rect x="510" y="182" width="156" height="28" rx="7" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="588" y="200" text-anchor="middle" fill="var(--ink-primary)" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">D · Apagar (DELETE)</text>
        </svg>
      `;
    }

    return `
      <svg viewBox="0 0 680 226" role="img" aria-label="Esquema visual do servidor e hospedagem mostrando Deploy automático do GitHub, DNS com HTTPS, CDN e diferença entre site estático e dinâmico">
        <!-- Top Auto Deploy Banner -->
        <rect x="176" y="10" width="368" height="28" rx="14" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="1.4" />
        <text x="360" y="28" text-anchor="middle" fill="var(--accent-green)" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">GitHub (Merge) ➔ Build &amp; Deploy Automático</text>
        <line x1="360" y1="38" x2="360" y2="58" stroke="var(--accent-green)" stroke-width="2" />
        <polygon points="355,54 360,62 365,54" fill="var(--accent-green)" />

        <!-- Visitor -->
        <rect x="14" y="80" width="114" height="92" rx="11" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1.6" />
        <text x="71" y="102" text-anchor="middle" fill="var(--ink-muted)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">VISITANTE</text>
        <text x="71" y="122" text-anchor="middle" fill="var(--ink-primary)" font-size="12.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Celular / PC</text>
        <text x="71" y="140" text-anchor="middle" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">abre a URL:</text>
        <text x="71" y="156" text-anchor="middle" fill="var(--accent-blue)" font-size="9.8" font-weight="700" font-family="JetBrains Mono, monospace">seusite.com</text>

        <!-- Arrow Visitor -> DNS -->
        <line x1="128" y1="126" x2="146" y2="126" stroke="var(--accent-amber)" stroke-width="2" />
        <polygon points="143,121 151,126 143,131" fill="var(--accent-amber)" />

        <!-- DNS + HTTPS -->
        <rect x="152" y="94" width="96" height="64" rx="9" fill="var(--accent-amber-soft)" stroke="var(--accent-amber)" stroke-width="1.6" />
        <text x="200" y="114" text-anchor="middle" fill="var(--accent-amber)" font-size="9.8" font-weight="700" font-family="JetBrains Mono, monospace">DNS + HTTPS</text>
        <text x="200" y="132" text-anchor="middle" fill="var(--ink-primary)" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">🔒 Cadeado</text>
        <text x="200" y="148" text-anchor="middle" fill="var(--ink-secondary)" font-size="9.5" font-family="Plus Jakarta Sans, sans-serif">acha o servidor</text>

        <!-- Arrow DNS -> Server -->
        <line x1="248" y1="126" x2="266" y2="126" stroke="var(--accent-blue)" stroke-width="2" />
        <polygon points="263,121 271,126 263,131" fill="var(--accent-blue)" />

        <!-- Server / CDN Center -->
        <rect x="272" y="64" width="176" height="122" rx="12" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="2" />
        <text x="360" y="86" text-anchor="middle" fill="var(--accent-blue)" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">SERVIDOR 24H + CDN</text>
        <text x="360" y="108" text-anchor="middle" fill="var(--ink-primary)" font-size="13.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Vercel / Pages / CF</text>
        <text x="360" y="128" text-anchor="middle" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">Entrega rápida global</text>
        <text x="360" y="143" text-anchor="middle" fill="var(--ink-secondary)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">e registra Logs de erro</text>
        <rect x="292" y="155" width="136" height="20" rx="6" fill="var(--bg-surface)" stroke="var(--accent-blue-mid)" />
        <text x="360" y="168" text-anchor="middle" fill="var(--ink-primary)" font-size="9.4" font-weight="700" font-family="JetBrains Mono, monospace">Cofre .env (senhas)</text>

        <!-- Branch arrows to Static vs Dynamic -->
        <path d="M 448 108 L 478 90" fill="none" stroke="var(--accent-green)" stroke-width="2" />
        <polygon points="473,87 482,88 477,95" fill="var(--accent-green)" />
        <path d="M 448 144 L 478 162" fill="none" stroke="var(--accent-blue)" stroke-width="2" />
        <polygon points="477,157 482,164 473,165" fill="var(--accent-blue)" />

        <!-- Static path -->
        <rect x="484" y="58" width="182" height="60" rx="10" fill="var(--bg-surface)" stroke="var(--accent-green)" stroke-width="1.6" />
        <text x="496" y="76" fill="var(--accent-green)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">ESTÁTICO · GH PAGES</text>
        <text x="496" y="94" fill="var(--ink-primary)" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Páginas prontas via CDN</text>
        <text x="496" y="109" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">Guias, blogs e portfólios</text>

        <!-- Dynamic path -->
        <rect x="484" y="130" width="182" height="64" rx="10" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.6" />
        <text x="496" y="148" fill="var(--accent-blue)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">DINÂMICO / API · VERCEL</text>
        <text x="496" y="166" fill="var(--ink-primary)" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Lê .env + Banco Neon</text>
        <text x="496" y="182" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">Apps com cadastro e dados</text>

        <!-- Footer note -->
        <text x="340" y="216" text-anchor="middle" fill="var(--ink-muted)" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">
          Segurança no deploy: se o Build novo falhar, a versão antiga continua no ar sem ninguém perceber.
        </text>
      </svg>
    `;
  }

  function renderPillar(pillarId) {
    if (!pillarPanelEl || !DATA.pillars) return;
    const pillar = DATA.pillars.find((p) => p.id === pillarId) || DATA.pillars[0];
    if (!pillar) return;

    if (pillarTabsEl) {
      Array.from(pillarTabsEl.querySelectorAll(".pill-tab")).forEach((btn) => {
        const active = btn.dataset.pillar === pillar.id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }

    pillarPanelEl.innerHTML = `
      <div class="pillar-head">
        <h4 class="pillar-title">${pillar.title}</h4>
        <span class="pillar-analogy-tag">${pillar.analogy}</span>
      </div>
      <p class="pillar-how">${pillar.howItWorks}</p>
      <p class="svg-scroll-hint" aria-hidden="true">← Deslize o diagrama para o lado para ver tudo →</p>
      <div class="pillar-svg-box">${buildPillarSvg(pillar.id)}</div>
      <p class="pillar-sublabel">Conceitos básicos que você vai ouvir</p>
      <div class="pillar-concepts-grid">
        ${pillar.concepts
          .map(
            (c) => `
              <div class="pillar-concept-card">
                <div class="pillar-concept-top">
                  <span class="pillar-concept-term">${c.term}</span>
                  <span class="pillar-concept-tag">${c.tag}</span>
                </div>
                <p class="pillar-concept-desc">${c.desc}</p>
              </div>
            `
          )
          .join("")}
      </div>
      <div class="pillar-bottom-notes">
        <div class="pillar-note-box">
          <strong>Na hora de escolher:</strong> ${pillar.choiceNote}
        </div>
        <div class="pillar-note-box is-prompt">
          <strong>O que pedir no Antigravity:</strong> <em>"${pillar.promptTip}"</em>
        </div>
      </div>
    `;
  }

  if (pillarTabsEl && pillarPanelEl && DATA.pillars) {
    pillarTabsEl.innerHTML = DATA.pillars
      .map(
        (p, idx) =>
          `<button type="button" class="pill-tab${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${
            idx === 0
          }" data-pillar="${p.id}">${p.tab}</button>`
      )
      .join("");

    pillarTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-tab");
      if (btn && btn.dataset.pillar) {
        renderPillar(btn.dataset.pillar);
      }
    });
    bindTablistKeyboard(pillarTabsEl, ".pill-tab", (btn) => {
      if (btn.dataset.pillar) renderPillar(btn.dataset.pillar);
    });

    renderPillar(DATA.pillars[0].id);
  }

  /* ------------------------------------------------------------------------
     15. Section 06 — Widget 7: Software Engineering Architecture Map
     ------------------------------------------------------------------------ */
  const archPillsEl = document.getElementById("arch-pills");
  const archSvgWrapEl = document.getElementById("arch-svg-box");
  const archScenariosEl = document.getElementById("arch-scenarios-bar");
  const archStoryEl = document.getElementById("arch-scenario-story");
  const archInspectorEl = document.getElementById("arch-inspector");

  let activeArchPart = "core";
  let activeArchScenario = null;

  function clearArchScenarioState() {
    activeArchScenario = null;
    if (archStoryEl) archStoryEl.hidden = true;
    if (archScenariosEl) {
      Array.from(archScenariosEl.querySelectorAll(".arch-scenario-btn")).forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
    }
  }

  function renderArchSvg() {
    if (!archSvgWrapEl) return;
    const scenario = activeArchScenario
      ? (DATA.archScenarios || []).find((s) => s.id === activeArchScenario)
      : null;
    const highlightSet = scenario ? new Set(scenario.nodes) : new Set([activeArchPart]);

    const isLit = (key) => highlightSet.has(key);
    const nodeOpacity = (key) => {
      if (!scenario) return 1;
      return isLit(key) ? 1 : 0.34;
    };
    const strokeW = (key) => (isLit(key) ? 2.5 : 1.4);
    const strokeC = (key, baseColor) => (isLit(key) ? baseColor : "var(--border-strong)");
    const fillC = (key, softColor) => (isLit(key) ? softColor : "var(--bg-surface)");

    const lineColor = (a, b, accent) =>
      scenario ? (isLit(a) && isLit(b) ? accent : "var(--border-subtle)") : "var(--border-strong)";
    const lineW = (a, b) => (scenario && isLit(a) && isLit(b) ? 2.6 : 1.5);

    const cloudActive = activeArchPart === "cloud" && !scenario;

    archSvgWrapEl.innerHTML = `
      <svg viewBox="0 0 680 396" role="img" aria-label="Mapa interativo dos componentes de engenharia de software dentro da Nuvem: Autenticação, Cache, Servidor, Banco de Dados, Storage, Filas e Pub/Sub, Workers, Cron e Webhooks, APIs Externas e Observabilidade">
        <!-- Outer Cloud Wrapper -->
        <g class="arch-node" data-arch="cloud" tabindex="0" role="button" aria-label="Inspecionar Nuvem e Serviços de Nuvem">
          <rect x="8" y="8" width="664" height="380" rx="16"
            fill="${cloudActive ? "var(--accent-blue-soft)" : "var(--bg-page)"}"
            stroke="${cloudActive ? "var(--accent-blue)" : "var(--border-strong)"}"
            stroke-width="${cloudActive ? 2.2 : 1.5}"
            stroke-dasharray="7 5" />
          <rect x="20" y="16" width="640" height="28" rx="8"
            fill="${cloudActive ? "var(--accent-blue)" : "var(--bg-surface)"}"
            stroke="${cloudActive ? "var(--accent-blue)" : "var(--border-subtle)"}" />
          <text x="340" y="34" text-anchor="middle"
            fill="${cloudActive ? "var(--ink-inverse)" : "var(--ink-primary)"}"
            font-size="10.2" font-weight="700" font-family="JetBrains Mono, monospace">
            NUVEM &amp; SERVIÇOS DE NUVEM (Google Cloud · Vercel · Cloudflare · AWS · Azure) — clique aqui
          </text>
        </g>

        <!-- Clean Orthogonal Connectors (zero overlaps) -->
        <!-- auth -> backend -->
        <path d="M 182 98 L 202 98 L 202 168 L 222 168" fill="none"
          stroke="${lineColor("auth", "core", "var(--accent-blue)")}" stroke-width="${lineW("auth", "core")}" />
        <!-- cron -> backend -->
        <line x1="182" y1="190" x2="222" y2="190"
          stroke="${lineColor("cron", "core", "var(--accent-amber)")}" stroke-width="${lineW("cron", "core")}" />
        <!-- apis <-> backend -->
        <path d="M 182 282 L 202 282 L 202 208 L 222 208" fill="none"
          stroke="${lineColor("apis", "core", "var(--accent-blue)")}" stroke-width="${lineW("apis", "core")}" />
        <!-- cache <-> backend -->
        <line x1="338" y1="126" x2="338" y2="150"
          stroke="${lineColor("cache", "core", "var(--accent-amber)")}" stroke-width="${lineW("cache", "core")}" />
        <!-- backend <-> db -->
        <line x1="277" y1="226" x2="277" y2="248"
          stroke="${lineColor("core", "core", "var(--accent-green)")}" stroke-width="${lineW("core", "core")}" />
        <!-- backend <-> storage -->
        <line x1="399" y1="226" x2="399" y2="248"
          stroke="${lineColor("core", "storage", "var(--accent-green)")}" stroke-width="${lineW("core", "storage")}" />
        <!-- backend -> queues (async dashed) -->
        <path d="M 454 172 L 474 172 L 474 134 L 494 134" fill="none" stroke-dasharray="5 3"
          stroke="${lineColor("core", "queues", "var(--accent-amber)")}" stroke-width="${lineW("core", "queues")}" />
        <!-- queues -> workers -->
        <line x1="574" y1="180" x2="574" y2="212"
          stroke="${lineColor("queues", "queues", "var(--accent-amber)")}" stroke-width="${lineW("queues", "queues")}" />
        <!-- workers -> backend/db return (async dashed) -->
        <path d="M 494 250 L 474 250 L 474 206 L 454 206" fill="none" stroke-dasharray="5 3"
          stroke="${lineColor("queues", "core", "var(--accent-green)")}" stroke-width="${lineW("queues", "core")}" />

        <!-- LEFT COLUMN: Entry & Triggers -->
        <!-- Auth -->
        <g class="arch-node" data-arch="auth" opacity="${nodeOpacity("auth")}" tabindex="0" role="button" aria-label="Inspecionar Autenticação">
          <rect x="24" y="62" width="158" height="72" rx="10"
            fill="${fillC("auth", "var(--accent-blue-soft)")}"
            stroke="${strokeC("auth", "var(--accent-blue)")}"
            stroke-width="${strokeW("auth")}" />
          <text x="36" y="82" fill="var(--accent-blue)" font-size="9.2" font-weight="700" font-family="JetBrains Mono, monospace">PORTARIA</text>
          <text x="36" y="101" fill="var(--ink-primary)" font-size="12.2" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Autenticação (Auth)</text>
          <text x="36" y="119" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">Login Google &amp; papéis</text>
        </g>

        <!-- Cron & Webhooks -->
        <g class="arch-node" data-arch="cron" opacity="${nodeOpacity("cron")}" tabindex="0" role="button" aria-label="Inspecionar Cron e Webhooks">
          <rect x="24" y="154" width="158" height="72" rx="10"
            fill="${fillC("cron", "var(--accent-amber-soft)")}"
            stroke="${strokeC("cron", "var(--accent-amber)")}"
            stroke-width="${strokeW("cron")}" />
          <text x="36" y="174" fill="var(--accent-amber)" font-size="9" font-weight="700" font-family="JetBrains Mono, monospace">DESPERTADOR / CAMPAINHA</text>
          <text x="36" y="193" fill="var(--ink-primary)" font-size="12.2" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Cron &amp; Webhooks</text>
          <text x="36" y="211" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">Horários fixos &amp; eventos</text>
        </g>

        <!-- External APIs -->
        <g class="arch-node" data-arch="apis" opacity="${nodeOpacity("apis")}" tabindex="0" role="button" aria-label="Inspecionar APIs Externas">
          <rect x="24" y="246" width="158" height="72" rx="10"
            fill="${fillC("apis", "var(--accent-blue-soft)")}"
            stroke="${strokeC("apis", "var(--accent-blue)")}"
            stroke-width="${strokeW("apis")}" />
          <text x="36" y="266" fill="var(--accent-blue)" font-size="9.2" font-weight="700" font-family="JetBrains Mono, monospace">TERCEIRIZADOS</text>
          <text x="36" y="285" fill="var(--ink-primary)" font-size="12.2" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">APIs Externas</text>
          <text x="36" y="303" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">Stripe, E-mail, Gemini</text>
        </g>

        <!-- CENTER COLUMN: Cache + Core Hub + DB/Storage -->
        <!-- Cache -->
        <g class="arch-node" data-arch="cache" opacity="${nodeOpacity("cache")}" tabindex="0" role="button" aria-label="Inspecionar Cache">
          <rect x="222" y="62" width="232" height="64" rx="10"
            fill="${fillC("cache", "var(--accent-amber-soft)")}"
            stroke="${strokeC("cache", "var(--accent-amber)")}"
            stroke-width="${strokeW("cache")}" />
          <text x="338" y="81" text-anchor="middle" fill="var(--accent-amber)" font-size="9.2" font-weight="700" font-family="JetBrains Mono, monospace">MEMÓRIA ULTRARRÁPIDA</text>
          <text x="338" y="99" text-anchor="middle" fill="var(--ink-primary)" font-size="12.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Cache (Redis / CDN)</text>
          <text x="338" y="115" text-anchor="middle" fill="var(--ink-secondary)" font-size="9.8" font-family="Plus Jakarta Sans, sans-serif">Post-it em milissegundos antes do banco</text>
        </g>

        <!-- Core Backend Hub -->
        <g class="arch-node" data-arch="core" opacity="${nodeOpacity("core")}" tabindex="0" role="button" aria-label="Inspecionar Servidor e Banco">
          <rect x="222" y="150" width="232" height="76" rx="12"
            fill="${fillC("core", "var(--accent-blue-soft)")}"
            stroke="${strokeC("core", "var(--accent-blue)")}"
            stroke-width="${strokeW("core")}" />
          <text x="338" y="170" text-anchor="middle" fill="var(--accent-blue)" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">CORAÇÃO (PILARES 2 &amp; 3)</text>
          <text x="338" y="190" text-anchor="middle" fill="var(--ink-primary)" font-size="13.2" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Servidor / Backend (API)</text>
          <text x="338" y="209" text-anchor="middle" fill="var(--ink-secondary)" font-size="10" font-family="Plus Jakarta Sans, sans-serif">Recebe pedidos, lê .env e coordena tudo</text>
        </g>

        <!-- Database -->
        <g class="arch-node" data-arch="core" opacity="${nodeOpacity("core")}" tabindex="0" role="button" aria-label="Inspecionar Banco de Dados">
          <rect x="222" y="248" width="110" height="70" rx="10"
            fill="${fillC("core", "var(--accent-green-soft)")}"
            stroke="${strokeC("core", "var(--accent-green)")}"
            stroke-width="${strokeW("core")}" />
          <text x="277" y="268" text-anchor="middle" fill="var(--accent-green)" font-size="9" font-weight="700" font-family="JetBrains Mono, monospace">DADOS SQL</text>
          <text x="277" y="287" text-anchor="middle" fill="var(--ink-primary)" font-size="11.8" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Banco</text>
          <text x="277" y="304" text-anchor="middle" fill="var(--ink-secondary)" font-size="9.5" font-family="Plus Jakarta Sans, sans-serif">Neon / Postgres</text>
        </g>

        <!-- Object Storage -->
        <g class="arch-node" data-arch="storage" opacity="${nodeOpacity("storage")}" tabindex="0" role="button" aria-label="Inspecionar Storage de Arquivos">
          <rect x="344" y="248" width="110" height="70" rx="10"
            fill="${fillC("storage", "var(--accent-green-soft)")}"
            stroke="${strokeC("storage", "var(--accent-green)")}"
            stroke-width="${strokeW("storage")}" />
          <text x="399" y="268" text-anchor="middle" fill="var(--accent-green)" font-size="9" font-weight="700" font-family="JetBrains Mono, monospace">ARQUIVOS</text>
          <text x="399" y="287" text-anchor="middle" fill="var(--ink-primary)" font-size="11.8" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Storage</text>
          <text x="399" y="304" text-anchor="middle" fill="var(--ink-secondary)" font-size="9.4" font-family="Plus Jakarta Sans, sans-serif">Fotos/PDF (R2/S3)</text>
        </g>

        <!-- RIGHT COLUMN: Async Queues / PubSub + Workers -->
        <g class="arch-node" data-arch="queues" opacity="${nodeOpacity("queues")}" tabindex="0" role="button" aria-label="Inspecionar Filas e Pub/Sub">
          <rect x="494" y="88" width="162" height="92" rx="10"
            fill="${fillC("queues", "var(--accent-amber-soft)")}"
            stroke="${strokeC("queues", "var(--accent-amber)")}"
            stroke-width="${strokeW("queues")}" />
          <text x="506" y="108" fill="var(--accent-amber)" font-size="9" font-weight="700" font-family="JetBrains Mono, monospace">SEM TRAVAR A TELA</text>
          <text x="506" y="128" fill="var(--ink-primary)" font-size="12.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Filas &amp; Pub/Sub</text>
          <text x="506" y="146" fill="var(--ink-secondary)" font-size="9.8" font-family="Plus Jakarta Sans, sans-serif">Enfileira tarefas lentas</text>
          <text x="506" y="161" fill="var(--ink-secondary)" font-size="9.8" font-family="Plus Jakarta Sans, sans-serif">e avisa vários assinantes</text>
        </g>

        <g class="arch-node" data-arch="queues" opacity="${nodeOpacity("queues")}" tabindex="0" role="button" aria-label="Inspecionar Workers de Bastidores">
          <rect x="494" y="212" width="162" height="76" rx="10"
            fill="${fillC("queues", "var(--accent-amber-soft)")}"
            stroke="${strokeC("queues", "var(--accent-amber)")}"
            stroke-width="${strokeW("queues")}" />
          <text x="506" y="232" fill="var(--accent-amber)" font-size="9" font-weight="700" font-family="JetBrains Mono, monospace">BASTIDORES</text>
          <text x="506" y="251" fill="var(--ink-primary)" font-size="12.2" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Workers (Robôs)</text>
          <text x="506" y="269" fill="var(--ink-secondary)" font-size="9.8" font-family="Plus Jakarta Sans, sans-serif">Gera PDF, e-mail e IA</text>
        </g>

        <!-- BOTTOM FULL-WIDTH BAR: Observability -->
        <g class="arch-node" data-arch="observability" opacity="${nodeOpacity("observability")}" tabindex="0" role="button" aria-label="Inspecionar Observabilidade">
          <rect x="24" y="336" width="632" height="38" rx="9"
            fill="${fillC("observability", "var(--accent-green-soft)")}"
            stroke="${strokeC("observability", "var(--accent-green)")}"
            stroke-width="${strokeW("observability")}" />
          <text x="340" y="359" text-anchor="middle" fill="var(--ink-primary)" font-size="10.8" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">
            OBSERVABILIDADE (Logs, Métricas &amp; Alertas · Sentry / Cloud Logging) — vigia tudo 24h e avisa se algo quebrar
          </text>
        </g>
      </svg>
    `;
  }

  function renderArchInspector(partKey, restoreFocus) {
    if (!archInspectorEl || !DATA.archParts) return;
    const part = DATA.archParts.find((p) => p.id === partKey) || DATA.archParts[0];
    if (!part) return;
    activeArchPart = part.id;

    if (archPillsEl) {
      Array.from(archPillsEl.querySelectorAll(".arch-pill-btn")).forEach((btn) => {
        const active = !activeArchScenario && btn.dataset.arch === part.id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    archInspectorEl.innerHTML = `
      <div class="arch-inspector-head">
        <h4 class="arch-inspector-title">${part.name}</h4>
        <span class="arch-inspector-analogy">${part.analogy}</span>
      </div>
      <p class="arch-inspector-desc">${part.desc}</p>
      <div class="arch-inspector-meta">
        <div class="arch-meta-card">
          <span class="arch-meta-label">Quando você precisa disso?</span>
          ${part.whenNeeded}
        </div>
        <div class="arch-meta-card">
          <span class="arch-meta-label">Exemplos (com plano grátis)</span>
          ${part.examples}
        </div>
      </div>
      <div class="arch-agent-help">
        <div class="arch-agent-help-top">
          <span class="arch-agent-badge">Como o agente ajuda</span>
          <strong>${part.agentMode}</strong>
        </div>
        <span>${part.agentTip}</span>
      </div>
    `;
    renderArchSvg();
    if (restoreFocus && archSvgWrapEl) {
      const target = archSvgWrapEl.querySelector(`.arch-node[data-arch="${part.id}"]`);
      if (target) target.focus();
    }
  }

  function selectArchScenario(scenarioId) {
    if (!DATA.archScenarios) return;
    activeArchScenario = activeArchScenario === scenarioId ? null : scenarioId;

    if (archScenariosEl) {
      Array.from(archScenariosEl.querySelectorAll(".arch-scenario-btn")).forEach((btn) => {
        const active = btn.dataset.scenario === activeArchScenario;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    if (archStoryEl) {
      const sc = DATA.archScenarios.find((s) => s.id === activeArchScenario);
      if (sc) {
        archStoryEl.innerHTML = `<strong>${sc.title}:</strong> ${sc.story}`;
        archStoryEl.hidden = false;
      } else {
        archStoryEl.hidden = true;
      }
    }

    if (archPillsEl) {
      Array.from(archPillsEl.querySelectorAll(".arch-pill-btn")).forEach((btn) => {
        const active = !activeArchScenario && btn.dataset.arch === activeArchPart;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    renderArchSvg();
  }

  if (archSvgWrapEl && DATA.archParts) {
    if (archPillsEl) {
      archPillsEl.innerHTML = DATA.archParts
        .map(
          (p) =>
            `<button type="button" class="arch-pill-btn" data-arch="${p.id}" aria-pressed="false">${p.shortLabel}</button>`
        )
        .join("");

      archPillsEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".arch-pill-btn");
        if (btn && btn.dataset.arch) {
          clearArchScenarioState();
          renderArchInspector(btn.dataset.arch);
        }
      });
    }

    if (archScenariosEl && DATA.archScenarios) {
      archScenariosEl.innerHTML =
        `<span class="arch-scenarios-label">Ver trabalhando juntos:</span>` +
        DATA.archScenarios
          .map(
            (s) =>
              `<button type="button" class="arch-scenario-btn" data-scenario="${s.id}" aria-pressed="false">${s.label}</button>`
          )
          .join("");

      archScenariosEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".arch-scenario-btn");
        if (btn && btn.dataset.scenario) {
          selectArchScenario(btn.dataset.scenario);
        }
      });
    }

    archSvgWrapEl.addEventListener("click", (e) => {
      const node = e.target.closest(".arch-node");
      if (node && node.dataset.arch) {
        clearArchScenarioState();
        renderArchInspector(node.dataset.arch);
      }
    });

    archSvgWrapEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const node = e.target.closest(".arch-node");
        if (node && node.dataset.arch) {
          e.preventDefault();
          clearArchScenarioState();
          renderArchInspector(node.dataset.arch, true);
        }
      }
    });

    renderArchInspector(activeArchPart);
  }

  /* ------------------------------------------------------------------------
     16. Section 08 — Filterable Short Courses & Consolidated Playlists Shelf
     ------------------------------------------------------------------------ */
  const studyTabsEl = document.getElementById("study-shelf-tabs");
  const studyGridEl = document.getElementById("study-shelf-grid");
  let activeStudyFilter = "all";

  function renderStudyShelf(filterKey) {
    if (!studyGridEl || !DATA.studyResources) return;
    activeStudyFilter = filterKey;

    if (studyTabsEl) {
      Array.from(studyTabsEl.querySelectorAll(".filter-mini-btn")).forEach((btn) => {
        const active = btn.dataset.studyFilter === filterKey;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    const items = DATA.studyResources.filter((item) => {
      if (filterKey === "all") return true;
      if (filterKey === "pt") return item.isPt;
      return item.type === filterKey;
    });

    studyGridEl.innerHTML = items
      .map(
        (item) => `
          <a class="resource-card" href="${item.url}" target="_blank" rel="noopener noreferrer">
            <div class="resource-top">
              <span class="resource-kind${item.isVideo ? " is-video" : ""}">${item.kind}</span>
              <span class="duration-tag">${item.duration}</span>
            </div>
            <span class="resource-name">${item.title}</span>
            <span class="resource-note">${item.note}</span>
            <div class="study-card-foot">
              <span class="lang-tag">${item.badge}</span>
              <span style="font-size:11.5px; font-weight:600; color:var(--accent-blue);">Abrir ↗</span>
            </div>
          </a>
        `
      )
      .join("");
  }

  if (studyTabsEl && studyGridEl) {
    studyTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-mini-btn");
      if (btn && btn.dataset.studyFilter) {
        renderStudyShelf(btn.dataset.studyFilter);
      }
    });
    renderStudyShelf(activeStudyFilter);
  }

  /* ------------------------------------------------------------------------
     17. Section 05 — Interactive 3 Layers of Agent Memory Practical Guide
     ------------------------------------------------------------------------ */
  const instrCardsEl = document.getElementById("instr-layer-cards");
  const instrPanelEl = document.getElementById("instr-layer-panel");
  const instrPrevBtn = document.getElementById("instr-prev-btn");
  const instrNextBtn = document.getElementById("instr-next-btn");
  const instrCounterEl = document.getElementById("instr-counter");
  let activeInstrIndex = 0;

  function renderInstrLayer(idx, shouldFocusTab) {
    if (!instrCardsEl || !instrPanelEl || !Array.isArray(DATA.instructionLayers)) return;
    const layers = DATA.instructionLayers;
    const clamped = Math.max(0, Math.min(layers.length - 1, idx));
    activeInstrIndex = clamped;
    const layer = layers[clamped];

    const buttons = Array.from(instrCardsEl.querySelectorAll(".instr-layer-card"));
    buttons.forEach((btn, i) => {
      const active = i === clamped;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
      btn.setAttribute("tabindex", active ? "0" : "-1");
      const cta = btn.querySelector(".instr-layer-cta");
      if (cta) {
        cta.textContent = active ? "Mostrando passo a passo ✓" : "Ver como configurar →";
      }
      if (active && shouldFocusTab) {
        btn.focus();
      }
    });

    instrPanelEl.setAttribute("aria-labelledby", `instr-tab-${layer.id}`);
    instrPanelEl.innerHTML = `
      <div class="instr-panel-head">
        <h5 class="instr-panel-title">${layer.panelTitle}</h5>
        <span class="pillar-analogy-tag">${layer.analogy}</span>
      </div>
      <p class="instr-panel-lead">${layer.lead}</p>

      <div class="instr-dodont-grid">
        <div class="instr-dodont-card is-do">
          <span class="instr-dodont-label">✓ O que colocar aqui</span>
          <ul>
            ${layer.putHere.map((item) => `<li>${item}</li>`).join("")}
          </ul>
        </div>
        <div class="instr-dodont-card is-dont">
          <span class="instr-dodont-label">✕ O que evitar aqui</span>
          <ul>
            ${layer.avoidHere.map((item) => `<li>${item}</li>`).join("")}
          </ul>
        </div>
      </div>

      <p class="instr-sublabel">Passo a passo para configurar hoje</p>
      <ol class="instr-steps-list">
        ${layer.steps
          .map(
            (step, sIdx) => `
          <li class="instr-step-item">
            <span class="instr-step-num" aria-hidden="true">${sIdx + 1}</span>
            <div class="instr-step-content">
              <strong class="instr-step-title">${step.title}</strong>
              <span>${step.body}</span>
            </div>
          </li>
        `
          )
          .join("")}
      </ol>

      ${
        layer.technicalDetailsHtml
          ? `
        <details class="deep-dive is-compact">
          <summary>
            <span>${layer.technicalDetailsTitle || "Detalhes técnicos (opcional)"}</span>
            <span>
              <span class="deep-dive-badge">Opcional</span>
              <svg class="deep-dive-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </summary>
          <div class="deep-dive-body">
            <p>${layer.technicalDetailsHtml}</p>
          </div>
        </details>
      `
          : ""
      }

      <div class="config-example-box">
        <div class="config-file-header">
          <div class="config-file-meta">
            <span class="config-file-name">${layer.fileLabel}</span>
            <span class="config-file-hint">${layer.fileHint}</span>
          </div>
          <button type="button" class="copy-btn trick-copy-mini" id="instr-copy-template-btn">Copiar modelo</button>
        </div>
        <pre class="config-snippet">${layer.templateHtml}</pre>
      </div>

      <div class="instr-prompt-box">
        <div class="instr-prompt-top">
          <span class="instr-prompt-label">${layer.promptTitle}</span>
          <button type="button" class="copy-btn trick-copy-mini" id="instr-copy-prompt-btn">Copiar prompt</button>
        </div>
        <pre class="instr-prompt-quote">${escapeHtml(layer.promptText)}</pre>
      </div>

      <div class="instr-layer-footer">
        <p>${layer.noteHtml}</p>
        <div class="gemini4-note-links">
          ${layer.links
            .map(
              (lnk) =>
                `<a class="era-ref-chip" href="${lnk.url}" target="_blank" rel="noopener noreferrer">${lnk.label}</a>`
            )
            .join("")}
        </div>
      </div>
    `;

    const copyTemplateBtn = document.getElementById("instr-copy-template-btn");
    if (copyTemplateBtn) {
      copyTemplateBtn.addEventListener("click", () => {
        copyTextWithFeedback(layer.templateRaw, copyTemplateBtn);
      });
    }

    const copyPromptBtn = document.getElementById("instr-copy-prompt-btn");
    if (copyPromptBtn) {
      copyPromptBtn.addEventListener("click", () => {
        copyTextWithFeedback(layer.promptText, copyPromptBtn);
      });
    }

    if (instrCounterEl) {
      instrCounterEl.textContent = `Camada ${clamped + 1} de ${layers.length}`;
    }
    if (instrPrevBtn) {
      instrPrevBtn.disabled = clamped === 0;
    }
    if (instrNextBtn) {
      instrNextBtn.disabled = clamped === layers.length - 1;
    }
  }

  if (instrCardsEl && instrPanelEl && Array.isArray(DATA.instructionLayers)) {
    instrCardsEl.innerHTML = DATA.instructionLayers
      .map(
        (layer, idx) => `
        <button
          type="button"
          class="instr-layer-card${idx === 0 ? " is-active" : ""}"
          id="instr-tab-${layer.id}"
          role="tab"
          aria-selected="${idx === 0 ? "true" : "false"}"
          aria-controls="instr-layer-panel"
          tabindex="${idx === 0 ? "0" : "-1"}"
          data-layer-index="${idx}"
          data-layer-id="${layer.id}"
        >
          <span class="instr-layer-scope">${layer.scopeLabel}</span>
          <span class="instr-layer-title">${layer.cardTitleHtml}</span>
          <span class="instr-layer-summary">${layer.cardSummary}</span>
          <span class="instr-layer-when"><strong>Quando usar:</strong> ${layer.whenShort}</span>
          <span class="instr-layer-cta">${idx === 0 ? "Mostrando passo a passo ✓" : "Ver como configurar →"}</span>
        </button>
      `
      )
      .join("");

    instrCardsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".instr-layer-card");
      if (btn && btn.dataset.layerIndex !== undefined) {
        renderInstrLayer(Number(btn.dataset.layerIndex), false);
      }
    });

    instrCardsEl.addEventListener("keydown", (e) => {
      const total = DATA.instructionLayers.length;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        renderInstrLayer((activeInstrIndex + 1) % total, true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        renderInstrLayer((activeInstrIndex - 1 + total) % total, true);
      }
    });

    if (instrPrevBtn) {
      instrPrevBtn.addEventListener("click", () => {
        renderInstrLayer(activeInstrIndex - 1, false);
      });
    }
    if (instrNextBtn) {
      instrNextBtn.addEventListener("click", () => {
        renderInstrLayer(activeInstrIndex + 1, false);
      });
    }

    renderInstrLayer(0, false);
  }

  /* ------------------------------------------------------------------------
     18. Section 05 — Interactive Web Layers Lab (Frontend HTML/CSS/JS + Backend)
     ------------------------------------------------------------------------ */
  const webLabEl = document.getElementById("widget-web-layers");
  const webLabPresetsEl = document.getElementById("weblab-presets");
  const webLabTogglesEl = document.getElementById("weblab-toggles");
  const webLabFilesEl = document.getElementById("weblab-file-chips");
  const webLabCanvasEl = document.getElementById("weblab-preview-canvas");
  const webLabLogEl = document.getElementById("weblab-action-log");
  const webLabStateEl = document.getElementById("weblab-state-box");
  const webLabSvgEl = document.getElementById("weblab-svg-box");

  if (webLabEl && DATA.webLayersLab) {
    const labData = DATA.webLayersLab;
    const labState = {
      css: true,
      js: true,
      backend: false,
      isDone: false,
      rating: 4,
      logTone: "neutral",
      logText: "Teste clicar nas estrelas ou em 'Marcar como lido' — depois desligue o CSS ou o JavaScript acima!"
    };

    function getLabStateKey() {
      if (!labState.css && !labState.js && !labState.backend) return "raw";
      if (labState.css && !labState.js && !labState.backend) return "styledOnly";
      if (!labState.css && labState.js && !labState.backend) return "rawJs";
      if (labState.backend && !labState.js) return "backendNoJs";
      if (labState.backend && labState.js) return "fullStack";
      return "browserApp";
    }

    function renderWebLabSvg() {
      if (!webLabSvgEl) return;
      const cssOn = labState.css;
      const jsOn = labState.js;
      const backOn = labState.backend;
      const apiLive = backOn && jsOn;

      const pillFill = (on, soft) => (on ? soft : "var(--bg-subtle)");
      const pillStroke = (on, solid) => (on ? solid : "var(--border-strong)");
      const pillText = (on) => (on ? "var(--ink-primary)" : "var(--ink-muted)");

      const arrowStroke = apiLive
        ? "var(--accent-green)"
        : backOn
        ? "var(--accent-amber)"
        : "var(--border-strong)";
      const apiStatusText = apiLive ? "JSON em ação ✓" : backOn ? "Precisa de JS" : "Opcional";
      const apiStatusColor = apiLive
        ? "var(--accent-green)"
        : backOn
        ? "var(--accent-amber)"
        : "var(--ink-muted)";

      webLabSvgEl.innerHTML = `
        <svg viewBox="0 0 380 156" role="img" aria-label="Diagrama ao vivo de Frontend (HTML, CSS, JS), API e Backend">
          <defs>
            <marker id="weblab-arr-right" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${arrowStroke}" />
            </marker>
            <marker id="weblab-arr-left" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 9 1.5 L 1 5 L 9 8.5 z" fill="${arrowStroke}" />
            </marker>
          </defs>

          <!-- FRONTEND BOX -->
          <rect x="8" y="14" width="134" height="128" rx="11"
            fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.6" />
          <text x="20" y="34" fill="var(--accent-blue)" font-size="8.8" font-weight="700" font-family="JetBrains Mono, monospace">FRONTEND · SALÃO</text>
          <text x="20" y="48" fill="var(--ink-secondary)" font-size="9.5" font-family="Plus Jakarta Sans, sans-serif">Roda no navegador</text>

          <rect x="20" y="58" width="110" height="22" rx="6"
            fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.2" />
          <text x="75" y="72.5" text-anchor="middle" fill="var(--ink-primary)" font-size="9.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">HTML · Estrutura ✓</text>

          <rect x="20" y="85" width="110" height="22" rx="6"
            fill="${pillFill(cssOn, "var(--accent-blue-soft)")}"
            stroke="${pillStroke(cssOn, "var(--accent-blue)")}"
            stroke-width="1.2" stroke-dasharray="${cssOn ? "none" : "3 3"}" />
          <text x="75" y="99.5" text-anchor="middle" fill="${pillText(cssOn)}" font-size="9.5" font-weight="${cssOn ? "700" : "500"}" font-family="Plus Jakarta Sans, sans-serif">CSS · Visual ${cssOn ? "✓" : "✕"}</text>

          <rect x="20" y="112" width="110" height="22" rx="6"
            fill="${pillFill(jsOn, "var(--accent-amber-soft)")}"
            stroke="${pillStroke(jsOn, "var(--accent-amber)")}"
            stroke-width="1.2" stroke-dasharray="${jsOn ? "none" : "3 3"}" />
          <text x="75" y="126.5" text-anchor="middle" fill="${pillText(jsOn)}" font-size="9.5" font-weight="${jsOn ? "700" : "500"}" font-family="Plus Jakarta Sans, sans-serif">JS · Ação ${jsOn ? "✓" : "✕"}</text>

          <!-- API CONNECTOR -->
          <text x="190" y="50" text-anchor="middle" fill="${apiStatusColor}" font-size="8.6" font-weight="700" font-family="JetBrains Mono, monospace">API · GARÇOM</text>
          <line x1="147" y1="64" x2="229" y2="64" stroke="${arrowStroke}" stroke-width="1.7"
            stroke-dasharray="${apiLive ? "none" : "4 3"}" marker-end="url(#weblab-arr-right)" />
          <rect x="166" y="72" width="48" height="20" rx="5"
            fill="${apiLive ? "var(--accent-green-soft)" : "var(--bg-subtle)"}"
            stroke="${arrowStroke}" stroke-width="1.1" />
          <text x="190" y="85.5" text-anchor="middle" fill="${apiLive ? "var(--ink-primary)" : "var(--ink-muted)"}" font-size="9" font-weight="700" font-family="JetBrains Mono, monospace">JSON</text>
          <line x1="233" y1="100" x2="151" y2="100" stroke="${arrowStroke}" stroke-width="1.7"
            stroke-dasharray="${apiLive ? "none" : "4 3"}" marker-end="url(#weblab-arr-left)" />
          <text x="190" y="119" text-anchor="middle" fill="${apiStatusColor}" font-size="9.2" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">${apiStatusText}</text>

          <!-- BACKEND BOX -->
          <rect x="238" y="14" width="134" height="128" rx="11"
            fill="${backOn ? "var(--bg-surface)" : "var(--bg-subtle)"}"
            stroke="${backOn ? "var(--accent-green)" : "var(--border-strong)"}"
            stroke-width="${backOn ? "1.6" : "1.2"}"
            stroke-dasharray="${backOn ? "none" : "4 3"}" />
          <text x="250" y="34" fill="${backOn ? "var(--accent-green)" : "var(--ink-muted)"}" font-size="8.8" font-weight="700" font-family="JetBrains Mono, monospace">BACKEND · COZINHA</text>
          <text x="250" y="48" fill="${backOn ? "var(--ink-secondary)" : "var(--ink-muted)"}" font-size="9.5" font-family="Plus Jakarta Sans, sans-serif">${backOn ? "Servidor na nuvem" : "Não necessário ainda"}</text>

          <rect x="250" y="60" width="110" height="30" rx="6"
            fill="${pillFill(backOn, "var(--accent-green-soft)")}"
            stroke="${pillStroke(backOn, "var(--accent-green)")}" stroke-width="1.2" />
          <text x="305" y="79" text-anchor="middle" fill="${pillText(backOn)}" font-size="9.4" font-weight="${backOn ? "700" : "500"}" font-family="Plus Jakarta Sans, sans-serif">${backOn ? "Regras &amp; .env ✓" : "Sem servidor"}</text>

          <rect x="250" y="98" width="110" height="30" rx="6"
            fill="${pillFill(backOn, "var(--accent-green-soft)")}"
            stroke="${pillStroke(backOn, "var(--accent-green)")}" stroke-width="1.2" />
          <text x="305" y="117" text-anchor="middle" fill="${pillText(backOn)}" font-size="9.4" font-weight="${backOn ? "700" : "500"}" font-family="Plus Jakarta Sans, sans-serif">${backOn ? "Banco na Nuvem ✓" : "Só navegador"}</text>
        </svg>
      `;
    }

    function renderWebLab() {
      const stateKey = getLabStateKey();
      const info = labData.states[stateKey] || labData.states.browserApp;

      // 1. Presets bar
      if (webLabPresetsEl) {
        webLabPresetsEl.innerHTML =
          `<span class="weblab-presets-label">Cenários rápidos:</span>` +
          labData.presets
            .map((p) => {
              const active =
                p.css === labState.css && p.js === labState.js && p.backend === labState.backend;
              return `<button type="button" class="weblab-preset-btn${active ? " is-active" : ""}" data-preset="${p.id}" aria-pressed="${String(active)}">${escapeHtml(p.label)}</button>`;
            })
            .join("");
      }

      // 2. Individual layer toggles
      if (webLabTogglesEl) {
        webLabTogglesEl.innerHTML = labData.layers
          .map((layer) => {
            const isHtml = layer.id === "html";
            const isOn = isHtml ? true : Boolean(labState[layer.id]);
            return `
              <button
                type="button"
                class="weblab-toggle-btn is-${layer.id}${isOn ? " is-on" : " is-off"}${isHtml ? " is-base" : ""}"
                data-layer="${layer.id}"
                aria-pressed="${String(isOn)}"
              >
                <span class="weblab-toggle-top">
                  <span class="weblab-toggle-name">${escapeHtml(layer.name)}</span>
                  <span class="weblab-toggle-pill">${isHtml ? "Base ✓" : isOn ? "Ligado" : "Desligado"}</span>
                </span>
                <span class="weblab-toggle-analogy">${escapeHtml(layer.analogy)}</span>
              </button>
            `;
          })
          .join("");
      }

      // 3. Browser header active file chips
      if (webLabFilesEl) {
        const files = [
          { name: "index.html", on: true },
          { name: "style.css", on: labState.css },
          { name: "app.js", on: labState.js }
        ];
        if (labState.backend) {
          files.push({ name: "api/livros.js", on: true, isBack: true });
        }
        webLabFilesEl.innerHTML = files
          .map(
            (f) =>
              `<span class="weblab-file-chip${f.on ? " is-on" : " is-off"}${f.isBack ? " is-back" : ""}">${escapeHtml(f.name)}</span>`
          )
          .join("");
      }

      // 4. Live mini-card preview (Roteiro 2 Book Catalog card)
      if (webLabCanvasEl) {
        const starsHtml = [1, 2, 3, 4, 5]
          .map((n) => {
            const filled = n <= labState.rating;
            return `<button type="button" class="weblab-star-btn${filled ? " is-filled" : ""}" data-star="${n}" aria-label="Dar nota ${n} de 5" aria-pressed="${String(n === labState.rating)}">${filled ? "★" : "☆"}</button>`;
          })
          .join("");

        webLabCanvasEl.classList.toggle("is-raw-mode", !labState.css);
        webLabCanvasEl.innerHTML = `
          <div class="weblab-card${labState.css ? " is-styled" : " is-raw-html"}${labState.isDone ? " is-done" : ""}">
            <div class="weblab-card-top">
              <span class="weblab-card-badge">Livro · Meta 2026</span>
              <span class="weblab-card-status">${labState.isDone ? "Concluído ✓" : "Na fila"}</span>
            </div>
            <h5 class="weblab-card-title">Hábitos Atômicos</h5>
            <p class="weblab-card-sub">James Clear · Pequenas mudanças diárias que geram grandes resultados.</p>
            <div class="weblab-card-controls">
              <div class="weblab-stars-row" role="group" aria-label="Nota do livro de 1 a 5">
                <span class="weblab-stars-label">Nota:</span>
                ${starsHtml}
                <span class="weblab-stars-val">${labState.rating}/5</span>
              </div>
              <button type="button" class="weblab-done-btn" id="weblab-done-btn">
                ${labState.isDone ? "✓ Lido (desmarcar)" : "Marcar como lido"}
              </button>
            </div>
            <p class="weblab-storage-note">${escapeHtml(info.storageNote)}</p>
          </div>
        `;
      }

      // 5. Action feedback log
      if (webLabLogEl) {
        webLabLogEl.className = `weblab-action-log is-${labState.logTone}`;
        webLabLogEl.textContent = labState.logText;
      }

      // 6. State explanation box
      if (webLabStateEl) {
        webLabStateEl.innerHTML = `
          <span class="weblab-state-badge">${escapeHtml(info.badge)}</span>
          <h5 class="weblab-state-title">${escapeHtml(info.title)}</h5>
          <p class="weblab-state-summary">${escapeHtml(info.summary)}</p>
        `;
      }

      // 7. Mini thematic SVG
      renderWebLabSvg();
    }

    if (webLabPresetsEl) {
      webLabPresetsEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".weblab-preset-btn");
        if (!btn) return;
        const preset = labData.presets.find((p) => p.id === btn.dataset.preset);
        if (!preset) return;
        labState.css = preset.css;
        labState.js = preset.js;
        labState.backend = preset.backend;
        if (!preset.css && !preset.js) {
          labState.logTone = "neutral";
          labState.logText = "HTML puro ligado! Tente clicar nos botões acima — sem JavaScript eles não reagem.";
        } else if (preset.css && !preset.js) {
          labState.logTone = "neutral";
          labState.logText = "CSS ligado! O visual ficou limpo, mas experimente clicar num botão para ver o papel do JavaScript.";
        } else if (preset.backend) {
          labState.logTone = "cloud";
          labState.logText = "Backend + API ligados! Clique nas estrelas ou em 'Marcar como lido' para ver o pedido viajar em JSON até a nuvem.";
        } else {
          labState.logTone = "active";
          labState.logText = "HTML + CSS + JavaScript ligados! Agora os botões funcionam na hora direto no navegador.";
        }
        renderWebLab();
      });
    }

    if (webLabTogglesEl) {
      webLabTogglesEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".weblab-toggle-btn");
        if (!btn) return;
        const layerId = btn.dataset.layer;
        if (layerId === "html") {
          labState.logTone = "neutral";
          labState.logText = "O HTML é a estrutura obrigatória: sem ele, não existe texto nem botão na tela!";
          renderWebLab();
          return;
        }
        labState[layerId] = !labState[layerId];
        if (layerId === "css") {
          labState.logTone = "neutral";
          labState.logText = labState.css
            ? "CSS religado: cores, tipografia e espaçamento voltaram na hora sem mudar uma letra do HTML!"
            : "CSS desligado: o conteúdo continua intacto, mas sem estilo o navegador mostra tudo cru!";
        } else if (layerId === "js") {
          labState.logTone = labState.js ? "active" : "warn";
          labState.logText = labState.js
            ? "JavaScript ligado: os botões e estrelas voltaram a responder ao clique!"
            : "JavaScript desligado: experimente clicar em 'Marcar como lido' ou numa estrela agora!";
        } else if (layerId === "backend") {
          labState.logTone = labState.backend ? (labState.js ? "cloud" : "warn") : "neutral";
          labState.logText = labState.backend
            ? labState.js
              ? "Backend + API ligados: cada clique agora envia um pedido JSON para a cozinha salvar na nuvem!"
              : "Backend ligado, mas falta ligar o JavaScript na tela para enviar o pedido até a API!"
            : "Backend desligado: o app voltou a rodar 100% no Frontend (só no seu navegador).";
        }
        renderWebLab();
      });
    }

    if (webLabCanvasEl) {
      webLabCanvasEl.addEventListener("click", (e) => {
        const starBtn = e.target.closest(".weblab-star-btn");
        const doneBtn = e.target.closest("#weblab-done-btn");
        if (!starBtn && !doneBtn) return;

        if (!labState.js) {
          labState.logTone = "warn";
          labState.logText =
            "Clique bloqueado! O botão existe no HTML, mas sem JavaScript a página não sabe reagir ao clique.";
          renderWebLab();
          return;
        }

        if (starBtn) {
          labState.rating = Number(starBtn.dataset.star) || 4;
        } else if (doneBtn) {
          labState.isDone = !labState.isDone;
        }

        if (labState.backend) {
          labState.logTone = "cloud";
          labState.logText = `API (Garçom) enviou { livro: "Hábitos Atômicos", nota: ${labState.rating}, lido: ${labState.isDone} } → Backend validou e salvou no Banco! ✓`;
        } else {
          labState.logTone = "active";
          labState.logText = `JavaScript atualizou na hora (nota ${labState.rating}/5 · ${
            labState.isDone ? "Concluído" : "Na fila"
          }) e guardou só neste navegador.`;
        }
        renderWebLab();
      });
    }

    renderWebLab();
  }

  /* ------------------------------------------------------------------------
     19. Section 06 — Interactive DNS 100ms Journey Simulator
     ------------------------------------------------------------------------ */
  const dnsWidgetEl = document.getElementById("widget-dns-journey");
  const dnsStepsBarEl = document.getElementById("dns-steps-bar");
  const dnsSvgWrapEl = document.getElementById("dns-svg-wrap");
  const dnsDetailEl = document.getElementById("dns-detail-box");
  const dnsPrevBtn = document.getElementById("dns-prev-btn");
  const dnsNextBtn = document.getElementById("dns-next-btn");
  const dnsCounterEl = document.getElementById("dns-counter");

  if (dnsWidgetEl && Array.isArray(DATA.dnsJourney) && DATA.dnsJourney.length) {
    const dnsSteps = DATA.dnsJourney;
    let activeDnsIdx = 0;

    function renderDnsSvg() {
      if (!dnsSvgWrapEl) return;
      const xs = [12, 184, 356, 528];
      const boxW = 140;
      const boxH = 74;
      const boxY = 24;

      const arrows = [0, 1, 2]
        .map((i) => {
          const x1 = xs[i] + boxW + 4;
          const x2 = xs[i + 1] - 4;
          const reached = i < activeDnsIdx;
          const stroke = reached
            ? activeDnsIdx === 3 && i === 2
              ? "var(--accent-green)"
              : "var(--accent-blue)"
            : "var(--border-strong)";
          return `
            <line x1="${x1}" y1="${boxY + boxH / 2}" x2="${x2}" y2="${boxY + boxH / 2}"
              stroke="${stroke}" stroke-width="${reached ? "2.2" : "1.5"}"
              stroke-dasharray="${reached ? "none" : "4 3"}"
              marker-end="url(#dns-arr-${reached ? (activeDnsIdx === 3 && i === 2 ? "green" : "blue") : "muted"})" />
          `;
        })
        .join("");

      const nodes = dnsSteps
        .map((s, idx) => {
          const x = xs[idx];
          const cx = x + boxW / 2;
          const isActive = idx === activeDnsIdx;
          const isPast = idx < activeDnsIdx;
          const isHttps = idx === 3;

          const fill = isActive
            ? isHttps
              ? "var(--accent-green-soft)"
              : "var(--accent-blue-soft)"
            : "var(--bg-surface)";
          const stroke = isActive
            ? isHttps
              ? "var(--accent-green)"
              : "var(--accent-blue)"
            : isPast
            ? "var(--accent-blue)"
            : "var(--border-strong)";
          const strokeW = isActive ? "2.2" : isPast ? "1.5" : "1.2";
          const kickerColor = isActive
            ? isHttps
              ? "var(--accent-green)"
              : "var(--accent-blue)"
            : isPast
            ? "var(--accent-blue)"
            : "var(--ink-muted)";

          return `
            <g class="dns-svg-node${isActive ? " is-active" : ""}" data-dns-idx="${idx}" tabindex="0" role="button" aria-label="Etapa ${s.step}: ${escapeHtml(s.svgTitle)}">
              <rect x="${x}" y="${boxY}" width="${boxW}" height="${boxH}" rx="11"
                fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
              <text x="${cx}" y="${boxY + 21}" text-anchor="middle" fill="${kickerColor}" font-size="9.2" font-weight="700" font-family="JetBrains Mono, monospace">PASSO ${s.step}${isPast ? " ✓" : ""}</text>
              <text x="${cx}" y="${boxY + 43}" text-anchor="middle" fill="var(--ink-primary)" font-size="13" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${escapeHtml(s.svgTitle)}</text>
              <text x="${cx}" y="${boxY + 61}" text-anchor="middle" fill="var(--ink-secondary)" font-size="10" font-family="JetBrains Mono, monospace">${escapeHtml(s.svgSub)}</text>
            </g>
          `;
        })
        .join("");

      dnsSvgWrapEl.innerHTML = `
        <svg viewBox="0 0 680 132" role="img" aria-label="Fluxo em 4 passos da consulta DNS até o cadeado HTTPS">
          <defs>
            <marker id="dns-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--accent-blue)" />
            </marker>
            <marker id="dns-arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--accent-green)" />
            </marker>
            <marker id="dns-arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--border-strong)" />
            </marker>
          </defs>
          ${arrows}
          ${nodes}
          <text x="340" y="120" text-anchor="middle" fill="var(--ink-muted)" font-size="9.8" font-family="JetBrains Mono, monospace">
            ETAPA ${activeDnsIdx + 1} DE ${dnsSteps.length} · CLIQUE EM QUALQUER BLOCO ACIMA PARA INSPECIONAR
          </text>
        </svg>
      `;
    }

    function renderDnsStep(idx, restoreSvgFocus) {
      activeDnsIdx = Math.max(0, Math.min(dnsSteps.length - 1, idx));
      const item = dnsSteps[activeDnsIdx];

      if (dnsStepsBarEl) {
        Array.from(dnsStepsBarEl.querySelectorAll(".dns-step-tab")).forEach((btn, i) => {
          const active = i === activeDnsIdx;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        });
      }

      if (dnsDetailEl) {
        dnsDetailEl.innerHTML = `
          <div class="dns-detail-head">
            <span class="dns-detail-badge${activeDnsIdx === 3 ? " is-https" : ""}">${escapeHtml(item.badge)}</span>
            <h5 class="dns-detail-title">${escapeHtml(item.title)}</h5>
          </div>
          <p class="dns-detail-desc">${escapeHtml(item.desc)}</p>
          <div class="dns-detail-example">${escapeHtml(item.example)}</div>
          <p class="dns-detail-tip">${escapeHtml(item.tip)}</p>
        `;
      }

      if (dnsCounterEl) dnsCounterEl.textContent = `Passo ${activeDnsIdx + 1} de ${dnsSteps.length}`;
      if (dnsPrevBtn) dnsPrevBtn.disabled = activeDnsIdx === 0;
      if (dnsNextBtn) dnsNextBtn.disabled = activeDnsIdx === dnsSteps.length - 1;

      renderDnsSvg();

      if (restoreSvgFocus && dnsSvgWrapEl) {
        const target = dnsSvgWrapEl.querySelector(`.dns-svg-node[data-dns-idx="${activeDnsIdx}"]`);
        if (target) target.focus();
      }
    }

    if (dnsStepsBarEl) {
      dnsStepsBarEl.innerHTML = dnsSteps
        .map(
          (s, idx) =>
            `<button type="button" class="dns-step-tab${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${
              idx === 0
            }" data-dns-idx="${idx}">${escapeHtml(s.tab)}</button>`
        )
        .join("");

      dnsStepsBarEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".dns-step-tab");
        if (btn && btn.dataset.dnsIdx !== undefined) {
          renderDnsStep(Number(btn.dataset.dnsIdx), false);
        }
      });

      bindTablistKeyboard(dnsStepsBarEl, ".dns-step-tab", (btn) => {
        if (btn.dataset.dnsIdx !== undefined) {
          renderDnsStep(Number(btn.dataset.dnsIdx), false);
        }
      });
    }

    if (dnsSvgWrapEl) {
      dnsSvgWrapEl.addEventListener("click", (e) => {
        const node = e.target.closest(".dns-svg-node");
        if (node && node.dataset.dnsIdx !== undefined) {
          renderDnsStep(Number(node.dataset.dnsIdx), false);
        }
      });

      dnsSvgWrapEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          const node = e.target.closest(".dns-svg-node");
          if (node && node.dataset.dnsIdx !== undefined) {
            e.preventDefault();
            renderDnsStep(Number(node.dataset.dnsIdx), true);
          }
        }
      });
    }

    if (dnsPrevBtn) {
      dnsPrevBtn.addEventListener("click", () => renderDnsStep(activeDnsIdx - 1, false));
    }
    if (dnsNextBtn) {
      dnsNextBtn.addEventListener("click", () => renderDnsStep(activeDnsIdx + 1, false));
    }

    renderDnsStep(0, false);
  }

  /* ------------------------------------------------------------------------
     19. Section 05 — Interactive Slash Commands & Multi-Agent Explorer
     ------------------------------------------------------------------------ */
  const slashLab = DATA.slashCommandsLab;
  const slashScenariosEl = document.getElementById("slash-scenarios");
  const slashTabsEl = document.getElementById("slash-mode-tabs");
  const slashSvgEl = document.getElementById("slash-svg-stage");
  const slashDetailEl = document.getElementById("slash-detail-panel");
  const slashPrevBtn = document.getElementById("slash-prev-btn");
  const slashNextBtn = document.getElementById("slash-next-btn");
  const slashCounterEl = document.getElementById("slash-counter");

  if (slashLab && Array.isArray(slashLab.modes) && slashTabsEl && slashSvgEl && slashDetailEl) {
    let activeSlashIdx = 0;

    function renderSlashSvg(modeId) {
      const defs = `
        <defs>
          <marker id="slash-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--accent-blue)" />
          </marker>
          <marker id="slash-arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--accent-green)" />
          </marker>
          <marker id="slash-arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--accent-amber)" />
          </marker>
          <marker id="slash-arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--ink-muted)" />
          </marker>
        </defs>
      `;

      if (modeId === "grill-me") {
        return `
          <svg class="slash-arch-svg" viewBox="0 0 740 245" role="img" aria-label="Fluxo do comando /grill-me: você conta a ideia aberta, o agente lê o projeto e entrevista você com 1 pergunta por vez com opção recomendada, e depois executa com tudo alinhado">
            ${defs}
            <text x="370" y="26" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink-muted)" letter-spacing="0.06em">ENTREVISTA GUIADA (/grill-me) · TIRA DÚVIDAS ANTES DE SAIR CHUTANDO</text>

            <!-- Box 1: Você -->
            <rect x="16" y="62" width="138" height="94" rx="12" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.6" />
            <text x="85" y="94" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink-primary)">Você</text>
            <text x="85" y="114" text-anchor="middle" font-size="11.2" fill="var(--ink-secondary)">Ideia aberta ou</text>
            <text x="85" y="131" text-anchor="middle" font-size="11.2" fill="var(--ink-secondary)">ainda em rascunho</text>

            <!-- Bidirectional arrows 1 <-> 2 -->
            <line x1="154" y1="99" x2="184" y2="99" stroke="var(--accent-blue)" stroke-width="2" marker-end="url(#slash-arr-blue)" />
            <line x1="186" y1="121" x2="156" y2="121" stroke="var(--accent-blue)" stroke-width="1.6" stroke-dasharray="3 3" marker-end="url(#slash-arr-blue)" />

            <!-- Box 2: /grill-me -->
            <rect x="188" y="62" width="178" height="94" rx="12" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.8" />
            <rect x="234" y="50" width="86" height="22" rx="11" fill="var(--accent-blue)" />
            <text x="277" y="65" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--ink-inverse)">/grill-me</text>
            <text x="277" y="96" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">1 pergunta por vez</text>
            <text x="277" y="115" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Lê o projeto antes e já traz</text>
            <text x="277" y="132" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">uma opção (Recomendada)</text>

            <!-- Arrow 2 -> 3 -->
            <line x1="366" y1="109" x2="394" y2="109" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />

            <!-- Box 3: Alinhamento -->
            <rect x="398" y="62" width="144" height="94" rx="12" fill="var(--bg-subtle)" stroke="var(--accent-green)" stroke-width="1.5" />
            <text x="470" y="96" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Tudo Alinhado ✓</text>
            <text x="470" y="115" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Visual, regras e</text>
            <text x="470" y="132" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">detalhes decididos</text>

            <!-- Arrow 3 -> 4 -->
            <line x1="542" y1="109" x2="570" y2="109" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />

            <!-- Box 4: Execução -->
            <rect x="574" y="62" width="150" height="94" rx="12" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="1.6" />
            <text x="649" y="96" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Execução Certeira</text>
            <text x="649" y="115" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Constrói exatamente</text>
            <text x="649" y="132" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">o que vocês fecharam</text>

            <!-- Bottom bonus tip pill -->
            <rect x="56" y="190" width="628" height="34" rx="17" fill="var(--bg-subtle)" stroke="var(--border-subtle)" stroke-width="1" />
            <text x="370" y="211" text-anchor="middle" font-size="11.3" font-weight="600" fill="var(--ink-secondary)">Dica extra: quer também aprovar um plano escrito depois da entrevista? Combine /plan /grill-me</text>
          </svg>
        `;
      }

      if (modeId === "plan") {
        return `
          <svg class="slash-arch-svg" viewBox="0 0 740 245" role="img" aria-label="Fluxo do comando /plan: o agente explora o projeto sem alterar arquivos, escreve o Plano de Implementação revisável e pausa esperando sua aprovação antes de executar">
            ${defs}
            <text x="370" y="26" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink-muted)" letter-spacing="0.06em">PLANEJAMENTO ANTES DE AGIR (/plan) · PAUSA OBRIGATÓRIA PARA SEU OK</text>

            <!-- Box 1: Exploração segura -->
            <rect x="14" y="62" width="144" height="94" rx="12" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.5" />
            <text x="86" y="94" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">1. Explora Primeiro</text>
            <text x="86" y="114" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Lê arquivos e dados</text>
            <text x="86" y="131" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">sem alterar nada</text>

            <!-- Arrow 1 -> 2 -->
            <line x1="158" y1="109" x2="184" y2="109" stroke="var(--accent-amber)" stroke-width="2" marker-end="url(#slash-arr-amber)" />

            <!-- Box 2: /plan -->
            <rect x="188" y="62" width="166" height="94" rx="12" fill="var(--bg-surface)" stroke="var(--accent-amber)" stroke-width="1.8" />
            <rect x="239" y="50" width="64" height="22" rx="11" fill="var(--accent-amber)" />
            <text x="271" y="65" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--ink-inverse)">/plan</text>
            <text x="271" y="96" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">2. Plano Escrito</text>
            <text x="271" y="115" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Mostra o roteiro e</text>
            <text x="271" y="132" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">aceita seus comentários</text>

            <!-- Arrow 2 -> Gate -->
            <line x1="354" y1="109" x2="380" y2="109" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />

            <!-- Approval Gate -->
            <rect x="384" y="74" width="136" height="70" rx="12" fill="var(--accent-green)" />
            <text x="452" y="104" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-inverse)">3. Seu OK ✓</text>
            <text x="452" y="124" text-anchor="middle" font-size="10.8" fill="var(--ink-inverse)">Clica em Aprovar</text>

            <!-- Arrow Gate -> 4 -->
            <line x1="520" y1="109" x2="546" y2="109" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />

            <!-- Box 4: Execução -->
            <rect x="550" y="62" width="174" height="94" rx="12" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="1.6" />
            <text x="637" y="94" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">4. Execução Segura</text>
            <text x="637" y="114" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Segue o plano aprovado</text>
            <text x="637" y="131" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">passo a passo e valida</text>

            <!-- Bottom bonus tip pill -->
            <rect x="64" y="190" width="612" height="34" rx="17" fill="var(--bg-subtle)" stroke="var(--border-subtle)" stroke-width="1" />
            <text x="370" y="211" text-anchor="middle" font-size="11.3" font-weight="600" fill="var(--ink-secondary)">Com /plan, o agente sempre pausa para sua aprovação antes de mexer em qualquer arquivo</text>
          </svg>
        `;
      }

      if (modeId === "goal") {
        return `
          <svg class="slash-arch-svg" viewBox="0 0 740 245" role="img" aria-label="Fluxo do comando /goal: o agente executa, um gancho bloqueia paradas prematuras e verifica provas reais até 100% concluído">
            ${defs}
            <text x="370" y="26" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink-muted)" letter-spacing="0.06em">MODO OBJETIVO (/goal) · IMPEDE PARADAS NO MEIO E EXIGE PROVAS REAIS</text>

            <!-- Box 1: Objetivo -->
            <rect x="16" y="62" width="144" height="92" rx="12" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.6" />
            <rect x="57" y="50" width="62" height="22" rx="11" fill="var(--accent-blue)" />
            <text x="88" y="65" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--ink-inverse)">/goal</text>
            <text x="88" y="96" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Objetivo + Prova</text>
            <text x="88" y="115" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Você diz o que</text>
            <text x="88" y="132" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">define "pronto"</text>

            <!-- Arrow 1 -> 2 -->
            <line x1="160" y1="108" x2="188" y2="108" stroke="var(--accent-blue)" stroke-width="2" marker-end="url(#slash-arr-blue)" />

            <!-- Box 2: Execução contínua -->
            <rect x="192" y="62" width="148" height="92" rx="12" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.6" />
            <text x="266" y="92" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Agente trabalha</text>
            <text x="266" y="112" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Edita arquivos, roda</text>
            <text x="266" y="129" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">testes e corrige falhas</text>

            <!-- Arrow 2 -> 3 -->
            <line x1="340" y1="108" x2="368" y2="108" stroke="var(--accent-amber)" stroke-width="2" marker-end="url(#slash-arr-amber)" />

            <!-- Box 3: Auditoria do gancho -->
            <rect x="372" y="62" width="166" height="92" rx="12" fill="var(--accent-amber-soft)" stroke="var(--accent-amber)" stroke-width="1.6" stroke-dasharray="5 3" />
            <text x="455" y="92" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Checagem de Provas</text>
            <text x="455" y="112" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Tentou parar? Confere</text>
            <text x="455" y="129" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">logs, testes e entregas</text>

            <!-- Loop return arc -->
            <path d="M 455 154 L 455 202 L 266 202 L 266 158" fill="none" stroke="var(--accent-amber)" stroke-width="2" marker-end="url(#slash-arr-amber)" />
            <rect x="278" y="187" width="166" height="28" rx="14" fill="var(--bg-surface)" stroke="var(--accent-amber)" stroke-width="1.3" />
            <text x="361" y="205" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent-amber)">Falta algo? Continua ↻</text>

            <!-- Arrow 3 -> 4 -->
            <line x1="538" y1="108" x2="572" y2="108" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />
            <text x="555" y="96" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent-green)">OK</text>

            <!-- Box 4: Entrega provada -->
            <rect x="576" y="62" width="148" height="92" rx="12" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="1.6" />
            <rect x="605" y="50" width="90" height="22" rx="11" fill="var(--accent-green)" />
            <text x="650" y="65" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink-inverse)">VERIFICADO ✓</text>
            <text x="650" y="98" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Entrega Completa</text>
            <text x="650" y="117" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Com evidência real</text>
            <text x="650" y="134" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">de cada item pedido</text>
          </svg>
        `;
      }

      if (modeId === "swarm") {
        return `
          <svg class="slash-arch-svg" viewBox="0 0 740 245" role="img" aria-label="Arquitetura do comando /swarm: Coordenador divide a tarefa entre trabalhadores nomeados em paralelo e um @verifier, todos sincronizados num Quadro Compartilhado ao Vivo">
            ${defs}
            <!-- Coordinator -->
            <rect x="16" y="24" width="144" height="92" rx="12" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.8" />
            <rect x="44" y="13" width="88" height="22" rx="11" fill="var(--accent-blue)" />
            <text x="88" y="28" text-anchor="middle" font-family="var(--font-mono)" font-size="10.5" font-weight="700" fill="var(--ink-inverse)">/swarm</text>
            <text x="88" y="56" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Coordenador</text>
            <text x="88" y="75" text-anchor="middle" font-size="10.8" fill="var(--ink-secondary)">Divide as fatias e</text>
            <text x="88" y="91" text-anchor="middle" font-size="10.8" fill="var(--ink-secondary)">conversa com você</text>

            <!-- Arrow Coord -> Workers -->
            <line x1="160" y1="68" x2="184" y2="68" stroke="var(--accent-blue)" stroke-width="2" marker-end="url(#slash-arr-blue)" />

            <!-- Parallel Workers Group Box -->
            <rect x="188" y="16" width="376" height="104" rx="12" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.2" stroke-dasharray="4 3" />
            <text x="376" y="34" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink-muted)" letter-spacing="0.05em">TRABALHADORES EM PARALELO (SEM COLIDIR ARQUIVOS)</text>

            <!-- Worker 1 -->
            <rect x="198" y="44" width="110" height="66" rx="9" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.4" />
            <text x="253" y="66" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--accent-blue)">@textos</text>
            <text x="253" y="84" text-anchor="middle" font-size="10.5" fill="var(--ink-secondary)">Frente A</text>
            <text x="253" y="99" text-anchor="middle" font-size="10" fill="var(--ink-muted)">Contexto limpo</text>

            <!-- Worker 2 -->
            <rect x="321" y="44" width="110" height="66" rx="9" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.4" />
            <text x="376" y="66" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--accent-blue)">@galeria</text>
            <text x="376" y="84" text-anchor="middle" font-size="10.5" fill="var(--ink-secondary)">Frente B</text>
            <text x="376" y="99" text-anchor="middle" font-size="10" fill="var(--ink-muted)">Contexto limpo</text>

            <!-- Worker 3 -->
            <rect x="444" y="44" width="110" height="66" rx="9" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.4" />
            <text x="499" y="66" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--accent-blue)">@mobile</text>
            <text x="499" y="84" text-anchor="middle" font-size="10.5" fill="var(--ink-secondary)">Frente C</text>
            <text x="499" y="99" text-anchor="middle" font-size="10" fill="var(--ink-muted)">Contexto limpo</text>

            <!-- Arrow Workers -> Verifier -->
            <line x1="564" y1="68" x2="584" y2="68" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />

            <!-- Verifier -->
            <rect x="588" y="24" width="136" height="92" rx="12" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="1.8" />
            <rect x="615" y="13" width="82" height="22" rx="11" fill="var(--accent-green)" />
            <text x="656" y="28" text-anchor="middle" font-family="var(--font-mono)" font-size="10.5" font-weight="700" fill="var(--ink-inverse)">@verifier</text>
            <text x="656" y="56" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">Revisor</text>
            <text x="656" y="75" text-anchor="middle" font-size="10.8" fill="var(--ink-secondary)">Confere mudanças</text>
            <text x="656" y="91" text-anchor="middle" font-size="10.8" fill="var(--ink-secondary)">e roda os testes ✓</text>

            <!-- Vertical connectors to Shared Board -->
            <line x1="88" y1="116" x2="88" y2="152" stroke="var(--accent-blue)" stroke-width="1.6" stroke-dasharray="3 3" marker-end="url(#slash-arr-blue)" />
            <line x1="253" y1="110" x2="253" y2="152" stroke="var(--accent-blue)" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#slash-arr-blue)" />
            <line x1="376" y1="110" x2="376" y2="152" stroke="var(--accent-blue)" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#slash-arr-blue)" />
            <line x1="499" y1="110" x2="499" y2="152" stroke="var(--accent-blue)" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#slash-arr-blue)" />
            <line x1="656" y1="116" x2="656" y2="152" stroke="var(--accent-green)" stroke-width="1.6" stroke-dasharray="3 3" marker-end="url(#slash-arr-green)" />

            <!-- Shared Swarm Board -->
            <rect x="16" y="156" width="708" height="72" rx="12" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.6" />
            <rect x="30" y="169" width="218" height="24" rx="12" fill="var(--accent-blue)" />
            <text x="139" y="185" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink-inverse)">QUADRO COMPARTILHADO AO VIVO</text>
            <text x="262" y="185" font-size="11.5" font-weight="700" fill="var(--ink-primary)">Swarm Board · Todo o time conversa com @menções num só lugar</text>
            <text x="30" y="213" font-size="11.2" fill="var(--ink-secondary)">Você acompanha ao vivo, pode redirecionar pelo Coordenador e quem fica aguardando dorme sem gastar tokens.</text>
          </svg>
        `;
      }

      if (modeId === "boost") {
        return `
          <svg class="slash-arch-svg" viewBox="0 0 740 245" role="img" aria-label="Fluxo do comando /boost: uma tentativa inicial é desafiada por outro agente que tenta quebrar a solução, corrige e re-testa antes da checagem final">
            ${defs}
            <text x="370" y="26" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink-muted)" letter-spacing="0.06em">RACIOCÍNIO PROFUNDO (/boost) · SOLUÇÃO DESAFIADA E RE-TESTADA EM RODADAS</text>

            <!-- Stage 1 -->
            <rect x="16" y="58" width="150" height="100" rx="12" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.6" />
            <rect x="57" y="46" width="68" height="22" rx="11" fill="var(--accent-blue)" />
            <text x="91" y="61" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--ink-inverse)">/boost</text>
            <text x="91" y="92" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">1. Tentativa Inicial</text>
            <text x="91" y="112" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Investiga a causa raiz</text>
            <text x="91" y="129" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">e cria 1ª solução</text>

            <!-- Arrow 1 -> 2 -->
            <line x1="166" y1="108" x2="188" y2="108" stroke="var(--accent-amber)" stroke-width="2" marker-end="url(#slash-arr-amber)" />

            <!-- Stage 2 -->
            <rect x="192" y="58" width="162" height="100" rx="12" fill="var(--accent-amber-soft)" stroke="var(--accent-amber)" stroke-width="1.8" />
            <text x="273" y="88" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">2. Agente Desafiante</text>
            <text x="273" y="108" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Tenta quebrar a solução</text>
            <text x="273" y="125" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">com cenários extremos</text>
            <text x="273" y="142" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent-amber)">Procura brechas ocultas</text>

            <!-- Arrow 2 -> 3 -->
            <line x1="354" y1="108" x2="376" y2="108" stroke="var(--accent-blue)" stroke-width="2" marker-end="url(#slash-arr-blue)" />

            <!-- Stage 3 -->
            <rect x="380" y="58" width="156" height="100" rx="12" fill="var(--bg-surface)" stroke="var(--accent-blue)" stroke-width="1.6" />
            <text x="458" y="88" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">3. Corrige &amp; Re-testa</text>
            <text x="458" y="108" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Fecha todas as falhas</text>
            <text x="458" y="125" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">encontradas e roda</text>
            <text x="458" y="142" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">testes reais de novo</text>

            <!-- Challenge loop under 2 & 3 -->
            <path d="M 458 158 L 458 206 L 273 206 L 273 162" fill="none" stroke="var(--accent-amber)" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#slash-arr-amber)" />
            <rect x="276" y="191" width="180" height="28" rx="14" fill="var(--bg-surface)" stroke="var(--accent-amber)" stroke-width="1.3" />
            <text x="366" y="209" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent-amber)">Nova rodada se houver dúvida ↻</text>

            <!-- Arrow 3 -> 4 -->
            <line x1="536" y1="108" x2="560" y2="108" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />

            <!-- Stage 4 -->
            <rect x="564" y="58" width="160" height="100" rx="12" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="1.8" />
            <rect x="598" y="46" width="92" height="22" rx="11" fill="var(--accent-green)" />
            <text x="644" y="61" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink-inverse)">ROBUSTO ✓</text>
            <text x="644" y="92" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink-primary)">4. Checagem Final</text>
            <text x="644" y="112" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">Orquestrador confere</text>
            <text x="644" y="129" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">evidências e entrega</text>
          </svg>
        `;
      }

      /* Default: teamwork */
      return `
        <svg class="slash-arch-svg" viewBox="0 0 740 245" role="img" aria-label="Arquitetura em 2 fases do comando /teamwork: Fase 1 de entrevista de escopo e aprovação, seguida pela Fase 2 autônoma por marcos com Sentinel, Orchestrator, Explorers, Workers e Auditores independentes">
          ${defs}
          <!-- Phase 1 Container -->
          <rect x="14" y="18" width="194" height="210" rx="12" fill="var(--bg-subtle)" stroke="var(--accent-blue)" stroke-width="1.6" stroke-dasharray="5 3" />
          <rect x="26" y="28" width="170" height="24" rx="12" fill="var(--accent-blue)" />
          <text x="111" y="44" text-anchor="middle" font-size="10.8" font-weight="700" fill="var(--ink-inverse)">FASE 1 · ALINHAMENTO</text>

          <rect x="26" y="64" width="170" height="62" rx="10" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1.2" />
          <text x="111" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink-primary)">Entrevista de Escopo</text>
          <text x="111" y="107" text-anchor="middle" font-size="10.8" fill="var(--ink-secondary)">Define "o quê" e provas</text>

          <line x1="111" y1="126" x2="111" y2="146" stroke="var(--accent-green)" stroke-width="2" marker-end="url(#slash-arr-green)" />

          <rect x="26" y="150" width="170" height="64" rx="10" fill="var(--accent-green-soft)" stroke="var(--accent-green)" stroke-width="1.6" />
          <text x="111" y="176" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink-primary)">Sua Aprovação ✓</text>
          <text x="111" y="195" text-anchor="middle" font-size="10.8" fill="var(--ink-secondary)">Libera o time autônomo</text>

          <!-- Arrow Phase 1 -> Phase 2 -->
          <line x1="208" y1="124" x2="232" y2="124" stroke="var(--accent-green)" stroke-width="2.2" marker-end="url(#slash-arr-green)" />

          <!-- Phase 2 Container -->
          <rect x="236" y="18" width="490" height="210" rx="12" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1.5" />
          <rect x="248" y="28" width="218" height="24" rx="12" fill="var(--accent-green)" />
          <text x="357" y="44" text-anchor="middle" font-size="10.8" font-weight="700" fill="var(--ink-inverse)">FASE 2 · EXECUÇÃO POR MARCOS</text>
          <text x="712" y="44" text-anchor="end" font-size="10.5" font-weight="600" fill="var(--ink-muted)">Pasta dedicada · Horas ou dias</text>

          <!-- Col A: Management -->
          <rect x="248" y="66" width="138" height="146" rx="10" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-width="1.4" />
          <text x="317" y="88" text-anchor="middle" font-size="11.8" font-weight="700" fill="var(--ink-primary)">Coordenação</text>
          <rect x="259" y="99" width="116" height="26" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="317" y="116" text-anchor="middle" font-family="var(--font-mono)" font-size="10.5" font-weight="700" fill="var(--accent-blue)">Sentinel</text>
          <rect x="259" y="132" width="116" height="26" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="317" y="149" text-anchor="middle" font-family="var(--font-mono)" font-size="10.5" font-weight="700" fill="var(--accent-blue)">Orchestrator</text>
          <text x="317" y="179" text-anchor="middle" font-size="10.2" fill="var(--ink-secondary)">Divide marcos e</text>
          <text x="317" y="194" text-anchor="middle" font-size="10.2" fill="var(--ink-secondary)">renova o contexto</text>

          <line x1="386" y1="139" x2="402" y2="139" stroke="var(--accent-blue)" stroke-width="2" marker-end="url(#slash-arr-blue)" />

          <!-- Col B: Execution -->
          <rect x="406" y="66" width="138" height="146" rx="10" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.4" />
          <text x="475" y="88" text-anchor="middle" font-size="11.8" font-weight="700" fill="var(--ink-primary)">Execução</text>
          <rect x="417" y="99" width="116" height="26" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="475" y="116" text-anchor="middle" font-family="var(--font-mono)" font-size="10.5" font-weight="700" fill="var(--ink-primary)">Explorers</text>
          <rect x="417" y="132" width="116" height="26" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="475" y="149" text-anchor="middle" font-family="var(--font-mono)" font-size="10.5" font-weight="700" fill="var(--ink-primary)">Workers</text>
          <text x="475" y="179" text-anchor="middle" font-size="10.2" fill="var(--ink-secondary)">Arquivos exclusivos</text>
          <text x="475" y="194" text-anchor="middle" font-size="10.2" fill="var(--ink-secondary)">sem conflito</text>

          <line x1="544" y1="139" x2="560" y2="139" stroke="var(--accent-amber)" stroke-width="2" marker-end="url(#slash-arr-amber)" />

          <!-- Col C: Adversarial Verification -->
          <rect x="564" y="66" width="150" height="146" rx="10" fill="var(--accent-amber-soft)" stroke="var(--accent-amber)" stroke-width="1.6" />
          <text x="639" y="88" text-anchor="middle" font-size="11.8" font-weight="700" fill="var(--ink-primary)">Barreira Auditada</text>
          <rect x="575" y="99" width="128" height="24" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="639" y="115" text-anchor="middle" font-family="var(--font-mono)" font-size="10" font-weight="700" fill="var(--accent-amber)">Critic · Challenger</text>
          <rect x="575" y="129" width="128" height="24" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="639" y="145" text-anchor="middle" font-family="var(--font-mono)" font-size="10" font-weight="700" fill="var(--accent-green)">Auditor · Success</text>
          <text x="639" y="177" text-anchor="middle" font-size="10.2" fill="var(--ink-secondary)">Valida testes reais</text>
          <text x="639" y="192" text-anchor="middle" font-size="10.2" font-weight="700" fill="var(--accent-green)">antes de entregar ✓</text>
        </svg>
      `;
    }

    function renderSlashMode(idx, shouldFocusTab) {
      const modes = slashLab.modes;
      const clamped = Math.max(0, Math.min(modes.length - 1, idx));
      activeSlashIdx = clamped;
      const mode = modes[clamped];

      const tabBtns = Array.from(slashTabsEl.querySelectorAll(".slash-mode-tab"));
      tabBtns.forEach((btn, i) => {
        const active = i === clamped;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
        btn.setAttribute("tabindex", active ? "0" : "-1");
        if (active && shouldFocusTab) {
          btn.focus();
        }
      });

      if (slashScenariosEl) {
        Array.from(slashScenariosEl.querySelectorAll(".slash-scenario-btn")).forEach((btn) => {
          const isMatch = btn.dataset.modeId === mode.id;
          btn.classList.toggle("is-active", isMatch);
          btn.setAttribute("aria-pressed", String(isMatch));
        });
      }

      slashSvgEl.innerHTML = renderSlashSvg(mode.id);
      slashDetailEl.setAttribute("aria-labelledby", `slash-tab-${mode.id}`);
      slashDetailEl.innerHTML = `
        <div class="slash-detail-head">
          <div class="slash-detail-title-wrap">
            <span class="slash-detail-cmd">${escapeHtml(mode.command)}</span>
            <h5 class="slash-detail-title">${escapeHtml(mode.shortTitle)}</h5>
          </div>
          <div class="slash-detail-badges">
            <span class="gemini-hub-tier ${escapeHtml(mode.tierType)}">${escapeHtml(mode.tierLabel)}</span>
            <span class="slash-quota-pill">${escapeHtml(mode.quotaNote)}</span>
          </div>
        </div>

        <p class="slash-analogy-line">${escapeHtml(mode.analogy)}</p>
        <p class="slash-detail-summary">${escapeHtml(mode.summary)}</p>

        <ol class="slash-steps-mini">
          ${mode.howItWorks
            .map(
              (step, sIdx) => `
            <li>
              <span class="slash-step-badge" aria-hidden="true">${sIdx + 1}</span>
              <span>${escapeHtml(step)}</span>
            </li>
          `
            )
            .join("")}
        </ol>

        <div class="instr-dodont-grid">
          <div class="instr-dodont-card is-do">
            <span class="instr-dodont-label">✓ Quando vale muito a pena usar</span>
            <ul>
              ${mode.bestWhen.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
            </ul>
          </div>
          <div class="instr-dodont-card is-dont">
            <span class="instr-dodont-label">✕ Quando basta um modo mais simples</span>
            <ul>
              ${mode.skipWhen.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
            </ul>
          </div>
        </div>

        <div class="slash-prompt-box">
          <div class="slash-prompt-top">
            <span class="slash-prompt-label">${escapeHtml(mode.exampleLabel)}</span>
            <div class="slash-prompt-actions">
              <a class="era-ref-chip" href="${escapeHtml(mode.docUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(mode.docLabel)}</a>
              <button type="button" class="copy-btn trick-copy-mini" id="slash-copy-btn">Copiar prompt</button>
            </div>
          </div>
          <pre class="slash-prompt-code" id="slash-prompt-code">${escapeHtml(mode.examplePrompt)}</pre>
        </div>
      `;

      const copyBtn = document.getElementById("slash-copy-btn");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => {
          copyTextWithFeedback(mode.examplePrompt, copyBtn);
        });
      }

      if (slashCounterEl) {
        slashCounterEl.textContent = `Modo ${clamped + 1} de ${modes.length} · ${mode.command}`;
      }
      if (slashPrevBtn) {
        slashPrevBtn.disabled = clamped === 0;
      }
      if (slashNextBtn) {
        slashNextBtn.disabled = clamped === modes.length - 1;
      }
    }

    if (slashScenariosEl && Array.isArray(slashLab.scenarios)) {
      slashScenariosEl.innerHTML = slashLab.scenarios
        .map(
          (sc) => `
        <button type="button" class="slash-scenario-btn" data-mode-id="${escapeHtml(sc.modeId)}" aria-pressed="false">
          ${escapeHtml(sc.label)}
        </button>
      `
        )
        .join("");

      slashScenariosEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".slash-scenario-btn");
        if (!btn) return;
        const foundIdx = slashLab.modes.findIndex((m) => m.id === btn.dataset.modeId);
        if (foundIdx !== -1) {
          renderSlashMode(foundIdx, false);
        }
      });
    }

    slashTabsEl.innerHTML = slashLab.modes
      .map(
        (m, i) => `
      <button
        type="button"
        class="slash-mode-tab"
        id="slash-tab-${escapeHtml(m.id)}"
        role="tab"
        aria-selected="${i === 0}"
        aria-controls="slash-detail-panel"
        tabindex="${i === 0 ? "0" : "-1"}"
        data-slash-idx="${i}"
      >
        <span class="slash-tab-cmd">${escapeHtml(m.command)}</span>
        <span class="slash-tab-title">${escapeHtml(m.shortTitle)}</span>
        <span class="slash-tab-tier ${escapeHtml(m.tierType)}">${escapeHtml(m.tierLabel)}</span>
      </button>
    `
      )
      .join("");

    slashTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".slash-mode-tab");
      if (!btn || btn.dataset.slashIdx === undefined) return;
      renderSlashMode(Number(btn.dataset.slashIdx), false);
    });

    bindTablistKeyboard(slashTabsEl, ".slash-mode-tab", (_target, nextIdx) => {
      renderSlashMode(nextIdx, true);
    });

    if (slashPrevBtn) {
      slashPrevBtn.addEventListener("click", () => renderSlashMode(activeSlashIdx - 1, false));
    }
    if (slashNextBtn) {
      slashNextBtn.addEventListener("click", () => renderSlashMode(activeSlashIdx + 1, false));
    }

    renderSlashMode(0, false);
  }

  /* Cross-links: open specific instruction layer or <details> accordion when jumped to */
  document.addEventListener("click", (e) => {
    const layerLink = e.target.closest("a[data-open-layer]");
    if (layerLink && Array.isArray(DATA.instructionLayers)) {
      const targetLayerId = layerLink.getAttribute("data-open-layer");
      const foundIdx = DATA.instructionLayers.findIndex((l) => l.id === targetLayerId);
      if (foundIdx !== -1) {
        renderInstrLayer(foundIdx, false);
      }
    }

    const detailsLink = e.target.closest("a[data-open-details]");
    if (detailsLink) {
      const detailsId = detailsLink.getAttribute("data-open-details");
      const detailsEl = detailsId ? document.getElementById(detailsId) : null;
      if (detailsEl && detailsEl.tagName === "DETAILS") {
        detailsEl.open = true;
      }
    }
  });
})();
