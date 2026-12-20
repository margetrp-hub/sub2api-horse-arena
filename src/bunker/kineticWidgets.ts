/**
 * OHLao Craft UI v1.28.0 — Obsidian-Brass Kinetic Widgets (Zero Dependency)
 * Ported & tailored for OH! 薅乐马 3A 地下算力地堡:
 * - Zero hover size shift on cards/panels (pure optical rim-light + surface sheen)
 * - UiRollingNumber vertical digit slot-wheel odometer
 * - Spring-gliding segmented tab rail (.spring-seg)
 * - UiKineticRing multi-arc SVG spring ring
 * - UiMagneticWaffle proximity-ripple interactive dot matrix
 * - UiWaterfallBridge SVG yield decomposition chart
 * - Elastic milestone stage vector rail
 */

export interface KineticRingSlice {
  id: string;
  label: string;
  value: number;
  maxValue: number;
  countText: string;
  bonusText: string;
  color: string;
}

export interface WaffleCellItem {
  id: string;
  label: string;
  detail: string;
  statusText: string;
  category: string;
  state: "claimed" | "claimable" | "locked";
  color: string;
  actionAttr?: string;
}

export interface WaterfallStep {
  id: string;
  label: string;
  value: number;
  formattedValue: string;
  detail: string;
  isTotal?: boolean;
  color: string;
}

export interface MilestoneNode {
  id: string;
  shortLabel: string;
  title: string;
  target: number;
  reward: string;
  status: "claimed" | "claimable" | "locked";
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ============================================================================
   1. Delegated Specular Porcelain Rim-Light Tracker (Zero Per-Card Leak)
   ============================================================================ */
export function installCraftSpotlightTracker(root: HTMLElement): void {
  let activeCard: HTMLElement | null = null;
  let rafId = 0;
  let lastX = 0;
  let lastY = 0;

  const flush = () => {
    rafId = 0;
    if (!activeCard) return;
    const rect = activeCard.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    activeCard.style.setProperty("--ui-kx", `${(lastX - rect.left).toFixed(1)}px`);
    activeCard.style.setProperty("--ui-ky", `${(lastY - rect.top).toFixed(1)}px`);
  };

  root.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      const target = e.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>(".craft-surface") ?? null;
      if (!card) {
        activeCard = null;
        return;
      }
      activeCard = card;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(flush);
    },
    { passive: true },
  );
}

/* ============================================================================
   2. UiRollingNumber (Vertical Digit Slot-Wheel Odometer)
   ============================================================================ */
const DIGITS_HTML = "<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span>";

export function updateRollingNumber(host: HTMLElement, formatted: string): void {
  const prev = host.dataset.rollingVal;
  if (prev === formatted) return;
  host.dataset.rollingVal = formatted;
  host.setAttribute("aria-label", formatted);

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    host.textContent = formatted;
    return;
  }

  const chars = Array.from(formatted);
  const existingSlots = Array.from(host.children) as HTMLElement[];
  const needsRebuild =
    existingSlots.length !== chars.length ||
    chars.some((ch, i) => {
      const isDigit = ch >= "0" && ch <= "9";
      return existingSlots[i].dataset.kind !== (isDigit ? "d" : "s");
    });

  if (needsRebuild) {
    host.innerHTML = "";
    host.classList.add("ui-rolling-num");
    for (const ch of chars) {
      if (ch >= "0" && ch <= "9") {
        const slot = document.createElement("span");
        slot.className = "ui-rolling-slot";
        slot.dataset.kind = "d";
        const ribbon = document.createElement("span");
        ribbon.className = "ui-rolling-ribbon";
        ribbon.innerHTML = DIGITS_HTML;
        const digit = Number(ch);
        ribbon.style.transform = `translate3d(0, ${-digit * 10}%, 0)`;
        slot.appendChild(ribbon);
        host.appendChild(slot);
      } else {
        const st = document.createElement("span");
        st.className = "ui-rolling-static";
        st.dataset.kind = "s";
        st.textContent = ch;
        host.appendChild(st);
      }
    }
    return;
  }

  chars.forEach((ch, idx) => {
    const slot = existingSlots[idx];
    if (ch >= "0" && ch <= "9") {
      const ribbon = slot.firstElementChild as HTMLElement | null;
      if (ribbon) {
        ribbon.style.transform = `translate3d(0, ${-Number(ch) * 10}%, 0)`;
      }
    } else if (slot.textContent !== ch) {
      slot.textContent = ch;
    }
  });
}

/* ============================================================================
   3. Spring-Gliding Segmented Tab Rail Controller
   ============================================================================ */
interface SegRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const lastSegRects = new Map<string, SegRect>();

export function hydrateSpringSegments(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>("[data-spring-seg]").forEach((rail) => {
    const segId = rail.dataset.springSeg || "";
    const activeBtn = rail.querySelector<HTMLElement>('[data-active="true"]');
    const thumb = rail.querySelector<HTMLElement>(".spring-seg-thumb");
    if (!activeBtn || !thumb) return;

    const target: SegRect = {
      left: activeBtn.offsetLeft,
      top: activeBtn.offsetTop,
      width: activeBtn.offsetWidth,
      height: activeBtn.offsetHeight,
    };
    const prev = segId ? lastSegRects.get(segId) : undefined;
    if (segId) lastSegRects.set(segId, target);

    const applyRect = (r: SegRect) => {
      thumb.style.width = `${r.width}px`;
      thumb.style.height = `${r.height}px`;
      thumb.style.transform = `translate3d(${r.left}px, ${r.top}px, 0)`;
    };

    if (rail.scrollWidth > rail.clientWidth + 2) {
      activeBtn.scrollIntoView({ block: "nearest", inline: "center" });
    }

    if (prev && (Math.abs(prev.left - target.left) > 1 || Math.abs(prev.width - target.width) > 1 || Math.abs(prev.top - target.top) > 1)) {
      thumb.style.transition = "none";
      applyRect(prev);
      void thumb.offsetWidth;
      thumb.style.transition = "";
      requestAnimationFrame(() => applyRect(target));
    } else {
      thumb.style.transition = "none";
      applyRect(target);
      requestAnimationFrame(() => {
        thumb.style.transition = "";
      });
    }
  });
}

/* ============================================================================
   4. UiKineticRing (Multi-Arc Spring Luminous Ring for Codex Collection)
   ============================================================================ */
export function renderKineticRingHtml(
  slices: KineticRingSlice[],
  centerTitle: string,
  centerValue: string,
  centerSub: string,
): string {
  const radius = 58;
  const cx = 76;
  const cy = 76;
  const circumference = 2 * Math.PI * radius;
  const totalMax = Math.max(1, slices.reduce((s, x) => s + Math.max(1, x.maxValue), 0));
  const gap = slices.length > 1 ? 5 : 0;

  let offset = 0;
  const arcMeta = slices.map((sl) => {
    const share = Math.max(1, sl.maxValue) / totalMax;
    const segLen = share * circumference;
    const trackLen = Math.max(4, segLen - gap);
    const fillRatio = sl.maxValue > 0 ? Math.max(0, Math.min(1, sl.value / sl.maxValue)) : 0;
    const fillLen = sl.value > 0 ? Math.max(4, trackLen * fillRatio) : 0;
    const dashOffset = -offset;
    offset += segLen;
    return { sl, trackLen, fillLen, dashOffset, pct: Math.round(fillRatio * 100) };
  });

  return `
    <div class="craft-viz-card craft-surface" data-kinetic-ring data-default-title="${escHtml(centerTitle)}" data-default-val="${escHtml(centerValue)}" data-default-sub="${escHtml(centerSub)}">
      <div class="ui-kring">
        <div class="ui-kring-visual">
          <svg class="ui-kring-svg" viewBox="0 0 152 152" role="img" aria-label="图鉴收藏进度环图">
            <g transform="rotate(-90 ${cx} ${cy})">
              ${arcMeta
                .map(
                  (a) => `
                  <circle
                    cx="${cx}" cy="${cy}" r="${radius}"
                    fill="none"
                    stroke="rgba(217, 164, 78, 0.14)"
                    stroke-width="10"
                    stroke-linecap="round"
                    stroke-dasharray="${a.trackLen.toFixed(2)} ${(circumference - a.trackLen).toFixed(2)}"
                    stroke-dashoffset="${a.dashOffset.toFixed(2)}"
                  />
                  ${
                    a.fillLen > 0
                      ? `<circle
                          class="ui-kring-arc"
                          data-ring-id="${escHtml(a.sl.id)}"
                          data-title="${escHtml(a.sl.label)}"
                          data-val="${escHtml(a.sl.countText)}"
                          data-sub="${escHtml(a.sl.bonusText)}"
                          cx="${cx}" cy="${cy}" r="${radius}"
                          fill="none"
                          stroke="${a.sl.color}"
                          stroke-width="10"
                          stroke-linecap="round"
                          stroke-dasharray="${a.fillLen.toFixed(2)} ${(circumference - a.fillLen).toFixed(2)}"
                          stroke-dashoffset="${a.dashOffset.toFixed(2)}"
                        />`
                      : ""
                  }`,
                )
                .join("")}
            </g>
          </svg>
          <div class="ui-kring-center">
            <span class="ui-kring-center-lbl" data-ring-title>${escHtml(centerTitle)}</span>
            <span class="ui-kring-center-val" data-ring-val>${escHtml(centerValue)}</span>
            <span class="ui-kring-center-sub" data-ring-sub>${escHtml(centerSub)}</span>
          </div>
        </div>
        <ul class="ui-kring-legend">
          ${arcMeta
            .map(
              (a) => `
              <li class="ui-kring-row" data-ring-row="${escHtml(a.sl.id)}" data-title="${escHtml(a.sl.label)}" data-val="${escHtml(a.sl.countText)}" data-sub="${escHtml(a.sl.bonusText)}" tabindex="0">
                <span class="ui-kring-row-left">
                  <i class="ui-kring-dot" style="background:${a.sl.color}"></i>
                  <span class="ui-kring-row-name">${escHtml(a.sl.label)}</span>
                </span>
                <span class="ui-kring-row-right">
                  <span class="ui-kring-row-cnt">${escHtml(a.sl.countText)}</span>
                  <span class="ui-kring-row-bonus">${escHtml(a.sl.bonusText)}</span>
                </span>
              </li>`,
            )
            .join("")}
        </ul>
      </div>
    </div>`;
}

export function bindKineticRings(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>("[data-kinetic-ring]").forEach((root) => {
    const titleEl = root.querySelector<HTMLElement>("[data-ring-title]");
    const valEl = root.querySelector<HTMLElement>("[data-ring-val]");
    const subEl = root.querySelector<HTMLElement>("[data-ring-sub]");
    const arcs = Array.from(root.querySelectorAll<SVGCircleElement>("[data-ring-id]"));
    const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-ring-row]"));
    let pinnedId = "";

    const applyFocus = (activeId: string) => {
      if (!activeId) {
        if (titleEl) titleEl.textContent = root.dataset.defaultTitle || "";
        if (valEl) valEl.textContent = root.dataset.defaultVal || "";
        if (subEl) subEl.textContent = root.dataset.defaultSub || "";
        arcs.forEach((arc) => {
          arc.setAttribute("stroke-width", "10");
          arc.style.opacity = "1";
          arc.style.filter = "";
        });
        rows.forEach((row) => {
          row.dataset.hot = "false";
          row.dataset.dim = "false";
        });
        return;
      }

      const matchRow = rows.find((r) => r.dataset.ringRow === activeId);
      if (matchRow) {
        if (titleEl) titleEl.textContent = matchRow.dataset.title || "";
        if (valEl) valEl.textContent = matchRow.dataset.val || "";
        if (subEl) subEl.textContent = matchRow.dataset.sub || "";
      }

      arcs.forEach((arc) => {
        const hot = arc.dataset.ringId === activeId;
        arc.setAttribute("stroke-width", hot ? "14" : "9");
        arc.style.opacity = hot ? "1" : "0.34";
        arc.style.filter = hot ? "drop-shadow(0 0 8px currentColor)" : "";
      });
      rows.forEach((row) => {
        const hot = row.dataset.ringRow === activeId;
        row.dataset.hot = hot ? "true" : "false";
        row.dataset.dim = hot ? "false" : "true";
      });
    };

    const wire = (el: Element, id: string) => {
      el.addEventListener("pointerenter", () => applyFocus(id));
      el.addEventListener("pointerleave", () => applyFocus(pinnedId));
      el.addEventListener("click", () => {
        pinnedId = pinnedId === id ? "" : id;
        applyFocus(pinnedId);
      });
    };

    arcs.forEach((arc) => wire(arc, arc.dataset.ringId || ""));
    rows.forEach((row) => wire(row, row.dataset.ringRow || ""));
  });
}

/* ============================================================================
   5. UiMagneticWaffle (Interactive Proximity-Ripple Matrix)
   ============================================================================ */
export function renderMagneticWaffleHtml(options: {
  id: string;
  cols: number;
  title: string;
  heroValue: string;
  heroSub: string;
  cells: WaffleCellItem[];
  categories?: Array<{ id: string; label: string; countText: string; color: string }>;
}): string {
  const { id, cols, title, heroValue, heroSub, cells, categories = [] } = options;
  return `
    <div class="craft-viz-card craft-surface" data-waffle-root="${escHtml(id)}" data-cols="${cols}" data-default-title="${escHtml(title)}" data-default-val="${escHtml(heroValue)}" data-default-sub="${escHtml(heroSub)}">
      <div class="ui-waffle">
        <div class="ui-waffle-grid" data-waffle-grid style="grid-template-columns:repeat(${cols}, minmax(0, 1fr))">
          ${cells
            .map(
              (c, idx) => `
              <button
                type="button"
                class="ui-waffle-cell is-${c.state}"
                data-cell-idx="${idx}"
                data-cat="${escHtml(c.category)}"
                data-label="${escHtml(c.label)}"
                data-detail="${escHtml(c.detail)}"
                data-status="${escHtml(c.statusText)}"
                ${c.actionAttr ? c.actionAttr : ""}
                style="--cell-color:${c.color}"
                title="${escHtml(`${c.label} ${c.detail} (${c.statusText})`)}"
                aria-label="${escHtml(`${c.label} ${c.statusText}`)}"
              ></button>`,
            )
            .join("")}
        </div>
        <div class="ui-waffle-side">
          <div class="ui-waffle-hero">
            <div style="min-width:0">
              <div class="ui-waffle-hero-lbl" data-waffle-title>${escHtml(title)}</div>
              <div class="ui-waffle-hero-sub" data-waffle-sub>${escHtml(heroSub)}</div>
            </div>
            <div class="ui-waffle-hero-val" data-waffle-val>${escHtml(heroValue)}</div>
          </div>
          ${
            categories.length > 0
              ? `<div class="ui-waffle-cats">
                  ${categories
                    .map(
                      (cat) => `
                      <button type="button" class="ui-waffle-cat" data-waffle-cat="${escHtml(cat.id)}">
                        <span class="ui-kring-row-left">
                          <i class="ui-kring-dot" style="background:${cat.color}"></i>
                          <span>${escHtml(cat.label)}</span>
                        </span>
                        <span class="ui-waffle-cat-cnt">${escHtml(cat.countText)}</span>
                      </button>`,
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>
      </div>
    </div>`;
}

export function bindMagneticWaffles(container: HTMLElement): void {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  container.querySelectorAll<HTMLElement>("[data-waffle-root]").forEach((root) => {
    const cols = Number(root.dataset.cols || 10);
    const grid = root.querySelector<HTMLElement>("[data-waffle-grid]");
    const cells = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cell-idx]"));
    const catBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-waffle-cat]"));
    const titleEl = root.querySelector<HTMLElement>("[data-waffle-title]");
    const valEl = root.querySelector<HTMLElement>("[data-waffle-val]");
    const subEl = root.querySelector<HTMLElement>("[data-waffle-sub]");
    let activeCat = "";

    const resetHero = () => {
      if (titleEl) titleEl.textContent = root.dataset.defaultTitle || "";
      if (valEl) valEl.textContent = root.dataset.defaultVal || "";
      if (subEl) subEl.textContent = root.dataset.defaultSub || "";
    };

    const applyCatFilter = () => {
      cells.forEach((cell) => {
        const dim = Boolean(activeCat) && cell.dataset.cat !== activeCat;
        cell.dataset.dim = dim ? "true" : "false";
      });
      catBtns.forEach((b) => {
        const hot = b.dataset.waffleCat === activeCat;
        b.dataset.hot = hot ? "true" : "false";
        b.dataset.dim = Boolean(activeCat) && !hot ? "true" : "false";
      });
    };

    const clearRipple = () => {
      cells.forEach((cell) => {
        cell.style.transform = "";
        cell.style.filter = "";
      });
    };

    if (grid) {
      grid.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-cell-idx]");
        if (!target) return;
        const idx = Number(target.dataset.cellIdx);
        const r0 = Math.floor(idx / cols);
        const c0 = idx % cols;

        if (titleEl) titleEl.textContent = target.dataset.label || "";
        if (valEl) valEl.textContent = target.dataset.status || "";
        if (subEl) subEl.textContent = target.dataset.detail || "";

        if (reduced) return;
        for (let i = 0; i < cells.length; i += 1) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const dist = Math.hypot(r - r0, c - c0);
          if (dist < 2.2) {
            const strength = Math.max(0, 1 - dist / 2.2);
            const s = 1 + strength * 0.14;
            cells[i].style.transform = `scale(${s.toFixed(3)})`;
            cells[i].style.filter = `brightness(${(1 + strength * 0.28).toFixed(2)})`;
          } else {
            cells[i].style.transform = "";
            cells[i].style.filter = "";
          }
        }
      });

      grid.addEventListener("pointerleave", () => {
        clearRipple();
        resetHero();
      });
    }

    catBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.dataset.waffleCat || "";
        activeCat = activeCat === cat ? "" : cat;
        applyCatFilter();
      });
    });
  });
}

/* ============================================================================
   6. UiWaterfallBridge (Hourly Yield Decomposition SVG Chart)
   ============================================================================ */
export function renderYieldWaterfallHtml(steps: WaterfallStep[], title: string, defaultNote: string): string {
  const width = 520;
  const height = 162;
  const pad = { top: 24, right: 12, bottom: 26, left: 12 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let running = 0;
  const computed = steps.map((st) => {
    const start = st.isTotal ? 0 : running;
    const end = st.isTotal ? st.value : running + st.value;
    if (!st.isTotal) running = end;
    return { ...st, start, end };
  });

  const maxVal = Math.max(10, ...computed.map((c) => Math.max(c.start, c.end)));
  const sy = (v: number) => pad.top + plotH - (Math.max(0, v) / (maxVal * 1.12)) * plotH;
  const colW = plotW / Math.max(1, computed.length);
  const barW = Math.min(52, colW * 0.56);

  const bars = computed.map((item, idx) => {
    const cx = pad.left + idx * colW + colW / 2;
    const yTop = sy(Math.max(item.start, item.end));
    const yBot = sy(Math.min(item.start, item.end));
    const h = Math.max(item.value === 0 ? 3 : 6, yBot - yTop);
    return { ...item, cx, x: cx - barW / 2, y: yTop, width: barW, height: h };
  });

  const connectors = bars.slice(0, -1).map((b, i) => ({
    x1: b.x + b.width,
    x2: bars[i + 1].x,
    y: sy(b.end),
  }));

  return `
    <div class="craft-viz-card craft-surface" data-wf-root data-default-note="${escHtml(defaultNote)}">
      <div class="ui-wf-head">
        <span class="ui-wf-title">${escHtml(title)}</span>
        <span class="ui-wf-note" data-wf-note>${escHtml(defaultNote)}</span>
      </div>
      <svg class="ui-waterfall-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escHtml(title)}">
        <line x1="${pad.left}" y1="${(pad.top + plotH).toFixed(1)}" x2="${width - pad.right}" y2="${(pad.top + plotH).toFixed(1)}" stroke="rgba(217, 164, 78, 0.24)" stroke-width="1" />
        ${connectors
          .map(
            (cn) => `<line x1="${cn.x1.toFixed(1)}" y1="${cn.y.toFixed(1)}" x2="${cn.x2.toFixed(1)}" y2="${cn.y.toFixed(1)}" stroke="rgba(217, 164, 78, 0.3)" stroke-width="1" stroke-dasharray="3 3" />`,
          )
          .join("")}
        ${bars
          .map(
            (b) => `
            <g class="ui-waterfall-bar" data-wf-bar data-note="${escHtml(`${b.label} ${b.formattedValue} (${b.detail})`)}">
              <rect x="${(b.cx - colW / 2).toFixed(1)}" y="${pad.top}" width="${colW.toFixed(1)}" height="${(plotH + pad.bottom).toFixed(1)}" fill="transparent" />
              <rect class="ui-wf-bar-rect" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.width.toFixed(1)}" height="${b.height.toFixed(1)}" rx="5" fill="${b.color}" fill-opacity="${b.isTotal ? "0.92" : "0.82"}" />
              <text x="${b.cx.toFixed(1)}" y="${Math.max(12, b.y - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#f8ecd4">${escHtml(b.formattedValue)}</text>
              <text x="${b.cx.toFixed(1)}" y="${(height - 7).toFixed(1)}" text-anchor="middle" font-size="11" fill="#d8c3a2">${escHtml(b.label)}</text>
            </g>`,
          )
          .join("")}
      </svg>
    </div>`;
}

export function bindWaterfallCharts(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>("[data-wf-root]").forEach((root) => {
    const noteEl = root.querySelector<HTMLElement>("[data-wf-note]");
    const bars = Array.from(root.querySelectorAll<SVGGElement>("[data-wf-bar]"));
    const defNote = root.dataset.defaultNote || "";

    bars.forEach((bar) => {
      bar.addEventListener("pointerenter", () => {
        if (noteEl) noteEl.textContent = bar.dataset.note || defNote;
        bars.forEach((other) => {
          const rect = other.querySelector<SVGRectElement>(".ui-wf-bar-rect");
          if (rect) rect.style.opacity = other === bar ? "1" : "0.45";
          other.style.opacity = other === bar ? "1" : "0.78";
        });
      });
      bar.addEventListener("pointerleave", () => {
        if (noteEl) noteEl.textContent = defNote;
        bars.forEach((other) => {
          const rect = other.querySelector<SVGRectElement>(".ui-wf-bar-rect");
          if (rect) rect.style.opacity = "1";
          other.style.opacity = "1";
        });
      });
    });
  });
}

/* ============================================================================
   7. Elastic Milestone Vector Rail (Wonder Co-op / Station Airdrops / Overclock)
   ============================================================================ */
export function renderMilestoneRailHtml(
  nodes: MilestoneNode[],
  currentVal: number,
  maxVal: number,
  summaryLeft: string,
  summaryRight: string,
): string {
  const safeMax = Math.max(1, maxVal);
  let fillPct = Math.max(0, Math.min(100, (currentVal / safeMax) * 100));
  if (nodes.length > 0) {
    const targets = nodes.map((n) => Math.max(1, n.target));
    const stepPct = 100 / nodes.length;
    let prevT = 0;
    fillPct = 100;
    for (let i = 0; i < targets.length; i += 1) {
      const t = targets[i];
      if (currentVal <= t) {
        const segRatio = Math.max(0, Math.min(1, (currentVal - prevT) / Math.max(1, t - prevT)));
        fillPct = i * stepPct + segRatio * stepPct;
        break;
      }
      prevT = t;
    }
  }

  return `
    <div class="craft-viz-card craft-surface" data-rail-root data-default-left="${escHtml(summaryLeft)}" data-default-right="${escHtml(summaryRight)}">
      <div class="ui-rail-head">
        <span class="ui-rail-left" data-rail-left>${escHtml(summaryLeft)}</span>
        <span class="ui-rail-right" data-rail-right>${escHtml(summaryRight)}</span>
      </div>
      <div class="ui-rail-track">
        <div class="ui-rail-base"></div>
        <div class="ui-rail-fill" style="width:${fillPct.toFixed(1)}%"></div>
        ${nodes
          .map((n, idx) => {
            const pct = nodes.length <= 1 ? 100 : ((idx + 1) / nodes.length) * 100;
            return `
              <button
                type="button"
                class="ui-rail-node is-${n.status}"
                style="left:${Math.min(97, Math.max(6, pct)).toFixed(1)}%"
                data-rail-node
                data-left="${escHtml(`${n.title} 目标 ${n.shortLabel}`)}"
                data-right="${escHtml(n.reward)}"
                aria-label="${escHtml(`${n.title} ${n.reward}`)}"
              >
                <span class="ui-rail-dot"></span>
                <span class="ui-rail-tag">${escHtml(n.shortLabel)}</span>
              </button>`;
          })
          .join("")}
      </div>
    </div>`;
}

export function bindMilestoneRails(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>("[data-rail-root]").forEach((root) => {
    const leftEl = root.querySelector<HTMLElement>("[data-rail-left]");
    const rightEl = root.querySelector<HTMLElement>("[data-rail-right]");
    const defLeft = root.dataset.defaultLeft || "";
    const defRight = root.dataset.defaultRight || "";

    root.querySelectorAll<HTMLElement>("[data-rail-node]").forEach((node) => {
      node.addEventListener("pointerenter", () => {
        if (leftEl) leftEl.textContent = node.dataset.left || defLeft;
        if (rightEl) rightEl.textContent = node.dataset.right || defRight;
      });
      node.addEventListener("pointerleave", () => {
        if (leftEl) leftEl.textContent = defLeft;
        if (rightEl) rightEl.textContent = defRight;
      });
    });
  });
}
