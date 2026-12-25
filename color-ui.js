(function () {
  var recentColors = ["#000000", "#ffffff", "#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899"];
  var PALETTES = {
    minecraft: ["#4d7c0f", "#65a30d", "#78350f", "#92400e", "#6b7280", "#9ca3af", "#38bdf8", "#1d4ed8", "#facc15", "#dc2626", "#111827", "#f8fafc"],
    neon: ["#ff0055", "#ff7700", "#ffee00", "#00ff66", "#00ffff", "#0077ff", "#aa00ff", "#ff00cc", "#ffffff", "#111827", "#334155", "#94a3b8"],
    gold: ["#fef08a", "#fde047", "#facc15", "#eab308", "#ca8a04", "#a16207", "#ea580c", "#dc2626", "#991b1b", "#451a03", "#1c1917", "#ffffff"]
  };

  window.openModal = function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.add("open");
  };

  window.closeModal = function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove("open");
  };

  window.updateStatsUI = function () {
    if (!window.AppState) return;
    var sEl = document.getElementById("badgeSeeds");
    var kEl = document.getElementById("badgeSkips");
    var tEl = document.getElementById("badgeTimer");
    if (sEl) sEl.textContent = "Seeds: " + AppState.seeds;
    if (kEl) kEl.textContent = "Ad Skips: " + AppState.adSkips;

    if (tEl) {
      if (AppState.goldTime > 0) {
        var gm = String(Math.floor(AppState.goldTime / 60)).padStart(2, "0");
        var gs = String(AppState.goldTime % 60).padStart(2, "0");
        tEl.textContent = "Gold: " + gm + ":" + gs;
        tEl.style.color = "#fbbf24";
      } else if (AppState.timeLimit > 0) {
        var tm = String(Math.floor(AppState.timeLeft / 60)).padStart(2, "0");
        var ts = String(AppState.timeLeft % 60).padStart(2, "0");
        tEl.textContent = "HD: " + tm + ":" + ts;
        tEl.style.color = AppState.timeLeft <= 30 ? "#f87171" : "#34d399";
      } else {
        tEl.textContent = "Free Canvas";
        tEl.style.color = "#34d399";
      }
    }

    var dot = document.getElementById("activeColorDot");
    if (dot) {
      dot.style.background = "rgba(" + AppState.r + "," + AppState.g + "," + AppState.b + "," + (AppState.a / 255).toFixed(2) + ")";
    }
  };

  function addRecentColor(hex) {
    var idx = recentColors.indexOf(hex);
    if (idx !== -1) recentColors.splice(idx, 1);
    recentColors.unshift(hex);
    if (recentColors.length > 8) recentColors.pop();
    renderColorSwatches();
  }

  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(function (v) {
      return Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0");
    }).join("");
  }

  function setFromHex(hex) {
    var clean = hex.replace("#", "");
    if (clean.length !== 6) return;
    AppState.r = parseInt(clean.slice(0, 2), 16);
    AppState.g = parseInt(clean.slice(2, 4), 16);
    AppState.b = parseInt(clean.slice(4, 6), 16);
    AppState.a = 255;
    syncRGBAInputs();
    updateStatsUI();
  }

  function syncRGBAInputs() {
    var r = document.getElementById("inpR");
    var g = document.getElementById("inpG");
    var b = document.getElementById("inpB");
    var a = document.getElementById("inpA");
    if (r) r.value = AppState.r;
    if (g) g.value = AppState.g;
    if (b) b.value = AppState.b;
    if (a) a.value = AppState.a;
  }

  function renderColorSwatches() {
    var recRow = document.getElementById("recentColorsRow");
    if (recRow) {
      recRow.innerHTML = "";
      recentColors.forEach(function (hex) {
        var d = document.createElement("div");
        d.className = "swatch-item";
        d.style.background = hex;
        d.onclick = function () { setFromHex(hex); };
        recRow.appendChild(d);
      });
    }
    var palSel = document.getElementById("paletteSelect");
    var palRow = document.getElementById("presetPaletteRow");
    if (palSel && palRow) {
      var list = PALETTES[palSel.value] || PALETTES.minecraft;
      palRow.innerHTML = "";
      list.forEach(function (hex) {
        var d = document.createElement("div");
        d.className = "swatch-item";
        d.style.background = hex;
        d.onclick = function () { setFromHex(hex); addRecentColor(hex); };
        palRow.appendChild(d);
      });
    }
  }

  function initWheels() {
    var cw = document.getElementById("colorWheelCanvas");
    var aw = document.getElementById("alphaWheelCanvas");
    if (cw) {
      var ctx = cw.getContext("2d");
      var cx = 68, cy = 68, r = 64;
      for (var deg = 0; deg < 360; deg++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, (deg - 1) * Math.PI / 180, (deg + 1) * Math.PI / 180);
        ctx.closePath();
        ctx.fillStyle = "hsl(" + deg + ",100%,50%)";
        ctx.fill();
      }
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      cw.addEventListener("pointerdown", function (e) {
        var rect = cw.getBoundingClientRect();
        var px = Math.floor(((e.clientX - rect.left) / rect.width) * cw.width);
        var py = Math.floor(((e.clientY - rect.top) / rect.height) * cw.height);
        var d = ctx.getImageData(px, py, 1, 1).data;
        if (d[3] > 0) {
          AppState.r = d[0]; AppState.g = d[1]; AppState.b = d[2];
          syncRGBAInputs();
          addRecentColor(rgbToHex(d[0], d[1], d[2]));
          updateStatsUI();
        }
      });
    }

    if (aw) {
      var actx = aw.getContext("2d");
      var acx = 68, acy = 68, ar = 64;
      for (var deg2 = 0; deg2 < 360; deg2++) {
        var v = Math.round((deg2 / 360) * 255);
        actx.beginPath();
        actx.moveTo(acx, acy);
        actx.arc(acx, acy, ar, (deg2 - 91) * Math.PI / 180, (deg2 - 89) * Math.PI / 180);
        actx.closePath();
        actx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        actx.fill();
      }
      actx.fillStyle = "#0f172a";
      actx.beginPath();
      actx.arc(acx, acy, 34, 0, Math.PI * 2);
      actx.fill();
      actx.fillStyle = "#f8fafc";
      actx.font = "bold 11px sans-serif";
      actx.textAlign = "center";
      actx.textBaseline = "middle";
      actx.fillText("ALPHA", acx, acy);

      aw.addEventListener("pointerdown", function (e) {
        var rect = aw.getBoundingClientRect();
        var dx = e.clientX - (rect.left + rect.width / 2);
        var dy = e.clientY - (rect.top + rect.height / 2);
        var ang = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
        AppState.a = Math.round((ang / 360) * 255);
        syncRGBAInputs();
        updateStatsUI();
      });
    }

    ["inpR", "inpG", "inpB", "inpA"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () {
        var val = Math.max(0, Math.min(255, parseInt(el.value, 10) || 0));
        if (id === "inpR") AppState.r = val;
        if (id === "inpG") AppState.g = val;
        if (id === "inpB") AppState.b = val;
        if (id === "inpA") AppState.a = val;
        updateStatsUI();
      });
    });

    var palSel = document.getElementById("paletteSelect");
    if (palSel) palSel.addEventListener("change", renderColorSwatches);
    syncRGBAInputs();
    renderColorSwatches();
  }

  function ensureLayerPriorities() {
    if (!AppState || !AppState.layers) return;
    AppState.layers.forEach(function (l, idx) {
      if (typeof l.priority !== "number" || l.priority < 1 || l.priority > 8) {
        l.priority = Math.min(8, Math.max(1, idx + 1));
      }
    });
  }

  function sortLayersByPriority() {
    if (!AppState || !AppState.layers) return;
    ensureLayerPriorities();
    var activeLayerObj = AppState.layers[AppState.activeLayerIdx];
    AppState.layers.sort(function (a, b) {
      return (a.priority || 1) - (b.priority || 1);
    });
    if (activeLayerObj) {
      var newIdx = AppState.layers.indexOf(activeLayerObj);
      AppState.activeLayerIdx = newIdx >= 0 ? newIdx : 0;
    }
  }

  window.renderLayersUI = function () {
    var list = document.getElementById("layersList");
    if (!list || !window.AppState) return;
    sortLayersByPriority();
    list.innerHTML = "";

    for (var i = AppState.layers.length - 1; i >= 0; i--) {
      (function (idx) {
        var l = AppState.layers[idx];
        var item = document.createElement("div");
        item.className = "list-item" + (idx === AppState.activeLayerIdx ? " active-item" : "");
        item.style.flexWrap = "wrap";

        var left = document.createElement("div");
        left.style.cssText = "display:flex;align-items:center;gap:6px;flex:1;min-width:130px;cursor:pointer;";
        left.innerHTML =
          '<span style="background:#f59e0b;color:#0b0f19;font-weight:800;font-size:10px;padding:2px 5px;border-radius:4px;">#' + l.priority + '</span>' +
          '<strong style="font-size:11px;">' + l.name + '</strong>' +
          '<small style="color:#94a3b8;font-size:10px;">' + (l.priority === 1 ? "BG" : (l.priority === 8 ? "TOP" : "L" + l.priority)) + '</small>';
        left.onclick = function () {
          AppState.activeLayerIdx = idx;
          renderLayersUI();
        };

        var controls = document.createElement("div");
        controls.style.cssText = "display:flex;align-items:center;gap:4px;";

        var prioSel = document.createElement("select");
        prioSel.title = "Layer Priority (1 = Bottom / Least important, 8 = Top / Highest)";
        prioSel.style.cssText = "padding:3px 4px;font-size:10px;font-weight:700;";
        for (var p = 1; p <= 8; p++) {
          var opt = document.createElement("option");
          opt.value = String(p);
          opt.textContent = p === 1 ? "1 (Low)" : (p === 8 ? "8 (High)" : String(p));
          if (l.priority === p) opt.selected = true;
          prioSel.appendChild(opt);
        }
        prioSel.onchange = function (e) {
          e.stopPropagation();
          l.priority = parseInt(prioSel.value, 10) || 1;
          sortLayersByPriority();
          if (typeof pushHistory === "function") pushHistory();
          if (typeof compositeLayers === "function") compositeLayers();
          renderLayersUI();
        };

        var visBtn = document.createElement("button");
        visBtn.textContent = l.visible ? "Eye" : "Off";
        visBtn.className = l.visible ? "active" : "";
        visBtn.onclick = function (e) {
          e.stopPropagation();
          l.visible = !l.visible;
          if (typeof compositeLayers === "function") compositeLayers();
          renderLayersUI();
        };

        var delBtn = document.createElement("button");
        delBtn.textContent = "X";
        delBtn.className = "danger";
        delBtn.onclick = function (e) {
          e.stopPropagation();
          if (AppState.layers.length <= 1) return;
          AppState.layers.splice(idx, 1);
          AppState.activeLayerIdx = Math.max(0, Math.min(AppState.activeLayerIdx, AppState.layers.length - 1));
          if (typeof pushHistory === "function") pushHistory();
          if (typeof compositeLayers === "function") compositeLayers();
          renderLayersUI();
        };

        controls.appendChild(prioSel);
        controls.appendChild(visBtn);
        controls.appendChild(delBtn);

        item.appendChild(left);
        item.appendChild(controls);
        list.appendChild(item);
      })(i);
    }
  };

  function buildCanvasPresetsUI() {
    var grid = document.getElementById("presetsGrid");
    if (!grid || !window.CANVAS_PRESETS) return;
    grid.innerHTML = "";
    CANVAS_PRESETS.forEach(function (p) {
      var btn = document.createElement("button");
      btn.className = "preset-btn" + (p.cost === 0 ? " free" : "");
      var unlocked = AppState.unlockedPresets.indexOf(p.id) !== -1;
      var sub = p.cost === 0 ? "Free (Unlimited)" : (unlocked ? "Unlocked (" + (p.limit / 60) + "m)" : p.cost + " Seeds (" + (p.limit / 60) + "m)");
      btn.innerHTML = "<strong>" + p.name + "</strong><small>" + sub + "</small>";
      btn.onclick = function () {
        if (p.cost > 0 && !unlocked) {
          if (AppState.seeds < p.cost) {
            alert("Need " + p.cost + " Seeds!");
            return;
          }
          AppState.seeds -= p.cost;
          AppState.unlockedPresets.push(p.id);
        }
        if (typeof initCanvasDocument === "function") {
          initCanvasDocument(p.w, p.h, p.limit);
        }
        if (typeof saveAppState === "function") saveAppState();
        updateStatsUI();
        closeModal("modalCanvas");
      };
      grid.appendChild(btn);
    });

    var cwInp = document.getElementById("customWInput");
    var chInp = document.getElementById("customHInput");
    var hint = document.getElementById("customPriceHint");
    function updateCustomHint() {
      if (!cwInp || !chInp || !hint || typeof calculateCustomCanvasPrice !== "function") return;
      var w = Math.max(8, Math.min(3072, parseInt(cwInp.value, 10) || 32));
      var h = Math.max(8, Math.min(3072, parseInt(chInp.value, 10) || 32));
      var info = calculateCustomCanvasPrice(w, h);
      hint.textContent = info.cost === 0 ? "Free canvas (No time limit)" : ("Cost: " + info.cost + " Seeds (" + (info.limit / 60) + "m session)");
    }
    if (cwInp) cwInp.oninput = updateCustomHint;
    if (chInp) chInp.oninput = updateCustomHint;
    updateCustomHint();
  }

  function renderProjectsUI() {
    var list = document.getElementById("projectsList");
    if (!list) return;
    list.innerHTML = "";
    for (var s = 1; s <= 3; s++) {
      (function (slotId) {
        var key = "ctp_slot_" + slotId;
        var raw = localStorage.getItem(key);
        var info = raw ? JSON.parse(raw) : null;
        var row = document.createElement("div");
        row.className = "list-item";
        row.innerHTML = "<span>Slot " + slotId + ": " + (info ? (info.w + "x" + info.h) : "Empty") + "</span>";
        var btns = document.createElement("div");
        btns.style.cssText = "display:flex;gap:4px;";
        var saveBtn = document.createElement("button");
        saveBtn.className = "primary";
        saveBtn.textContent = "Save";
        saveBtn.onclick = function () {
          var mainC = document.getElementById("mainCanvas");
          if (!mainC) return;
          localStorage.setItem(key, JSON.stringify({
            w: AppState.width,
            h: AppState.height,
            dataUrl: mainC.toDataURL("image/png")
          }));
          renderProjectsUI();
        };
        var loadBtn = document.createElement("button");
        loadBtn.textContent = "Load";
        loadBtn.disabled = !info;
        loadBtn.onclick = function () {
          if (!info) return;
          var img = new Image();
          img.onload = function () {
            if (typeof initCanvasDocument === "function") initCanvasDocument(info.w, info.h, 0);
            var activeL = AppState.layers[0];
            if (activeL) {
              activeL.ctx.drawImage(img, 0, 0);
              if (typeof pushHistory === "function") pushHistory();
              if (typeof compositeLayers === "function") compositeLayers();
            }
            closeModal("modalProjects");
          };
          img.src = info.dataUrl;
        };
        btns.appendChild(saveBtn);
        btns.appendChild(loadBtn);
        row.appendChild(btns);
        list.appendChild(row);
      })(s);
    }
  }

  var cubeRotX = -0.45, cubeRotY = 0.65, cubeDrag = false, cubeLast = null;
  function draw3DCube() {
    var cc = document.getElementById("cubeCanvas");
    var tex = document.getElementById("mainCanvas");
    if (!cc || !tex) return;
    var ctx = cc.getContext("2d");
    ctx.clearRect(0, 0, cc.width, cc.height);
    var cx = cc.width / 2, cy = cc.height / 2, size = 64;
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
      var scale = 3.2 / (4.2 - z2);
      return { x: cx + x1 * size * scale, y: cy + y2 * size * scale, z: z2 };
    });
    var faces = [
      { idx: [4, 5, 6, 7], shade: 1.0 },
      { idx: [1, 0, 3, 2], shade: 0.65 },
      { idx: [5, 1, 2, 6], shade: 0.85 },
      { idx: [0, 4, 7, 3], shade: 0.75 },
      { idx: [0, 1, 5, 4], shade: 1.1 },
      { idx: [7, 6, 2, 3], shade: 0.55 }
    ];
    faces.sort(function (a, b) {
      var za = a.idx.reduce(function (s, i) { return s + proj[i].z; }, 0);
      var zb = b.idx.reduce(function (s, i) { return s + proj[i].z; }, 0);
      return za - zb;
    });
    faces.forEach(function (f) {
      var p0 = proj[f.idx[0]], p1 = proj[f.idx[1]], p2 = proj[f.idx[2]], p3 = proj[f.idx[3]];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.clip();
      var dx1 = (p1.x - p0.x) / tex.width, dy1 = (p1.y - p0.y) / tex.width;
      var dx2 = (p3.x - p0.x) / tex.height, dy2 = (p3.y - p0.y) / tex.height;
      ctx.setTransform(dx1, dy1, dx2, dy2, p0.x, p0.y);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tex, 0, 0);
      if (f.shade < 1) {
        ctx.fillStyle = "rgba(0,0,0," + (1 - f.shade).toFixed(2) + ")";
        ctx.fillRect(0, 0, tex.width, tex.height);
      }
      ctx.restore();
    });
  }

  function bindAllButtons() {
    document.querySelectorAll("[data-close]").forEach(function (b) {
      b.onclick = function () { closeModal(b.dataset.close); };
    });

    var btnCanvas = document.getElementById("btnOpenCanvas");
    if (btnCanvas) btnCanvas.onclick = function () { buildCanvasPresetsUI(); openModal("modalCanvas"); };

    var btnApplyCustom = document.getElementById("btnApplyCustomSize");
    if (btnApplyCustom) btnApplyCustom.onclick = function () {
      var w = Math.max(8, Math.min(3072, parseInt(document.getElementById("customWInput").value, 10) || 32));
      var h = Math.max(8, Math.min(3072, parseInt(document.getElementById("customHInput").value, 10) || 32));
      var info = typeof calculateCustomCanvasPrice === "function" ? calculateCustomCanvasPrice(w, h) : { cost: 0, limit: 0 };
      if (info.cost > 0) {
        if (AppState.seeds < info.cost) {
          alert("Need " + info.cost + " Seeds!");
          return;
        }
        AppState.seeds -= info.cost;
      }
      if (typeof initCanvasDocument === "function") initCanvasDocument(w, h, info.limit);
      if (typeof saveAppState === "function") saveAppState();
      updateStatsUI();
      closeModal("modalCanvas");
    };

    var btnColor = document.getElementById("btnOpenColor");
    if (btnColor) btnColor.onclick = function () { openModal("modalColor"); };

    var btnLayers = document.getElementById("btnOpenLayers");
    if (btnLayers) btnLayers.onclick = function () { renderLayersUI(); openModal("modalLayers"); };

    var btnAddLayer = document.getElementById("btnAddLayer");
    if (btnAddLayer) btnAddLayer.onclick = function () {
      if (AppState.layers.length >= 8 || typeof createLayerObject !== "function") return;
      ensureLayerPriorities();
      var used = AppState.layers.map(function (l) { return l.priority; });
      var nextPrio = 8;
      for (var p = 8; p >= 1; p--) {
        if (used.indexOf(p) === -1) { nextPrio = p; break; }
      }
      var nl = createLayerObject("Layer " + nextPrio, AppState.width, AppState.height);
      nl.priority = nextPrio;
      AppState.layers.push(nl);
      sortLayersByPriority();
      if (typeof pushHistory === "function") pushHistory();
      if (typeof compositeLayers === "function") compositeLayers();
      renderLayersUI();
    };

    var btnMergeDown = document.getElementById("btnMergeDown");
    if (btnMergeDown) btnMergeDown.onclick = function () {
      sortLayersByPriority();
      if (AppState.activeLayerIdx <= 0) return;
      var topL = AppState.layers[AppState.activeLayerIdx];
      var botL = AppState.layers[AppState.activeLayerIdx - 1];
      botL.ctx.save();
      botL.ctx.globalAlpha = topL.opacity;
      botL.ctx.drawImage(topL.canvas, 0, 0);
      botL.ctx.restore();
      AppState.layers.splice(AppState.activeLayerIdx, 1);
      AppState.activeLayerIdx--;
      if (typeof pushHistory === "function") pushHistory();
      if (typeof compositeLayers === "function") compositeLayers();
      renderLayersUI();
    };

    var btnProjects = document.getElementById("btnOpenProjects");
    if (btnProjects) btnProjects.onclick = function () { renderProjectsUI(); openModal("modalProjects"); };

    var btnCube = document.getElementById("btnOpen3DCube");
    if (btnCube) btnCube.onclick = function () { openModal("modalCube"); draw3DCube(); };
    var cc = document.getElementById("cubeCanvas");
    if (cc) {
      cc.addEventListener("pointerdown", function (e) { cubeDrag = true; cubeLast = { x: e.clientX, y: e.clientY }; });
      window.addEventListener("pointermove", function (e) {
        if (!cubeDrag || !cubeLast) return;
        cubeRotY += (e.clientX - cubeLast.x) * 0.015;
        cubeRotX += (e.clientY - cubeLast.y) * 0.015;
        cubeLast = { x: e.clientX, y: e.clientY };
        draw3DCube();
      });
      window.addEventListener("pointerup", function () { cubeDrag = false; });
    }

    var btnDaily = document.getElementById("btnDailyBonus");
    if (btnDaily) btnDaily.onclick = function () {
      var now = Date.now();
      if (now - AppState.lastDaily >= 86400000) {
        AppState.seeds += 50;
        AppState.lastDaily = now;
        if (typeof saveAppState === "function") saveAppState();
        updateStatsUI();
        alert("Claimed +50 Daily Seeds!");
      } else {
        var hrs = Math.ceil((86400000 - (now - AppState.lastDaily)) / 3600000);
        alert("Next Daily bonus in " + hrs + "h");
      }
    };

    var btnUndo = document.getElementById("btnUndo");
    if (btnUndo && typeof undoCanvas === "function") btnUndo.onclick = undoCanvas;

    var symModes = ["off", "x", "y", "kaleido"];
    var symLabels = { off: "Sym: OFF", x: "Sym: X", y: "Sym: Y", kaleido: "Sym: Kaleido" };
    var btnSym = document.getElementById("btnSymmetry");
    if (btnSym) btnSym.onclick = function () {
      var next = symModes[(symModes.indexOf(AppState.symmetry) + 1) % symModes.length];
      AppState.symmetry = next;
      btnSym.textContent = symLabels[next];
      btnSym.classList.toggle("active", next !== "off");
      if (typeof drawGridAndGuides === "function") drawGridAndGuides();
    };

    var btnGrid = document.getElementById("btnGrid");
    if (btnGrid) btnGrid.onclick = function () {
      AppState.showGrid = !AppState.showGrid;
      btnGrid.textContent = "Grid: " + (AppState.showGrid ? "ON" : "OFF");
      btnGrid.classList.toggle("active", AppState.showGrid);
      if (typeof drawGridAndGuides === "function") drawGridAndGuides();
    };

    var btnTile = document.getElementById("btnTile");
    if (btnTile) btnTile.onclick = function () {
      AppState.showTilePreview = !AppState.showTilePreview;
      btnTile.textContent = "Tile: " + (AppState.showTilePreview ? "ON" : "OFF");
      btnTile.classList.toggle("active", AppState.showTilePreview);
      var box = document.getElementById("tilePreviewBox");
      if (box) box.classList.toggle("visible", AppState.showTilePreview);
      if (typeof updateTilePreview === "function") updateTilePreview();
    };

    var btnShift = document.getElementById("btnShift");
    if (btnShift && typeof shiftCanvas === "function") btnShift.onclick = function () { shiftCanvas(1, 0); };

    var btnRot = document.getElementById("btnRotate90");
    if (btnRot && typeof rotateCanvas90 === "function") btnRot.onclick = rotateCanvas90;

    var btnClear = document.getElementById("btnClearCanvas");
    if (btnClear) btnClear.onclick = function () {
      if (!confirm("Clear active layer?")) return;
      var activeL = AppState.layers[AppState.activeLayerIdx];
      if (activeL) {
        activeL.ctx.clearRect(0, 0, AppState.width, AppState.height);
        if (typeof pushHistory === "function") pushHistory();
        if (typeof compositeLayers === "function") compositeLayers();
      }
    };

    var btnCopy = document.getElementById("btnCopySel");
    if (btnCopy) btnCopy.onclick = function () {
      if (!AppState.selection) return;
      var s = AppState.selection;
      var activeL = AppState.layers[AppState.activeLayerIdx];
      if (!activeL) return;
      var c = document.createElement("canvas");
      c.width = s.w; c.height = s.h;
      c.getContext("2d").drawImage(activeL.canvas, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
      AppState.clipboardCanvas = c;
      AppState.stampCanvas = c;
    };

    var btnPaste = document.getElementById("btnPasteSel");
    if (btnPaste) btnPaste.onclick = function () {
      if (!AppState.clipboardCanvas) return;
      var activeL = AppState.layers[AppState.activeLayerIdx];
      if (!activeL) return;
      var tx = AppState.selection ? AppState.selection.x : 0;
      var ty = AppState.selection ? AppState.selection.y : 0;
      activeL.ctx.drawImage(AppState.clipboardCanvas, tx, ty);
      if (typeof pushHistory === "function") pushHistory();
      if (typeof compositeLayers === "function") compositeLayers();
    };

    var btnDeselect = document.getElementById("btnDeselectDouble");
    if (btnDeselect) btnDeselect.onclick = function () {
      AppState.selection = null;
      if (typeof drawGridAndGuides === "function") drawGridAndGuides();
    };

    var btnClip = document.getElementById("btnOpenClipboard");
    if (btnClip) btnClip.onclick = function () {
      var prev = document.getElementById("clipboardPreviewCanvas");
      var info = document.getElementById("clipboardInfo");
      if (prev && info) {
        var ctx = prev.getContext("2d");
        ctx.clearRect(0, 0, prev.width, prev.height);
        if (AppState.clipboardCanvas) {
          info.textContent = "Stored: " + AppState.clipboardCanvas.width + "x" + AppState.clipboardCanvas.height + " px";
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(AppState.clipboardCanvas, 10, 8, Math.min(200, AppState.clipboardCanvas.width * 4), Math.min(80, AppState.clipboardCanvas.height * 4));
        } else {
          info.textContent = "Clipboard is empty";
        }
      }
      openModal("modalClipboard");
    };

    var btnClipCut = document.getElementById("btnClipCut");
    if (btnClipCut) btnClipCut.onclick = function () {
      if (!AppState.selection) return;
      if (btnCopy) btnCopy.click();
      var s = AppState.selection;
      var activeL = AppState.layers[AppState.activeLayerIdx];
      if (activeL) {
        activeL.ctx.clearRect(s.x, s.y, s.w, s.h);
        if (typeof pushHistory === "function") pushHistory();
        if (typeof compositeLayers === "function") compositeLayers();
      }
      closeModal("modalClipboard");
    };

    var btnClipPaste = document.getElementById("btnClipPaste");
    if (btnClipPaste) btnClipPaste.onclick = function () {
      if (btnPaste) btnPaste.click();
      closeModal("modalClipboard");
    };

    var btnClipStamp = document.getElementById("btnClipToStamp");
    if (btnClipStamp) btnClipStamp.onclick = function () {
      if (!AppState.clipboardCanvas) return;
      AppState.stampCanvas = AppState.clipboardCanvas;
      AppState.tool = "stamp";
      document.querySelectorAll("[data-tool]").forEach(function (b) {
        b.classList.toggle("active", b.dataset.tool === "stamp");
      });
      closeModal("modalClipboard");
    };
  }

  window.initColorAndUI = function () {
    initWheels();
    bindAllButtons();
    updateStatsUI();
  };
})();
