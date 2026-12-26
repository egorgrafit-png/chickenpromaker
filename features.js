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

  var PALETTES = {
    minecraft: ["#1d1d21", "#b02e26", "#5e7c16", "#835432", "#3c44aa", "#8932b8", "#169c9c", "#9d9d97", "#474f52", "#f38baa", "#80c71f", "#fed83d", "#3ab3da", "#c74ebd", "#f9801d", "#f9fffe"],
    chicken: ["#ffffff", "#fef3c7", "#fde68a", "#f59e0b", "#d97706", "#b45309", "#ef4444", "#dc2626", "#991b1b", "#1f2937", "#111827", "#fb7185"],
    neon: ["#090d16", "#ff0055", "#ff7700", "#ffdd00", "#00ff88", "#00e5ff", "#3b82f6", "#a855f7", "#ec4899", "#ffffff"],
    pastel: ["#fecdd3", "#fed7aa", "#fef08a", "#bbf7d0", "#bae6fd", "#ddd6fe", "#f5d0fe", "#e2e8f0", "#cbd5e1", "#94a3b8"],
    grayscale: ["#000000", "#1a1a1a", "#333333", "#4d4d4d", "#666666", "#808080", "#999999", "#b3b3b3", "#cccccc", "#e6e6e6", "#ffffff"]
  };

  CTP.PALETTES = CTP.PALETTES || PALETTES;

  function safeBind(id, fn) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", function (e) {
      try {
        fn(e, el);
      } catch (err) {
        console.warn("[CTP Action]", id, err);
      }
    });
  }

  CTP.openModal = function (id) {
    var m = document.getElementById(id);
    if (m) m.classList.add("open");
  };

  CTP.closeModal = function (id) {
    var m = document.getElementById(id);
    if (m) m.classList.remove("open");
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

  function renderQuickPalette() {
    var bar = document.getElementById("quickPaletteBar");
    if (!bar) return;
    bar.innerHTML = "";
    var defaults = ["#f59e0b", "#ffffff", "#000000", "#10b981", "#3b82f6", "#ef4444", "#a855f7", "#ec4899"];
    defaults.forEach(function (hex) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-item";
      btn.style.background = hex;
      btn.addEventListener("click", function () {
        var rgba = CTP.hexToRgba(hex, 255);
        CTP.state.color = rgba;
        CTP.state.hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
        CTP.syncColorControls();
      });
      bar.appendChild(btn);
    });
  }

  CTP.renderRecentColors = function () {
    var row = document.getElementById("recentColorsRow");
    if (!row) return;
    row.innerHTML = "";
    (CTP.state.recentColors || []).forEach(function (hex) {
      var btn = document.createElement("button");
      btn.type = "button";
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
    var list = (CTP.PALETTES && CTP.PALETTES[key]) || PALETTES.minecraft;
    list.forEach(function (hex) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-item";
      btn.style.background = hex;
      btn.addEventListener("click", function () {
        var rgba = CTP.hexToRgba(hex, 255);
        CTP.state.color = rgba;
        CTP.state.hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
        if (typeof CTP.addRecentColor === "function") CTP.addRecentColor(rgba);
        CTP.syncColorControls();
      });
      row.appendChild(btn);
    });
  };

  var cubeRotY = -0.6;
  var cubeRotX = 0.45;
  var cubeFacesMap = { front: -1, back: -1, top: -1, bottom: -1, left: -1, right: -1 };
  var activeCubeFace = "front";

  CTP.open3DCubeModal = function () {
    CTP.openModal("modalCube");
    var sel = document.getElementById("cubeFaceTexSelect");
    if (sel && typeof CTP.getProjectSlots === "function") {
      sel.innerHTML = "";
      var curOpt = document.createElement("option");
      curOpt.value = "-1";
      curOpt.textContent = "Current Canvas";
      sel.appendChild(curOpt);
      CTP.getProjectSlots().forEach(function (slot, i) {
        var opt = document.createElement("option");
        opt.value = String(i);
        opt.textContent = "Slot #" + (i + 1) + (slot ? " (" + slot.w + "x" + slot.h + ")" : " (Empty)");
        sel.appendChild(opt);
      });
      sel.onchange = function () {
        cubeFacesMap[activeCubeFace] = parseInt(sel.value, 10);
        draw3DCube();
      };
    }

    document.querySelectorAll(".cube-face-btn").forEach(function (btn) {
      btn.onclick = function () {
        document.querySelectorAll(".cube-face-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        activeCubeFace = btn.getAttribute("data-face");
        if (sel) sel.value = String(cubeFacesMap[activeCubeFace]);
      };
    });

    var applyAll = document.getElementById("btnCubeApplyAll");
    if (applyAll && sel) {
      applyAll.onclick = function () {
        var v = parseInt(sel.value, 10);
        Object.keys(cubeFacesMap).forEach(function (k) { cubeFacesMap[k] = v; });
        draw3DCube();
      };
    }

    draw3DCube();
  };

  function getFaceSourceCanvas(faceKey) {
    var slotIdx = cubeFacesMap[faceKey];
    if (slotIdx >= 0 && typeof CTP.getProjectSlots === "function") {
      var slots = CTP.getProjectSlots();
      if (slots[slotIdx] && slots[slotIdx].canvas) return slots[slotIdx].canvas;
    }
    return document.getElementById("mainCanvas");
  }

  function draw3DCube() {
    var c = document.getElementById("cubePreviewCanvas");
    if (!c) return;
    var ctx = c.getContext("2d");
    var w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    var size = 64;
    var verts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
    ];

    var cosY = Math.cos(cubeRotY), sinY = Math.sin(cubeRotY);
    var cosX = Math.cos(cubeRotX), sinX = Math.sin(cubeRotX);

    var proj = verts.map(function (v) {
      var x1 = v[0] * cosY - v[2] * sinY;
      var z1 = v[0] * sinY + v[2] * cosY;
      var y2 = v[1] * cosX - z1 * sinX;
      var z2 = v[1] * sinX + z1 * cosX;
      return { x: w / 2 + x1 * size, y: h / 2 + y2 * size, z: z2 };
    });

    var faces = [
      { key: "front", idx: [4, 5, 6, 7], shade: 1.0 },
      { key: "back", idx: [1, 0, 3, 2], shade: 0.85 },
      { key: "top", idx: [0, 1, 5, 4], shade: 1.1 },
      { key: "bottom", idx: [7, 6, 2, 3], shade: 0.65 },
      { key: "right", idx: [5, 1, 2, 6], shade: 0.85 },
      { key: "left", idx: [0, 4, 7, 3], shade: 0.78 }
    ];

    faces.sort(function (a, b) {
      var za = (proj[a.idx[0]].z + proj[a.idx[1]].z + proj[a.idx[2]].z + proj[a.idx[3]].z) / 4;
      var zb = (proj[b.idx[0]].z + proj[b.idx[1]].z + proj[b.idx[2]].z + proj[b.idx[3]].z) / 4;
      return za - zb;
    });

    faces.forEach(function (f) {
      var p0 = proj[f.idx[0]], p1 = proj[f.idx[1]], p2 = proj[f.idx[2]], p3 = proj[f.idx[3]];
      var src = getFaceSourceCanvas(f.key);
      if (!src) return;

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
      ctx.transform(dx1 / src.width, dy1 / src.width, dx2 / src.height, dy2 / src.height, p0.x, p0.y);
      ctx.drawImage(src, 0, 0);

      if (f.shade < 1) {
        ctx.fillStyle = "rgba(0,0,0," + (1 - f.shade).toFixed(2) + ")";
        ctx.fillRect(0, 0, src.width, src.height);
      }
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.stroke();
    });
  }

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
    } else {
      btn.disabled = false;
      btn.textContent = "Spin (" + ROULETTE_COST + " Seeds)";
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
        if (prize.type === "seeds") CTP.addSeeds(prize.val);
        else if (prize.type === "skip") s.adSkips = (s.adSkips || 0) + prize.val;
        else if (prize.type === "golden") CTP.addSeeds(prize.val);
        s.rouletteNextAt = Date.now() + ROULETTE_COOLDOWN_MS;
        if (typeof CTP.saveState === "function") CTP.saveState(true);
        if (typeof CTP.updateTopBadges === "function") CTP.updateTopBadges();
        CTP.updateRouletteUI();
        if (resEl) resEl.textContent = "Won: " + prize.label + "!";
      }
    }
    requestAnimationFrame(anim);
  }

  CTP.copySelection = function (cut) {
    var s = CTP.state;
    if (!s.selection) {
      if (typeof CTP.showToast === "function") CTP.showToast("Select an area first");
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
      if (typeof CTP.showToast === "function") CTP.showToast("Cut to Clipboard");
    } else {
      if (typeof CTP.showToast === "function") CTP.showToast("Copied to Clipboard");
    }
  };

  CTP.pasteClipboard = function () {
    var s = CTP.state;
    if (!s.clipboard) {
      if (typeof CTP.showToast === "function") CTP.showToast("Clipboard is empty");
      return;
    }
    CTP.pushHistory();
    var tx = s.selection ? s.selection.x : 0;
    var ty = s.selection ? s.selection.y : 0;
    CTP.getActiveLayer().ctx.drawImage(s.clipboard, tx, ty);
    CTP.compositeLayers();
    CTP.saveState(false);
    if (typeof CTP.showToast === "function") CTP.showToast("Pasted");
  };

  function bootApp() {
    if (typeof CTP.initCore === "function") CTP.initCore();
    if (typeof CTP.initTools === "function") CTP.initTools();
    if (typeof CTP.initFramesAndExport === "function") CTP.initFramesAndExport();

    var s = CTP.state;

    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        CTP.closeModal(btn.dataset.close);
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach(function (m) {
      m.addEventListener("click", function (e) {
        if (e.target === m) m.classList.remove("open");
      });
    });

    safeBind("btnFit", function () {
      if (typeof CTP.fitCanvasToWorkspace === "function") CTP.fitCanvasToWorkspace();
    });

    safeBind("btnOpenFrames", function (e, el) {
      var bar = document.getElementById("framesStripBar");
      if (!bar) return;
      var open = bar.classList.toggle("open");
      el.classList.toggle("active", open);
      if (open && typeof CTP.renderFramesTimeline === "function") CTP.renderFramesTimeline();
      if (typeof CTP.fitCanvasToWorkspace === "function") CTP.fitCanvasToWorkspace();
    });

    safeBind("btnOpenAtlasImport", function () {
      CTP.openModal("modalAtlasImport");
    });

    safeBind("btnOpenCanvas", function () {
      if (typeof CTP.renderCanvasPresets === "function") CTP.renderCanvasPresets();
      CTP.openModal("modalCanvas");
    });

    safeBind("btnApplyCustomSize", function () {
      var w = CTP.clampInt(document.getElementById("customWInput").value, 8, 3072, 32);
      var h = CTP.clampInt(document.getElementById("customHInput").value, 8, 3072, 32);
      if (typeof CTP.calculateCustomCanvasPrice === "function" && typeof CTP.applyCanvasChoice === "function") {
        var info = CTP.calculateCustomCanvasPrice(w, h);
        CTP.applyCanvasChoice(w, h, info.cost, !info.free, info.mins);
      }
    });

    safeBind("btnOpenLayers", function () {
      if (typeof CTP.renderLayersList === "function") CTP.renderLayersList();
      CTP.openModal("modalLayers");
    });
    safeBind("btnAddLayer", function () { if (typeof CTP.addLayer === "function") CTP.addLayer(); });
    safeBind("btnMergeDown", function () { if (typeof CTP.mergeLayerDown === "function") CTP.mergeLayerDown(); });

    safeBind("btnOpenProjects", function () {
      if (typeof CTP.renderProjectsList === "function") CTP.renderProjectsList();
      CTP.openModal("modalProjects");
    });

    safeBind("btnOpen3DCube", CTP.open3DCubeModal);

    var cubeCanvas = document.getElementById("cubePreviewCanvas");
    if (cubeCanvas) {
      var draggingCube = false, lastCX = 0, lastCY = 0;
      cubeCanvas.addEventListener("pointerdown", function (e) {
        draggingCube = true;
        lastCX = e.clientX;
        lastCY = e.clientY;
        cubeCanvas.setPointerCapture(e.pointerId);
      });
      cubeCanvas.addEventListener("pointermove", function (e) {
        if (!draggingCube) return;
        cubeRotY += (e.clientX - lastCX) * 0.015;
        cubeRotX += (e.clientY - lastCY) * 0.015;
        lastCX = e.clientX;
        lastCY = e.clientY;
        draw3DCube();
      });
      cubeCanvas.addEventListener("pointerup", function () { draggingCube = false; });
    }

    safeBind("btnOpenRoulette", function () {
      CTP.drawRouletteWheel();
      CTP.updateRouletteUI();
      CTP.openModal("modalRoulette");
    });
    safeBind("btnSpinRoulette", spinRoulette);

    safeBind("btnDailyBonus", function () {
      var today = new Date().toISOString().slice(0, 10);
      if (s.lastDailyDate === today) {
        if (typeof CTP.showToast === "function") CTP.showToast("Already claimed today");
        return;
      }
      s.lastDailyDate = today;
      CTP.addSeeds(50);
      CTP.saveState(true);
      if (typeof CTP.showToast === "function") CTP.showToast("+50 Daily Seeds!");
    });

    safeBind("btnExport", function () {
      CTP.openModal("modalExport");
    });

    safeBind("btnOpenColor", function () {
      CTP.syncColorControls();
      CTP.renderRecentColors();
      var palSel = document.getElementById("paletteSelect");
      CTP.renderPaletteSwatches((palSel && palSel.value) || "minecraft");
      CTP.openModal("modalColor");
    });

    var activeDot = document.getElementById("activeColorDot");
    if (activeDot) {
      activeDot.addEventListener("click", function () {
        CTP.syncColorControls();
        CTP.renderRecentColors();
        var palSel = document.getElementById("paletteSelect");
        CTP.renderPaletteSwatches((palSel && palSel.value) || "minecraft");
        CTP.openModal("modalColor");
      });
    }

    var cw = document.getElementById("colorWheelCanvas");
    if (cw) {
      cw.addEventListener("pointerdown", function (e) { isDraggingColor = true; pointerToWheel(e, cw, false); });
      window.addEventListener("pointermove", function (e) { if (isDraggingColor) pointerToWheel(e, cw, false); });
      window.addEventListener("pointerup", function () {
        if (isDraggingColor) {
          isDraggingColor = false;
          if (typeof CTP.addRecentColor === "function") CTP.addRecentColor(s.color);
        }
      });
    }

    var aw = document.getElementById("alphaWheelCanvas");
    if (aw) {
      aw.addEventListener("pointerdown", function (e) { isDraggingAlpha = true; pointerToWheel(e, aw, true); });
      window.addEventListener("pointermove", function (e) { if (isDraggingAlpha) pointerToWheel(e, aw, true); });
      window.addEventListener("pointerup", function () {
        if (isDraggingAlpha) {
          isDraggingAlpha = false;
          if (typeof CTP.addRecentColor === "function") CTP.addRecentColor(s.color);
        }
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

    safeBind("btnUndo", function () { if (typeof CTP.undo === "function") CTP.undo(); });

    safeBind("btnSymmetry", function (e, el) {
      s.sym = s.sym === "x" ? "off" : "x";
      el.classList.toggle("active", s.sym === "x");
      el.textContent = s.sym === "x" ? "Sym: ON" : "Sym: OFF";
      if (typeof CTP.drawGridAndGuides === "function") CTP.drawGridAndGuides();
    });

    safeBind("btnGrid", function (e, el) {
      s.showGrid = !s.showGrid;
      el.classList.toggle("active", s.showGrid);
      if (typeof CTP.drawGridAndGuides === "function") CTP.drawGridAndGuides();
    });

    safeBind("btnTile", function (e, el) {
      s.showTile = !s.showTile;
      el.classList.toggle("active", s.showTile);
      if (typeof CTP.compositeLayers === "function") CTP.compositeLayers();
    });

    safeBind("btnCopySel", function () { CTP.copySelection(false); });
    safeBind("btnPasteSel", CTP.pasteClipboard);

    safeBind("btnDeselectDouble", function (e, el) {
      if (!s.selection) {
        if (typeof CTP.showToast === "function") CTP.showToast("No selection");
        return;
      }
      if (el.dataset.confirm === "1") {
        s.selection = null;
        el.dataset.confirm = "0";
        el.textContent = "Deselect (x2)";
        clearTimeout(deselectConfirmTimer);
        if (typeof CTP.drawGridAndGuides === "function") CTP.drawGridAndGuides();
        if (typeof CTP.showToast === "function") CTP.showToast("Deselected");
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

    safeBind("btnRotate90", function () { if (typeof CTP.rotateCanvas90 === "function") CTP.rotateCanvas90(); });
    safeBind("btnClearCanvas", function () {
      CTP.pushHistory();
      CTP.getActiveLayer().ctx.clearRect(0, 0, s.w, s.h);
      CTP.compositeLayers();
      CTP.saveState(false);
    });

    renderQuickPalette();
    CTP.syncColorControls();
    if (typeof CTP.fitCanvasToWorkspace === "function") {
      setTimeout(CTP.fitCanvasToWorkspace, 50);
    }
    setInterval(CTP.updateRouletteUI, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootApp);
  } else {
    bootApp();
  }
})();
