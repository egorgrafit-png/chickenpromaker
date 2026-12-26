(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});
  var isDraggingColor = false;
  var isDraggingAlpha = false;
  var deselectConfirmTimer = null;
  var rouletteSpinning = false;
  var rouletteAngle = 0;

  var ROULETTE_COST = 30;
  var ROULETTE_COOLDOWN_MS = 300000;
  var ROULETTE_PRIZES = [
    { label: "+40 Seeds", type: "seeds", val: 40, color: "#1e293b" },
    { label: "+1 Ad Skip", type: "skip", val: 1, color: "#0f766e" },
    { label: "+80 Seeds", type: "seeds", val: 80, color: "#1d4ed8" },
    { label: "+150 Seeds", type: "seeds", val: 150, color: "#6d28d9" },
    { label: "Golden Chicken", type: "golden", val: 200, color: "#d97706" }
  ];

  CTP.safeBind = function (id, fn) {
    try {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("click", function (e) {
        try {
          fn(e, el);
        } catch (err) {
          console.warn("[CTP Action]", id, err);
        }
      });
    } catch (e) {}
  };

  CTP.openModal = function (id) {
    try {
      var m = document.getElementById(id);
      if (m) m.classList.add("open");
    } catch (e) {}
  };

  CTP.closeModal = function (id) {
    try {
      var m = document.getElementById(id);
      if (m) m.classList.remove("open");
    } catch (e) {}
  };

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

  CTP.syncColorControls = function () {
    var col = CTP.state.color;
    var dot = document.getElementById("activeColorDot");
    if (dot) dot.style.background = CTP.rgbaToCss(col);
    var rIn = document.getElementById("inpR");
    var gIn = document.getElementById("inpG");
    var bIn = document.getElementById("inpB");
    var aIn = document.getElementById("inpA");
    if (rIn) rIn.value = String(col.r);
    if (gIn) gIn.value = String(col.g);
    if (bIn) bIn.value = String(col.b);
    if (aIn) aIn.value = String(col.a);
    drawColorWheels();
  };

  function drawColorWheels() {
    var cw = document.getElementById("colorWheelCanvas");
    var aw = document.getElementById("alphaWheelCanvas");
    if (!cw || !aw) return;
    var s = CTP.state;
    var ctx = cw.getContext("2d");
    var actx = aw.getContext("2d");
    var w = cw.width, h = cw.height;
    var cx = w / 2, cy = h / 2, rad = w / 2 - 4;

    ctx.clearRect(0, 0, w, h);
    for (var ang = 0; ang < 360; ang++) {
      var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(1, "hsl(" + ang + ",100%,50%)");
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rad, (ang - 1) * Math.PI / 180, (ang + 1) * Math.PI / 180);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    var hsv = s.hsv || rgbToHsv(s.color.r, s.color.g, s.color.b);
    var hRad = hsv.h * Math.PI / 180;
    var dist = hsv.s * rad;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(hRad) * dist, cy + Math.sin(hRad) * dist, 6, 0, Math.PI * 2);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    actx.clearRect(0, 0, w, h);
    var col = s.color;
    for (var a = 0; a < 360; a += 2) {
      actx.beginPath();
      actx.moveTo(cx, cy);
      actx.arc(cx, cy, rad, (a - 1) * Math.PI / 180, (a + 2) * Math.PI / 180);
      actx.closePath();
      actx.fillStyle = "rgba(" + col.r + "," + col.g + "," + col.b + "," + (a / 360).toFixed(2) + ")";
      actx.fill();
    }
    actx.beginPath();
    actx.arc(cx, cy, rad * 0.52, 0, Math.PI * 2);
    actx.fillStyle = "#111827";
    actx.fill();

    var aAng = (col.a / 255) * Math.PI * 2;
    actx.beginPath();
    actx.arc(cx + Math.cos(aAng) * (rad * 0.76), cy + Math.sin(aAng) * (rad * 0.76), 6, 0, Math.PI * 2);
    actx.strokeStyle = "#f8fafc";
    actx.lineWidth = 2.5;
    actx.stroke();
  }

  function pointerToWheel(e, canvas, isAlpha) {
    var rect = canvas.getBoundingClientRect();
    var cx = rect.width / 2, cy = rect.height / 2;
    var dx = e.clientX - rect.left - cx;
    var dy = e.clientY - rect.top - cy;
    var s = CTP.state;

    if (isAlpha) {
      var ang = Math.atan2(dy, dx);
      if (ang < 0) ang += Math.PI * 2;
      s.color.a = Math.round((ang / (Math.PI * 2)) * 255);
    } else {
      var deg = Math.atan2(dy, dx) * (180 / Math.PI);
      if (deg < 0) deg += 360;
      var sat = Math.min(1, Math.hypot(dx, dy) / (rect.width / 2 - 4));
      s.hsv = { h: deg, s: sat, v: 1 };
      var rgb = hsvToRgb(deg, sat, 1);
      s.color.r = rgb.r;
      s.color.g = rgb.g;
      s.color.b = rgb.b;
    }
    CTP.syncColorControls();
  }

  CTP.renderRecentColors = function () {
    var row = document.getElementById("recentColorsRow");
    if (!row) return;
    row.innerHTML = "";
    (CTP.state.recentColors || []).forEach(function (hex) {
      var btn = document.createElement("button");
      btn.className = "swatch-item";
      btn.style.background = hex;
      btn.addEventListener("click", function () {
        var rgba = CTP.hexToRgba(hex, CTP.state.color.a);
        CTP.state.color = rgba;
        CTP.state.hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
        CTP.syncColorControls();
      });
      row.appendChild(btn);
    });
  };

  CTP.renderPaletteSwatches = function (key) {
    var row = document.getElementById("presetPaletteRow");
    if (!row) return;
    row.innerHTML = "";
    var list = (CTP.PALETTES && CTP.PALETTES[key]) || [];
    list.forEach(function (hex) {
      var btn = document.createElement("button");
      btn.className = "swatch-item";
      btn.style.background = hex;
      btn.addEventListener("click", function () {
        var rgba = CTP.hexToRgba(hex, 255);
        CTP.state.color = rgba;
        CTP.state.hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
        CTP.addRecentColor(rgba);
        CTP.syncColorControls();
      });
      row.appendChild(btn);
    });
  };

  CTP.drawRouletteWheel = function () {
    var c = document.getElementById("rouletteCanvas");
    if (!c) return;
    var ctx = c.getContext("2d");
    var cx = c.width / 2, cy = c.height / 2, r = cx - 6;
    var arc = (Math.PI * 2) / ROULETTE_PRIZES.length;
    ctx.clearRect(0, 0, c.width, c.height);

    ROULETTE_PRIZES.forEach(function (p, i) {
      var st = rouletteAngle + i * arc;
      var en = st + arc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, st, en);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = "#0b0f19";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(st + arc / 2);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(p.label, r - 10, 4);
      ctx.restore();
    });

    ctx.beginPath();
    ctx.moveTo(cx - 8, 2);
    ctx.lineTo(cx + 8, 2);
    ctx.lineTo(cx, 16);
    ctx.closePath();
    ctx.fillStyle = "#fbbf24";
    ctx.fill();
  };

  CTP.updateRouletteUI = function () {
    var btn = document.getElementById("btnSpinRoulette");
    var skipBtn = document.getElementById("btnResetRouletteAd");
    if (!btn) return;
    if (rouletteSpinning) {
      btn.disabled = true;
      btn.textContent = "Spinning...";
      return;
    }
    var left = (CTP.state.rouletteNextAt || 0) - Date.now();
    if (left > 0) {
      btn.disabled = true;
      var sec = Math.ceil(left / 1000);
      btn.textContent = "Wait " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
      if (skipBtn) skipBtn.style.display = "block";
    } else {
      btn.disabled = false;
      btn.textContent = "Spin (" + ROULETTE_COST + " Seeds)";
      if (skipBtn) skipBtn.style.display = "none";
    }
  };

  function spinRoulette() {
    var s = CTP.state;
    var resEl = document.getElementById("rouletteResult");
    if (rouletteSpinning) return;
    if (Date.now() < (s.rouletteNextAt || 0)) return;
    if (s.seeds < ROULETTE_COST) {
      if (resEl) resEl.textContent = "Need " + ROULETTE_COST + " Seeds!";
      return;
    }

    CTP.addSeeds(-ROULETTE_COST);
    rouletteSpinning = true;
    CTP.updateRouletteUI();

    var winIdx = Math.floor(Math.random() * ROULETTE_PRIZES.length);
    var arc = (Math.PI * 2) / ROULETTE_PRIZES.length;
    var target = -Math.PI / 2 - (winIdx + 0.5) * arc + Math.PI * 10;
    var start = rouletteAngle;
    var t0 = performance.now();

    function anim(now) {
      var p = Math.min(1, (now - t0) / 2800);
      var ease = 1 - Math.pow(1 - p, 3);
      rouletteAngle = start + (target - start) * ease;
      CTP.drawRouletteWheel();
      if (p < 1) {
        requestAnimationFrame(anim);
      } else {
        rouletteSpinning = false;
        var prize = ROULETTE_PRIZES[winIdx];
        if (prize.type === "seeds") {
          CTP.addSeeds(prize.val);
        } else if (prize.type === "skip") {
          s.adSkips = CTP.clampInt(s.adSkips + prize.val, 0, 9999, 0);
        } else if (prize.type === "golden") {
          CTP.addSeeds(prize.val);
          s.goldenExpireAt = Date.now() + 15 * 60 * 1000;
          if (typeof CTP.syncAdsState === "function") CTP.syncAdsState();
        }
        s.rouletteNextAt = Date.now() + ROULETTE_COOLDOWN_MS;
        CTP.saveState(true);
        CTP.updateTopBadges();
        CTP.updateRouletteUI();
        if (resEl) resEl.textContent = "Won: " + prize.label + "!";
      }
    }
    requestAnimationFrame(anim);
  }

  CTP.copySelection = function (cut) {
    var s = CTP.state;
    if (!s.selection) {
      CTP.showToast("Select an area first");
      return;
    }
    var cap = CTP.captureSelectionCanvas(s.selection);
    if (!cap) return;
    s.clipboard = cap;
    s.stampCanvas = cap;
    if (cut) {
      CTP.pushHistory();
      CTP.getActiveLayer().ctx.clearRect(s.selection.x, s.selection.y, s.selection.w, s.selection.h);
      CTP.compositeLayers();
      CTP.saveState(false);
      CTP.showToast("Cut to Clipboard");
    } else {
      CTP.showToast("Copied to Clipboard");
    }
  };

  CTP.pasteClipboard = function () {
    var s = CTP.state;
    if (!s.clipboard) {
      CTP.showToast("Clipboard is empty");
      return;
    }
    CTP.pushHistory();
    var tx = s.selection ? s.selection.x : 0;
    var ty = s.selection ? s.selection.y : 0;
    CTP.getActiveLayer().ctx.drawImage(s.clipboard, tx, ty);
    CTP.compositeLayers();
    CTP.saveState(false);
    CTP.showToast("Pasted");
  };

  CTP.initUIControls = function () {
    var s = CTP.state;

    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        CTP.closeModal(btn.dataset.close);
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach(function (m) {
      m.addEventListener("click", function (e) {
        if (e.target === m && m.id !== "modalTimeLock") m.classList.remove("open");
      });
    });

    CTP.safeBind("btnOpenCanvas", function () {
      CTP.renderCanvasPresets();
      CTP.openModal("modalCanvas");
    });

    CTP.safeBind("btnApplyCustomSize", function () {
      var w = CTP.clampInt(document.getElementById("customWInput").value, 8, 3072, 32);
      var h = CTP.clampInt(document.getElementById("customHInput").value, 8, 3072, 32);
      var info = CTP.calculateCustomCanvasPrice(w, h);
      CTP.applyCanvasChoice(w, h, info.cost, !info.free, info.mins);
    });

    CTP.safeBind("btnOpenLayers", function () {
      CTP.renderLayersList();
      CTP.openModal("modalLayers");
    });
    CTP.safeBind("btnAddLayer", CTP.addLayer);
    CTP.safeBind("btnMergeDown", CTP.mergeLayerDown);

    CTP.safeBind("btnOpenProjects", function () {
      CTP.renderProjectsList();
      CTP.openModal("modalProjects");
    });

    CTP.safeBind("btnOpen3DCube", function () {
      if (typeof CTP.open3DCubeModal === "function") CTP.open3DCubeModal();
      else CTP.openModal("modalCube");
    });

    CTP.safeBind("btnOpenRoulette", function () {
      CTP.drawRouletteWheel();
      CTP.updateRouletteUI();
      CTP.openModal("modalRoulette");
    });
    CTP.safeBind("btnSpinRoulette", spinRoulette);
    CTP.safeBind("btnResetRouletteAd", function () {
      if (typeof CTP.openDirectLink === "function") CTP.openDirectLink();
      s.rouletteNextAt = 0;
      CTP.saveState(true);
      CTP.updateRouletteUI();
      CTP.showToast("Cooldown reset!");
    });

    CTP.safeBind("btnDailyBonus", function () {
      var today = new Date().toISOString().slice(0, 10);
      if (s.lastDailyDate === today) {
        CTP.showToast("Already claimed today");
        return;
      }
      s.lastDailyDate = today;
      CTP.addSeeds(50);
      CTP.saveState(true);
      CTP.showToast("+50 Daily Seeds!");
    });

    CTP.safeBind("btnExport", function () {
      CTP.updateExportPreview(s.exportScale || 4);
      if (typeof CTP.mountNativeExportBanner === "function") CTP.mountNativeExportBanner();
      CTP.openModal("modalExport");
    });

    document.querySelectorAll(".exp-scale-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        CTP.updateExportPreview(CTP.clampInt(b.dataset.scale, 1, 16, 4));
      });
    });

    CTP.safeBind("btnConfirmDownload", function () {
      CTP.downloadScaledPNG(s.exportScale || 4);
      CTP.closeModal("modalExport");
    });

    CTP.safeBind("btnImport", function () {
      var st = document.getElementById("impProgressText");
      if (st) st.textContent = "";
      CTP.openModal("modalMediaImport");
    });

    CTP.safeBind("btnOpenFrames", function () {
      if (typeof CTP.renderFramesModal === "function") CTP.renderFramesModal();
      CTP.openModal("modalFrames");
    });

    CTP.safeBind("btnOpenText", function () {
      if (typeof CTP.updateTextPreview === "function") CTP.updateTextPreview();
      CTP.openModal("modalText");
    });

    CTP.safeBind("btnOpenColor", function () {
      CTP.syncColorControls();
      CTP.renderRecentColors();
      CTP.renderPaletteSwatches(document.getElementById("paletteSelect").value || "minecraft");
      CTP.openModal("modalColor");
    });

    var cw = document.getElementById("colorWheelCanvas");
    if (cw) {
      cw.addEventListener("pointerdown", function (e) { isDraggingColor = true; pointerToWheel(e, cw, false); });
      window.addEventListener("pointermove", function (e) { if (isDraggingColor) pointerToWheel(e, cw, false); });
      window.addEventListener("pointerup", function () {
        if (isDraggingColor) { isDraggingColor = false; CTP.addRecentColor(s.color); }
      });
    }

    var aw = document.getElementById("alphaWheelCanvas");
    if (aw) {
      aw.addEventListener("pointerdown", function (e) { isDraggingAlpha = true; pointerToWheel(e, aw, true); });
      window.addEventListener("pointermove", function (e) { if (isDraggingAlpha) pointerToWheel(e, aw, true); });
      window.addEventListener("pointerup", function () {
        if (isDraggingAlpha) { isDraggingAlpha = false; CTP.addRecentColor(s.color); }
      });
    }

    ["inpR", "inpG", "inpB", "inpA"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () {
        var v = CTP.clampInt(el.value, 0, 255, 0);
        if (id === "inpR") s.color.r = v;
        if (id === "inpG") s.color.g = v;
        if (id === "inpB") s.color.b = v;
        if (id === "inpA") s.color.a = v;
        s.hsv = rgbToHsv(s.color.r, s.color.g, s.color.b);
        CTP.syncColorControls();
      });
    });

    var palSel = document.getElementById("paletteSelect");
    if (palSel) {
      palSel.addEventListener("change", function () {
        CTP.renderPaletteSwatches(palSel.value);
      });
    }

    document.querySelectorAll("#toolsRow button[data-tool]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("#toolsRow button[data-tool]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        s.tool = btn.dataset.tool;
        if (typeof CTP.updateBrushSubbar === "function") CTP.updateBrushSubbar();
      });
    });

    CTP.safeBind("btnUndo", CTP.undo);

    CTP.safeBind("btnSymmetry", function (e, el) {
      s.sym = s.sym === "x" ? "off" : "x";
      el.classList.toggle("active", s.sym === "x");
      el.textContent = s.sym === "x" ? "Sym: ON" : "Sym: OFF";
      CTP.drawGridAndGuides();
    });

    CTP.safeBind("btnGrid", function (e, el) {
      s.showGrid = !s.showGrid;
      el.classList.toggle("active", s.showGrid);
      el.textContent = s.showGrid ? "Grid: ON" : "Grid: OFF";
      CTP.drawGridAndGuides();
    });

    CTP.safeBind("btnTile", function (e, el) {
      s.showTile = !s.showTile;
      el.classList.toggle("active", s.showTile);
      el.textContent = s.showTile ? "Tile: 3x3" : "Tile: OFF";
      CTP.compositeLayers();
    });

    CTP.safeBind("btnCopySel", function () { CTP.copySelection(false); });
    CTP.safeBind("btnPasteSel", CTP.pasteClipboard);

    CTP.safeBind("btnDeselectDouble", function (e, el) {
      if (!s.selection) {
        CTP.showToast("No selection");
        return;
      }
      if (el.dataset.confirm === "1") {
        s.selection = null;
        el.dataset.confirm = "0";
        el.textContent = "Deselect (x2)";
        clearTimeout(deselectConfirmTimer);
        CTP.drawGridAndGuides();
        CTP.showToast("Deselected");
      } else {
        el.dataset.confirm = "1";
        el.textContent = "Confirm?";
        clearTimeout(deselectConfirmTimer);
        deselectConfirmTimer = setTimeout(function () {
          el.dataset.confirm = "0";
          el.textContent = "Deselect (x2)";
        }, 2500);
      }
    });

    CTP.safeBind("btnOpenClipboard", function () {
      var prev = document.getElementById("clipboardPreviewCanvas");
      var info = document.getElementById("clipboardInfo");
      if (prev) {
        var ctx = prev.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, prev.width, prev.height);
        if (s.clipboard) {
          var fit = Math.min(prev.width / s.clipboard.width, prev.height / s.clipboard.height);
          var dw = s.clipboard.width * fit, dh = s.clipboard.height * fit;
          ctx.drawImage(s.clipboard, (prev.width - dw) / 2, (prev.height - dh) / 2, dw, dh);
          if (info) info.textContent = "Size: " + s.clipboard.width + "x" + s.clipboard.height + " px";
        } else if (info) {
          info.textContent = "Clipboard is empty";
        }
      }
      CTP.openModal("modalClipboard");
    });

    CTP.safeBind("btnClipCut", function () { CTP.copySelection(true); CTP.closeModal("modalClipboard"); });
    CTP.safeBind("btnClipPaste", function () { CTP.pasteClipboard(); CTP.closeModal("modalClipboard"); });
    CTP.safeBind("btnClipToStamp", function () {
      if (!s.clipboard) { CTP.showToast("Clipboard is empty"); return; }
      s.stampCanvas = s.clipboard;
      s.tool = "stamp";
      document.querySelectorAll("#toolsRow button[data-tool]").forEach(function (b) {
        b.classList.toggle("active", b.dataset.tool === "stamp");
      });
      CTP.closeModal("modalClipboard");
      CTP.showToast("Loaded as Stamp");
    });

    CTP.safeBind("btnShift", function () { CTP.shiftCanvas(1, 0); });
    CTP.safeBind("btnRotate90", CTP.rotateCanvas90);
    CTP.safeBind("btnClearCanvas", function () {
      CTP.pushHistory();
      CTP.getActiveLayer().ctx.clearRect(0, 0, s.w, s.h);
      CTP.compositeLayers();
      CTP.saveState(false);
    });

    CTP.safeBind("btnExtendAd", function () {
      if (typeof CTP.openDirectLink === "function") CTP.openDirectLink();
      s.canvasExpireAt = Date.now() + 4 * 60 * 1000;
      CTP.closeModal("modalTimeLock");
      CTP.updateTopBadges();
      CTP.saveState(true);
      CTP.showToast("+4 min HD session!");
    });

    CTP.safeBind("btnExtendSkip", function () {
      if (s.adSkips < 1) {
        CTP.showToast("No Ad Skips left");
        return;
      }
      s.adSkips -= 1;
      s.canvasExpireAt = Date.now() + 4 * 60 * 1000;
      CTP.closeModal("modalTimeLock");
      CTP.updateTopBadges();
      CTP.saveState(true);
      CTP.showToast("+4 min HD session!");
    });

    CTP.safeBind("btnSwitchFree", function () {
      CTP.convertToFreeCanvas32();
      CTP.closeModal("modalTimeLock");
      CTP.showToast("Converted to Free 32x32");
    });

    CTP.syncColorControls();
    setInterval(CTP.updateRouletteUI, 1000);
  };
})();
