(function () {
  var renderScheduled = false;

  window.createLayerObject = function (name, w, h) {
    var c = document.createElement("canvas");
    c.width = w || APP.w;
    c.height = h || APP.h;
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    return {
      name: name || "Layer",
      visible: true,
      opacity: 1,
      canvas: c,
      ctx: ctx
    };
  };

  window.getActiveLayer = function () {
    if (!APP.layers.length) {
      APP.layers.push(window.createLayerObject("Layer 1", APP.w, APP.h));
      APP.activeLayerIdx = 0;
    }
    if (APP.activeLayerIdx >= APP.layers.length) APP.activeLayerIdx = APP.layers.length - 1;
    if (APP.activeLayerIdx < 0) APP.activeLayerIdx = 0;
    return APP.layers[APP.activeLayerIdx];
  };

  window.applyTransform = function () {
    var stage = document.getElementById("canvasStage");
    if (!stage) return;
    stage.style.left = Math.round(APP.panX) + "px";
    stage.style.top = Math.round(APP.panY) + "px";
    stage.style.width = Math.max(1, Math.round(APP.w * APP.zoom)) + "px";
    stage.style.height = Math.max(1, Math.round(APP.h * APP.zoom)) + "px";
  };

  window.fitCanvasToScreen = function () {
    var ws = document.getElementById("workspace");
    if (!ws) return;
    var rect = ws.getBoundingClientRect();
    var pad = 36;
    var zx = Math.floor((rect.width - pad) / APP.w);
    var zy = Math.floor((rect.height - pad) / APP.h);
    APP.zoom = Math.max(0.2, Math.min(32, Math.min(zx, zy) || 1));
    APP.panX = Math.floor((rect.width - APP.w * APP.zoom) / 2);
    APP.panY = Math.floor((rect.height - APP.h * APP.zoom) / 2);
    window.applyTransform();
    window.requestRender();
  };

  window.drawGridAndGuides = function () {
    var gc = document.getElementById("gridCanvas");
    if (!gc) return;
    var stageW = Math.max(1, Math.round(APP.w * APP.zoom));
    var stageH = Math.max(1, Math.round(APP.h * APP.zoom));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var targetW = Math.min(2048, Math.round(stageW * dpr));
    var targetH = Math.min(2048, Math.round(stageH * dpr));

    if (gc.width !== targetW || gc.height !== targetH) {
      gc.width = targetW;
      gc.height = targetH;
    }
    var ctx = gc.getContext("2d");
    ctx.clearRect(0, 0, targetW, targetH);

    var cellW = targetW / APP.w;
    var cellH = targetH / APP.h;

    if (APP.showGrid && cellW >= 4 && cellH >= 4) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var x = 1; x < APP.w; x++) {
        var px = Math.round(x * cellW) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, targetH);
      }
      for (var y = 1; y < APP.h; y++) {
        var py = Math.round(y * cellH) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(targetW, py);
      }
      ctx.stroke();
    }

    if (APP.sym !== "off") {
      ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
      ctx.lineWidth = Math.max(1, Math.round(dpr));
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (APP.sym === "x" || APP.sym === "kaleido") {
        var mx = Math.round(targetW / 2) + 0.5;
        ctx.moveTo(mx, 0);
        ctx.lineTo(mx, targetH);
      }
      if (APP.sym === "y" || APP.sym === "kaleido") {
        var my = Math.round(targetH / 2) + 0.5;
        ctx.moveTo(0, my);
        ctx.lineTo(targetW, my);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (APP.selection && APP.selection.w > 0 && APP.selection.h > 0) {
      var sx = Math.floor(APP.selection.x * cellW) + 0.5;
      var sy = Math.floor(APP.selection.y * cellH) + 0.5;
      var sw = Math.max(1, Math.round(APP.selection.w * cellW));
      var sh = Math.max(1, Math.round(APP.selection.h * cellH));

      ctx.lineWidth = 1;
      ctx.strokeStyle = "#0f172a";
      ctx.strokeRect(sx, sy, sw, sh);

      ctx.strokeStyle = "#ffffff";
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(sx, sy, sw, sh);
      ctx.setLineDash([]);
    }
  };

  window.updateTilePreview = function () {
    var box = document.getElementById("tilePreviewBox");
    var tc = document.getElementById("tilePreviewCanvas");
    var mc = document.getElementById("mainCanvas");
    if (!box || !tc || !mc) return;
    box.style.display = APP.showTile ? "flex" : "none";
    if (!APP.showTile) return;

    var tctx = tc.getContext("2d");
    tctx.imageSmoothingEnabled = false;
    tctx.clearRect(0, 0, tc.width, tc.height);
    var cellW = tc.width / 3;
    var cellH = tc.height / 3;
    for (var ty = 0; ty < 3; ty++) {
      for (var tx = 0; tx < 3; tx++) {
        tctx.drawImage(mc, tx * cellW, ty * cellH, cellW, cellH);
      }
    }
  };

  window.compositeLayers = function () {
    var mc = document.getElementById("mainCanvas");
    if (!mc) return;
    if (mc.width !== APP.w || mc.height !== APP.h) {
      mc.width = APP.w;
      mc.height = APP.h;
    }
    var ctx = mc.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, APP.w, APP.h);

    for (var i = 0; i < APP.layers.length; i++) {
      var layer = APP.layers[i];
      if (!layer.visible) continue;
      ctx.save();
      ctx.globalAlpha = typeof layer.opacity === "number" ? layer.opacity : 1;
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.restore();
    }

    if (typeof window.drawOnionSkins === "function") {
      window.drawOnionSkins();
    }
    window.drawGridAndGuides();
    window.updateTilePreview();
  };

  window.requestRender = function () {
    if (renderScheduled) return;
    renderScheduled = true;
    requestAnimationFrame(function () {
      renderScheduled = false;
      window.compositeLayers();
    });
  };

  window.clearOverlay = function () {
    var oc = document.getElementById("overlayCanvas");
    if (!oc) return;
    if (oc.width !== APP.w || oc.height !== APP.h) {
      oc.width = APP.w;
      oc.height = APP.h;
    }
    var ctx = oc.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, APP.w, APP.h);
  };

  window.pushHistory = function () {
    var snap = APP.layers.map(function (l) {
      var copy = document.createElement("canvas");
      copy.width = APP.w;
      copy.height = APP.h;
      var cctx = copy.getContext("2d");
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(l.canvas, 0, 0);
      return { name: l.name, visible: l.visible, opacity: l.opacity, canvas: copy };
    });
    APP.history.push({ layers: snap, activeLayerIdx: APP.activeLayerIdx });
    if (APP.history.length > 25) APP.history.shift();
    if (typeof window.syncActiveFrameFromApp === "function") {
      window.syncActiveFrameFromApp();
    }
  };

  window.undo = function () {
    if (!APP.history.length) return;
    var prev = APP.history.pop();
    APP.layers = prev.layers.map(function (l) {
      var obj = window.createLayerObject(l.name, APP.w, APP.h);
      obj.visible = l.visible;
      obj.opacity = l.opacity;
      obj.ctx.drawImage(l.canvas, 0, 0);
      return obj;
    });
    APP.activeLayerIdx = prev.activeLayerIdx;
    window.compositeLayers();
    if (typeof window.renderLayersUI === "function") window.renderLayersUI();
    window.saveState(false);
  };

  window.initNewCanvas = function (w, h, isPaid, mins) {
    APP.w = w;
    APP.h = h;
    APP.isPaidCanvas = !!isPaid;
    APP.canvasExpireAt = isPaid && mins > 0 ? Date.now() + mins * 60 * 1000 : 0;
    APP.layers = [window.createLayerObject("Layer 1", w, h)];
    APP.activeLayerIdx = 0;
    APP.history = [];
    APP.selection = null;
    if (typeof window.resetFramesToCurrentCanvas === "function") {
      window.resetFramesToCurrentCanvas();
    }
    window.clearOverlay();
    window.fitCanvasToScreen();
    window.compositeLayers();
    window.updateTopBadges();
    window.saveState(false);
  };

  window.restoreLayersFromSerialized = function (serializedArr, onDone) {
    if (!Array.isArray(serializedArr) || !serializedArr.length) {
      APP.layers = [window.createLayerObject("Layer 1", APP.w, APP.h)];
      APP.activeLayerIdx = 0;
      if (typeof onDone === "function") onDone();
      return;
    }
    var loaded = new Array(serializedArr.length);
    var remaining = serializedArr.length;

    serializedArr.forEach(function (item, idx) {
      var obj = window.createLayerObject(item.name || ("Layer " + (idx + 1)), APP.w, APP.h);
      obj.visible = item.visible !== false;
      obj.opacity = typeof item.opacity === "number" ? item.opacity : 1;
      loaded[idx] = obj;

      var img = new Image();
      img.onload = function () {
        obj.ctx.imageSmoothingEnabled = false;
        obj.ctx.drawImage(img, 0, 0, APP.w, APP.h);
        remaining--;
        if (remaining <= 0) {
          APP.layers = loaded;
          if (typeof onDone === "function") onDone();
        }
      };
      img.onerror = function () {
        remaining--;
        if (remaining <= 0) {
          APP.layers = loaded;
          if (typeof onDone === "function") onDone();
        }
      };
      img.src = item.dataUrl;
    });
  };

  window.shiftCanvas = function (dx, dy) {
    window.pushHistory();
    APP.layers.forEach(function (layer) {
      var temp = document.createElement("canvas");
      temp.width = APP.w;
      temp.height = APP.h;
      var tctx = temp.getContext("2d");
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(layer.canvas, 0, 0);

      layer.ctx.clearRect(0, 0, APP.w, APP.h);
      var sx = ((dx % APP.w) + APP.w) % APP.w;
      var sy = ((dy % APP.h) + APP.h) % APP.h;
      layer.ctx.drawImage(temp, sx, sy);
      layer.ctx.drawImage(temp, sx - APP.w, sy);
      layer.ctx.drawImage(temp, sx, sy - APP.h);
      layer.ctx.drawImage(temp, sx - APP.w, sy - APP.h);
    });
    window.compositeLayers();
    window.saveState(false);
  };

  window.rotateCanvas90 = function () {
    window.pushHistory();
    var oldW = APP.w;
    var oldH = APP.h;
    var newW = oldH;
    var newH = oldW;

    APP.layers.forEach(function (layer) {
      var temp = document.createElement("canvas");
      temp.width = oldW;
      temp.height = oldH;
      var tctx = temp.getContext("2d");
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(layer.canvas, 0, 0);

      layer.canvas.width = newW;
      layer.canvas.height = newH;
      layer.ctx.imageSmoothingEnabled = false;
      layer.ctx.clearRect(0, 0, newW, newH);
      layer.ctx.save();
      layer.ctx.translate(newW, 0);
      layer.ctx.rotate(Math.PI / 2);
      layer.ctx.drawImage(temp, 0, 0);
      layer.ctx.restore();
    });

    APP.w = newW;
    APP.h = newH;
    APP.selection = null;
    window.clearOverlay();
    window.fitCanvasToScreen();
    window.compositeLayers();
    window.updateTopBadges();
    window.saveState(false);
  };

  window.importImageFile = function (file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        window.pushHistory();
        var layer = window.getActiveLayer();
        layer.ctx.imageSmoothingEnabled = false;
        layer.ctx.clearRect(0, 0, APP.w, APP.h);
        layer.ctx.drawImage(img, 0, 0, APP.w, APP.h);
        window.compositeLayers();
        window.saveState(false);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.buildScaledExportCanvas = function (scale) {
    var sc = Math.max(1, parseInt(scale, 10) || 1);
    var out = document.createElement("canvas");
    out.width = APP.w * sc;
    out.height = APP.h * sc;
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    for (var i = 0; i < APP.layers.length; i++) {
      var layer = APP.layers[i];
      if (!layer.visible) continue;
      ctx.save();
      ctx.globalAlpha = typeof layer.opacity === "number" ? layer.opacity : 1;
      ctx.drawImage(layer.canvas, 0, 0, out.width, out.height);
      ctx.restore();
    }
    return out;
  };

  window.downloadScaledPNG = function (scale) {
    var out = window.buildScaledExportCanvas(scale);
    var link = document.createElement("a");
    link.download = "chicken-texture-" + out.width + "x" + out.height + ".png";
    link.href = out.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  window.screenToPixel = function (clientX, clientY) {
    var stage = document.getElementById("canvasStage");
    if (!stage) return { x: 0, y: 0 };
    var rect = stage.getBoundingClientRect();
    var px = Math.floor(((clientX - rect.left) / rect.width) * APP.w);
    var py = Math.floor(((clientY - rect.top) / rect.height) * APP.h);
    return { x: px, y: py };
  };
})();
