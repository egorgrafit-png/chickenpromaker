(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});
  window.APP = CTP;

  CTP.STORAGE_KEY = "crafttex_pro_state_v3";
  CTP.PROJECTS_KEY = "crafttex_pro_projects_v3";
  CTP.MAX_LAYERS = 8;
  CTP.MAX_PROJECTS = 32;
  CTP.MAX_HISTORY = 25;

  CTP.PALETTES = {
    minecraft: ["#1d1d21", "#b02e26", "#5e7c16", "#835432", "#3c44aa", "#8932b8", "#169c9c", "#9d9d97", "#474f52", "#f38baa", "#80c71f", "#fed83d", "#3ab3da", "#c74ebd", "#f9801d", "#f9fffe"],
    terracotta: ["#d1b1a1", "#a15325", "#95576c", "#565a5b", "#4c3223", "#4c522a", "#8e3c2e", "#251610", "#e0c3b6", "#b86b3a", "#706b8a", "#372936"],
    wood: ["#9c7f4e", "#6b502a", "#b8945f", "#4a3319", "#c7a876", "#856339", "#332211", "#d9bc8c"],
    stone: ["#7d7d7d", "#686868", "#8f8f8f", "#525252", "#a3a3a3", "#3d3d3d", "#b8b8b8", "#2b2b2b"],
    neon: ["#ff0055", "#00ff99", "#00ccff", "#ffdd00", "#aa00ff", "#ff6600", "#ffffff", "#0b0f19"]
  };

  CTP.PRESETS = [
    { w: 16, h: 16, label: "16x16 Block / Item", cost: 0, mins: 0 },
    { w: 32, h: 32, label: "32x32 Faithful", cost: 0, mins: 0 },
    { w: 64, h: 32, label: "64x32 Classic Skin", cost: 40, mins: 6 },
    { w: 64, h: 64, label: "64x64 HD Skin / Texture", cost: 60, mins: 8 },
    { w: 128, h: 128, label: "128x128 Ultra HD", cost: 120, mins: 12 },
    { w: 256, h: 256, label: "256x256 Realism", cost: 220, mins: 15 },
    { w: 512, h: 512, label: "512x512 Extreme", cost: 400, mins: 20 }
  ];

  CTP.state = {
    w: 32,
    h: 32,
    zoom: 12,
    panX: 20,
    panY: 20,
    tool: "brush",
    brushSize: 1,
    brushShape: "round",
    airDensity: 45,
    sym: "off",
    showGrid: true,
    showTile: false,
    color: { r: 245, g: 158, b: 11, a: 255 },
    hsv: { h: 38, s: 0.95, v: 0.96 },
    recentColors: ["#f59e0b", "#ffffff", "#000000", "#10b981", "#3b82f6", "#ef4444"],
    layers: [],
    activeLayerIndex: 0,
    history: [],
    selection: null,
    clipboard: null,
    stampCanvas: null,
    seeds: 120,
    adSkips: 2,
    canvasExpireAt: 0,
    goldenExpireAt: 0,
    rouletteNextAt: 0,
    lastDailyDate: "",
    exportScale: 4,
    activeProjectSlot: 0
  };

  window.state = CTP.state;
  window.AppState = CTP.state;

  var renderPending = false;
  var toastTimer = null;

  CTP.clampInt = function (v, min, max, fallback) {
    var n = parseInt(v, 10);
    if (isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };

  CTP.rgbaToCss = function (c) {
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + (c.a / 255).toFixed(3) + ")";
  };

  CTP.rgbaToHex = function (c) {
    function h(n) { return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0"); }
    return "#" + h(c.r) + h(c.g) + h(c.b);
  };

  CTP.hexToRgba = function (hex, alpha) {
    var clean = String(hex || "#000000").replace("#", "");
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    var num = parseInt(clean, 16) || 0;
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
      a: alpha !== undefined ? alpha : 255
    };
  };

  CTP.showToast = function (msg) {
    var el = document.getElementById("toastBanner");
    if (!el) {
      el = document.createElement("div");
      el.id = "toastBanner";
      el.style.cssText = "position:fixed;bottom:110px;left:50%;transform:translateX(-50%);background:#1e293b;color:#f8fafc;border:1px solid #f59e0b;padding:7px 14px;border-radius:8px;font-size:12px;font-weight:700;z-index:999;pointer-events:none;transition:opacity 0.2s;";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.opacity = "0"; }, 2200);
  };

  CTP.addRecentColor = function (col) {
    var hex = CTP.rgbaToHex(col);
    var list = CTP.state.recentColors.filter(function (x) { return x.toLowerCase() !== hex.toLowerCase(); });
    list.unshift(hex);
    if (list.length > 14) list.length = 14;
    CTP.state.recentColors = list;
    if (typeof CTP.renderRecentColors === "function") CTP.renderRecentColors();
  };

  CTP.addSeeds = function (delta) {
    CTP.state.seeds = Math.max(0, CTP.clampInt(CTP.state.seeds + delta, 0, 999999, 0));
    CTP.updateTopBadges();
  };

  CTP.updateTopBadges = function () {
    var s = CTP.state;
    var sb = document.getElementById("seedsBadge");
    var sk = document.getElementById("skipsBadge");
    var tm = document.getElementById("timerBadge");
    var gb = document.getElementById("goldenBadge");

    if (sb) sb.textContent = "Seeds: " + s.seeds;
    if (sk) sk.textContent = "Ad Skips: " + s.adSkips;

    if (tm) {
      if (s.w <= 32 && s.h <= 32) {
        tm.textContent = s.w + "x" + s.h + " FREE";
        tm.style.color = "#34d399";
      } else {
        var left = Math.max(0, s.canvasExpireAt - Date.now());
        var sec = Math.ceil(left / 1000);
        tm.textContent = s.w + "x" + s.h + " (" + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0") + ")";
        tm.style.color = sec < 30 ? "#f87171" : "#fbbf24";
      }
    }

    if (gb) {
      var gLeft = (s.goldenExpireAt || 0) - Date.now();
      if (gLeft > 0) {
        gb.style.display = "inline-block";
        gb.textContent = "Golden: " + Math.ceil(gLeft / 60000) + "m";
      } else {
        gb.style.display = "none";
      }
    }
  };

  CTP.createLayerObject = function (w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return {
      canvas: c,
      ctx: ctx,
      visible: true,
      opacity: 100
    };
  };

  CTP.getActiveLayer = function () {
    var s = CTP.state;
    if (!s.layers.length) {
      s.layers.push(CTP.createLayerObject(s.w, s.h));
      s.activeLayerIndex = 0;
    }
    if (s.activeLayerIndex < 0 || s.activeLayerIndex >= s.layers.length) {
      s.activeLayerIndex = 0;
    }
    return s.layers[s.activeLayerIndex];
  };

  CTP.resizeStageDOM = function () {
    var s = CTP.state;
    var stage = document.getElementById("canvasStage");
    var mc = document.getElementById("mainCanvas");
    var oc = document.getElementById("overlayCanvas");
    var gc = document.getElementById("gridCanvas");
    if (stage) {
      stage.style.width = s.w + "px";
      stage.style.height = s.h + "px";
    }
    [mc, oc, gc].forEach(function (c) {
      if (c && (c.width !== s.w || c.height !== s.h)) {
        c.width = s.w;
        c.height = s.h;
      }
    });
  };

  CTP.fitCanvasToWorkspace = function () {
    var ws = document.getElementById("workspace");
    var s = CTP.state;
    if (!ws) return;
    var rect = ws.getBoundingClientRect();
    var pad = 24;
    var availW = Math.max(60, rect.width - pad * 2);
    var availH = Math.max(60, rect.height - pad * 2);
    s.zoom = Math.max(0.5, Math.min(32, Math.min(availW / s.w, availH / s.h)));
    s.panX = Math.round((rect.width - s.w * s.zoom) / 2);
    s.panY = Math.round((rect.height - s.h * s.zoom) / 2);
    CTP.applyTransform();
    CTP.drawGridAndGuides();
  };

  CTP.applyTransform = function () {
    var stage = document.getElementById("canvasStage");
    var s = CTP.state;
    if (stage) {
      stage.style.transform = "translate3d(" + s.panX + "px," + s.panY + "px,0) scale(" + s.zoom + ")";
    }
  };

  CTP.screenToPixel = function (clientX, clientY) {
    var ws = document.getElementById("workspace");
    var s = CTP.state;
    if (!ws) return { x: 0, y: 0 };
    var rect = ws.getBoundingClientRect();
    var lx = clientX - rect.left;
    var ly = clientY - rect.top;
    var px = Math.floor((lx - s.panX) / s.zoom);
    var py = Math.floor((ly - s.panY) / s.zoom);
    return { x: px, y: py };
  };

  CTP.clearOverlay = function () {
    var oc = document.getElementById("overlayCanvas");
    if (!oc) return;
    oc.getContext("2d").clearRect(0, 0, oc.width, oc.height);
  };

  CTP.compositeLayers = function () {
    var s = CTP.state;
    var mc = document.getElementById("mainCanvas");
    if (!mc) return;
    var ctx = mc.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, s.w, s.h);

    for (var i = 0; i < s.layers.length; i++) {
      var l = s.layers[i];
      if (!l.visible) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, l.opacity / 100));
      ctx.drawImage(l.canvas, 0, 0);
      ctx.restore();
    }

    var tileBox = document.getElementById("tilePreviewBox");
    var tileC = document.getElementById("tilePreviewCanvas");
    if (tileBox && tileC) {
      tileBox.classList.toggle("visible", !!s.showTile);
      if (s.showTile) {
        var tctx = tileC.getContext("2d");
        tctx.imageSmoothingEnabled = false;
        tctx.clearRect(0, 0, tileC.width, tileC.height);
        var cellW = tileC.width / 3;
        var cellH = tileC.height / 3;
        for (var ty = 0; ty < 3; ty++) {
          for (var tx = 0; tx < 3; tx++) {
            tctx.drawImage(mc, tx * cellW, ty * cellH, cellW, cellH);
          }
        }
      }
    }
  };

  CTP.requestRender = function () {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(function () {
      renderPending = false;
      CTP.compositeLayers();
    });
  };

  CTP.drawGridAndGuides = function () {
    var gc = document.getElementById("gridCanvas");
    var s = CTP.state;
    if (!gc) return;
    var ctx = gc.getContext("2d");
    ctx.clearRect(0, 0, s.w, s.h);

    if (s.showGrid && s.zoom >= 4) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = Math.max(0.03, 1 / s.zoom);
      ctx.beginPath();
      for (var x = 1; x < s.w; x++) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, s.h);
      }
      for (var y = 1; y < s.h; y++) {
        ctx.moveTo(0, y);
        ctx.lineTo(s.w, y);
      }
      ctx.stroke();
    }

    if (s.sym === "x" || s.sym === "on") {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = Math.max(0.08, 2 / s.zoom);
      ctx.beginPath();
      ctx.moveTo(s.w / 2, 0);
      ctx.lineTo(s.w / 2, s.h);
      ctx.stroke();
    }

    if (s.selection && s.selection.w > 0 && s.selection.h > 0) {
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = Math.max(0.1, 2 / s.zoom);
      ctx.strokeRect(s.selection.x, s.selection.y, s.selection.w, s.selection.h);
    }
  };

  CTP.pushHistory = function () {
    var s = CTP.state;
    var snap = s.layers.map(function (l) {
      return {
        data: l.ctx.getImageData(0, 0, s.w, s.h),
        visible: l.visible,
        opacity: l.opacity
      };
    });
    s.history.push({
      layers: snap,
      activeLayerIndex: s.activeLayerIndex
    });
    if (s.history.length > CTP.MAX_HISTORY) s.history.shift();
  };

  CTP.undo = function () {
    var s = CTP.state;
    if (!s.history.length) {
      CTP.showToast("Nothing to undo");
      return;
    }
    var prev = s.history.pop();
    s.layers = prev.layers.map(function (item) {
      var l = CTP.createLayerObject(s.w, s.h);
      l.ctx.putImageData(item.data, 0, 0);
      l.visible = item.visible;
      l.opacity = item.opacity;
      return l;
    });
    s.activeLayerIndex = Math.min(prev.activeLayerIndex, s.layers.length - 1);
    CTP.compositeLayers();
    CTP.saveState(false);
    CTP.showToast("Undone");
  };

  CTP.renderLayersList = function () {
    var list = document.getElementById("layersList");
    var s = CTP.state;
    if (!list) return;
    list.innerHTML = "";

    for (var i = s.layers.length - 1; i >= 0; i--) {
      (function (idx) {
        var l = s.layers[idx];
        var row = document.createElement("div");
        row.className = "list-item" + (idx === s.activeLayerIndex ? " active-item" : "");

        var left = document.createElement("div");
        left.style.cssText = "display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;";

        var thumb = document.createElement("canvas");
        thumb.width = 28;
        thumb.height = 28;
        thumb.style.cssText = "width:28px;height:28px;border:1px solid #475569;border-radius:4px;image-rendering:pixelated;background:#090d16;";
        var tctx = thumb.getContext("2d");
        tctx.imageSmoothingEnabled = false;
        tctx.drawImage(l.canvas, 0, 0, 28, 28);

        var numBadge = document.createElement("span");
        numBadge.style.cssText = "font-weight:800;font-size:13px;color:" + (idx === s.activeLayerIndex ? "#fbbf24" : "#f1f5f9") + ";";
        numBadge.textContent = "#" + (idx + 1);

        left.appendChild(thumb);
        left.appendChild(numBadge);
        left.addEventListener("click", function () {
          s.activeLayerIndex = idx;
          CTP.renderLayersList();
        });

        var controls = document.createElement("div");
        controls.style.cssText = "display:flex;align-items:center;gap:5px;";

        var visBtn = document.createElement("button");
        visBtn.className = "sm-btn" + (l.visible ? " active" : "");
        visBtn.textContent = l.visible ? "ON" : "OFF";
        visBtn.addEventListener("click", function () {
          l.visible = !l.visible;
          CTP.compositeLayers();
          CTP.renderLayersList();
          CTP.saveState(false);
        });

        var opInput = document.createElement("input");
        opInput.type = "number";
        opInput.min = "0";
        opInput.max = "100";
        opInput.value = String(l.opacity);
        opInput.style.width = "52px";
        opInput.title = "Opacity %";
        opInput.addEventListener("change", function () {
          l.opacity = CTP.clampInt(opInput.value, 0, 100, 100);
          CTP.compositeLayers();
          CTP.saveState(false);
        });

        var delBtn = document.createElement("button");
        delBtn.className = "sm-btn danger";
        delBtn.textContent = "X";
        delBtn.disabled = s.layers.length <= 1;
        delBtn.addEventListener("click", function () {
          if (s.layers.length <= 1) return;
          CTP.pushHistory();
          s.layers.splice(idx, 1);
          s.activeLayerIndex = Math.max(0, Math.min(s.activeLayerIndex, s.layers.length - 1));
          CTP.compositeLayers();
          CTP.renderLayersList();
          CTP.saveState(false);
        });

        controls.appendChild(visBtn);
        controls.appendChild(opInput);
        controls.appendChild(delBtn);

        row.appendChild(left);
        row.appendChild(controls);
        list.appendChild(row);
      })(i);
    }
  };

  CTP.addLayer = function () {
    var s = CTP.state;
    if (s.layers.length >= CTP.MAX_LAYERS) {
      CTP.showToast("Max " + CTP.MAX_LAYERS + " layers");
      return;
    }
    CTP.pushHistory();
    s.layers.push(CTP.createLayerObject(s.w, s.h));
    s.activeLayerIndex = s.layers.length - 1;
    CTP.renderLayersList();
    CTP.saveState(false);
  };

  CTP.mergeLayerDown = function () {
    var s = CTP.state;
    if (s.activeLayerIndex <= 0) {
      CTP.showToast("Bottom layer selected");
      return;
    }
    CTP.pushHistory();
    var top = s.layers[s.activeLayerIndex];
    var bot = s.layers[s.activeLayerIndex - 1];
    bot.ctx.save();
    bot.ctx.globalAlpha = top.opacity / 100;
    bot.ctx.drawImage(top.canvas, 0, 0);
    bot.ctx.restore();
    s.layers.splice(s.activeLayerIndex, 1);
    s.activeLayerIndex -= 1;
    CTP.compositeLayers();
    CTP.renderLayersList();
    CTP.saveState(false);
    CTP.showToast("Merged down");
  };

  CTP.calculateCustomCanvasPrice = function (w, h) {
    if (w <= 32 && h <= 32) return { free: true, cost: 0, mins: 0 };
    var area = w * h;
    if (area <= 4096) return { free: false, cost: 60, mins: 8 };
    if (area <= 16384) return { free: false, cost: 120, mins: 12 };
    if (area <= 65536) return { free: false, cost: 220, mins: 15 };
    return { free: false, cost: 400, mins: 20 };
  };

  CTP.applyCanvasChoice = function (w, h, cost, isPaid, mins) {
    var s = CTP.state;
    if (isPaid && cost > 0) {
      if (s.seeds < cost) {
        CTP.showToast("Need " + cost + " Seeds!");
        return;
      }
      CTP.addSeeds(-cost);
      s.canvasExpireAt = Date.now() + (mins || 8) * 60 * 1000;
    } else {
      s.canvasExpireAt = 0;
    }

    s.w = w;
    s.h = h;
    s.history = [];
    s.selection = null;
    s.layers = [CTP.createLayerObject(w, h)];
    s.activeLayerIndex = 0;

    CTP.resizeStageDOM();
    CTP.fitCanvasToWorkspace();
    CTP.compositeLayers();
    CTP.updateTopBadges();
    CTP.saveState(true);
    CTP.closeModal("modalCanvas");
    CTP.showToast("Canvas " + w + "x" + h + " ready!");
  };

  CTP.renderCanvasPresets = function () {
    var grid = document.getElementById("presetsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    CTP.PRESETS.forEach(function (p) {
      var btn = document.createElement("button");
      btn.className = "preset-btn" + (p.cost === 0 ? " free" : "");
      var title = document.createElement("strong");
      title.textContent = p.label;
      var sub = document.createElement("small");
      sub.textContent = p.cost === 0 ? "FREE Forever" : (p.cost + " Seeds (" + p.mins + "m HD)");
      btn.appendChild(title);
      btn.appendChild(sub);
      btn.addEventListener("click", function () {
        CTP.applyCanvasChoice(p.w, p.h, p.cost, p.cost > 0, p.mins);
      });
      grid.appendChild(btn);
    });
  };

  CTP.convertToFreeCanvas32 = function () {
    var s = CTP.state;
    var oldMc = document.getElementById("mainCanvas");
    var temp = document.createElement("canvas");
    temp.width = 32;
    temp.height = 32;
    var tctx = temp.getContext("2d");
    tctx.imageSmoothingEnabled = false;
    if (oldMc) tctx.drawImage(oldMc, 0, 0, 32, 32);

    s.w = 32;
    s.h = 32;
    s.canvasExpireAt = 0;
    s.history = [];
    var l = CTP.createLayerObject(32, 32);
    l.ctx.drawImage(temp, 0, 0);
    s.layers = [l];
    s.activeLayerIndex = 0;

    CTP.resizeStageDOM();
    CTP.fitCanvasToWorkspace();
    CTP.compositeLayers();
    CTP.updateTopBadges();
    CTP.saveState(true);
  };

  CTP.getAllProjects = function () {
    try {
      var raw = localStorage.getItem(CTP.PROJECTS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) arr = [];
      while (arr.length < CTP.MAX_PROJECTS) arr.push(null);
      return arr.slice(0, CTP.MAX_PROJECTS);
    } catch (e) {
      return new Array(CTP.MAX_PROJECTS).fill(null);
    }
  };

  CTP.getProjectSlots = function () {
    return CTP.getAllProjects();
  };

  CTP.saveProjectToSlot = function (slotIdx) {
    var s = CTP.state;
    var mc = document.getElementById("mainCanvas");
    if (!mc) return;
    CTP.compositeLayers();
    var slots = CTP.getAllProjects();
    slots[slotIdx] = {
      name: "Slot #" + (slotIdx + 1),
      w: s.w,
      h: s.h,
      dataUrl: mc.toDataURL("image/png"),
      updatedAt: Date.now()
    };
    try {
      localStorage.setItem(CTP.PROJECTS_KEY, JSON.stringify(slots));
      s.activeProjectSlot = slotIdx;
      CTP.renderProjectsList();
      CTP.showToast("Saved to Slot #" + (slotIdx + 1));
    } catch (e) {
      CTP.showToast("Storage full");
    }
  };

  CTP.loadProjectFromSlot = function (slotIdx) {
    var slots = CTP.getAllProjects();
    var proj = slots[slotIdx];
    if (!proj || !proj.dataUrl) return;
    var img = new Image();
    img.onload = function () {
      var s = CTP.state;
      s.w = proj.w || 32;
      s.h = proj.h || 32;
      if (s.w > 32 || s.h > 32) {
        s.canvasExpireAt = Date.now() + 4 * 60 * 1000;
      } else {
        s.canvasExpireAt = 0;
      }
      var l = CTP.createLayerObject(s.w, s.h);
      l.ctx.drawImage(img, 0, 0, s.w, s.h);
      s.layers = [l];
      s.activeLayerIndex = 0;
      s.history = [];
      s.activeProjectSlot = slotIdx;

      CTP.resizeStageDOM();
      CTP.fitCanvasToWorkspace();
      CTP.compositeLayers();
      CTP.updateTopBadges();
      CTP.saveState(true);
      CTP.closeModal("modalProjects");
      CTP.showToast("Loaded Slot #" + (slotIdx + 1));
    };
    img.src = proj.dataUrl;
  };

  CTP.renderProjectsList = function () {
    var container = document.getElementById("projectsList");
    if (!container) return;
    container.innerHTML = "";
    var slots = CTP.getAllProjects();

    slots.forEach(function (proj, idx) {
      var row = document.createElement("div");
      row.className = "list-item" + (idx === CTP.state.activeProjectSlot ? " active-item" : "");

      var info = document.createElement("div");
      info.style.cssText = "display:flex;align-items:center;gap:8px;";
      if (proj && proj.dataUrl) {
        var im = document.createElement("img");
        im.src = proj.dataUrl;
        im.style.cssText = "width:28px;height:28px;image-rendering:pixelated;border:1px solid #475569;border-radius:4px;";
        info.appendChild(im);
      }
      var txt = document.createElement("span");
      txt.style.fontSize = "12px";
      txt.textContent = proj ? ("#" + (idx + 1) + " (" + proj.w + "x" + proj.h + ")") : ("#" + (idx + 1) + " Empty");
      info.appendChild(txt);

      var btns = document.createElement("div");
      btns.style.cssText = "display:flex;gap:5px;";

      var saveB = document.createElement("button");
      saveB.className = "sm-btn primary";
      saveB.textContent = "Save";
      saveB.addEventListener("click", function () { CTP.saveProjectToSlot(idx); });

      var loadB = document.createElement("button");
      loadB.className = "sm-btn";
      loadB.textContent = "Load";
      loadB.disabled = !proj;
      loadB.addEventListener("click", function () { CTP.loadProjectFromSlot(idx); });

      btns.appendChild(saveB);
      btns.appendChild(loadB);
      row.appendChild(info);
      row.appendChild(btns);
      container.appendChild(row);
    });
  };
  CTP.renderProjectsList32 = CTP.renderProjectsList;

  CTP.updateExportPreview = function (scale) {
    var s = CTP.state;
    s.exportScale = CTP.clampInt(scale, 1, 16, 4);
    document.querySelectorAll(".exp-scale-btn").forEach(function (b) {
      b.classList.toggle("active", parseInt(b.dataset.scale, 10) === s.exportScale);
    });
    var info = document.getElementById("exportDimInfo");
    if (info) {
      info.textContent = "Output: " + (s.w * s.exportScale) + " x " + (s.h * s.exportScale) + " px (PNG)";
    }
  };

  CTP.downloadScaledPNG = function (scale) {
    var s = CTP.state;
    var sc = CTP.clampInt(scale, 1, 16, 4);
    CTP.compositeLayers();
    var mc = document.getElementById("mainCanvas");
    if (!mc) return;

    var out = document.createElement("canvas");
    out.width = s.w * sc;
    out.height = s.h * sc;
    var octx = out.getContext("2d");
    octx.imageSmoothingEnabled = false;
    octx.drawImage(mc, 0, 0, out.width, out.height);

    var a = document.createElement("a");
    a.download = "crafttex_" + s.w + "x" + s.h + "_" + sc + "x.png";
    a.href = out.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    CTP.showToast("PNG Downloaded!");
  };

  CTP.shiftCanvas = function (dx, dy) {
    var s = CTP.state;
    var l = CTP.getActiveLayer();
    CTP.pushHistory();
    var temp = document.createElement("canvas");
    temp.width = s.w;
    temp.height = s.h;
    var tctx = temp.getContext("2d");
    tctx.drawImage(l.canvas, 0, 0);
    l.ctx.clearRect(0, 0, s.w, s.h);
    l.ctx.drawImage(temp, dx, dy);
    l.ctx.drawImage(temp, dx - s.w, dy);
    CTP.compositeLayers();
    CTP.saveState(false);
  };

  CTP.rotateCanvas90 = function () {
    var s = CTP.state;
    if (s.w !== s.h) {
      CTP.showToast("Rotate works on square canvas");
      return;
    }
    var l = CTP.getActiveLayer();
    CTP.pushHistory();
    var temp = document.createElement("canvas");
    temp.width = s.w;
    temp.height = s.h;
    temp.getContext("2d").drawImage(l.canvas, 0, 0);
    l.ctx.clearRect(0, 0, s.w, s.h);
    l.ctx.save();
    l.ctx.translate(s.w / 2, s.h / 2);
    l.ctx.rotate(Math.PI / 2);
    l.ctx.drawImage(temp, -s.w / 2, -s.h / 2);
    l.ctx.restore();
    CTP.compositeLayers();
    CTP.saveState(false);
    CTP.showToast("Rotated 90°");
  };

  CTP.saveState = function (immediate) {
    var s = CTP.state;
    try {
      var payload = {
        w: s.w,
        h: s.h,
        seeds: s.seeds,
        adSkips: s.adSkips,
        canvasExpireAt: s.canvasExpireAt,
        goldenExpireAt: s.goldenExpireAt,
        rouletteNextAt: s.rouletteNextAt,
        lastDailyDate: s.lastDailyDate,
        recentColors: s.recentColors,
        activeLayerIndex: s.activeLayerIndex,
        layers: s.layers.map(function (l) {
          return {
            visible: l.visible,
            opacity: l.opacity,
            dataUrl: l.canvas.toDataURL("image/png")
          };
        })
      };
      localStorage.setItem(CTP.STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  };

  CTP.loadState = function () {
    var s = CTP.state;
    try {
      var raw = localStorage.getItem(CTP.STORAGE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      s.w = CTP.clampInt(data.w, 8, 3072, 32);
      s.h = CTP.clampInt(data.h, 8, 3072, 32);
      s.seeds = CTP.clampInt(data.seeds, 0, 999999, 120);
      s.adSkips = CTP.clampInt(data.adSkips, 0, 9999, 2);
      s.canvasExpireAt = data.canvasExpireAt || 0;
      s.goldenExpireAt = data.goldenExpireAt || 0;
      s.rouletteNextAt = data.rouletteNextAt || 0;
      s.lastDailyDate = data.lastDailyDate || "";
      if (Array.isArray(data.recentColors)) s.recentColors = data.recentColors;

      if (Array.isArray(data.layers) && data.layers.length) {
        s.layers = [];
        var loadedCount = 0;
        data.layers.forEach(function (item, idx) {
          var l = CTP.createLayerObject(s.w, s.h);
          l.visible = item.visible !== false;
          l.opacity = CTP.clampInt(item.opacity, 0, 100, 100);
          s.layers[idx] = l;
          if (item.dataUrl) {
            var im = new Image();
            im.onload = function () {
              l.ctx.drawImage(im, 0, 0, s.w, s.h);
              loadedCount++;
              if (loadedCount >= data.layers.length) CTP.compositeLayers();
            };
            im.src = item.dataUrl;
          }
        });
        s.activeLayerIndex = CTP.clampInt(data.activeLayerIndex, 0, s.layers.length - 1, 0);
        return true;
      }
    } catch (e) {}
    return false;
  };

  CTP.checkTimeLock = function () {
    var s = CTP.state;
    if (s.w > 32 || s.h > 32) {
      if (s.canvasExpireAt > 0 && Date.now() > s.canvasExpireAt) {
        var m = document.getElementById("modalTimeLock");
        if (m && !m.classList.contains("open")) {
          CTP.openModal("modalTimeLock");
        }
      }
    }
    CTP.updateTopBadges();
  };

  CTP.initCore = function () {
    var restored = CTP.loadState();
    if (!restored) {
      CTP.state.layers = [CTP.createLayerObject(CTP.state.w, CTP.state.h)];
      CTP.state.activeLayerIndex = 0;
    }
    CTP.resizeStageDOM();
    CTP.fitCanvasToWorkspace();
    CTP.compositeLayers();
    CTP.updateTopBadges();
    setInterval(CTP.checkTimeLock, 1000);
  };
})();
