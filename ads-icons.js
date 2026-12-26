(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});

  var BANNER_KEY = "7b4db6539a846be8d3d60dc14461c17e";
  var BANNER_SRC = "https://bauval.org/22/7b4db6539a846be8d3d60dc14461c17e";
  var NATIVE_ID = "container-b4bb16f77beeed2738db085fc0fe57b8";
  var NATIVE_SRC = "https://bauval.org/21/b4bb16f77beeed2738db085fc0fe57b8";
  var DIRECT_LINK = "https://araplhn.org/4/d1a65f3cfcabc6e584218a06193293a6";

  var START_DELAY_MS = 180000;
  var FREE_INTERVAL_MS = 420000;
  var PAID_INTERVAL_MS = 300000;
  var BANNER_REFRESH_MS = 60000;

  var appOpenedAt = Date.now();
  var lastSponsorAt = 0;

  var ATLAS_MAP = {
    atlas: "ui-atlas.png",
    tileW: 32,
    tileH: 32,
    cols: 8,
    rows: 4,
    buttons: {
      btnOpenCanvas: [0, 0],
      btnOpenLayers: [1, 0],
      btnOpenProjects: [2, 0],
      btnOpen3DCube: [3, 0],
      btnOpenRoulette: [4, 0],
      btnDailyBonus: [5, 0],
      btnExport: [6, 0],
      btnImport: [7, 0],
      btnOpenText: [0, 1],
      btnOpenFrames: [1, 1],
      "tool:pencil": [2, 1],
      "tool:brush": [3, 1],
      "tool:airbrush": [4, 1],
      "tool:eraser": [5, 1],
      "tool:fill": [6, 1],
      "tool:picker": [7, 1],
      "tool:line": [0, 2],
      "tool:rect": [1, 2],
      "tool:circle": [2, 2],
      "tool:noise": [3, 2],
      "tool:darken": [4, 2],
      "tool:lighten": [5, 2],
      "tool:blend": [6, 2],
      "tool:dither": [7, 2],
      "tool:select": [0, 3],
      "tool:stamp": [1, 3],
      btnUndo: [2, 3],
      btnSymmetry: [3, 3],
      btnGrid: [4, 3],
      btnTile: [5, 3],
      btnShift: [6, 3],
      btnRotate90: [7, 3]
    }
  };

  CTP.isNoAdsMode = function () {
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get("noads") === "1") return true;
    } catch (e) {}
    var s = CTP.state || {};
    return Date.now() < (s.goldenExpireAt || 0);
  };

  CTP.openDirectLink = function () {
    window.open(DIRECT_LINK, "_blank", "noopener,noreferrer");
  };

  CTP.renderBottomBanner = function () {
    var dock = document.getElementById("bottomAdDock");
    if (!dock) return;

    if (CTP.isNoAdsMode()) {
      dock.classList.add("hidden-ad");
      dock.innerHTML = "";
      return;
    }

    dock.classList.remove("hidden-ad");
    dock.innerHTML = "";

    var slot = document.createElement("div");
    slot.id = "adsterraBanner320x50_" + Date.now();
    slot.style.cssText = "width:320px;height:50px;overflow:hidden;display:flex;align-items:center;justify-content:center;";
    dock.appendChild(slot);

    window.atOptions = {
      key: BANNER_KEY,
      format: "iframe",
      height: 50,
      width: 320,
      params: {}
    };

    var sc = document.createElement("script");
    sc.type = "text/javascript";
    sc.async = true;
    sc.src = BANNER_SRC;
    slot.appendChild(sc);
  };

  CTP.mountNativeExportBanner = function () {
    var box = document.getElementById("exportModalAdBox");
    if (!box) return;

    if (CTP.isNoAdsMode()) {
      box.style.display = "none";
      box.innerHTML = "";
      return;
    }

    box.style.display = "block";
    box.innerHTML = '<div id="' + NATIVE_ID + '"></div>';

    var sc = document.createElement("script");
    sc.async = true;
    sc.setAttribute("data-cfasync", "false");
    sc.src = NATIVE_SRC;
    box.appendChild(sc);
  };

  CTP.syncAdsState = function () {
    CTP.renderBottomBanner();
    if (CTP.isNoAdsMode()) {
      CTP.closeModal("modalSponsorBreak");
    }
  };

  function checkScheduledSponsor() {
    if (CTP.isNoAdsMode()) return;
    var now = Date.now();
    if (now - appOpenedAt < START_DELAY_MS) return;

    var s = CTP.state || {};
    var isPaid = !!s.isPaidCanvas || (s.w > 64 || s.h > 64);
    var interval = isPaid ? PAID_INTERVAL_MS : FREE_INTERVAL_MS;

    if (now - lastSponsorAt < interval) return;
    lastSponsorAt = now;

    var hint = document.getElementById("sponsorTimerHint");
    if (hint) {
      hint.textContent = isPaid
        ? "HD Canvas session sponsor break (every 5 min)"
        : "Free editor sponsor break (every 7 min)";
    }
    CTP.openModal("modalSponsorBreak");
  }

  function applyAtlasIcon(btn, col, row) {
    if (!btn || btn.dataset.atlasDone === "1") return;
    btn.dataset.atlasDone = "1";

    var size = 16;
    var scale = size / ATLAS_MAP.tileW;
    var bgW = ATLAS_MAP.cols * ATLAS_MAP.tileW * scale;
    var bgH = ATLAS_MAP.rows * ATLAS_MAP.tileH * scale;
    var posX = -(col * size);
    var posY = -(row * size);

    var icon = document.createElement("span");
    icon.className = "ui-atlas-icon";
    icon.style.cssText =
      "display:inline-block;width:" + size + "px;height:" + size + "px;" +
      "background-image:url('" + ATLAS_MAP.atlas + "');" +
      "background-size:" + bgW + "px " + bgH + "px;" +
      "background-position:" + posX + "px " + posY + "px;" +
      "background-repeat:no-repeat;image-rendering:pixelated;" +
      "margin-right:4px;flex-shrink:0;";

    btn.style.display = "inline-flex";
    btn.style.alignItems = "center";
    btn.style.justifyContent = "center";
    btn.insertBefore(icon, btn.firstChild);
  }

  CTP.hydrateIcons = function () {
    Object.keys(ATLAS_MAP.buttons).forEach(function (key) {
      var pos = ATLAS_MAP.buttons[key];
      var el = key.indexOf("tool:") === 0
        ? document.querySelector('#toolsRow button[data-tool="' + key.slice(5) + '"]')
        : document.getElementById(key);
      if (el) applyAtlasIcon(el, pos[0], pos[1]);
    });
  };

  function bootApp() {
    var run = function (fn) {
      try {
        if (typeof fn === "function") fn();
      } catch (err) {
        console.warn("[CTP Boot]", err);
      }
    };

    run(CTP.initCore);
    run(CTP.initTools);
    run(CTP.initFramesAndMedia);
    run(CTP.initUIControls);
    run(CTP.init3DCube);
    run(CTP.hydrateIcons);
    run(CTP.renderBottomBanner);

    CTP.safeBind("btnSponsorOpenLink", function () {
      CTP.openDirectLink();
      CTP.closeModal("modalSponsorBreak");
    });

    CTP.safeBind("btnSponsorUseSkip", function () {
      var s = CTP.state;
      if (s.adSkips < 1) {
        CTP.showToast("No Ad Skips left");
        return;
      }
      s.adSkips -= 1;
      CTP.updateTopBadges();
      CTP.saveState(true);
      CTP.closeModal("modalSponsorBreak");
      CTP.showToast("Sponsor skipped!");
    });

    setInterval(CTP.renderBottomBanner, BANNER_REFRESH_MS);
    setInterval(checkScheduledSponsor, 15000);
    setTimeout(CTP.hydrateIcons, 300);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootApp);
  } else {
    bootApp();
  }
})();
