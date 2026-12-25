(function () {
  var isDrawing = false;
  var startPx = null;
  var lastPx = null;
  var activePointers = {};
  var pinchStartDist = 0;
  var pinchStartZoom = 1;
  var pinchMidStart = null;
  var panStart = null;

  window.getSymmetryPoints = function (x, y) {
    var pts = [{ x: x, y: y }];
    var mx = APP.w - 1 - x;
    var my = APP.h - 1 - y;
    if (APP.sym === "x") {
      pts.push({ x: mx, y: y });
    } else if (APP.sym === "y") {
      pts.push({ x: x, y: my });
    } else if (APP.sym === "kaleido") {
      pts.push({ x: mx, y: y });
      pts.push({ x: x, y: my });
      pts.push({ x: mx, y: my });
    }
    return pts;
  };

  window.applyPixelAction = function (ctx, x, y, toolName) {
    if (x < 0 || y < 0 || x >= APP.w || y >= APP.h) return;
    var col = APP.color;

    if (toolName === "pencil") {
      ctx.clearRect(x, y, 1, 1);
      ctx.fillStyle = window.rgbaToCss(col);
      ctx.fillRect(x, y, 1, 1);
    } else if (toolName === "eraser") {
      ctx.clearRect(x, y, 1, 1);
    } else if (toolName === "noise") {
      if (Math.random() < 0.45) {
        var delta = Math.floor((Math.random() - 0.5) * 48);
        var nr = Math.max(0, Math.min(255, col.r + delta));
        var ng = Math.max(0, Math.min(255, col.g + delta));
        var nb = Math.max(0, Math.min(255, col.b + delta));
        ctx.clearRect(x, y, 1, 1);
        ctx.fillStyle = "rgba(" + nr + "," + ng + "," + nb + "," + (col.a / 255).toFixed(3) + ")";
        ctx.fillRect(x, y, 1, 1);
      }
    } else if (toolName === "darken" || toolName === "lighten") {
      var img = ctx.getImageData(x, y, 1, 1);
      var d = img.data;
      if (d[3] === 0) return;
      var step = toolName === "darken" ? -18 : 18;
      d[0] = Math.max(0, Math.min(255, d[0] + step));
      d[1] = Math.max(0, Math.min(255, d[1] + step));
      d[2] = Math.max(0, Math.min(255, d[2] + step));
      ctx.putImageData(img, x, y);
    } else if (toolName === "blend") {
      var bImg = ctx.getImageData(x, y, 1, 1);
      var bd = bImg.data;
      if (bd[3] === 0) {
        ctx.fillStyle = window.rgbaToCss(col);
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
        ctx.fillStyle = window.rgbaToCss(col);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  window.drawAtPoint = function (ctx, x, y, toolName) {
    if ((toolName === "brush" || toolName === "airbrush" || (toolName === "eraser" && APP.brushSize > 1)) && typeof window.drawCustomBrushAt === "function") {
      window.drawCustomBrushAt(ctx, x, y, toolName);
      return;
    }
    var pts = window.getSymmetryPoints(x, y);
    for (var i = 0; i < pts.length; i++) {
      window.applyPixelAction(ctx, pts[i].x, pts[i].y, toolName);
    }
  };

  window.plotLine = function (ctx, x0, y0, x1, y1, toolName) {
    var dx = Math.abs(x1 - x0);
    var dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1;
    var sy = y0 < y1 ? 1 : -1;
    var err = dx - dy;

    while (true) {
      window.drawAtPoint(ctx, x0, y0, toolName);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };

  window.plotRect = function (ctx, x0, y0, x1, y1, toolName) {
    var minX = Math.max(0, Math.min(x0, x1));
    var maxX = Math.min(APP.w - 1, Math.max(x0, x1));
    var minY = Math.max(0, Math.min(y0, y1));
    var maxY = Math.min(APP.h - 1, Math.max(y0, y1));

    for (var x = minX; x <= maxX; x++) {
      window.drawAtPoint(ctx, x, minY, toolName);
      window.drawAtPoint(ctx, x, maxY, toolName);
    }
    for (var y = minY; y <= maxY; y++) {
      window.drawAtPoint(ctx, minX, y, toolName);
      window.drawAtPoint(ctx, maxX, y, toolName);
    }
  };

  window.plotCircle = function (ctx, x0, y0, x1, y1, toolName) {
    var cx = (x0 + x1) / 2;
    var cy = (y0 + y1) / 2;
    var rx = Math.abs(x1 - x0) / 2;
    var ry = Math.abs(y1 - y0) / 2;
    if (rx < 0.5 && ry < 0.5) {
      window.drawAtPoint(ctx, Math.round(cx), Math.round(cy), toolName);
      return;
    }
    var steps = Math.max(24, Math.ceil(Math.max(rx, ry) * 8));
    for (var i = 0; i <= steps; i++) {
      var ang = (i / steps) * Math.PI * 2;
      var px = Math.round(cx + Math.cos(ang) * rx);
      var py = Math.round(cy + Math.sin(ang) * ry);
      window.drawAtPoint(ctx, px, py, toolName);
    }
  };

  window.floodFill = function (ctx, startX, startY) {
    if (startX < 0 || startY < 0 || startX >= APP.w || startY >= APP.h) return;
    var img = ctx.getImageData(0, 0, APP.w, APP.h);
    var d = img.data;
    var w = APP.w;
    var h = APP.h;
    var idx0 = (startY * w + startX) * 4;
    var tr = d[idx0], tg = d[idx0 + 1], tb = d[idx0 + 2], ta = d[idx0 + 3];
    var fr = APP.color.r, fg = APP.color.g, fb = APP.color.b, fa = APP.color.a;

    if (tr === fr && tg === fg && tb === fb && ta === fa) return;

    var stack = [[startX, startY]];
    var visited = new Uint8Array(w * h);

    while (stack.length) {
      var cur = stack.pop();
      var x = cur[0], y = cur[1];
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      var pos = y * w + x;
      if (visited[pos]) continue;
      var i = pos * 4;
      if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb || d[i + 3] !== ta) continue;

      visited[pos] = 1;
      d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = fa;

      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    ctx.putImageData(img, 0, 0);
  };

  window.pickColorAt = function (x, y) {
    if (x < 0 || y < 0 || x >= APP.w || y >= APP.h) return;
    var mc = document.getElementById("mainCanvas");
    if (!mc) return;
    var p = mc.getContext("2d").getImageData(x, y, 1, 1).data;
    if (p[3] === 0) return;
    APP.color = { r: p[0], g: p[1], b: p[2], a: p[3] };
    window.addRecentColor(APP.color);
    if (typeof window.syncColorUI === "function") window.syncColorUI();
  };

  window.captureSelection = function (sel) {
    if (!sel || sel.w <= 0 || sel.h <= 0) return null;
    var layer = window.getActiveLayer();
    var c = document.createElement("canvas");
    c.width = sel.w;
    c.height = sel.h;
    var cctx = c.getContext("2d");
    cctx.imageSmoothingEnabled = false;
    cctx.drawImage(layer.canvas, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h);
    return c;
  };

  window.stampAt = function (x, y) {
    var src = APP.stampData || APP.clipboard;
    if (!src) return;
    var layer = window.getActiveLayer();
    var dx = Math.floor(x - src.width / 2);
    var dy = Math.floor(y - src.height / 2);
    layer.ctx.imageSmoothingEnabled = false;
    layer.ctx.drawImage(src, dx, dy);
  };

  function renderShapePreview(x0, y0, x1, y1) {
    window.clearOverlay();
    var oc = document.getElementById("overlayCanvas");
    if (!oc) return;
    var octx = oc.getContext("2d");
    if (APP.tool === "line") {
      window.plotLine(octx, x0, y0, x1, y1, "pencil");
    } else if (APP.tool === "rect") {
      window.plotRect(octx, x0, y0, x1, y1, "pencil");
    } else if (APP.tool === "circle") {
      window.plotCircle(octx, x0, y0, x1, y1, "pencil");
    } else if (APP.tool === "select") {
      var minX = Math.max(0, Math.min(x0, x1));
      var maxX = Math.min(APP.w - 1, Math.max(x0, x1));
      var minY = Math.max(0, Math.min(y0, y1));
      var maxY = Math.min(APP.h - 1, Math.max(y0, y1));
      APP.selection = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
      window.drawGridAndGuides();
    }
  }

  function pointerDistance(p1, p2) {
    return Math.hypot(p2.clientX - p1.clientX, p2.clientY - p1.clientY);
  }

  function pointerMidpoint(p1, p2) {
    return { x: (p1.clientX + p2.clientX) / 2, y: (p1.clientY + p2.clientY) / 2 };
  }

  window.initWorkspacePointerEvents = function () {
    var ws = document.getElementById("workspace");
    if (!ws) return;

    ws.addEventListener("pointerdown", function (e) {
      ws.setPointerCapture(e.pointerId);
      activePointers[e.pointerId] = { clientX: e.clientX, clientY: e.clientY };
      var keys = Object.keys(activePointers);

      if (keys.length >= 2) {
        isDrawing = false;
        window.clearOverlay();
        var p1 = activePointers[keys[0]];
        var p2 = activePointers[keys[1]];
        pinchStartDist = Math.max(10, pointerDistance(p1, p2));
        pinchStartZoom = APP.zoom;
        pinchMidStart = pointerMidpoint(p1, p2);
        panStart = { x: APP.panX, y: APP.panY };
        return;
      }

      var px = window.screenToPixel(e.clientX, e.clientY);
      isDrawing = true;
      startPx = px;
      lastPx = px;

      var t = APP.tool;
      if (t === "picker") {
        window.pickColorAt(px.x, px.y);
        isDrawing = false;
        return;
      }

      if (t === "fill") {
        window.pushHistory();
        window.floodFill(window.getActiveLayer().ctx, px.x, px.y);
        window.addRecentColor(APP.color);
        window.requestRender();
        window.saveState(false);
        isDrawing = false;
        return;
      }

      if (t === "stamp") {
        window.pushHistory();
        window.stampAt(px.x, px.y);
        window.requestRender();
        window.saveState(false);
        isDrawing = false;
        return;
      }

      if (t === "line" || t === "rect" || t === "circle" || t === "select") {
        renderShapePreview(px.x, px.y, px.x, px.y);
        return;
      }

      window.pushHistory();
      window.drawAtPoint(window.getActiveLayer().ctx, px.x, px.y, t);
      if (t !== "eraser" && t !== "darken" && t !== "lighten") {
        window.addRecentColor(APP.color);
      }
      window.requestRender();
    });

    ws.addEventListener("pointermove", function (e) {
      if (!activePointers[e.pointerId]) return;
      activePointers[e.pointerId] = { clientX: e.clientX, clientY: e.clientY };
      var keys = Object.keys(activePointers);

      if (keys.length >= 2 && pinchStartDist > 0 && pinchMidStart && panStart) {
        var p1 = activePointers[keys[0]];
        var p2 = activePointers[keys[1]];
        var dist = Math.max(10, pointerDistance(p1, p2));
        var mid = pointerMidpoint(p1, p2);
        var nextZoom = Math.max(0.2, Math.min(48, pinchStartZoom * (dist / pinchStartDist)));

        var rect = ws.getBoundingClientRect();
        var localMidX = pinchMidStart.x - rect.left;
        var localMidY = pinchMidStart.y - rect.top;
        var ratio = nextZoom / pinchStartZoom;

        APP.zoom = nextZoom;
        APP.panX = localMidX - (localMidX - panStart.x) * ratio + (mid.x - pinchMidStart.x);
        APP.panY = localMidY - (localMidY - panStart.y) * ratio + (mid.y - pinchMidStart.y);
        window.applyTransform();
        window.drawGridAndGuides();
        return;
      }

      if (!isDrawing || !startPx || !lastPx) return;
      var px = window.screenToPixel(e.clientX, e.clientY);
      var t = APP.tool;

      if (t === "line" || t === "rect" || t === "circle" || t === "select") {
        renderShapePreview(startPx.x, startPx.y, px.x, px.y);
        lastPx = px;
        return;
      }

      window.plotLine(window.getActiveLayer().ctx, lastPx.x, lastPx.y, px.x, px.y, t);
      lastPx = px;
      window.requestRender();
    });

    function endPointer(e) {
      delete activePointers[e.pointerId];
      if (Object.keys(activePointers).length < 2) {
        pinchStartDist = 0;
      }
      if (!isDrawing) return;

      var t = APP.tool;
      if (startPx && lastPx) {
        if (t === "line" || t === "rect" || t === "circle") {
          window.pushHistory();
          var ctx = window.getActiveLayer().ctx;
          if (t === "line") window.plotLine(ctx, startPx.x, startPx.y, lastPx.x, lastPx.y, "pencil");
          if (t === "rect") window.plotRect(ctx, startPx.x, startPx.y, lastPx.x, lastPx.y, "pencil");
          if (t === "circle") window.plotCircle(ctx, startPx.x, startPx.y, lastPx.x, lastPx.y, "pencil");
          window.addRecentColor(APP.color);
          window.clearOverlay();
          window.requestRender();
        } else if (t === "select") {
          window.clearOverlay();
          if (APP.selection) {
            APP.stampData = window.captureSelection(APP.selection);
          }
          window.drawGridAndGuides();
        }
      }

      isDrawing = false;
      startPx = null;
      lastPx = null;
      window.saveState(false);
    }

    ws.addEventListener("pointerup", endPointer);
    ws.addEventListener("pointercancel", endPointer);

    ws.addEventListener("wheel", function (e) {
      e.preventDefault();
      var rect = ws.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var factor = e.deltaY < 0 ? 1.15 : 0.87;
      var nextZoom = Math.max(0.2, Math.min(48, APP.zoom * factor));
      var ratio = nextZoom / APP.zoom;
      APP.zoom = nextZoom;
      APP.panX = mx - (mx - APP.panX) * ratio;
      APP.panY = my - (my - APP.panY) * ratio;
      window.applyTransform();
      window.drawGridAndGuides();
    }, { passive: false });
  };
})();
