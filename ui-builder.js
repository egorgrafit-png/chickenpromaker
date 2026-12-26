(function () {
  "use strict";

  function ensureLink(rel, href, type) {
    var existing = document.querySelector('link[href="' + href + '"]');
    if (existing) return;
    var l = document.createElement("link");
    l.rel = rel;
    l.href = href;
    if (type) l.type = type;
    document.head.appendChild(l);
  }

  function ensureStyle() {
    var oldStyles = document.querySelectorAll("head style");
    for (var i = 0; i < oldStyles.length; i++) {
      oldStyles[i].parentNode.removeChild(oldStyles[i]);
    }
    ensureLink("stylesheet", "style.css");
    ensureLink("icon", "favicon.png", "image/png");
    ensureLink("manifest", "manifest.json");
  }

  function ensureCubeControls() {
    var modalCube = document.getElementById("modalCube");
    if (!modalCube) return;
    var card = modalCube.querySelector(".modal-card");
    if (!card || document.getElementById("cubeFaceTexSelect")) return;

    var grid = document.createElement("div");
    grid.className = "cube-faces-grid";
    grid.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:5px;";
    var faces = [
      { id: "front", label: "Front" },
      { id: "back", label: "Back" },
      { id: "top", label: "Top" },
      { id: "bottom", label: "Bottom" },
      { id: "left", label: "Left" },
      { id: "right", label: "Right" }
    ];
    faces.forEach(function (f, idx) {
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

  function ensureAdContainers() {
    var expAd = document.getElementById("exportModalAdBox");
    if (expAd) {
      expAd.style.display = "block";
      if (!document.getElementById("container-b4bb16f77beeed2738db085fc0fe57b8")) {
        var c = document.createElement("div");
        c.id = "container-b4bb16f77beeed2738db085fc0fe57b8";
        expAd.innerHTML = "";
        expAd.appendChild(c);
      }
    }
    var dock = document.getElementById("bottomAdDock");
    if (dock) {
      dock.style.minHeight = "52px";
      dock.style.display = "flex";
    }
  }

  function ensureWorkspacePadding() {
    var ws = document.getElementById("workspace");
    if (ws) {
      ws.style.padding = "18px";
      ws.style.boxSizing = "border-box";
    }
  }

  function runBuilder() {
    try { ensureStyle(); } catch (e) {}
    try { ensureWorkspacePadding(); } catch (e) {}
    try { ensureCubeControls(); } catch (e) {}
    try { ensureAdContainers(); } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runBuilder);
  } else {
    runBuilder();
  }
})();
