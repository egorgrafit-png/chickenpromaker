(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});
  var isDrawing = false;
  var isPanning = false;
  var spacePressed = false;
  var panPointerStart = null;
  var panOriginStart = null;
  var startPx = null;
  var lastPx = null;
  var activePointers = {};
  var pinchStartDist = 0;
  var pinchStartZoom = 1;
  var pinchMidStart = null;
  var panStart = null;

  CTP.getSymmetryPoints = function (x, y) {
    var s = CTP.state;
    var pts = [{ x: x, y: y }];
    if (s.sym === "x" || s.sym === "on") {
      pts.push({ x: s.w - 1 - x, y: y });
    }
    return pts;
  };

  function drawStampDot(ctx, cx, cy, size, shape, isErase) {
    var s = CTP.state;
    var r = Math.floor(size / 2);
    var start = -r;
    var end = size % 2 === 0 ? r - 1 : r;
    var radSq = (size / 2) * (size / 2);
    ctx.fillStyle = CTP.rgbaToCss(s.color);

    for (var dy = start; dy <= end; dy++) {
      for (var dx = start; dx <= end; dx++) {
        if (shape === "round" && size > 2) {
          var ox = dx + (size % 2 === 0 ? 0.5 : 0);
          var oy = dy + (size % 2 === 0 ? 0.5 : 0);
          if (ox * ox + oy * oy > radSq) continue;
        }
        var px = cx + dx;
        var py = cy + dy;
        if (px < 0 || py < 0 || px >= s.w || py >= s.h) continue;
        ctx.clearRect(px, py, 1, 1);
        if (!isErase) ctx.fillRect(px, py, 1, 1);
      }
    }
  }

  function drawAirbrushSpray(ctx, cx, cy, size, densityPct) {
    var s = CTP.state;
    var radius = Math.max(1, Math.ceil(size * 0.85));
    var count = Math.max(1, Math.round(Math.PI * radius * radius * (densityPct / 100) * 0.35));
    ctx.fillStyle = CTP.rgbaToCss(s.color);

    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var dist = Math.sqrt(Math.random()) * radius;
      var px = Math.round(cx + Math.cos(ang) * dist);
      var py = Math.round(cy + Math.sin(ang) * dist);
      if (px < 0 || py < 0 || px >= s.w || py >= s.h) continue;
      ctx.clearRect(px, py, 1, 1);
      ctx.fillRect(px, py, 1, 1);
    }
  }

  CTP.applyPixelAction = function (ctx, x, y, toolName) {
    var s = CTP.state;
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
    var col = s.color;

    if (toolName === "pencil") {
      ctx.clearRect(x, y, 1, 1);
      ctx.fillStyle = CTP.rgbaToCss(col);
      ctx.fillRect(x, y, 1, 1);
    } else if (toolName === "eraser") {
      ctx.clearRect(x, y, 1, 1);
    } else if (toolName === "noise") {
      if (Math.random() < 0.48) {
        var d = Math.floor((Math.random() - 0.5) * 48);
        var nr = Math.max(0, Math.min(255, col.r + d));
        var ng = Math.max(0, Math.min(255, col.g + d));
        var nb = Math.max(0, Math.min(255, col.b + d));
        ctx.clearRect(x, y, 1, 1);
        ctx.fillStyle = "rgba(" + nr + "," + ng + "," + nb + "," + (col.a / 255).toFixed(3) + ")";
        ctx.fillRect(x, y, 1, 1);
      }
    } else if (toolName === "darken" || toolName === "lighten") {
      var img = ctx.getImageData(x, y, 1, 1);
      var px = img.data;
      if (px[3] === 0) return;
      var step = toolName === "darken" ? -18 : 18;
      px[0] = Math.max(0, Math.min(255, px[0] + step));
      px[1] = Math.max(0, Math.min(255, px[1] + step));
      px[2] = Math.max(0, Math.min(255, px[2] + step));
      ctx.putImageData(img, x, y);
    } else if (toolName === "blend") {
      var bImg = ctx.getImageData(x, y, 1, 1);
      var bd = bImg.data;
      if (bd[3] === 0) {
        ctx.fillStyle = CTP.rgbaToCss(col);
        ctx.fillRect(x, y, 1, 1);
      } else {
        bd[0] = Math.round(bd[0] * 0.65 + col.r * 0.35);
        bd[1] = Math.round(bd[1] * 0.65 + col.g * 0.35);
        bd[2] = Math.round(bd[2] * 0.65 + col.b * 0.35);
        ctx.putImageData(bImg, x, y);
      }
    } else if (toolName === "dither") {
      if ((x + y) % 2 === 0) {
        ctx.clearRect(x, y, 1, 1);
        ctx.fillStyle = CTP.rgbaToCss(col);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  CTP.drawAtPoint = function (ctx, x, y, toolName) {
    var s = CTP.state;
    var pts = CTP.getSymmetryPoints(x, y);
    var size = CTP.clampInt(s.brushSize, 1, 16, 3);
    var shape = s.brushShape || "round";
    var flow = CTP.clampInt(s.airDensity, 10, 100, 45);

    for (var i = 0; i < pts.length; i++) {
      if (toolName === "brush") {
        drawStampDot(ctx, pts[i].x, pts[i].y, size, shape, false);
      } else if (toolName === "airbrush") {
        drawAirbrushSpray(ctx, pts[i].x, pts[i].y, size, flow);
      } else if (toolName === "eraser" && size > 1) {
        drawStampDot(ctx, pts[i].x, pts[i].y, size, shape, true);
      } else {
        CTP.applyPixelAction(ctx, pts[i].x, pts[i].y, toolName);
      }
    }
  };

  CTP.plotLine = function (ctx, x0, y0, x1, y1, toolName) {
    var dx = Math.abs(x1 - x0);
    var dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1;
    var sy = y0 < y1 ? 1 : -1;
    var err = dx - dy;

    while (true) {
      CTP.drawAtPoint(ctx, x0, y0, toolName);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };

  CTP.plotRect = function (ctx, x0, y0, x1, y1, toolName) {
    var s = CTP.state;
    var minX = Math.max(0, Math.min(x0, x1));
    var maxX = Math.min(s.w - 1, Math.max(x0, x1));
    var minY = Math.max(0, Math.min(y0, y1));
    var maxY = Math.min(s.h - 1, Math.max(y0, y1));

    for (var x = minX; x <= maxX; x++) {
      CTP.drawAtPoint(ctx, x, minY, toolName);
      CTP.drawAtPoint(ctx, x, maxY, toolName);
    }
    for (var y = minY; y <= maxY; y++) {
      CTP.drawAtPoint(ctx, minX, y, toolName);
      CTP.drawAtPoint(ctx, maxX, y, toolName);
    }
  };

  CTP.plotCircle = function (ctx, x0, y0, x1, y1, toolName) {
    var cx = (x0 + x1) / 2;
    var cy = (y0 + y1) / 2;
    var rx = Math.abs(x1 - x0) / 2;
    var ry = Math.abs(y1 - y0) / 2;
    if (rx < 0.5 && ry < 0.5) {
      CTP.drawAtPoint(ctx, Math.round(cx), Math.round(cy), toolName);
      return;
    }
    var steps = Math.max(24, Math.ceil(Math.max(rx, ry) * 8));
    for (var i = 0; i <= steps; i++) {
      var ang = (i / steps) * Math.PI * 2;
      CTP.drawAtPoint(ctx, Math.round(cx + Math.cos(ang) * rx), Math.round(cy + Math.sin(ang) * ry), toolName);
    }
  };

  CTP.floodFill = function (ctx, startX, startY) {
    var s = CTP.state;
    if (startX < 0 || startY < 0 || startX >= s.w || startY >= s.h) return;
    var img = ctx.getImageData(0, 0, s.w, s.h);
    var d = img.data;
    var w = s.w;
    var h = s.h;
    var i0 = (startY * w + startX) * 4;
    var tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
    var fr = s.color.r, fg = s.color.g, fb = s.color.b, fa = s.color.a;
    if (tr === fr && tg === fg && tb === fb && ta === fa) return;

    var stack = [[startX, startY]];
    var seen = new Uint8Array(w * h);
    while (stack.length) {
      var cur = stack.pop();
      var x = cur[0], y = cur[1];
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      var pos = y * w + x;
      if (seen[pos]) continue;
      var idx = pos * 4;
      if (d[idx] !== tr || d[idx + 1] !== tg || d[idx + 2] !== tb || d[idx + 3] !== ta) continue;
      seen[pos] = 1;
      d[idx] = fr; d[idx + 1] = fg; d[idx + 2] = fb; d[idx + 3] = fa;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    ctx.putImageData(img, 0, 0);
  };

  CTP.pickColorAt = function (x, y) {
    var s = CTP.state;
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
    var mc = document.getElementById("mainCanvas");
    if (!mc) return;
    var p = mc.getContext("2d").getImageData(x, y, 1, 1).data;
    if (p[3] === 0) return;
    s.color = { r: p[0], g: p[1], b: p[2], a: p[3] };
    CTP.addRecentColor(s.color);
    if (typeof CTP.syncColorControls === "function") CTP.syncColorControls();
    CTP.showToast("Picked " + CTP.rgbaToHex(s.color).toUpperCase());
  };

  CTP.captureSelectionCanvas = function (sel) {
    if (!sel || sel.w <= 0 || sel.h <= 0) return null;
    var layer = CTP.getActiveLayer();
    var c = document.createElement("canvas");
    c.width = sel.w;
    c.height = sel.h;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(layer.canvas, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h);
    return c;
  };

  CTP.stampAt = function (x, y) {
    var s = CTP.state;
    var src = s.stampCanvas || s.clipboard;
    if (!src) {
      CTP.showToast("No stamp loaded");
      return;
    }
    var layer = CTP.getActiveLayer();
    var dx = Math.floor(x - src.width / 2);
    var dy = Math.floor(y - src.height / 2);
    layer.ctx.imageSmoothingEnabled = false;
    layer.ctx.drawImage(src, dx, dy);
  };

  CTP.selectTool = function (toolName) {
    var s = CTP.state;
    var btn = document.querySelector('#toolsRow button[data-tool="' + toolName + '"]');
    if (!btn) return;
    document.querySelectorAll("#toolsRow button[data-tool]").forEach(function (b) { b.classList.remove("active"); });
    btn.classList.add("active");
    s.tool = toolName;
    if (typeof CTP.updateBrushSubbar === "function") CTP.updateBrushSubbar();
  };

  CTP.updateBrushSubbar = function () {
    var bar = document.getElementById("brushSubbar");
    if (!bar) return;
    var s = CTP.state;
    var t = s.tool;
    var show = t === "brush" || t === "airbrush" || t === "eraser";
    bar.classList.toggle("visible", show);
    if (!show) return;

    var lbl = document.getElementById("brushSubLabel");
    var airWrap = document.getElementById("airDensityWrap");
    var shapeBtn = document.getElementById("btnBrushShape");
    var sizeRange = document.getElementById("brushSizeRange");
    var sizeVal = document.getElementById("brushSizeVal");
    var airRange = document.getElementById("airDensityRange");
    var airVal = document.getElementById("airDensityVal");

    if (lbl) lbl.textContent = t === "airbrush" ? "Airbrush" : (t === "eraser" ? "Eraser" : "Brush");
    if (airWrap) airWrap.style.display = t === "airbrush" ? "flex" : "none";
    if (shapeBtn) {
      shapeBtn.style.display = t === "airbrush" ? "none" : "inline-flex";
      shapeBtn.textContent = s.brushShape === "square" ? "Square" : "Round";
    }
    if (sizeRange) sizeRange.value = String(s.brushSize);
    if (sizeVal) sizeVal.textContent = s.brushSize + "px";
    if (airRange) airRange.value = String(s.airDensity);
    if (airVal) airVal.textContent = s.airDensity + "%";
  };

  function renderShapePreview(x0, y0, x1, y1) {
    CTP.clearOverlay();
    var oc = document.getElementById("overlayCanvas");
    if (!oc) return;
    var octx = oc.getContext("2d");
    var s = CTP.state;
    if (s.tool === "line") {
      CTP.plotLine(octx, x0, y0, x1, y1, "pencil");
    } else if (s.tool === "rect") {
      CTP.plotRect(octx, x0, y0, x1, y1, "pencil");
    } else if (s.tool === "circle") {
      CTP.plotCircle(octx, x0, y0, x1, y1, "pencil");
    } else if (s.tool === "select") {
      var minX = Math.max(0, Math.min(x0, x1));
      var maxX = Math.min(s.w - 1, Math.max(x0, x1));
      var minY = Math.max(0, Math.min(y0, y1));
      var maxY = Math.min(s.h - 1, Math.max(y0, y1));
      s.selection = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
      CTP.drawGridAndGuides();
    }
  }

  CTP.initTools = function () {
    var ws = document.getElementById("workspace");
    if (!ws) return;

    ws.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });

    ws.addEventListener("pointerdown", function (e) {
      ws.setPointerCapture(e.pointerId);
      activePointers[e.pointerId] = { clientX: e.clientX, clientY: e.clientY };
      var keys = Object.keys(activePointers);
      var s = CTP.state;

      if (keys.length >= 2) {
        isDrawing = false;
        isPanning = false;
        CTP.clearOverlay();
        var p1 = activePointers[keys[0]];
        var p2 = activePointers[keys[1]];
        pinchStartDist = Math.max(10, Math.hypot(p2.clientX - p1.clientX, p2.clientY - p1.clientY));
        pinchStartZoom = s.zoom;
        pinchMidStart = { x: (p1.clientX + p2.clientX) / 2, y: (p1.clientY + p2.clientY) / 2 };
        panStart = { x: s.panX, y: s.panY };
        return;
      }

      if (e.button === 1 || e.button === 2 || spacePressed) {
        isPanning = true;
        isDrawing = false;
        ws.classList.add("panning-active");
        panPointerStart = { x: e.clientX, y: e.clientY };
        panOriginStart = { x: s.panX, y: s.panY };
        return;
      }

      var px = CTP.screenToPixel(e.clientX, e.clientY);
      if (e.altKey) {
        CTP.pickColorAt(px.x, px.y);
        return;
      }

      isDrawing = true;
      startPx = px;
      lastPx = px;
      var t = s.tool;

      if (t === "picker") {
        CTP.pickColorAt(px.x, px.y);
        isDrawing = false;
        return;
      }
      if (t === "fill") {
        CTP.pushHistory();
        CTP.floodFill(CTP.getActiveLayer().ctx, px.x, px.y);
        CTP.addRecentColor(s.color);
        CTP.requestRender();
        CTP.saveState(false);
        isDrawing = false;
        return;
      }
      if (t === "stamp") {
        CTP.pushHistory();
        CTP.stampAt(px.x, px.y);
        CTP.requestRender();
        CTP.saveState(false);
        isDrawing = false;
        return;
      }
      if (t === "line" || t === "rect" || t === "circle" || t === "select") {
        renderShapePreview(px.x, px.y, px.x, px.y);
        return;
      }

      CTP.pushHistory();
      CTP.drawAtPoint(CTP.getActiveLayer().ctx, px.x, px.y, t);
      if (t !== "eraser" && t !== "darken" && t !== "lighten") {
        CTP.addRecentColor(s.color);
      }
      CTP.requestRender();
    });

    ws.addEventListener("pointermove", function (e) {
      if (!activePointers[e.pointerId]) return;
      activePointers[e.pointerId] = { clientX: e.clientX, clientY: e.clientY };
      var keys = Object.keys(activePointers);
      var s = CTP.state;

      if (keys.length >= 2 && pinchStartDist > 0 && pinchMidStart && panStart) {
        var p1 = activePointers[keys[0]];
        var p2 = activePointers[keys[1]];
        var dist = Math.max(10, Math.hypot(p2.clientX - p1.clientX, p2.clientY - p1.clientY));
        var mid = { x: (p1.clientX + p2.clientX) / 2, y: (p1.clientY + p2.clientY) / 2 };
        var nextZoom = Math.max(0.15, Math.min(48, pinchStartZoom * (dist / pinchStartDist)));
        var rect = ws.getBoundingClientRect();
        var lx = pinchMidStart.x - rect.left;
        var ly = pinchMidStart.y - rect.top;
        var ratio = nextZoom / pinchStartZoom;

        s.zoom = nextZoom;
        s.panX = lx - (lx - panStart.x) * ratio + (mid.x - pinchMidStart.x);
        s.panY = ly - (ly - panStart.y) * ratio + (mid.y - pinchMidStart.y);
        CTP.applyTransform();
        CTP.drawGridAndGuides();
        return;
      }

      if (isPanning && panPointerStart && panOriginStart) {
        s.panX = panOriginStart.x + (e.clientX - panPointerStart.x);
        s.panY = panOriginStart.y + (e.clientY - panPointerStart.y);
        CTP.applyTransform();
        return;
      }

      if (!isDrawing || !startPx || !lastPx) return;
      var px = CTP.screenToPixel(e.clientX, e.clientY);
      var t = s.tool;

      if (t === "line" || t === "rect" || t === "circle" || t === "select") {
        renderShapePreview(startPx.x, startPx.y, px.x, px.y);
        lastPx = px;
        return;
      }

      CTP.plotLine(CTP.getActiveLayer().ctx, lastPx.x, lastPx.y, px.x, px.y, t);
      lastPx = px;
      CTP.requestRender();
    });

    function endPointer(e) {
      delete activePointers[e.pointerId];
      if (Object.keys(activePointers).length < 2) pinchStartDist = 0;

      if (isPanning) {
        isPanning = false;
        panPointerStart = null;
        panOriginStart = null;
        ws.classList.remove("panning-active");
        return;
      }

      if (!isDrawing) return;

      var s = CTP.state;
      var t = s.tool;
      if (startPx && lastPx) {
        if (t === "line" || t === "rect" || t === "circle") {
          CTP.pushHistory();
          var ctx = CTP.getActiveLayer().ctx;
          if (t === "line") CTP.plotLine(ctx, startPx.x, startPx.y, lastPx.x, lastPx.y, "pencil");
          if (t === "rect") CTP.plotRect(ctx, startPx.x, startPx.y, lastPx.x, lastPx.y, "pencil");
          if (t === "circle") CTP.plotCircle(ctx, startPx.x, startPx.y, lastPx.x, lastPx.y, "pencil");
          CTP.addRecentColor(s.color);
          CTP.clearOverlay();
          CTP.requestRender();
        } else if (t === "select") {
          CTP.clearOverlay();
          if (s.selection) s.stampCanvas = CTP.captureSelectionCanvas(s.selection);
          CTP.drawGridAndGuides();
        }
      }

      isDrawing = false;
      startPx = null;
      lastPx = null;
      CTP.saveState(false);
    }

    ws.addEventListener("pointerup", endPointer);
    ws.addEventListener("pointercancel", endPointer);

    ws.addEventListener("wheel", function (e) {
      e.preventDefault();
      var s = CTP.state;
      var rect = ws.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var factor = e.deltaY < 0 ? 1.15 : 0.87;
      var nextZoom = Math.max(0.15, Math.min(48, s.zoom * factor));
      var ratio = nextZoom / s.zoom;
      s.zoom = nextZoom;
      s.panX = mx - (mx - s.panX) * ratio;
      s.panY = my - (my - s.panY) * ratio;
      CTP.applyTransform();
      CTP.drawGridAndGuides();
    }, { passive: false });

    window.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (document.querySelector(".modal-backdrop.open")) {
        if (e.key === "Escape") {
          document.querySelectorAll(".modal-backdrop.open").forEach(function (m) {
            if (m.id !== "modalTimeLock") m.classList.remove("open");
          });
        }
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        spacePressed = true;
        ws.classList.add("panning-mode");
        return;
      }

      var ctrl = e.ctrlKey || e.metaKey;
      var k = e.key.toLowerCase();

      if (ctrl && k === "z") {
        e.preventDefault();
        CTP.undo();
        return;
      }
      if (ctrl && k === "c") {
        e.preventDefault();
        if (typeof CTP.copySelection === "function") CTP.copySelection(false);
        return;
      }
      if (ctrl && k === "x") {
        e.preventDefault();
        if (typeof CTP.copySelection === "function") CTP.copySelection(true);
        return;
      }
      if (ctrl && k === "v") {
        e.preventDefault();
        if (typeof CTP.pasteClipboard === "function") CTP.pasteClipboard();
        return;
      }

      if (e.key === "[") {
        CTP.state.brushSize = CTP.clampInt(CTP.state.brushSize - 1, 1, 16, 1);
        CTP.updateBrushSubbar();
        CTP.showToast("Brush: " + CTP.state.brushSize + "px");
      } else if (e.key === "]") {
        CTP.state.brushSize = CTP.clampInt(CTP.state.brushSize + 1, 1, 16, 1);
        CTP.updateBrushSubbar();
        CTP.showToast("Brush: " + CTP.state.brushSize + "px");
      } else if (k === "b") {
        CTP.selectTool("brush");
      } else if (k === "p") {
        CTP.selectTool("pencil");
      } else if (k === "e") {
        CTP.selectTool("eraser");
      } else if (k === "g") {
        CTP.selectTool("fill");
      } else if (k === "i") {
        CTP.selectTool("picker");
      } else if (k === "l") {
        CTP.selectTool("line");
      } else if (k === "r") {
        CTP.selectTool("rect");
      } else if (k === "o") {
        CTP.selectTool("circle");
      } else if (k === "m") {
        CTP.selectTool("select");
      } else if (e.key === "0") {
        CTP.fitCanvasToWorkspace();
      }
    });

    window.addEventListener("keyup", function (e) {
      if (e.code === "Space") {
        spacePressed = false;
        isPanning = false;
        ws.classList.remove("panning-mode", "panning-active");
      }
    });

    var sizeRange = document.getElementById("brushSizeRange");
    var airRange = document.getElementById("airDensityRange");
    var shapeBtn = document.getElementById("btnBrushShape");

    if (sizeRange) {
      sizeRange.addEventListener("input", function () {
        CTP.state.brushSize = CTP.clampInt(sizeRange.value, 1, 16, 3);
        CTP.updateBrushSubbar();
      });
    }
    if (airRange) {
      airRange.addEventListener("input", function () {
        CTP.state.airDensity = CTP.clampInt(airRange.value, 10, 100, 45);
        CTP.updateBrushSubbar();
      });
    }
    if (shapeBtn) {
      shapeBtn.addEventListener("click", function () {
        CTP.state.brushShape = CTP.state.brushShape === "round" ? "square" : "round";
        CTP.updateBrushSubbar();
      });
    }
    CTP.updateBrushSubbar();
  };
})();
