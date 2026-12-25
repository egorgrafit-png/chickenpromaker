(function () {
  "use strict";

  const ZONE_VIGNETTE = "12561673";
  const SRC_VIGNETTE = "https://n6wxm.com/vignette.min.js";
  const ZONE_PUSH = "12561614";
  const SRC_PUSH = "https://nap5k.com/tag.min.js";
  const DIRECT_LINK = "https://uplcm.com/4/12561681";

  const START_DELAY_MS = 180000;
  const FREE_INTERVAL_MS = 420000;
  const PAID_INTERVAL_MS = 300000;
  const BOTTOM_REFRESH_MS = 60000;
  const ROULETTE_COST = 30;
  const ROULETTE_COOLDOWN_MS = 300000;

  const LS_LAST_AD = "ctp_last_interstitial_ts";
  const LS_ROULETTE_NEXT = "ctp_roulette_next_ts";
  const LS_GOLDEN_UNTIL = "ctp_golden_until_ts";

  const PRIZES = [
    { label: "15 Seeds", type: "seeds", value: 15, color: "#f59e0b" },
    { label: "Ad Skip", type: "skip", value: 1, color: "#3b82f6" },
    { label: "Free Spin", type: "freespin", value: 1, color: "#10b981" },
    { label: "70 Seeds", type: "seeds", value: 70, color: "#8b5cf6" },
    { label: "100 Seeds", type: "seeds", value: 100, color: "#ec4899" },
    { label: "Golden Chicken", type: "golden", value: 900000, color: "#eab308" }
  ];

  let appBootTime = Date.now();
  let freeSpinReady = false;
  let spinning = false;
  let currentAngle = 0;

  function isNoAdsMode() {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get("noads") === "1") return true;
    } catch (e) {}
    const goldenUntil = Number(localStorage.getItem(LS_GOLDEN_UNTIL) || 0);
    return Date.now() < goldenUntil;
  }

  function isPaidCanvasActive() {
    if (!window.state) return false;
    return Number(state.width || 32) > 64 || Number(state.height || 32) > 64;
  }

  function removeMonetagScripts() {
    ["mt-vignette-script", "mt-push-script"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    document.querySelectorAll("iframe, div").forEach(function (node) {
      const id = (node.id || "").toLowerCase();
      const cls = (typeof node.className === "string" ? node.className : "").toLowerCase();
      if (id.includes("monetag") || cls.includes("monetag") || id.includes("vignette")) {
        if (node.parentNode) node.parentNode.removeChild(node);
      }
    });
  }

  function injectZoneScript(id, zone, src) {
    if (isNoAdsMode()) return;
    const old = document.getElementById(id);
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const s = document.createElement("script");
    s.id = id;
    s.dataset.zone = zone;
    s.src = src;
    s.async = true;
    const target = [document.documentElement, document.body].filter(Boolean).pop();
    if (target) target.appendChild(s);
  }

  function triggerScheduledAds(force) {
    if (isNoAdsMode()) {
      removeMonetagScripts();
      return;
    }
    const now = Date.now();
    if (!force && now - appBootTime < START_DELAY_MS) return;

    const interval = isPaidCanvasActive() ? PAID_INTERVAL_MS : FREE_INTERVAL_MS;
    const lastTs = Number(localStorage.getItem(LS_LAST_AD) || 0);
    if (!force && now - lastTs < interval) return;

    localStorage.setItem(LS_LAST_AD, String(now));
    injectZoneScript("mt-vignette-script", ZONE_VIGNETTE, SRC_VIGNETTE);
    injectZoneScript("mt-push-script", ZONE_PUSH, SRC_PUSH);
  }

  function renderBottomBanner() {
    const dock = document.getElementById("bottomAdDock");
    if (!dock) return;
    if (isNoAdsMode()) {
      dock.style.display = "none";
      return;
    }
    dock.style.display = "flex";
    const promos = [
      { text: "Chicken TEXTURE Pro • Support Free Editor", btn: "OPEN" },
      { text: "Unlock HD Canvases & Animation Tools", btn: "SUPPORT" },
      { text: "Pixel Art Studio • Tap to Support Creator", btn: "BOOST" }
    ];
    const pick = promos[Math.floor(Date.now() / BOTTOM_REFRESH_MS) % promos.length];
    dock.innerHTML =
      '<span style="font-size:11px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
      pick.text +
      "</span>" +
      '<button type="button" id="btnBottomAdOpen" style="background:#f59e0b;color:#111827;border:none;border-radius:4px;padding:3px 9px;font-weight:700;font-size:11px;cursor:pointer;flex-shrink:0;">' +
      pick.btn +
      "</button>";

    const btn = document.getElementById("btnBottomAdOpen");
    if (btn) {
      btn.onclick = function () {
        window.open(DIRECT_LINK, "_blank", "noopener");
      };
    }
  }

  window.openAdDirectLink = function () {
    window.open(DIRECT_LINK, "_blank", "noopener");
  };

  window.renderExportAdSlot = function () {
    const slot = document.getElementById("exportAdSlot");
    if (!slot) return;
    if (isNoAdsMode()) {
      slot.innerHTML = '<div style="font-size:11px;color:#fbbf24;">Golden Chicken Active — Ad-Free Export!</div>';
      return;
    }
    slot.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#0f172a;border:1px solid #334155;border-radius:6px;">' +
      '<span style="font-size:11px;color:#e2e8f0;">Sponsor Link • Support Free Updates</span>' +
      '<button type="button" id="btnExportSponsor" style="background:#10b981;color:#052e16;border:none;border-radius:4px;padding:4px 10px;font-weight:700;font-size:11px;cursor:pointer;">Visit</button>' +
      "</div>";
    const b = document.getElementById("btnExportSponsor");
    if (b) {
      b.onclick = function () {
        window.open(DIRECT_LINK, "_blank", "noopener");
      };
    }
  };

  function drawRouletteWheel() {
    const canvas = document.getElementById("rouletteCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(cx, cy) - 6;
    const arc = (Math.PI * 2) / PRIZES.length;

    ctx.clearRect(0, 0, w, h);
    PRIZES.forEach(function (p, i) {
      const start = currentAngle + i * arc;
      const end = start + arc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + arc / 2);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(p.label, r - 12, 4);
      ctx.restore();
    });

    ctx.beginPath();
    ctx.moveTo(cx - 8, 2);
    ctx.lineTo(cx + 8, 2);
    ctx.lineTo(cx, 16);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }

  function updateRouletteButton() {
    const btn = document.getElementById("btnSpinRoulette");
    if (!btn) return;
    if (spinning) {
      btn.disabled = true;
      btn.textContent = "Spinning...";
      return;
    }
    if (freeSpinReady) {
      btn.disabled = false;
      btn.textContent = "Spin FREE!";
      return;
    }
    const nextTs = Number(localStorage.getItem(LS_ROULETTE_NEXT) || 0);
    const left = nextTs - Date.now();
    if (left > 0) {
      btn.disabled = true;
      const sec = Math.ceil(left / 1000);
      const m = Math.floor(sec / 60);
      const s = String(sec % 60).padStart(2, "0");
      btn.textContent = "Wait " + m + ":" + s;
    } else {
      btn.disabled = false;
      btn.textContent = "Spin (" + ROULETTE_COST + " Seeds)";
    }
  }

  function initRoulette() {
    drawRouletteWheel();
    updateRouletteButton();
    setInterval(updateRouletteButton, 1000);

    const btn = document.getElementById("btnSpinRoulette");
    const status = document.getElementById("rouletteResult");
    if (!btn) return;

    btn.onclick = function () {
      if (spinning) return;
      if (!freeSpinReady) {
        const nextTs = Number(localStorage.getItem(LS_ROULETTE_NEXT) || 0);
        if (Date.now() < nextTs) return;
        const seeds = window.state ? Number(state.seeds || 0) : 0;
        if (seeds < ROULETTE_COST) {
          if (status) status.textContent = "Need " + ROULETTE_COST + " Seeds!";
          return;
        }
        if (window.state) {
          state.seeds -= ROULETTE_COST;
          if (typeof saveState === "function") saveState();
          if (typeof updateTopBar === "function") updateTopBar();
        }
      } else {
        freeSpinReady = false;
      }

      spinning = true;
      updateRouletteButton();
      const winIdx = Math.floor(Math.random() * PRIZES.length);
      const arc = (Math.PI * 2) / PRIZES.length;
      const targetAngle = -Math.PI / 2 - (winIdx + 0.5) * arc + Math.PI * 10;
      const startAngle = currentAngle;
      const startTime = performance.now();
      const duration = 3000;

      function step(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        currentAngle = startAngle + (targetAngle - startAngle) * ease;
        drawRouletteWheel();
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          spinning = false;
          const prize = PRIZES[winIdx];
          if (prize.type === "seeds" && window.state) {
            state.seeds = (state.seeds || 0) + prize.value;
          } else if (prize.type === "skip" && window.state) {
            state.adSkips = (state.adSkips || 0) + prize.value;
          } else if (prize.type === "freespin") {
            freeSpinReady = true;
          } else if (prize.type === "golden") {
            localStorage.setItem(LS_GOLDEN_UNTIL, String(Date.now() + prize.value));
            removeMonetagScripts();
            renderBottomBanner();
          }
          if (!freeSpinReady) {
            localStorage.setItem(LS_ROULETTE_NEXT, String(Date.now() + ROULETTE_COOLDOWN_MS));
          }
          if (typeof saveState === "function") saveState();
          if (typeof updateTopBar === "function") updateTopBar();
          if (status) status.textContent = "Won: " + prize.label + "!";
          updateRouletteButton();
        }
      }
      requestAnimationFrame(step);
    };
  }

  function applyWorkspaceMargins() {
    const ws = document.getElementById("workspace") || document.querySelector(".workspace");
    if (ws) {
      ws.style.padding = "18px";
      ws.style.boxSizing = "border-box";
    }
  }

  function bootstrapApp() {
    const safeRun = function (fn) {
      try {
        if (typeof fn === "function") fn();
      } catch (err) {
        console.warn("[CTP SafeBoot]", err);
      }
    };

    safeRun(applyWorkspaceMargins);
    safeRun(function () { if (typeof loadState === "function") loadState(); });
    safeRun(function () { if (typeof initCanvas === "function") initCanvas(); });
    safeRun(function () { if (typeof initTools === "function") initTools(); });
    safeRun(function () { if (typeof initBrushes === "function") initBrushes(); });
    safeRun(function () { if (typeof initFrames === "function") initFrames(); });
    safeRun(function () { if (typeof initColorUI === "function") initColorUI(); });
    safeRun(function () { if (typeof bindUIControls === "function") bindUIControls(); });
    safeRun(function () { if (typeof initTextStudio === "function") initTextStudio(); });
    safeRun(function () { if (typeof initMediaImport === "function") initMediaImport(); });
    safeRun(function () { if (typeof initUIButtons === "function") initUIButtons(); });
    safeRun(initRoulette);
    safeRun(renderBottomBanner);

    setInterval(renderBottomBanner, BOTTOM_REFRESH_MS);
    setInterval(function () { triggerScheduledAds(false); }, 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrapApp);
  } else {
    bootstrapApp();
  }
})();
