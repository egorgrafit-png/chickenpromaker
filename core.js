(function () {
  "use strict";

  var MAX_SEEDS = 999999;
  var STORAGE_KEY = "ctp_state_v5";
  var PROJECTS_KEY = "ctp_projects_32_v5";

  var CTP = window.CTP || (window.CTP = {});

  CTP.PRESETS = [
    { id: "24", label: "24x24", w: 24, h: 24, cost: 0, free: true, mins: 0 },
    { id: "32", label: "32x32", w: 32, h: 32, cost: 0, free: true, mins: 0 },
    { id: "48", label: "48x48", w: 48, h: 48, cost: 0, free: true, mins: 0 },
    { id: "64", label: "64x64", w: 64, h: 64, cost: 0, free: true, mins: 0 },
    { id: "96", label: "96x96", w: 96, h: 96, cost: 15, free: false, mins: 20 },
    { id: "128", label: "128x128", w: 128, h: 128, cost: 25, free: false, mins: 20 },
    { id: "256", label: "256x256", w: 256, h: 256, cost: 40, free: false, mins: 15 },
    { id: "512", label: "512x512", w: 512, h: 512, cost: 65, free: false, mins: 15 },
    { id: "1024", label: "1024x1024", w: 1024, h: 1024, cost: 100, free: false, mins: 10 },
    { id: "2048", label: "2048x2048", w: 2048, h: 2048, cost: 160, free: false, mins: 8 }
  ];

  CTP.PALETTES = {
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

  CTP.state = {
    w: 32,
    h: 32,
    isPaidCanvas: false,
    canvasExpireAt: 0,
    goldenExpireAt: 0,
    seeds: 100,
    adSkips: 0,
    lastDailyDate: "",
    lastOfflineTick: Date.now(),
    rouletteNextAt: 0,
    tool: "pencil",
    brushSize: 3,
    brushShape: "round",
    airDensity: 45,
    sym: "off",
    showGrid: true,
    showTile: false,
    color: { r: 245, g: 158, b: 11, a: 255 },
    hsv: { h: 38, s: 0.95, v: 1 },
    recentColors: [
      "#f59e0b", "#ef4444", "#10b981", "#3b82f6",
      "#a855f7", "#ffffff", "#64748b", "#0f172a"
    ],
    layers: [],
    activeLayerIdx: 0,
    frames: [],
    activeFrameIdx: 0,
    selection: null,
    clipboard: null,
    stampCanvas: null,
    history: [],
    zoom: 10,
    panX: 0,
    panY: 0,
    exportScale: 4,
    cubeFaces: {
      front: "current",
      back: "current",
      top: "current",
      bottom: "current",
      left: "current",
      right: "current"
    },
    lastSavedLayersRaw: null
  };

  var renderQueued = false;

  CTP.clampInt = function (val, min, max, fallback) {
    var n = parseInt(val, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };

  CTP.sanitizeSeeds = function (val) {
    var n = Number(val);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(MAX_SEEDS, Math.floor(n));
  };

  CTP.addSeeds = function (delta) {
    var s = CTP.state;
    var add = Number(delta);
    if (!Number.isFinite(add)) add = 0;
    s.seeds = CTP.sanitizeSeeds(s.seeds + add);
    CTP.updateTopBadges();
    CTP.saveState(true);
    return s.seeds;
  };

  CTP.spendSeeds = function (cost) {
    var s = CTP.state;
    var c = CTP.sanitizeSeeds(cost);
    if (s.seeds < c) return false;
    s.seeds = CTP.sanitizeSeeds(s.seeds - c);
    CTP.updateTopBadges();
    CTP.saveState(true);
    return true;
  };

  CTP.showToast = function (msg) {
    try {
      var t = document.getElementById("ctpToast");
      if (!t) {
        t = document.createElement("div");
        t.id = "ctpToast";
        t.style.cssText =
          "position:fixed;top:62px;left:50%;transform:translateX(-50%);" +
          "background:#1e293b;color:#f8fafc;border:1px solid #f59e0b;" +
          "padding:7px 14px;border-radius:10px;font-size:12px;font-weight:700;" +
          "z-index:9999;box-shadow:0 6px 18px rgba(0,0,0,0.55);pointer-events:none;" +
          "transition:opacity 0.22s;";
        document.body.appendChild(t);
      }
      t.textContent = msg;
      t.style.opacity = "1";
      clearTimeout(t._timer);
      t._timer = setTimeout(function () {
        t.style.opacity = "0";
      }, 2100);
    } catch (e) {}
  };

  CTP.rgbaToCss = function (c) {
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + (c.a / 255).toFixed(3) + ")";
  };

  CTP.rgbaToHex = function (c) {
    function h(n) {
      return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    }
    return "#" + h(c.r) + h(c.g) + h(c.b);
  };

  CTP.hexToRgba = function (hex, alpha) {
    var clean = String(hex || "#000000").replace("#", "");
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

  CTP.addRecentColor = function (rgba) {
    var hex = CTP.rgbaToHex(rgba);
    var arr = CTP.state.recentColors.filter(function (x) {
      return x.toLowerCase() !== hex.toLowerCase();
    });
    arr.unshift(hex);
    if (arr.length > 8) arr.length = 8;
    CTP.state.recentColors = arr;
    if (typeof CTP.renderRecentColors === "function") CTP.renderRecentColors();
  };

  CTP.calculateCustomCanvasPrice = function (w, h) {
    if (w <= 64 && h <= 64) {
      return { free: true, cost: 0, mins: 0 };
    }
    var area = w * h;
    var cost = Math.max(15, Math.min(240, Math.round(Math.sqrt(area) * 0.14)));
    var mins = area <= 256 * 256 ? 18 : (area <= 1024 * 1024 ? 12 : 8);
    return { free: false, cost: cost, mins: mins };
  };

  CTP.createLayerObject = function (name, w, h) {
    var cw = w || CTP.state.w;
    var ch = h || CTP.state.h;
    var c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    return {
      name: name || "Layer",
      visible: true,
      opacity: 1,
      canvas: c,
      ctx: ctx
    };
  };

  CTP.cloneLayerObject = function (layer) {
    var copy = CTP.createLayerObject(layer.name, layer.canvas.width, layer.canvas.height);
    copy.visible = layer.visible !== false;
    copy.opacity = typeof layer.opacity === "number" ? layer.opacity : 1;
    copy.ctx.drawImage(layer.canvas, 0, 0);
    return copy;
  };

  CTP.getActiveLayer = function () {
    var s = CTP.state;
    if (!s.layers.length) {
      s.layers.push(CTP.createLayerObject("Layer 1", s.w, s.h));
      s.activeLayerIdx = 0;
    }
    if (s.activeLayerIdx >= s.layers.length) s.activeLayerIdx = s.layers.length - 1;
    if (s.activeLayerIdx < 0) s.activeLayerIdx = 0;
    return s.layers[s.activeLayerIdx];
  };

  CTP.setLayerPriority = function (index, newRank1to8) {
    var s = CTP.state;
    var targetIdx = Math.max(0, Math.min(s.layers.length - 1, newRank1to8 - 1));
    if (targetIdx === index) return;

    CTP.pushHistory();
    var moved = s.layers.splice(index, 1)[0];
    s.layers.splice(targetIdx, 0, moved);
    s.activeLayerIdx = targetIdx;

    if (Array.isArray(s.frames)) {
      s.frames.forEach(function (fr) {
        if (Array.isArray(fr.layers) && fr.layers.length > Math.max(index, targetIdx)) {
          var fMoved = fr.layers.splice(index, 1)[0];
          fr.layers.splice(targetIdx, 0, fMoved);
        }
      });
    }

    CTP.compositeLayers();
    CTP.renderLayersList();
    CTP.saveState(false);
  };

  CTP.renderLayersList = function () {
    var list = document.getElementById("layersList");
    if (!list) return;
    var s = CTP.state;
    list.innerHTML = "";

    for (var i = s.layers.length - 1; i >= 0; i--) {
      (function (idx) {
        var layer = s.layers[idx];
        var rank = idx + 1;
        var row = document.createElement("div");
        row.className = "list-item" + (idx === s.activeLayerIdx ? " active-item" : "");

        var sel = document.createElement("select");
        sel.title = "Priority #1 (Bottom Bg) to #8 (Top)";
        sel.style.cssText = "padding:3px 5px;min-height:28px;font-size:11px;font-weight:700;";
        for (var r = 1; r <= s.layers.length; r++) {
          var opt = document.createElement("option");
          opt.value = String(r);
          var tag = r === 1 ? " Bg" : (r === s.layers.length ? " Top" : "");
          opt.textContent = "#" + r + tag;
          if (r === rank) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener("change", function () {
          CTP.setLayerPriority(idx, parseInt(sel.value, 10));
        });

        var nameSpan = document.createElement("span");
        nameSpan.style.cssText = "flex:1;font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        nameSpan.textContent = layer.name || ("Layer " + rank);

        var visBtn = document.createElement("button");
        visBtn.className = "sm-btn" + (layer.visible ? " active" : "");
        visBtn.textContent = layer.visible ? "Eye" : "Off";
        visBtn.addEventListener("click", function () {
          layer.visible = !layer.visible;
          CTP.compositeLayers();
          CTP.renderLayersList();
          CTP.saveState(false);
        });

        var opInp = document.createElement("input");
        opInp.type = "range";
        opInp.min = "0";
        opInp.max = "100";
        opInp.value = String(Math.round((typeof layer.opacity === "number" ? layer.opacity : 1) * 100));
        opInp.style.width = "56px";
        opInp.addEventListener("input", function () {
          layer.opacity = parseInt(opInp.value, 10) / 100;
          CTP.compositeLayers();
        });
        opInp.addEventListener("change", function () {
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
          if (s.activeLayerIdx >= s.layers.length) s.activeLayerIdx = s.layers.length - 1;
          CTP.compositeLayers();
          CTP.renderLayersList();
          CTP.saveState(false);
        });

        row.addEventListener("click", function (e) {
          var tag = e.target.tagName;
          if (tag === "SELECT" || tag === "BUTTON" || tag === "INPUT") return;
          s.activeLayerIdx = idx;
          CTP.renderLayersList();
        });

        row.appendChild(sel);
        row.appendChild(nameSpan);
        row.appendChild(visBtn);
        row.appendChild(opInp);
        row.appendChild(delBtn);
        list.appendChild(row);
      })(i);
    }
  };

  CTP.applyTransform = function () {
    var stage = document.getElementById("canvasStage");
    if (!stage) return;
    var s = CTP.state;
    stage.style.left = Math.round(s.panX) + "px";
    stage.style.top = Math.round(s.panY) + "px";
    stage.style.width = Math.max(1, Math.round(s.w * s.zoom)) + "px";
    stage.style.height = Math.max(1, Math.round(s.h * s.zoom)) + "px";
  };

  CTP.fitCanvasToScreen = function () {
    var ws = document.getElementById("workspace");
    if (!ws) return;
    var s = CTP.state;
    var rect = ws.getBoundingClientRect();
    var pad = 24;
    var zx = (rect.width - pad) / s.w;
    var zy = (rect.height - pad) / s.h;
    var best = Math.min(zx, zy);
    s.zoom = best >= 1 ? Math.max(1, Math.min(32, Math.floor(best))) : Math.max(0.15, best);
    s.panX = Math.floor((rect.width - s.w * s.zoom) / 2);
    s.panY = Math.floor((rect.height - s.h * s.zoom) / 2);
    CTP.applyTransform();
    CTP.requestRender();
  };

  CTP.drawGridAndGuides = function () {
    var gc = document.getElementById("gridCanvas");
    if (!gc) return;
    var s = CTP.state;
    var stageW = Math.max(1, Math.round(s.w * s.zoom));
    var stageH = Math.max(1, Math.round(s.h * s.zoom));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var targetW = Math.min(2048, Math.round(stageW * dpr));
    var targetH = Math.min(2048, Math.round(stageH * dpr));

    if (gc.width !== targetW || gc.height !== targetH) {
      gc.width = targetW;
      gc.height = targetH;
    }
    var ctx = gc.getContext("2d");
    ctx.clearRect(0, 0, targetW, targetH);

    var cellW = targetW / s.w;
    var cellH = targetH / s.h;

    if (s.showGrid && cellW >= 4 && cellH >= 4) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var x = 1; x < s.w; x++) {
        var px = Math.round(x * cellW) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, targetH);
      }
      for (var y = 1; y < s.h; y++) {
        var py = Math.round(y * cellH) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(targetW, py);
      }
      ctx.stroke();
    }

    if (s.sym === "x" || s.sym === "on") {
      ctx.strokeStyle = "rgba(245, 158, 11, 0.9)";
      ctx.lineWidth = Math.max(1, Math.round(dpr));
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      var mx = Math.round(targetW / 2) + 0.5;
      ctx.moveTo(mx, 0);
      ctx.lineTo(mx, targetH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (s.selection && s.selection.w > 0 && s.selection.h > 0) {
      var sx = Math.floor(s.selection.x * cellW) + 0.5;
      var sy = Math.floor(s.selection.y * cellH) + 0.5;
      var sw = Math.max(1, Math.round(s.selection.w * cellW));
      var sh = Math.max(1, Math.round(s.selection.h * cellH));

      ctx.lineWidth = 1;
      ctx.strokeStyle = "#090d16";
      ctx.strokeRect(sx, sy, sw, sh);

      ctx.strokeStyle = "#ffffff";
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(sx, sy, sw, sh);
      ctx.setLineDash([]);
    }
  };

  CTP.updateTilePreview = function () {
    var box = document.getElementById("tilePreviewBox");
    var tc = document.getElementById("tilePreviewCanvas");
    var mc = document.getElementById("mainCanvas");
    if (!box || !tc || !mc) return;
    var show = !!CTP.state.showTile;
    box.classList.toggle("visible", show);
    if (!show) return;

    var tctx = tc.getContext("2d");
    tctx.imageSmoothingEnabled = false;
    tctx.clearRect(0, 0, tc.width, tc.height);
    var cellW = tc.width / 3;
    var cellH = tc.height / 3;
    for (var ty = 0; ty < 3; ty++) {
      for (var tx = 0; tx < 3; tx++) {
        tctx.drawImage(mc, tx * cellW, ty * cellH, cellW, cellH);
      }
    }
  };

  CTP.compositeLayers = function () {
    var mc = document.getElementById("mainCanvas");
    if (!mc) return;
    var s = CTP.state;
    if (mc.width !== s.w || mc.height !== s.h) {
      mc.width = s.w;
      mc.height = s.h;
    }
    var ctx = mc.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, s.w, s.h);

    for (var i = 0; i < s.layers.length; i++) {
      var layer = s.layers[i];
      if (!layer.visible) continue;
      ctx.save();
      ctx.globalAlpha = typeof layer.opacity === "number" ? layer.opacity : 1;
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.restore();
    }

    if (typeof CTP.drawOnionSkins === "function") {
      CTP.drawOnionSkins();
    }
    CTP.drawGridAndGuides();
    CTP.updateTilePreview();
  };

  CTP.requestRender = function () {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(function () {
      renderQueued = false;
      CTP.compositeLayers();
    });
  };

  CTP.clearOverlay = function () {
    var oc = document.getElementById("overlayCanvas");
    if (!oc) return;
    var s = CTP.state;
    if (oc.width !== s.w || oc.height !== s.h) {
      oc.width = s.w;
      oc.height = s.h;
    }
    var ctx = oc.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, s.w, s.h);
  };

  CTP.pushHistory = function () {
    var s = CTP.state;
    var snap = s.layers.map(CTP.cloneLayerObject);
    s.history.push({ layers: snap, activeLayerIdx: s.activeLayerIdx });
    if (s.history.length > 25) s.history.shift();
    if (typeof CTP.syncActiveFrameFromEditor === "function") {
      CTP.syncActiveFrameFromEditor();
    }
  };

  CTP.undo = function () {
    var s = CTP.state;
    if (!s.history.length) {
      CTP.showToast("Nothing to undo");
      return;
    }
    var prev = s.history.pop();
    s.layers = prev.layers.map(CTP.cloneLayerObject);
    s.activeLayerIdx = prev.activeLayerIdx;
    CTP.compositeLayers();
    CTP.renderLayersList();
    CTP.saveState(false);
  };

  CTP.initNewCanvas = function (w, h, isPaid, mins, preserveArt) {
    var s = CTP.state;
    var oldLayers = preserveArt ? s.layers.map(CTP.cloneLayerObject) : null;
    var oldW = s.w;
    var oldH = s.h;

    s.w = w;
    s.h = h;
    s.isPaidCanvas = !!isPaid;
    s.canvasExpireAt = isPaid && mins > 0 ? Date.now() + mins * 60 * 1000 : 0;
    s.selection = null;
    s.history = [];

    if (preserveArt && oldLayers && oldLayers.length) {
      s.layers = oldLayers.map(function (ol) {
        var nl = CTP.createLayerObject(ol.name, w, h);
        nl.visible = ol.visible;
        nl.opacity = ol.opacity;
        nl.ctx.drawImage(ol.canvas, 0, 0, oldW, oldH, 0, 0, w, h);
        return nl;
      });
    } else {
      s.layers = [CTP.createLayerObject("Layer 1", w, h)];
      s.activeLayerIdx = 0;
    }

    if (typeof CTP.resetFramesToCurrent === "function") {
      CTP.resetFramesToCurrent();
    }
    if (typeof CTP.syncAdsForCanvasMode === "function") {
      CTP.syncAdsForCanvasMode();
    }

    CTP.clearOverlay();
    CTP.fitCanvasToScreen();
    CTP.compositeLayers();
    CTP.renderLayersList();
    CTP.updateTopBadges();
    CTP.saveState(false);
  };

  CTP.shiftCanvas = function (dx, dy) {
    var s = CTP.state;
    CTP.pushHistory();
    s.layers.forEach(function (layer) {
      var temp = document.createElement("canvas");
      temp.width = s.w;
      temp.height = s.h;
      var tctx = temp.getContext("2d");
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(layer.canvas, 0, 0);

      layer.ctx.clearRect(0, 0, s.w, s.h);
      var sx = ((dx % s.w) + s.w) % s.w;
      var sy = ((dy % s.h) + s.h) % s.h;
      layer.ctx.drawImage(temp, sx, sy);
      layer.ctx.drawImage(temp, sx - s.w, sy);
      layer.ctx.drawImage(temp, sx, sy - s.h);
      layer.ctx.drawImage(temp, sx - s.w, sy - s.h);
    });
    CTP.compositeLayers();
    CTP.saveState(false);
  };

  CTP.rotateCanvas90 = function () {
    var s = CTP.state;
    CTP.pushHistory();
    var oldW = s.w;
    var oldH = s.h;
    var newW = oldH;
    var newH = oldW;

    s.layers.forEach(function (layer) {
      var temp = document.createElement("canvas");
      temp.width = oldW;
      temp.height = oldH;
      var tctx = temp.getContext("2d");
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(layer.canvas, 0, 0);

      layer.canvas.width = newW;
      layer.canvas.height = newH;
      layer.ctx.imageSmoothingEnabled = false;
      layer.ctx.clearRect(0, 0, newW, newH);
      layer.ctx.save();
      layer.ctx.translate(newW, 0);
      layer.ctx.rotate(Math.PI / 2);
      layer.ctx.drawImage(temp, 0, 0);
      layer.ctx.restore();
    });

    s.w = newW;
    s.h = newH;
    s.selection = null;
    CTP.clearOverlay();
    CTP.fitCanvasToScreen();
    CTP.compositeLayers();
    CTP.updateTopBadges();
    CTP.saveState(false);
  };

  CTP.buildScaledExportCanvas = function (scale) {
    var s = CTP.state;
    var sc = Math.max(1, parseInt(scale, 10) || 1);
    var out = document.createElement("canvas");
    out.width = s.w * sc;
    out.height = s.h * sc;
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    for (var i = 0; i < s.layers.length; i++) {
      var layer = s.layers[i];
      if (!layer.visible) continue;
      ctx.save();
      ctx.globalAlpha = typeof layer.opacity === "number" ? layer.opacity : 1;
      ctx.drawImage(layer.canvas, 0, 0, out.width, out.height);
      ctx.restore();
    }
    return out;
  };

  CTP.downloadScaledPNG = function (scale) {
    var out = CTP.buildScaledExportCanvas(scale);
    out.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "chicken-texture-" + out.width + "x" + out.height + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 2000);
    }, "image/png");
  };

  CTP.screenToPixel = function (clientX, clientY) {
    var stage = document.getElementById("canvasStage");
    if (!stage) return { x: 0, y: 0 };
    var rect = stage.getBoundingClientRect();
    var px = Math.floor(((clientX - rect.left) / rect.width) * CTP.state.w);
    var py = Math.floor(((clientY - rect.top) / rect.height) * CTP.state.h);
    return { x: px, y: py };
  };

  CTP.serializeLayers = function () {
    return CTP.state.layers.map(function (l) {
      return {
        name: l.name,
        visible: l.visible,
        opacity: l.opacity,
        dataUrl: l.canvas.toDataURL("image/png")
      };
    });
  };

  CTP.restoreLayersFromSerialized = function (arr, onDone) {
    var s = CTP.state;
    if (!Array.isArray(arr) || !arr.length) {
      s.layers = [CTP.createLayerObject("Layer 1", s.w, s.h)];
      s.activeLayerIdx = 0;
      if (typeof onDone === "function") onDone();
      return;
    }
    var loaded = new Array(arr.length);
    var rem = arr.length;

    arr.forEach(function (item, idx) {
      var obj = CTP.createLayerObject(item.name || ("Layer " + (idx + 1)), s.w, s.h);
      obj.visible = item.visible !== false;
      obj.opacity = typeof item.opacity === "number" ? item.opacity : 1;
      loaded[idx] = obj;

      var img = new Image();
      img.onload = function () {
        obj.ctx.drawImage(img, 0, 0, s.w, s.h);
        rem--;
        if (rem <= 0) {
          s.layers = loaded;
          if (typeof onDone === "function") onDone();
        }
      };
      img.onerror = function () {
        rem--;
        if (rem <= 0) {
          s.layers = loaded;
          if (typeof onDone === "function") onDone();
        }
      };
      img.src = item.dataUrl;
    });
  };

  CTP.saveState = function (skipLayers) {
    try {
      var s = CTP.state;
      var payload = {
        w: s.w,
        h: s.h,
        isPaidCanvas: s.isPaidCanvas,
        canvasExpireAt: s.canvasExpireAt,
        goldenExpireAt: s.goldenExpireAt,
        seeds: CTP.sanitizeSeeds(s.seeds),
        adSkips: CTP.clampInt(s.adSkips, 0, 99999, 0),
        lastDailyDate: s.lastDailyDate,
        lastOfflineTick: Date.now(),
        rouletteNextAt: s.rouletteNextAt,
        color: s.color,
        recentColors: s.recentColors,
        activeLayerIdx: s.activeLayerIdx,
        layers: skipLayers && s.lastSavedLayersRaw ? s.lastSavedLayersRaw : CTP.serializeLayers()
      };
      s.lastSavedLayersRaw = payload.layers;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  };

  CTP.loadState = function (onReady) {
    var raw = null;
    try {
      raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch (e) {}

    var s = CTP.state;
    if (!raw) {
      if (typeof onReady === "function") onReady(null);
      return;
    }

    s.w = CTP.clampInt(raw.w, 8, 2048, 32);
    s.h = CTP.clampInt(raw.h, 8, 2048, 32);
    s.isPaidCanvas = !!raw.isPaidCanvas;
    s.canvasExpireAt = Number(raw.canvasExpireAt) || 0;
    s.goldenExpireAt = Number(raw.goldenExpireAt) || 0;
    s.seeds = CTP.sanitizeSeeds(typeof raw.seeds === "number" ? raw.seeds : 100);
    s.adSkips = CTP.clampInt(raw.adSkips, 0, 99999, 0);
    s.lastDailyDate = raw.lastDailyDate || "";
    s.rouletteNextAt = Number(raw.rouletteNextAt) || 0;
    if (raw.color) s.color = raw.color;
    if (Array.isArray(raw.recentColors)) s.recentColors = raw.recentColors;
    s.activeLayerIdx = CTP.clampInt(raw.activeLayerIdx, 0, 7, 0);

    var lastTick = Number(raw.lastOfflineTick) || Date.now();
    var elapsedMin = Math.floor((Date.now() - lastTick) / 60000);
    if (elapsedMin >= 15) {
      var ticks = Math.min(32, Math.floor(elapsedMin / 15));
      s.seeds = CTP.sanitizeSeeds(s.seeds + ticks * 20);
    }
    s.lastOfflineTick = Date.now();
    s.lastSavedLayersRaw = raw.layers || null;

    if (typeof onReady === "function") onReady(raw.layers || null);
  };

  CTP.getProjectSlots32 = function () {
    var arr = new Array(32).fill(null);
    try {
      var parsed = JSON.parse(localStorage.getItem(PROJECTS_KEY));
      if (Array.isArray(parsed)) {
        for (var i = 0; i < 32; i++) {
          arr[i] = parsed[i] || null;
        }
      }
    } catch (e) {}
    return arr;
  };

  CTP.saveProjectSlot32 = function (slotIdx, customTitle) {
    if (slotIdx < 0 || slotIdx >= 32) return false;
    var slots = CTP.getProjectSlots32();
    var s = CTP.state;
    var thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = 48;
    thumbCanvas.height = 48;
    var tctx = thumbCanvas.getContext("2d");
    tctx.imageSmoothingEnabled = false;
    var mc = document.getElementById("mainCanvas");
    if (mc) {
      tctx.drawImage(mc, 0, 0, 48, 48);
    }

    var existingTitle = slots[slotIdx] && slots[slotIdx].title ? slots[slotIdx].title : ("Slot #" + (slotIdx + 1));
    slots[slotIdx] = {
      title: (customTitle && customTitle.trim()) ? customTitle.trim() : existingTitle,
      w: s.w,
      h: s.h,
      thumbUrl: thumbCanvas.toDataURL("image/png"),
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      layers: CTP.serializeLayers()
    };

    try {
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(slots));
      return true;
    } catch (e) {
      CTP.showToast("Storage full! Clear an old slot.");
      return false;
    }
  };

  CTP.loadProjectSlot32 = function (slotIdx, onDone) {
    var slots = CTP.getProjectSlots32();
    var item = slots[slotIdx];
    if (!item) return;
    var s = CTP.state;
    var isPaid = item.w > 64 || item.h > 64;
    if (isPaid) {
      var priceInfo = CTP.calculateCustomCanvasPrice(item.w, item.h);
      if (!CTP.spendSeeds(priceInfo.cost)) {
        CTP.showToast("Need " + priceInfo.cost + " Seeds for HD slot!");
        return;
      }
      s.isPaidCanvas = true;
      s.canvasExpireAt = Date.now() + priceInfo.mins * 60 * 1000;
    } else {
      s.isPaidCanvas = false;
      s.canvasExpireAt = 0;
    }

    s.w = item.w;
    s.h = item.h;
    s.activeLayerIdx = 0;
    s.selection = null;
    s.history = [];

    CTP.restoreLayersFromSerialized(item.layers, function () {
      if (typeof CTP.resetFramesToCurrent === "function") CTP.resetFramesToCurrent();
      if (typeof CTP.syncAdsForCanvasMode === "function") CTP.syncAdsForCanvasMode();
      CTP.clearOverlay();
      CTP.fitCanvasToScreen();
      CTP.compositeLayers();
      CTP.renderLayersList();
      CTP.updateTopBadges();
      CTP.saveState(false);
      if (typeof onDone === "function") onDone();
    });
  };

  CTP.renameProjectSlot32 = function (slotIdx, newTitle) {
    var slots = CTP.getProjectSlots32();
    if (!slots[slotIdx]) return;
    slots[slotIdx].title = (newTitle || "").trim() || ("Slot #" + (slotIdx + 1));
    try {
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(slots));
    } catch (e) {}
  };

  CTP.deleteProjectSlot32 = function (slotIdx) {
    var slots = CTP.getProjectSlots32();
    slots[slotIdx] = null;
    try {
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(slots));
    } catch (e) {}
  };

  CTP.renderProjectsList32 = function () {
    var list = document.getElementById("projectsList");
    if (!list) return;
    var slots = CTP.getProjectSlots32();
    list.innerHTML = "";

    for (var i = 0; i < 32; i++) {
      (function (idx) {
        var item = slots[idx];
        var row = document.createElement("div");
        row.className = "list-item";

        var thumb = document.createElement("img");
        thumb.style.cssText =
          "width:36px;height:36px;border-radius:5px;border:1px solid #475569;" +
          "background:#070a12;image-rendering:pixelated;flex-shrink:0;";
        if (item && item.thumbUrl) {
          thumb.src = item.thumbUrl;
        }

        var info = document.createElement("div");
        info.style.cssText = "flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;";
        var titleEl = document.createElement("strong");
        titleEl.style.cssText = "font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
        titleEl.textContent = item ? item.title : ("Slot #" + (idx + 1) + " (Empty)");

        var subEl = document.createElement("span");
        subEl.style.cssText = "font-size:10px;color:#94a3b8;";
        subEl.textContent = item ? (item.w + "x" + item.h + " • " + item.updatedAt) : "Ready to save";

        info.appendChild(titleEl);
        info.appendChild(subEl);

        var btnSave = document.createElement("button");
        btnSave.className = "sm-btn primary";
        btnSave.textContent = "Save";
        btnSave.addEventListener("click", function () {
          if (CTP.saveProjectSlot32(idx)) {
            CTP.renderProjectsList32();
            CTP.showToast("Saved to Slot #" + (idx + 1));
          }
        });

        var btnLoad = document.createElement("button");
        btnLoad.className = "sm-btn";
        btnLoad.textContent = "Load";
        btnLoad.disabled = !item;
        btnLoad.addEventListener("click", function () {
          CTP.loadProjectSlot32(idx, function () {
            var m = document.getElementById("modalProjects");
            if (m) m.classList.remove("open");
            CTP.showToast("Loaded Slot #" + (idx + 1));
          });
        });

        var btnRen = document.createElement("button");
        btnRen.className = "sm-btn";
        btnRen.textContent = "Name";
        btnRen.disabled = !item;
        btnRen.addEventListener("click", function () {
          if (!item) return;
          var nextName = window.prompt("Project name:", item.title);
          if (nextName !== null) {
            CTP.renameProjectSlot32(idx, nextName);
            CTP.renderProjectsList32();
          }
        });

        var btnClear = document.createElement("button");
        btnClear.className = "sm-btn danger";
        btnClear.textContent = "X";
        btnClear.disabled = !item;
        btnClear.addEventListener("click", function () {
          CTP.deleteProjectSlot32(idx);
          CTP.renderProjectsList32();
          CTP.showToast("Cleared Slot #" + (idx + 1));
        });

        row.appendChild(thumb);
        row.appendChild(info);
        row.appendChild(btnSave);
        row.appendChild(btnLoad);
        row.appendChild(btnRen);
        row.appendChild(btnClear);
        list.appendChild(row);
      })(i);
    }
  };

  CTP.updateTopBadges = function () {
    var s = CTP.state;
    var sEl = document.getElementById("badgeSeeds");
    var skEl = document.getElementById("badgeSkips");
    var tEl = document.getElementById("badgeTimer");
    var gEl = document.getElementById("badgeGolden");

    if (sEl) sEl.textContent = "Seeds: " + CTP.sanitizeSeeds(s.seeds);
    if (skEl) skEl.textContent = "Ad Skips: " + CTP.clampInt(s.adSkips, 0, 99999, 0);

    var now = Date.now();
    if (gEl) {
      if (s.goldenExpireAt > now) {
        gEl.style.display = "inline-flex";
        var gs = Math.ceil((s.goldenExpireAt - now) / 1000);
        gEl.textContent = "Golden: " + Math.floor(gs / 60) + ":" + String(gs % 60).padStart(2, "0");
      } else {
        gEl.style.display = "none";
      }
    }

    if (tEl) {
      if (!s.isPaidCanvas || (s.w <= 64 && s.h <= 64)) {
        tEl.textContent = "Free " + s.w + "x" + s.h;
      } else {
        var rem = Math.max(0, Math.ceil((s.canvasExpireAt - now) / 1000));
        tEl.textContent = s.w + "x" + s.h + " (" + Math.floor(rem / 60) + ":" + String(rem % 60).padStart(2, "0") + ")";
      }
    }
  };

  CTP.startCoreTimers = function () {
    setInterval(function () {
      var now = Date.now();
      var s = CTP.state;

      if (now - s.lastOfflineTick >= 15 * 60 * 1000) {
        s.lastOfflineTick = now;
        CTP.addSeeds(20);
        CTP.showToast("+20 Seeds (15m Bonus)");
      }

      if (s.isPaidCanvas && (s.w > 64 || s.h > 64) && s.canvasExpireAt > 0 && now >= s.canvasExpireAt) {
        var lockModal = document.getElementById("modalTimeLock");
        if (lockModal && !lockModal.classList.contains("open")) {
          lockModal.classList.add("open");
        }
      }

      CTP.updateTopBadges();
    }, 1000);
  };

  CTP.initCore = function () {
    CTP.loadState(function (savedLayers) {
      CTP.restoreLayersFromSerialized(savedLayers, function () {
        if (typeof CTP.resetFramesToCurrent === "function") {
          CTP.resetFramesToCurrent();
        }
        CTP.clearOverlay();
        CTP.fitCanvasToScreen();
        CTP.compositeLayers();
        CTP.renderLayersList();
        CTP.updateTopBadges();
        CTP.startCoreTimers();
      });
    });
  };
})();
