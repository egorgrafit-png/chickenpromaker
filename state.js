(function () {
  window.PRESETS = [
    { id: "24", label: "24x24", w: 24, h: 24, cost: 0, free: true, mins: 0 },
    { id: "32", label: "32x32", w: 32, h: 32, cost: 0, free: true, mins: 0 },
    { id: "48", label: "48x48", w: 48, h: 48, cost: 0, free: true, mins: 0 },
    { id: "64", label: "64x64", w: 64, h: 64, cost: 0, free: true, mins: 0 },
    { id: "96", label: "96x96", w: 96, h: 96, cost: 15, free: false, mins: 20 },
    { id: "128", label: "128x128", w: 128, h: 128, cost: 25, free: false, mins: 20 },
    { id: "256", label: "256x256", w: 256, h: 256, cost: 40, free: false, mins: 15 },
    { id: "512", label: "512x512", w: 512, h: 512, cost: 65, free: false, mins: 15 },
    { id: "1024", label: "1024x1024", w: 1024, h: 1024, cost: 100, free: false, mins: 10 },
    { id: "2k", label: "2K (2048)", w: 2048, h: 2048, cost: 160, free: false, mins: 8 },
    { id: "3k", label: "3K (3072)", w: 3072, h: 3072, cost: 240, free: false, mins: 6 }
  ];

  window.PRIZES = [
    { label: "15 Seeds", type: "seeds", val: 15, weight: 32, color: "#1e293b" },
    { label: "Ad Skip", type: "skip", val: 1, weight: 22, color: "#0f766e" },
    { label: "Free Spin", type: "freespin", val: 1, weight: 18, color: "#1d4ed8" },
    { label: "70 Seeds", type: "seeds", val: 70, weight: 14, color: "#4338ca" },
    { label: "100 Seeds", type: "seeds", val: 100, weight: 9, color: "#b45309" },
    { label: "Golden Chicken", type: "golden", val: 15, weight: 5, color: "#f59e0b" }
  ];

  window.PALETTES = {
    minecraft: [
      "#4f7b29", "#699c38", "#866043", "#5c402b", "#7d7d7d", "#a6a6a6",
      "#4a4a4a", "#262626", "#3b6cd4", "#5c92f5", "#e8d282", "#c7ad58",
      "#b53228", "#e3691e", "#f5c242", "#ffffff"
    ],
    neon: [
      "#ff0055", "#ff3399", "#cc00ff", "#7700ff", "#0055ff", "#00ccff",
      "#00ffcc", "#00ff66", "#ccff00", "#ffee00", "#ff8800", "#ff2200",
      "#ffffff", "#94a3b8", "#1e293b", "#050811"
    ],
    goldfire: [
      "#fffbeb", "#fef08a", "#fde047", "#facc15", "#f59e0b", "#d97706",
      "#b45309", "#92400e", "#78350f", "#ef4444", "#dc2626", "#991b1b",
      "#450a0a", "#1c1917", "#57534e", "#a8a29e"
    ]
  };

  var STORAGE_KEY = "chicken_texture_pro_v4";
  var SLOTS_KEY = "chicken_texture_slots_v4";

  window.APP = {
    w: 32,
    h: 32,
    isPaidCanvas: false,
    canvasExpireAt: 0,
    goldenExpireAt: 0,
    seeds: 120,
    adSkips: 0,
    lastDailyDate: "",
    lastOfflineTick: Date.now(),
    rouletteNextAt: 0,
    freeSpins: 0,
    tool: "pencil",
    brushSize: 3,
    brushShape: "round",
    airDensity: 45,
    sym: "off",
    showGrid: true,
    showTile: true,
    color: { r: 245, g: 158, b: 11, a: 255 },
    recentColors: [
      "#f59e0b", "#ef4444", "#10b981", "#3b82f6",
      "#a855f7", "#ffffff", "#64748b", "#0f172a"
    ],
    layers: [],
    activeLayerIdx: 0,
    selection: null,
    clipboard: null,
    stampData: null,
    history: [],
    zoom: 10,
    panX: 0,
    panY: 0,
    lastSavedLayersRaw: null
  };

  window.rgbaToCss = function (c) {
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + (c.a / 255).toFixed(3) + ")";
  };

  window.rgbaToHex = function (c) {
    function h(n) { return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0"); }
    return "#" + h(c.r) + h(c.g) + h(c.b);
  };

  window.hexToRgba = function (hex, alpha) {
    var clean = hex.replace("#", "");
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var num = parseInt(clean, 16) || 0;
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
      a: typeof alpha === "number" ? alpha : 255
    };
  };

  window.addRecentColor = function (rgba) {
    var hex = window.rgbaToHex(rgba);
    var arr = APP.recentColors.filter(function (x) { return x.toLowerCase() !== hex.toLowerCase(); });
    arr.unshift(hex);
    if (arr.length > 8) arr.length = 8;
    APP.recentColors = arr;
    if (typeof window.renderRecentColors === "function") window.renderRecentColors();
  };

  window.calculateCustomCanvasPrice = function (w, h) {
    if (w <= 64 && h <= 64) {
      return { free: true, cost: 0, mins: 0 };
    }
    var area = w * h;
    var cost = Math.max(15, Math.min(260, Math.round(Math.sqrt(area) * 0.14)));
    var mins = area <= 256 * 256 ? 18 : (area <= 1024 * 1024 ? 12 : 7);
    return { free: false, cost: cost, mins: mins };
  };

  window.serializeLayers = function () {
    return APP.layers.map(function (l) {
      return {
        name: l.name,
        visible: l.visible,
        opacity: l.opacity,
        dataUrl: l.canvas.toDataURL("image/png")
      };
    });
  };

  window.saveState = function (skipLayers) {
    try {
      var payload = {
        w: APP.w,
        h: APP.h,
        isPaidCanvas: APP.isPaidCanvas,
        canvasExpireAt: APP.canvasExpireAt,
        goldenExpireAt: APP.goldenExpireAt,
        seeds: APP.seeds,
        adSkips: APP.adSkips,
        lastDailyDate: APP.lastDailyDate,
        lastOfflineTick: Date.now(),
        rouletteNextAt: APP.rouletteNextAt,
        freeSpins: APP.freeSpins,
        color: APP.color,
        recentColors: APP.recentColors,
        activeLayerIdx: APP.activeLayerIdx,
        layers: skipLayers && APP.lastSavedLayersRaw ? APP.lastSavedLayersRaw : window.serializeLayers()
      };
      APP.lastSavedLayersRaw = payload.layers;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  };

  window.loadState = function (onReady) {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) {}
    if (!raw) {
      if (typeof onReady === "function") onReady(null);
      return;
    }
    APP.w = raw.w || 32;
    APP.h = raw.h || 32;
    APP.isPaidCanvas = !!raw.isPaidCanvas;
    APP.canvasExpireAt = raw.canvasExpireAt || 0;
    APP.goldenExpireAt = raw.goldenExpireAt || 0;
    APP.seeds = typeof raw.seeds === "number" ? raw.seeds : 120;
    APP.adSkips = raw.adSkips || 0;
    APP.lastDailyDate = raw.lastDailyDate || "";
    APP.rouletteNextAt = raw.rouletteNextAt || 0;
    APP.freeSpins = raw.freeSpins || 0;
    if (raw.color) APP.color = raw.color;
    if (Array.isArray(raw.recentColors)) APP.recentColors = raw.recentColors;
    APP.activeLayerIdx = raw.activeLayerIdx || 0;

    var lastTick = raw.lastOfflineTick || Date.now();
    var elapsedMin = Math.floor((Date.now() - lastTick) / 60000);
    if (elapsedMin >= 15) {
      var ticks = Math.min(32, Math.floor(elapsedMin / 15));
      APP.seeds += ticks * 20;
    }
    APP.lastOfflineTick = Date.now();
    APP.lastSavedLayersRaw = raw.layers || null;

    if (typeof onReady === "function") onReady(raw.layers || null);
  };

  window.getProjectSlots = function () {
    try {
      var arr = JSON.parse(localStorage.getItem(SLOTS_KEY));
      if (Array.isArray(arr) && arr.length === 3) return arr;
    } catch (e) {}
    return [null, null, null];
  };

  window.saveProjectSlot = function (slotIdx, title) {
    var slots = window.getProjectSlots();
    slots[slotIdx] = {
      title: title || ("Project " + (slotIdx + 1)),
      w: APP.w,
      h: APP.h,
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      layers: window.serializeLayers()
    };
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(slots)); } catch (e) {}
  };

  window.deleteProjectSlot = function (slotIdx) {
    var slots = window.getProjectSlots();
    slots[slotIdx] = null;
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(slots)); } catch (e) {}
  };

  window.updateTopBadges = function () {
    var sEl = document.getElementById("seedsVal");
    var skEl = document.getElementById("skipsVal");
    var cBadge = document.getElementById("canvasTimerBadge");
    var gBadge = document.getElementById("goldenBadge");
    var gVal = document.getElementById("goldenTimerVal");

    if (sEl) sEl.textContent = APP.seeds;
    if (skEl) skEl.textContent = APP.adSkips;

    var now = Date.now();
    if (gBadge && gVal) {
      if (APP.goldenExpireAt > now) {
        gBadge.style.display = "inline-block";
        var gs = Math.ceil((APP.goldenExpireAt - now) / 1000);
        gVal.textContent = Math.floor(gs / 60) + ":" + String(gs % 60).padStart(2, "0");
      } else {
        gBadge.style.display = "none";
      }
    }

    if (cBadge) {
      if (!APP.isPaidCanvas || (APP.w <= 64 && APP.h <= 64)) {
        cBadge.textContent = "Free " + APP.w + "x" + APP.h;
      } else {
        var rem = Math.max(0, Math.ceil((APP.canvasExpireAt - now) / 1000));
        cBadge.textContent = APP.w + "x" + APP.h + " (" + Math.floor(rem / 60) + ":" + String(rem % 60).padStart(2, "0") + ")";
      }
    }
  };

  window.startTimers = function () {
    setInterval(function () {
      var now = Date.now();
      if (now - APP.lastOfflineTick >= 15 * 60 * 1000) {
        APP.seeds += 20;
        APP.lastOfflineTick = now;
        window.saveState(true);
      }
      if (APP.isPaidCanvas && (APP.w > 64 || APP.h > 64) && APP.canvasExpireAt > 0 && now >= APP.canvasExpireAt) {
        var lockModal = document.getElementById("modalTimeLock");
        if (lockModal && !lockModal.classList.contains("open")) {
          lockModal.classList.add("open");
        }
      }
      window.updateTopBadges();
    }, 1000);
  };
})();
