(function () {
  var ATLAS_DISPLAY_SIZE = 16;

  function applyAtlasIcon(btn, col, row, map) {
    if (!btn || btn.dataset.atlasApplied === "1") return;
    btn.dataset.atlasApplied = "1";

    var scale = ATLAS_DISPLAY_SIZE / (map.tileWidth || 32);
    var bgW = (map.columns || 8) * (map.tileWidth || 32) * scale;
    var bgH = (map.rows || 4) * (map.tileHeight || 32) * scale;
    var posX = -(col * ATLAS_DISPLAY_SIZE);
    var posY = -(row * ATLAS_DISPLAY_SIZE);

    var icon = document.createElement("span");
    icon.className = "ui-atlas-icon";
    icon.style.cssText =
      "display:inline-block;width:" + ATLAS_DISPLAY_SIZE + "px;height:" + ATLAS_DISPLAY_SIZE + "px;" +
      "background-image:url('" + (map.atlas || "ui-atlas.png") + "');" +
      "background-size:" + bgW + "px " + bgH + "px;" +
      "background-position:" + posX + "px " + posY + "px;" +
      "background-repeat:no-repeat;image-rendering:pixelated;vertical-align:middle;" +
      "margin-right:4px;flex-shrink:0;";

    btn.style.display = "inline-flex";
    btn.style.alignItems = "center";
    btn.style.justifyContent = "center";
    btn.insertBefore(icon, btn.firstChild);
  }

  window.hydrateAtlasButtons = function () {
    var map = window.UI_ATLAS_MAP;
    if (!map || !map.buttons) return;

    Object.keys(map.buttons).forEach(function (key) {
      var coords = map.buttons[key];
      if (!coords || coords.length < 2) return;
      var el = null;
      if (key.indexOf("tool:") === 0) {
        var toolName = key.slice(5);
        el = document.querySelector('#toolsRow button[data-tool="' + toolName + '"]');
      } else {
        el = document.getElementById(key);
      }
      if (el) {
        applyAtlasIcon(el, coords[0], coords[1], map);
      }
    });
  };

  function initAtlasWatcher() {
    window.hydrateAtlasButtons();
    setTimeout(window.hydrateAtlasButtons, 250);
    setTimeout(window.hydrateAtlasButtons, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAtlasWatcher);
  } else {
    initAtlasWatcher();
  }
})();
