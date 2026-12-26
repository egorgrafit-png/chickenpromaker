(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});
  var cubeAnimId = null;
  var cubeRotY = 0.6;
  var cubeRotX = -0.35;
  var cubeDragging = false;
  var cubeLastPos = null;
  var selectedCubeFace = "front";
  var cubeFaceSources = {
    front: "current",
    back: "current",
    top: "current",
    bottom: "current",
    left: "current",
    right: "current"
  };

  CTP.openModal = function (id) {
    var m = document.getElementById(id);
    if (m) m.classList.add("open");
  };

  CTP.closeModal = function (id) {
    var m = document.getElementById(id);
    if (m) m.classList.remove("open");
    if (id === "modalCube" && cubeAnimId) {
      cancelAnimationFrame(cubeAnimId);
      cubeAnimId = null;
    }
  };

  function bindClick(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", function (e) { fn(e, el); });
  }

  function hsvToRgb(h, s, v) {
    var c = v * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = v - c;
    var r1 = 0, g1 = 0, b1 = 0;
    if (h < 60) { r1 = c; g1 = x; }
    else if (h < 120) { r1 = x; g1 = c; }
    else if (h < 180) { g1 = c; b1 = x; }
    else if (h < 240) { g1 = x; b1 = c; }
    else if (h < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }
    return {
      r: Math.round((r1 + m) * 255),
      g: Math.round((g1 + m) * 255),
      b: Math.round((b1 + m) * 255)
    };
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    var s = max === 0 ? 0 : d / max;
    if (max !== min) {
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: h, s: s, v: max };
  }

  CTP.renderRecentColors = function () {
    var row = document.getElementById("recentSwatches");
    if (!row) return;
    row.innerHTML = "";
    (CTP.state.recentColors || []).forEach(function (hex) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-item";
      btn.style.background = hex;
      btn.title = hex;
      btn.addEventListener("click", function () {
        var rgba = CTP.hexToRgba(hex, CTP.state.color.a);
        CTP.state.color = rgba;
        CTP.state.hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
        CTP.syncColorControls();
      });
      row.appendChild(btn);
    });
  };

  CTP.syncColorControls = function () {
    var s = CTP.state;
    var chip = document.getElementById("activeColorChip");
    if (chip) chip.style.background = CTP.rgbaToCss(s.color);
    var hexIn = document.getElementById("hexColorInput");
    if (hexIn) hexIn.value = CTP.rgbaToHex(s.color);
    var alphaIn = document.getElementById("alphaRange");
    if (alphaIn) alphaIn.value = String(s.color.a);
    drawColorPickers();
  };

  function drawColorPickers() {
    var sq = document.getElementById("svSquareCanvas");
    var hueC = document.getElementById("hueStripCanvas");
    if (!sq || !hueC) return;
    var s = CTP.state;
    var hsv = s.hsv || rgbToHsv(s.color.r, s.color.g, s.color.b);

    var sctx = sq.getContext("2d");
    var w = sq.width, h = sq.height;
    sctx.fillStyle = "hsl(" + Math.round(hsv.h) + ",100%,50%)";
    sctx.fillRect(0, 0, w, h);

    var wGrad = sctx.createLinearGradient(0, 0, w, 0);
    wGrad.addColorStop(0, "rgba(255,255,255,1)");
    wGrad.addColorStop(1, "rgba(255,255,255,0)");
    sctx.fillStyle = wGrad;
    sctx.fillRect(0, 0, w, h);

    var bGrad = sctx.createLinearGradient(0, 0, 0, h);
    bGrad.addColorStop(0, "rgba(0,0,0,0)");
    bGrad.addColorStop(1, "rgba(0,0,0,1)");
    sctx.fillStyle = bGrad;
    sctx.fillRect(0, 0, w, h);

    var cx = hsv.s * w;
    var cy = (1 - hsv.v) * h;
    sctx.strokeStyle = "#ffffff";
    sctx.lineWidth = 2;
    sctx.beginPath();
    sctx.arc(cx, cy, 5, 0, Math.PI * 2);
    sctx.stroke();

    var hctx = hueC.getContext("2d");
    var hw = hueC.width, hh = hueC.height;
    var hGrad = hctx.createLinearGradient(0, 0, 0, hh);
    for (var i = 0; i <= 6; i++) {
      hGrad.addColorStop(i / 6, "hsl(" + (i * 60) + ",100%,50%)");
    }
    hctx.fillStyle = hGrad;
    hctx.fillRect(0, 0, hw, hh);

    var hy = (hsv.h / 360) * hh;
    hctx.strokeStyle = "#ffffff";
    hctx.lineWidth = 2;
    hctx.strokeRect(1, hy - 2, hw - 2, 4);
  }

  function renderPaletteSwatches(key) {
    var grid = document.getElementById("paletteSwatches");
    if (!grid) return;
    grid.innerHTML = "";
    var list = (CTP.PALETTES && CTP.PALETTES[key]) || [];
    list.forEach(function (hex) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-item";
      btn.style.background = hex;
      btn.addEventListener("click", function () {
        var rgba = CTP.hexToRgba(hex, CTP.state.color.a);
        CTP.state.color = rgba;
        CTP.state.hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
        CTP.addRecentColor(rgba);
        CTP.syncColorControls();
      });
      grid.appendChild(btn);
    });
  }

  function populateCubeTextureSelect() {
    var sel = document.getElementById("cubeFaceTexSelect");
    if (!sel) return;
    sel.innerHTML = "";
    var optCur = document.createElement("option");
    optCur.value = "current";
    optCur.textContent = "Current Canvas";
    sel.appendChild(optCur);

    var slots = CTP.getProjectSlots ? CTP.getProjectSlots() : [];
    slots.forEach(function (p, i) {
      if (!p) return;
      var o = document.createElement("option");
      o.value = String(i);
      o.textContent = "Slot #" + (i + 1) + " (" + p.w + "x" + p.h + ")";
      sel.appendChild(o);
    });
    sel.value = cubeFaceSources[selectedCubeFace] || "current";
  }

  function renderCubeFrame() {
    var c = document.getElementById("cube3dCanvas");
    var mc = document.getElementById("mainCanvas");
    if (!c || !mc) return;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);

    if (!cubeDragging) cubeRotY += 0.015;

    var cx = c.width / 2;
    var cy = c.height / 2;
    var size = 54;

    var verts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
    ];

    var cosY = Math.cos(cubeRotY), sinY = Math.sin(cubeRotY);
    var cosX = Math.cos(cubeRotX), sinX = Math.sin(cubeRotX);

    var proj = verts.map(function (v) {
      var x1 = v[0] * cosY - v[2] * sinY;
      var z1 = v[0] * sinY + v[2] * cosY;
      var y2 = v[1] * cosX - z1 * sinX;
      var z2 = v[1] * sinX + z1 * cosX;
      var scale = 220 / (220 + z2 * 45);
      return {
        x: cx + x1 * size * scale,
        y: cy + y2 * size * scale,
        z: z2
      };
    });

    var faces = [
      { id: "front", idx: [4, 5, 6, 7], shade: 1.0 },
      { id: "back",  idx: [1, 0, 3, 2], shade: 0.72 },
      { id: "top",   idx: [0, 1, 5, 4], shade: 1.08 },
      { id: "bottom",idx: [7, 6, 2, 3], shade: 0.6 },
      { id: "right", idx: [5, 1, 2, 6], shade: 0.85 },
      { id: "left",  idx: [0, 4, 7, 3], shade: 0.85 }
    ];

    faces.sort(function (a, b) {
      var za = (proj[a.idx[0]].z + proj[a.idx[1]].z + proj[a.idx[2]].z + proj[a.idx[3]].z) / 4;
      var zb = (proj[b.idx[0]].z + proj[b.idx[1]].z + proj[b.idx[2]].z + proj[b.idx[3]].z) / 4;
      return zb - za;
    });

    faces.forEach(function (f) {
      var p0 = proj[f.idx[0]], p1 = proj[f.idx[1]], p2 = proj[f.idx[2]], p3 = proj[f.idx[3]];
      var cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
      if (cross <= 0) return;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.clip();

      var dx1 = p1.x - p0.x, dy1 = p1.y - p0.y;
      var dx2 = p3.x - p0.x, dy2 = p3.y - p0.y;
      ctx.transform(dx1 / mc.width, dy1 / mc.width, dx2 / mc.height, dy2 / mc.height, p0.x, p0.y);
      ctx.drawImage(mc, 0, 0);

      if (f.shade < 1) {
        ctx.fillStyle = "rgba(0,0,0," + (1 - f.shade).toFixed(2) + ")";
        ctx.fillRect(0, 0, mc.width, mc.height);
      }
      ctx.restore();

      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.stroke();
    });

    cubeAnimId = requestAnimationFrame(renderCubeFrame);
  }

  function initFeatures() {
    var s = CTP.state;

    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        CTP.closeModal(btn.dataset.close);
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach(function (m) {
      m.addEventListener("click", function (e) {
        if (e.target === m && m.id !== "modalTimeLock") {
          CTP.closeModal(m.id);
        }
      });
    });

    document.querySelectorAll("#toolsRow button[data-tool]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof CTP.selectTool === "function") CTP.selectTool(btn.dataset.tool);
      });
    });

    bindClick("btnUndo", function () { CTP.undo(); });
    bindClick("btnFit", function () { CTP.fitCanvasToWorkspace(); });

    bindClick("btnGrid", function (e, el) {
      s.showGrid = !s.showGrid;
      el.classList.toggle("active", s.showGrid);
      CTP.drawGridAndGuides();
    });

    bindClick("btnTile", function (e, el) {
      s.showTile = !s.showTile;
      el.classList.toggle("active", s.showTile);
      CTP.compositeLayers();
    });

    bindClick("btnSym", function (e, el) {
      s.sym = s.sym === "x" ? "off" : "x";
      el.classList.toggle("active", s.sym === "x");
      el.textContent = s.sym === "x" ? "Sym: ON" : "Sym: OFF";
      CTP.drawGridAndGuides();
    });

    bindClick("btnCanvasModal", function () {
      CTP.renderCanvasPresets();
      var cw = document.getElementById("customWInput");
      var ch = document.getElementById("customHInput");
      if (cw) cw.value = String(s.w);
      if (ch) ch.value = String(s.h);
      CTP.openModal("modalCanvas");
    });

    bindClick("btnApplyCustomSize", function () {
      var w = CTP.clampInt(document.getElementById("customWInput").value, 8, 512, 32);
      var h = CTP.clampInt(document.getElementById("customHInput").value, 8, 512, 32);
      var info = CTP.calculateCustomCanvasPrice(w, h);
      CTP.applyCanvasChoice(w, h, info.cost, !info.free, info.mins);
    });

    bindClick("btnRotate90", function () { CTP.rotateCanvas90(); });
    bindClick("btnShiftLeft", function () { CTP.shiftCanvas(-1, 0); });
    bindClick("btnShiftRight", function () { CTP.shiftCanvas(1, 0); });
    bindClick("btnClearCanvas", function () {
      CTP.pushHistory();
      CTP.getActiveLayer().ctx.clearRect(0, 0, s.w, s.h);
      CTP.compositeLayers();
      CTP.saveState(false);
      CTP.showToast("Layer cleared");
    });

    bindClick("btnLayersModal", function () {
      CTP.renderLayersList();
      CTP.openModal("modalLayers");
    });
    bindClick("btnAddLayer", function () { CTP.addLayer(); });
    bindClick("btnMergeDown", function () { CTP.mergeLayerDown(); });

    bindClick("btnProjectsModal", function () {
      CTP.renderProjectsList();
      CTP.openModal("modalProjects");
    });

    bindClick("btnCubeModal", function () {
      CTP.compositeLayers();
      populateCubeTextureSelect();
      CTP.openModal("modalCube");
      if (!cubeAnimId) renderCubeFrame();
    });

    document.querySelectorAll(".cube-face-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll(".cube-face-btn").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        selectedCubeFace = b.dataset.face || "front";
        var sel = document.getElementById("cubeFaceTexSelect");
        if (sel) sel.value = cubeFaceSources[selectedCubeFace] || "current";
      });
    });

    var cubeTexSel = document.getElementById("cubeFaceTexSelect");
    if (cubeTexSel) {
      cubeTexSel.addEventListener("change", function () {
        cubeFaceSources[selectedCubeFace] = cubeTexSel.value;
      });
    }

    bindClick("btnCubeApplyAll", function () {
      var val = cubeTexSel ? cubeTexSel.value : "current";
      Object.keys(cubeFaceSources).forEach(function (k) { cubeFaceSources[k] = val; });
      CTP.showToast("Applied to all 6 faces");
    });

    var cubeC = document.getElementById("cube3dCanvas");
    if (cubeC) {
      cubeC.addEventListener("pointerdown", function (e) {
        cubeDragging = true;
        cubeLastPos = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener("pointermove", function (e) {
        if (!cubeDragging || !cubeLastPos) return;
        cubeRotY += (e.clientX - cubeLastPos.x) * 0.015;
        cubeRotX += (e.clientY - cubeLastPos.y) * 0.015;
        cubeLastPos = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener("pointerup", function () {
        cubeDragging = false;
      });
    }

    function openColorPicker() {
      CTP.syncColorControls();
      var palSel = document.getElementById("paletteSelect");
      renderPaletteSwatches(palSel ? palSel.value : "minecraft");
      CTP.openModal("modalColor");
    }
    bindClick("btnColorModal", openColorPicker);
    bindClick("activeColorChip", openColorPicker);

    var sq = document.getElementById("svSquareCanvas");
    if (sq) {
      var pickSV = function (e) {
        var r = sq.getBoundingClientRect();
        var sat = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        var val = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
        var h = (s.hsv && s.hsv.h) || 0;
        s.hsv = { h: h, s: sat, v: val };
        var rgb = hsvToRgb(h, sat, val);
        s.color.r = rgb.r; s.color.g = rgb.g; s.color.b = rgb.b;
        CTP.syncColorControls();
      };
      var dragSV = false;
      sq.addEventListener("pointerdown", function (e) { dragSV = true; pickSV(e); });
      window.addEventListener("pointermove", function (e) { if (dragSV) pickSV(e); });
      window.addEventListener("pointerup", function () {
        if (dragSV) { dragSV = false; CTP.addRecentColor(s.color); }
      });
    }

    var hueC = document.getElementById("hueStripCanvas");
    if (hueC) {
      var pickHue = function (e) {
        var r = hueC.getBoundingClientRect();
        var h = Math.max(0, Math.min(359, ((e.clientY - r.top) / r.height) * 360));
        var sat = s.hsv ? s.hsv.s : 1;
        var val = s.hsv ? s.hsv.v : 1;
        s.hsv = { h: h, s: sat, v: val };
        var rgb = hsvToRgb(h, sat, val);
        s.color.r = rgb.r; s.color.g = rgb.g; s.color.b = rgb.b;
        CTP.syncColorControls();
      };
      var dragH = false;
      hueC.addEventListener("pointerdown", function (e) { dragH = true; pickHue(e); });
      window.addEventListener("pointermove", function (e) { if (dragH) pickHue(e); });
      window.addEventListener("pointerup", function () {
        if (dragH) { dragH = false; CTP.addRecentColor(s.color); }
      });
    }

    var alphaIn = document.getElementById("alphaRange");
    if (alphaIn) {
      alphaIn.addEventListener("input", function () {
        s.color.a = CTP.clampInt(alphaIn.value, 0, 255, 255);
        CTP.syncColorControls();
      });
    }

    var hexIn = document.getElementById("hexColorInput");
    if (hexIn) {
      hexIn.addEventListener("change", function () {
        var rgba = CTP.hexToRgba(hexIn.value, s.color.a);
        s.color = rgba;
        s.hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
        CTP.addRecentColor(rgba);
        CTP.syncColorControls();
      });
    }

    var palSel = document.getElementById("paletteSelect");
    if (palSel) {
      palSel.addEventListener("change", function () {
        renderPaletteSwatches(palSel.value);
      });
    }

    bindClick("btnRewardsModal", function () { CTP.openModal("modalRewards"); });

    bindClick("btnDailyBonus", function () {
      var today = new Date().toISOString().slice(0, 10);
      var st = document.getElementById("rewardStatusText");
      if (s.lastDailyDate === today) {
        if (st) st.textContent = "Already claimed today!";
        return;
      }
      s.lastDailyDate = today;
      CTP.addSeeds(50);
      CTP.saveState(true);
      if (st) st.textContent = "Claimed +50 Seeds!";
    });

    bindClick("btnSpinRoulette", function () {
      var st = document.getElementById("rewardStatusText");
      if (s.seeds < 30) {
        if (st) st.textContent = "Need 30 Seeds to spin!";
        return;
      }
      CTP.addSeeds(-30);
      var prizes = [40, 60, 80, 120, 150];
      var win = prizes[Math.floor(Math.random() * prizes.length)];
      CTP.addSeeds(win);
      CTP.saveState(true);
      if (st) st.textContent = "Roulette won +" + win + " Seeds!";
    });

    bindClick("btnWatchAdSeeds", function () {
      var st = document.getElementById("rewardStatusText");
      CTP.addSeeds(35);
      CTP.saveState(true);
      if (st) st.textContent = "+35 Seeds added!";
    });

    bindClick("btnExportModal", function () {
      CTP.updateExportPreview(s.exportScale || 4);
      CTP.openModal("modalExport");
    });

    document.querySelectorAll(".exp-scale-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        CTP.updateExportPreview(CTP.clampInt(b.dataset.scale, 1, 16, 4));
      });
    });

    bindClick("btnDownloadPng", function () {
      CTP.downloadScaledPNG(s.exportScale || 4);
      CTP.closeModal("modalExport");
    });

    bindClick("btnExtendHdSeeds", function () {
      if (s.seeds < 50) {
        CTP.showToast("Need 50 Seeds!");
        return;
      }
      CTP.addSeeds(-50);
      s.canvasExpireAt = Date.now() + 8 * 60 * 1000;
      CTP.closeModal("modalTimeLock");
      CTP.updateTopBadges();
      CTP.saveState(true);
      CTP.showToast("+8 minutes HD added!");
    });

    bindClick("btnConvertFree32", function () {
      CTP.convertToFreeCanvas32();
      CTP.closeModal("modalTimeLock");
      CTP.showToast("Converted to 32x32 FREE");
    });

    CTP.syncColorControls();
    CTP.renderRecentColors();
  }

  function boot() {
    if (typeof CTP.initCore === "function") CTP.initCore();
    if (typeof CTP.initTools === "function") CTP.initTools();
    initFeatures();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
