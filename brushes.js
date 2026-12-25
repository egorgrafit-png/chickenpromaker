(function () {
  function drawStampDot(ctx, cx, cy, size, shape, mode) {
    var r = Math.floor(size / 2);
    var startOffset = -r;
    var endOffset = size % 2 === 0 ? r - 1 : r;
    var radiusSq = (size / 2) * (size / 2);

    ctx.fillStyle = window.rgbaToCss(APP.color);

    for (var dy = startOffset; dy <= endOffset; dy++) {
      for (var dx = startOffset; dx <= endOffset; dx++) {
        if (shape === "round" && size > 2) {
          var distSq = (dx + (size % 2 === 0 ? 0.5 : 0)) * (dx + (size % 2 === 0 ? 0.5 : 0)) +
                       (dy + (size % 2 === 0 ? 0.5 : 0)) * (dy + (size % 2 === 0 ? 0.5 : 0));
          if (distSq > radiusSq) continue;
        }
        var px = cx + dx;
        var py = cy + dy;
        if (px < 0 || py < 0 || px >= APP.w || py >= APP.h) continue;

        if (mode === "eraser") {
          ctx.clearRect(px, py, 1, 1);
        } else {
          ctx.clearRect(px, py, 1, 1);
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
  }

  function drawAirbrushSpray(ctx, cx, cy, size, densityPct) {
    var radius = Math.max(1, Math.ceil(size * 0.85));
    var area = Math.PI * radius * radius;
    var count = Math.max(1, Math.round(area * (densityPct / 100) * 0.35));

    ctx.fillStyle = window.rgbaToCss(APP.color);

    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2;
      var dist = Math.sqrt(Math.random()) * radius;
      var px = Math.round(cx + Math.cos(angle) * dist);
      var py = Math.round(cy + Math.sin(angle) * dist);
      if (px < 0 || py < 0 || px >= APP.w || py >= APP.h) continue;
      ctx.clearRect(px, py, 1, 1);
      ctx.fillRect(px, py, 1, 1);
    }
  }

  window.drawCustomBrushAt = function (ctx, x, y, toolName) {
    var pts = typeof window.getSymmetryPoints === "function" ? window.getSymmetryPoints(x, y) : [{ x: x, y: y }];
    var size = Math.max(1, Math.min(16, parseInt(APP.brushSize, 10) || 3));
    var shape = APP.brushShape || "round";
    var density = Math.max(10, Math.min(100, parseInt(APP.airDensity, 10) || 45));

    for (var i = 0; i < pts.length; i++) {
      if (toolName === "airbrush") {
        drawAirbrushSpray(ctx, pts[i].x, pts[i].y, size, density);
      } else if (toolName === "eraser") {
        drawStampDot(ctx, pts[i].x, pts[i].y, size, shape, "eraser");
      } else {
        drawStampDot(ctx, pts[i].x, pts[i].y, size, shape, "brush");
      }
    }
  };

  window.updateBrushSubbar = function () {
    var bar = document.getElementById("brushSubbar");
    var lbl = document.getElementById("brushSubLabel");
    var airWrap = document.getElementById("airDensityWrap");
    var shapeBtn = document.getElementById("btnBrushShape");
    var sizeRange = document.getElementById("brushSizeRange");
    var sizeVal = document.getElementById("brushSizeVal");
    var airRange = document.getElementById("airDensityRange");
    var airVal = document.getElementById("airDensityVal");

    if (!bar) return;

    var t = APP.tool;
    if (t === "brush" || t === "airbrush" || t === "eraser") {
      bar.classList.add("visible");
      if (lbl) lbl.textContent = t === "airbrush" ? "Airbrush" : (t === "eraser" ? "Eraser" : "Brush");
      if (airWrap) airWrap.style.display = t === "airbrush" ? "flex" : "none";
      if (shapeBtn) {
        shapeBtn.style.display = t === "airbrush" ? "none" : "inline-block";
        shapeBtn.textContent = APP.brushShape === "square" ? "Square" : "Round";
      }
      if (sizeRange) sizeRange.value = APP.brushSize;
      if (sizeVal) sizeVal.textContent = APP.brushSize + "px";
      if (airRange) airRange.value = APP.airDensity;
      if (airVal) airVal.textContent = APP.airDensity + "%";
    } else {
      bar.classList.remove("visible");
    }
  };

  window.initBrushesUI = function () {
    var sizeRange = document.getElementById("brushSizeRange");
    var sizeVal = document.getElementById("brushSizeVal");
    var airRange = document.getElementById("airDensityRange");
    var airVal = document.getElementById("airDensityVal");
    var shapeBtn = document.getElementById("btnBrushShape");

    if (sizeRange) {
      sizeRange.addEventListener("input", function () {
        APP.brushSize = Math.max(1, Math.min(16, parseInt(sizeRange.value, 10) || 1));
        if (sizeVal) sizeVal.textContent = APP.brushSize + "px";
      });
    }
    if (airRange) {
      airRange.addEventListener("input", function () {
        APP.airDensity = Math.max(10, Math.min(100, parseInt(airRange.value, 10) || 45));
        if (airVal) airVal.textContent = APP.airDensity + "%";
      });
    }
    if (shapeBtn) {
      shapeBtn.addEventListener("click", function () {
        APP.brushShape = APP.brushShape === "round" ? "square" : "round";
        shapeBtn.textContent = APP.brushShape === "square" ? "Square" : "Round";
      });
    }
    window.updateBrushSubbar();
  };
})();
