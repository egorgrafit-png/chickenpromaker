(function () {
  "use strict";

  function ensureLink(rel, href, type) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var l = document.createElement("link");
    l.rel = rel;
    l.href = href;
    if (type) l.type = type;
    document.head.appendChild(l);
  }

  function swapId(oldId, newId) {
    if (document.getElementById(newId)) return;
    var el = document.getElementById(oldId);
    if (el) el.id = newId;
  }

  function normalizeOldIndexDOM() {
    // 1. Replace inline <style> with style.css
    var oldStyles = document.querySelectorAll("head style");
    for (var i = 0; i < oldStyles.length; i++) {
      oldStyles[i].parentNode.removeChild(oldStyles[i]);
    }
    ensureLink("stylesheet", "style.css");
    ensureLink("icon", "favicon.png", "image/png");
    ensureLink("manifest", "manifest.json");

    // 2. Map top badges
    var bSeeds = document.getElementById("badgeSeeds");
    if (bSeeds && !document.getElementById("seedsVal")) {
      bSeeds.innerHTML = 'Seeds: <span id="seedsVal">100</span>';
    }
    var bSkips = document.getElementById("badgeSkips");
    if (bSkips && !document.getElementById("skipsVal")) {
      bSkips.innerHTML = 'Ad Skips: <span id="skipsVal">0</span>';
    }
    var statsRow = document.querySelector(".stats-row");
    if (statsRow && !document.getElementById("goldenBadge")) {
      var gb = document.createElement("span");
      gb.id = "goldenBadge";
      gb.className = "stat-pill timer";
      gb.style.display = "none";
      gb.innerHTML = 'Golden: <span id="goldenTimerVal">15:00</span>';
      statsRow.appendChild(gb);
    }
    swapId("badgeTimer", "canvasTimerBadge");

    // 3. Map top & bottom buttons
    swapId("btnOpen3DCube", "btnOpenCube");
    swapId("btnDailyBonus", "btnDailyReward");
    swapId("btnGrid", "btnToggleGrid");
    swapId("btnTile", "btnToggleTile");
    swapId("btnDeselectDouble", "btnDeselect");
    swapId("btnRotate90", "btnRotate");
    swapId("btnClearCanvas", "btnClear");

    // 4. Map modals & inputs
    swapId("modalCanvas", "modalCanvasSize");
    swapId("presetsGrid", "canvasPresetGrid");
    swapId("customWInput", "inpCustomW");
    swapId("customHInput", "inpCustomH");
    swapId("btnApplyCustomSize", "btnApplyCustomCanvas");

    swapId("modalColor", "modalColorPicker");
    swapId("presetPaletteRow", "paletteGrid");

    swapId("btnClipToStamp", "btnClipUseStamp");
    swapId("exportSizeText", "exportInfoLabel");
    swapId("btnConfirmDownload", "btnConfirmDownloadPNG");

    // Close buttons in old index.html used data-close="..."
    var closeBtns = document.querySelectorAll("button[data-close]");
    var closeMap = {
      modalCanvas: "btnCloseCanvas",
      modalColor: "btnCloseColor",
      modalLayers: "btnCloseLayers",
      modalProjects: "btnCloseProjects",
      modalCube: "btnCloseCube",
      modalClipboard: "btnCloseClipboard",
      modalRoulette: "btnCloseRoulette",
      modalExport: "btnCloseExport"
    };
    for (var j = 0; j < closeBtns.length; j++) {
      var targetModal = closeBtns[j].getAttribute("data-close");
      if (closeMap[targetModal] && !document.getElementById(closeMap[targetModal])) {
        closeBtns[j].id = closeMap[targetModal];
      }
    }

    // Palette select -> tabs
    var palSel = document.getElementById("paletteSelect");
    if (palSel && !document.querySelector(".palette-tab")) {
      var tabsWrap = document.createElement("div");
      tabsWrap.style.cssText = "display:flex;gap:4px;";
      [
        { key: "minecraft", label: "Minecraft" },
        { key: "neon", label: "Neon" },
        { key: "goldfire", label: "Gold & Fire" }
      ].forEach(function (p, idx) {
        var tb = document.createElement("button");
        tb.type = "button";
        tb.className = "palette-tab" + (idx === 0 ? " active" : "");
        tb.setAttribute("data-pal", p.key);
        tb.textContent = p.label;
        tabsWrap.appendChild(tb);
      });
      palSel.parentNode.replaceChild(tabsWrap, palSel);
    }

    // Export scale buttons -> .scale-chip
    var expBtns = document.querySelectorAll(".exp-scale-btn");
    for (var k = 0; k < expBtns.length; k++) {
      expBtns[k].classList.add("scale-chip");
    }

    // Export ad slot
    var expAd = document.getElementById("exportModalAdBox");
    if (expAd) {
      expAd.style.display = "block";
      if (!document.getElementById("container-b4bb16f77beeed2738db085fc0fe57b8")) {
        var adDiv = document.createElement("div");
        adDiv.id = "container-b4bb16f77beeed2738db085fc0fe57b8";
        expAd.innerHTML = "";
        expAd.appendChild(adDiv);
      }
    }

    // 3D Cube face controls
    var modalCube = document.getElementById("modalCube");
    if (modalCube) {
      var card = modalCube.querySelector(".modal-card");
      if (card && !document.getElementById("cubeFaceTexSelect")) {
        var grid = document.createElement("div");
        grid.className = "cube-faces-grid";
        grid.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:5px;";
        [
          { id: "front", label: "Front" },
          { id: "back", label: "Back" },
          { id: "top", label: "Top" },
          { id: "bottom", label: "Bottom" },
          { id: "left", label: "Left" },
          { id: "right", label: "Right" }
        ].forEach(function (f, idx) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cube-face-btn" + (idx === 0 ? " active" : "");
          btn.setAttribute("data-face", f.id);
          btn.textContent = f.label;
          grid.appendChild(btn);
        });

        var row = document.createElement("div");
        row.style.cssText = "display:flex;gap:6px;align-items:center;";
        var sel = document.createElement("select");
        sel.id = "cubeFaceTexSelect";
        sel.style.flex = "1";

        var applyAll = document.createElement("button");
        applyAll.type = "button";
        applyAll.id = "btnCubeApplyAll";
        applyAll.className = "primary";
        applyAll.textContent = "Apply All 6";

        row.appendChild(sel);
        row.appendChild(applyAll);
        card.appendChild(grid);
        card.appendChild(row);
      }
    }

    // Roulette skip cooldown button
    var modalRoulette = document.getElementById("modalRoulette");
    if (modalRoulette && !document.getElementById("btnRouletteSkipWait")) {
      var rCard = modalRoulette.querySelector(".modal-card");
      if (rCard) {
        var skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.id = "btnRouletteSkipWait";
        skipBtn.style.width = "100%";
        skipBtn.textContent = "Skip 5m Wait (Sponsor Link)";
        rCard.appendChild(skipBtn);
      }
    }

    // Support Sponsor modal for 5/7 min timer
    if (!document.getElementById("modalSupport")) {
      var sup = document.createElement("div");
      sup.id = "modalSupport";
      sup.className = "modal-backdrop";
      sup.innerHTML =
        '<div class="modal-card">' +
          '<div class="modal-head"><h3>Support Free Updates</h3><button type="button" id="btnCloseSupport">X</button></div>' +
          '<p style="font-size:12px;color:#cbd5e1;">Chicken TEXTURE Pro is free thanks to our sponsors. Tap below to support the creator or use 1 Ad Skip.</p>' +
          '<button type="button" id="btnSupportVisit" class="primary" style="width:100%;">Visit Sponsor</button>' +
          '<button type="button" id="btnSupportUseSkip" class="success" style="width:100%;">Use 1 Ad Skip</button>' +
        '</div>';
      document.body.appendChild(sup);
    }

    // Workspace 18px padding
    var ws = document.getElementById("workspace");
    if (ws) {
      ws.style.padding = "18px";
      ws.style.boxSizing = "border-box";
    }
  }

  // Run immediately (since ui-builder.js is loaded at the bottom of <body>)
  try {
    normalizeOldIndexDOM();
  } catch (e) {
    console.warn("[CTP ui-builder]", e);
  }
})();
