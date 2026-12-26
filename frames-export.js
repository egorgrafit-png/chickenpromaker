(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});

  var playTimer = null;
  var isPlaying = false;
  var isLooping = true;
  var onionSkinEnabled = false;
  var frameClipboard = null;

  function ensureFramesState() {
    var s = CTP.state;
    if (!s) return null;
    if (!Array.isArray(s.frames)) s.frames = [];
    if (typeof s.activeFrameIndex !== "number") s.activeFrameIndex = 0;
    if (typeof s.fps !== "number") s.fps = 8;
    if (s.frames.length === 0) {
      s.frames.push(captureCurrentFrameSnapshot(Math.round(1000 / s.fps)));
      s.activeFrameIndex = 0;
    }
    return s;
  }

  function cloneCanvas(src) {
    var c = document.createElement("canvas");
    c.width = src.width;
    c.height = src.height;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    return c;
  }

  function createBlankLayer(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx: ctx, visible: true, opacity: 1 };
  }

  function captureCurrentFrameSnapshot(durationMs) {
    var s = CTP.state;
    var layersCopy = (s.layers || []).map(function (l) {
      return {
        canvas: cloneCanvas(l.canvas),
        visible: l.visible !== false,
        opacity: typeof l.opacity === "number" ? l.opacity : 1
      };
    });
    if (layersCopy.length === 0) {
      var b = createBlankLayer(s.w, s.h);
      layersCopy.push({ canvas: b.canvas, visible: true, opacity: 1 });
    }
    return {
      layers: layersCopy,
      duration: typeof durationMs === "number" ? durationMs : Math.round(1000 / (s.fps || 8))
    };
  }

  function applyFrameSnapshotToWorkspace(frame) {
    var s = CTP.state;
    if (!frame || !Array.isArray(frame.layers)) return;
    s.layers = frame.layers.map(function (l) {
      var c = cloneCanvas(l.canvas);
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      return {
        canvas: c,
        ctx: ctx,
        visible: l.visible !== false,
        opacity: typeof l.opacity === "number" ? l.opacity : 1
      };
    });
    if (s.activeLayerIndex >= s.layers.length) {
      s.activeLayerIndex = Math.max(0, s.layers.length - 1);
    }
    if (typeof CTP.compositeLayers === "function") CTP.compositeLayers();
    if (typeof CTP.renderLayersList === "function") CTP.renderLayersList();
    renderOnionSkinOverlay();
  }

  CTP.syncActiveFrameFromWorkspace = function () {
    var s = ensureFramesState();
    if (!s) return;
    var prevDur = (s.frames[s.activeFrameIndex] && s.frames[s.activeFrameIndex].duration) || Math.round(1000 / s.fps);
    s.frames[s.activeFrameIndex] = captureCurrentFrameSnapshot(prevDur);
  };

  function compositeFrameToCanvas(frame, w, h, bgColor) {
    var out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
    }
    if (!frame || !frame.layers) return out;
    frame.layers.forEach(function (l) {
      if (l.visible === false) return;
      ctx.save();
      ctx.globalAlpha = typeof l.opacity === "number" ? l.opacity : 1;
      ctx.drawImage(l.canvas, 0, 0, w, h);
      ctx.restore();
    });
    return out;
  }

  function renderOnionSkinOverlay() {
    var oc = document.getElementById("overlayCanvas");
    var s = CTP.state;
    if (!oc || !s) return;
    var octx = oc.getContext("2d");
    octx.clearRect(0, 0, oc.width, oc.height);

    if (!onionSkinEnabled || isPlaying || !s.frames || s.frames.length < 2) return;

    var idx1 = s.activeFrameIndex - 1;
    var idx2 = s.activeFrameIndex - 2;

    octx.save();
    octx.imageSmoothingEnabled = false;
    if (idx2 >= 0 && s.frames[idx2]) {
      var c2 = compositeFrameToCanvas(s.frames[idx2], s.w, s.h, null);
      octx.globalAlpha = 0.25;
      octx.drawImage(c2, 0, 0, oc.width, oc.height);
    }
    if (idx1 >= 0 && s.frames[idx1]) {
      var c1 = compositeFrameToCanvas(s.frames[idx1], s.w, s.h, null);
      octx.globalAlpha = 0.65;
      octx.drawImage(c1, 0, 0, oc.width, oc.height);
    }
    octx.restore();
  }

  CTP.selectFrame = function (index) {
    var s = ensureFramesState();
    if (!s || index < 0 || index >= s.frames.length) return;
    CTP.syncActiveFrameFromWorkspace();
    s.activeFrameIndex = index;
    applyFrameSnapshotToWorkspace(s.frames[index]);
    CTP.renderFramesTimeline();
  };

  CTP.addEmptyFrame = function () {
    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();
    var blank = createBlankLayer(s.w, s.h);
    var newFrame = {
      layers: [{ canvas: blank.canvas, visible: true, opacity: 1 }],
      duration: Math.round(1000 / (s.fps || 8))
    };
    var insertAt = s.activeFrameIndex + 1;
    s.frames.splice(insertAt, 0, newFrame);
    s.activeFrameIndex = insertAt;
    applyFrameSnapshotToWorkspace(newFrame);
    CTP.renderFramesTimeline();
    if (typeof CTP.saveState === "function") CTP.saveState(false);
  };

  CTP.duplicateFrame = function () {
    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();
    var cur = s.frames[s.activeFrameIndex];
    var copy = {
      layers: cur.layers.map(function (l) {
        return { canvas: cloneCanvas(l.canvas), visible: l.visible, opacity: l.opacity };
      }),
      duration: cur.duration
    };
    var insertAt = s.activeFrameIndex + 1;
    s.frames.splice(insertAt, 0, copy);
    s.activeFrameIndex = insertAt;
    applyFrameSnapshotToWorkspace(copy);
    CTP.renderFramesTimeline();
    if (typeof CTP.saveState === "function") CTP.saveState(false);
  };

  CTP.copyFrame = function () {
    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();
    var cur = s.frames[s.activeFrameIndex];
    frameClipboard = {
      layers: cur.layers.map(function (l) {
        return { canvas: cloneCanvas(l.canvas), visible: l.visible, opacity: l.opacity };
      }),
      duration: cur.duration
    };
    if (typeof CTP.showToast === "function") CTP.showToast("Кадр скопирован");
  };

  CTP.cutFrame = function () {
    var s = ensureFramesState();
    CTP.copyFrame();
    if (s.frames.length <= 1) {
      var blank = createBlankLayer(s.w, s.h);
      s.frames[0] = {
        layers: [{ canvas: blank.canvas, visible: true, opacity: 1 }],
        duration: Math.round(1000 / (s.fps || 8))
      };
      applyFrameSnapshotToWorkspace(s.frames[0]);
    } else {
      s.frames.splice(s.activeFrameIndex, 1);
      if (s.activeFrameIndex >= s.frames.length) s.activeFrameIndex = s.frames.length - 1;
      applyFrameSnapshotToWorkspace(s.frames[s.activeFrameIndex]);
    }
    CTP.renderFramesTimeline();
    if (typeof CTP.saveState === "function") CTP.saveState(false);
  };

  CTP.pasteFrame = function () {
    if (!frameClipboard) {
      if (typeof CTP.showToast === "function") CTP.showToast("Буфер кадров пуст");
      return;
    }
    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();
    var pasted = {
      layers: frameClipboard.layers.map(function (l) {
        return { canvas: cloneCanvas(l.canvas), visible: l.visible, opacity: l.opacity };
      }),
      duration: frameClipboard.duration
    };
    var insertAt = s.activeFrameIndex + 1;
    s.frames.splice(insertAt, 0, pasted);
    s.activeFrameIndex = insertAt;
    applyFrameSnapshotToWorkspace(pasted);
    CTP.renderFramesTimeline();
    if (typeof CTP.saveState === "function") CTP.saveState(false);
  };

  CTP.deleteFrame = function () {
    var s = ensureFramesState();
    if (s.frames.length <= 1) {
      if (typeof CTP.showToast === "function") CTP.showToast("Нельзя удалить единственный кадр");
      return;
    }
    s.frames.splice(s.activeFrameIndex, 1);
    if (s.activeFrameIndex >= s.frames.length) s.activeFrameIndex = s.frames.length - 1;
    applyFrameSnapshotToWorkspace(s.frames[s.activeFrameIndex]);
    CTP.renderFramesTimeline();
    if (typeof CTP.saveState === "function") CTP.saveState(false);
  };

  CTP.moveFrame = function (dir) {
    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();
    var from = s.activeFrameIndex;
    var to = from + dir;
    if (to < 0 || to >= s.frames.length) return;
    var item = s.frames.splice(from, 1)[0];
    s.frames.splice(to, 0, item);
    s.activeFrameIndex = to;
    CTP.renderFramesTimeline();
    if (typeof CTP.saveState === "function") CTP.saveState(false);
  };

  CTP.setAnimationFPS = function (fps) {
    var s = ensureFramesState();
    var clamped = Math.max(1, Math.min(60, parseInt(fps, 10) || 8));
    s.fps = clamped;
    var defaultMs = Math.round(1000 / clamped);
    s.frames.forEach(function (f) { f.duration = defaultMs; });
    CTP.renderFramesTimeline();
  };

  CTP.setFrameDuration = function (index, ms) {
    var s = ensureFramesState();
    if (!s.frames[index]) return;
    s.frames[index].duration = Math.max(16, Math.min(10000, parseInt(ms, 10) || 125));
  };

  CTP.togglePlayAnimation = function () {
    var s = ensureFramesState();
    if (isPlaying) {
      isPlaying = false;
      clearTimeout(playTimer);
      playTimer = null;
      renderOnionSkinOverlay();
      updatePlaybackButtons();
      return;
    }
    CTP.syncActiveFrameFromWorkspace();
    isPlaying = true;
    renderOnionSkinOverlay();
    updatePlaybackButtons();

    function step() {
      if (!isPlaying) return;
      var next = s.activeFrameIndex + 1;
      if (next >= s.frames.length) {
        if (isLooping) {
          next = 0;
        } else {
          isPlaying = false;
          renderOnionSkinOverlay();
          updatePlaybackButtons();
          return;
        }
      }
      s.activeFrameIndex = next;
      applyFrameSnapshotToWorkspace(s.frames[next]);
      CTP.renderFramesTimeline();
      var delay = (s.frames[next] && s.frames[next].duration) || Math.round(1000 / (s.fps || 8));
      playTimer = setTimeout(step, delay);
    }

    var startDelay = (s.frames[s.activeFrameIndex] && s.frames[s.activeFrameIndex].duration) || Math.round(1000 / (s.fps || 8));
    playTimer = setTimeout(step, startDelay);
  };

  CTP.toggleLoopAnimation = function () {
    isLooping = !isLooping;
    updatePlaybackButtons();
  };

  CTP.toggleOnionSkin = function () {
    onionSkinEnabled = !onionSkinEnabled;
    renderOnionSkinOverlay();
    updatePlaybackButtons();
  };

  function updatePlaybackButtons() {
    var playBtn = document.getElementById("btnAnimPlay");
    if (playBtn) playBtn.textContent = isPlaying ? "Pause" : "Play";
    var loopBtn = document.getElementById("btnAnimLoop");
    if (loopBtn) {
      loopBtn.textContent = isLooping ? "Loop: ON" : "Loop: OFF";
      loopBtn.classList.toggle("active", isLooping);
    }
    var onionBtn = document.getElementById("btnAnimOnion");
    if (onionBtn) {
      onionBtn.textContent = onionSkinEnabled ? "Onion: ON" : "Onion: OFF";
      onionBtn.classList.toggle("active", onionSkinEnabled);
    }
  }

  CTP.sliceSpriteSheetToFrames = function (imgSource, cols, rows, replaceExisting) {
    var s = ensureFramesState();
    cols = Math.max(1, parseInt(cols, 10) || 1);
    rows = Math.max(1, parseInt(rows, 10) || 1);
    var cellW = Math.floor(imgSource.width / cols);
    var cellH = Math.floor(imgSource.height / rows);
    if (cellW < 1 || cellH < 1) return;

    s.w = cellW;
    s.h = cellH;
    var mc = document.getElementById("mainCanvas");
    var oc = document.getElementById("overlayCanvas");
    if (mc) { mc.width = cellW; mc.height = cellH; }
    if (oc) { oc.width = cellW; oc.height = cellH; }

    var newFrames = [];
    var dur = Math.round(1000 / (s.fps || 8));
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var b = createBlankLayer(cellW, cellH);
        b.ctx.drawImage(imgSource, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
        newFrames.push({
          layers: [{ canvas: b.canvas, visible: true, opacity: 1 }],
          duration: dur
        });
      }
    }

    if (replaceExisting) {
      s.frames = newFrames;
      s.activeFrameIndex = 0;
    } else {
      s.frames = s.frames.concat(newFrames);
    }
    applyFrameSnapshotToWorkspace(s.frames[s.activeFrameIndex]);
    CTP.renderFramesTimeline();
    if (typeof CTP.fitCanvasToWorkspace === "function") CTP.fitCanvasToWorkspace();
  };

  CTP.extractVideoFileToFrames = function (file, targetFps, maxFrames, onDone) {
    var s = ensureFramesState();
    targetFps = Math.max(1, Math.min(30, parseInt(targetFps, 10) || 8));
    maxFrames = Math.max(1, Math.min(120, parseInt(maxFrames, 10) || 32));

    var url = URL.createObjectURL(file);
    var video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    video.addEventListener("loadedmetadata", function () {
      var duration = video.duration || 1;
      var step = 1 / targetFps;
      var times = [];
      for (var t = 0; t < duration && times.length < maxFrames; t += step) {
        times.push(t);
      }
      var extracted = [];
      var idx = 0;

      function seekNext() {
        if (idx >= times.length) {
          URL.revokeObjectURL(url);
          if (extracted.length > 0) {
            s.frames = extracted;
            s.activeFrameIndex = 0;
            applyFrameSnapshotToWorkspace(s.frames[0]);
            CTP.renderFramesTimeline();
          }
          if (typeof onDone === "function") onDone(extracted.length);
          return;
        }
        video.currentTime = times[idx];
      }

      video.addEventListener("seeked", function () {
        var b = createBlankLayer(s.w, s.h);
        b.ctx.drawImage(video, 0, 0, s.w, s.h);
        extracted.push({
          layers: [{ canvas: b.canvas, visible: true, opacity: 1 }],
          duration: Math.round(1000 / targetFps)
        });
        idx++;
        seekNext();
      });

      seekNext();
    });
  };

  function triggerBlobDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function scaleCanvasNearest(srcCanvas, scale, bgColor) {
    scale = Math.max(1, Math.min(32, parseInt(scale, 10) || 1));
    var out = document.createElement("canvas");
    out.width = srcCanvas.width * scale;
    out.height = srcCanvas.height * scale;
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(srcCanvas, 0, 0, out.width, out.height);
    return out;
  }

  CTP.exportCurrentFrame = function (options) {
    var opts = options || {};
    var format = (opts.format || "png").toLowerCase();
    var scale = opts.scale || 4;
    var quality = typeof opts.quality === "number" ? Math.max(0.1, Math.min(1, opts.quality)) : 0.92;
    var bgColor = format === "jpg" || format === "jpeg" ? (opts.bgColor || "#ffffff") : (opts.bgColor || null);

    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();
    var flat = compositeFrameToCanvas(s.frames[s.activeFrameIndex], s.w, s.h, null);
    var scaled = scaleCanvasNearest(flat, scale, bgColor);

    var mime = "image/png";
    var ext = "png";
    if (format === "jpg" || format === "jpeg") {
      mime = "image/jpeg";
      ext = "jpg";
    } else if (format === "webp") {
      mime = "image/webp";
      ext = "webp";
    }

    scaled.toBlob(function (blob) {
      if (blob) triggerBlobDownload(blob, "chicken-pro-" + s.w + "x" + s.h + "-" + scale + "x." + ext);
    }, mime, quality);
  };

  CTP.exportSpriteSheetPNG = function (options) {
    var opts = options || {};
    var scale = Math.max(1, Math.min(32, parseInt(opts.scale, 10) || 1));
    var cols = parseInt(opts.cols, 10) || 0;

    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();
    var total = s.frames.length;
    if (cols <= 0 || cols > total) cols = total;
    var rows = Math.ceil(total / cols);

    var sheet = document.createElement("canvas");
    sheet.width = cols * s.w * scale;
    sheet.height = rows * s.h * scale;
    var ctx = sheet.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    s.frames.forEach(function (f, i) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var flat = compositeFrameToCanvas(f, s.w, s.h, null);
      ctx.drawImage(flat, col * s.w * scale, row * s.h * scale, s.w * scale, s.h * scale);
    });

    sheet.toBlob(function (blob) {
      if (blob) triggerBlobDownload(blob, "chicken-pro-spritesheet-" + cols + "x" + rows + "-" + scale + "x.png");
    }, "image/png");
  };

  CTP.exportAnimationWebM = function (options, onComplete) {
    var opts = options || {};
    var scale = Math.max(1, Math.min(32, parseInt(opts.scale, 10) || 4));
    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();

    var recCanvas = document.createElement("canvas");
    recCanvas.width = s.w * scale;
    recCanvas.height = s.h * scale;
    var rctx = recCanvas.getContext("2d");
    rctx.imageSmoothingEnabled = false;

    var stream = recCanvas.captureStream(60);
    var mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    var recorder = new MediaRecorder(stream, { mimeType: mime });
    var chunks = [];

    recorder.ondataavailable = function (e) {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = function () {
      var blob = new Blob(chunks, { type: "video/webm" });
      triggerBlobDownload(blob, "chicken-pro-anim-" + scale + "x.webm");
      if (typeof onComplete === "function") onComplete();
    };

    recorder.start();
    var idx = 0;

    function renderNext() {
      if (idx >= s.frames.length) {
        setTimeout(function () { recorder.stop(); }, 60);
        return;
      }
      var frame = s.frames[idx];
      var flat = compositeFrameToCanvas(frame, s.w, s.h, opts.bgColor || "#0b0f19");
      rctx.clearRect(0, 0, recCanvas.width, recCanvas.height);
      rctx.drawImage(flat, 0, 0, recCanvas.width, recCanvas.height);
      var delay = frame.duration || Math.round(1000 / (s.fps || 8));
      idx++;
      setTimeout(renderNext, delay);
    }

    renderNext();
  };

  function encodeLZW(minCodeSize, indices) {
    var clearCode = 1 << minCodeSize;
    var eoiCode = clearCode + 1;
    var codeSize = minCodeSize + 1;
    var nextCode = eoiCode + 1;
    var dict = new Map();
    var bytes = [];
    var bitBuf = 0;
    var bitCount = 0;

    function emit(code) {
      bitBuf |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        bytes.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
      }
    }

    function resetDict() {
      dict.clear();
      for (var i = 0; i < clearCode; i++) {
        dict.set(String(i), i);
      }
      codeSize = minCodeSize + 1;
      nextCode = eoiCode + 1;
    }

    resetDict();
    emit(clearCode);

    if (indices.length > 0) {
      var prefix = String(indices[0]);
      for (var j = 1; j < indices.length; j++) {
        var k = String(indices[j]);
        var combined = prefix + "," + k;
        if (dict.has(combined)) {
          prefix = combined;
        } else {
          emit(dict.get(prefix));
          if (nextCode < 4096) {
            dict.set(combined, nextCode++);
            if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
          } else {
            emit(clearCode);
            resetDict();
          }
          prefix = k;
        }
      }
      emit(dict.get(prefix));
    }

    emit(eoiCode);
    if (bitCount > 0) bytes.push(bitBuf & 0xff);
    return bytes;
  }

  CTP.exportAnimationGIF = function (options) {
    var opts = options || {};
    var scale = Math.max(1, Math.min(16, parseInt(opts.scale, 10) || 4));
    var s = ensureFramesState();
    CTP.syncActiveFrameFromWorkspace();

    var width = s.w * scale;
    var height = s.h * scale;
    var out = [];

    function writeStr(str) {
      for (var i = 0; i < str.length; i++) out.push(str.charCodeAt(i));
    }
    function writeU16(v) {
      out.push(v & 0xff, (v >> 8) & 0xff);
    }

    writeStr("GIF89a");
    writeU16(width);
    writeU16(height);
    out.push(0x70, 0x00, 0x00);

    out.push(0x21, 0xff, 0x0b);
    writeStr("NETSCAPE2.0");
    out.push(0x03, 0x01, 0x00, 0x00, 0x00);

    s.frames.forEach(function (frame) {
      var flat = compositeFrameToCanvas(frame, s.w, s.h, null);
      var scaled = scaleCanvasNearest(flat, scale, null);
      var imgData = scaled.getContext("2d").getImageData(0, 0, width, height).data;

      var palette = [0, 0, 0];
      var colorMap = new Map();
      var indices = new Uint8Array(width * height);

      for (var p = 0, px = 0; p < imgData.length; p += 4, px++) {
        var a = imgData[p + 3];
        if (a < 128) {
          indices[px] = 0;
          continue;
        }
        var r = imgData[p] & 0xf8;
        var g = imgData[p + 1] & 0xf8;
        var b = imgData[p + 2] & 0xf8;
        var key = (r << 16) | (g << 8) | b;
        var idx = colorMap.get(key);
        if (idx === undefined) {
          if (palette.length / 3 < 256) {
            idx = palette.length / 3;
            palette.push(r, g, b);
            colorMap.set(key, idx);
          } else {
            idx = 1;
          }
        }
        indices[px] = idx;
      }

      var numColors = palette.length / 3;
      var bits = 1;
      while ((1 << bits) < numColors) bits++;
      if (bits < 2) bits = 2;
      var tableSize = 1 << bits;
      while (palette.length < tableSize * 3) palette.push(0, 0, 0);

      var delayCs = Math.max(2, Math.round((frame.duration || Math.round(1000 / s.fps)) / 10));

      out.push(0x21, 0xf9, 0x04, 0x09);
      writeU16(delayCs);
      out.push(0x00, 0x00);

      out.push(0x2c);
      writeU16(0);
      writeU16(0);
      writeU16(width);
      writeU16(height);
      out.push(0x80 | (bits - 1));

      for (var c = 0; c < palette.length; c++) out.push(palette[c]);

      var minCode = Math.max(2, bits);
      out.push(minCode);
      var lzwBytes = encodeLZW(minCode, indices);
      for (var pos = 0; pos < lzwBytes.length; pos += 255) {
        var chunk = lzwBytes.slice(pos, pos + 255);
        out.push(chunk.length);
        for (var k = 0; k < chunk.length; k++) out.push(chunk[k]);
      }
      out.push(0x00);
    });

    out.push(0x3b);
    var blob = new Blob([new Uint8Array(out)], { type: "image/gif" });
    triggerBlobDownload(blob, "chicken-pro-anim-" + scale + "x.gif");
  };

  CTP.renderFramesTimeline = function () {
    var s = ensureFramesState();
    var listEl = document.getElementById("framesTimelineList");
    if (!listEl || !s) return;

    listEl.innerHTML = "";
    s.frames.forEach(function (frame, idx) {
      var card = document.createElement("div");
      card.className = "frame-card" + (idx === s.activeFrameIndex ? " active" : "");
      card.style.cssText = "display:inline-flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:8px;cursor:pointer;border:2px solid " +
        (idx === s.activeFrameIndex ? "#38bdf8" : "rgba(148,163,184,0.25)") + ";background:#0f172a;min-width:68px;";

      var badge = document.createElement("span");
      badge.textContent = "#" + (idx + 1);
      badge.style.cssText = "font-size:11px;font-weight:700;color:#e2e8f0;";

      var thumb = compositeFrameToCanvas(frame, s.w, s.h, null);
      thumb.style.cssText = "width:48px;height:48px;image-rendering:pixelated;border:1px solid rgba(255,255,255,0.15);background:repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%) 50% / 8px 8px;";

      var durInput = document.createElement("input");
      durInput.type = "number";
      durInput.min = "16";
      durInput.max = "10000";
      durInput.value = String(frame.duration || Math.round(1000 / (s.fps || 8)));
      durInput.title = "Длительность кадра (мс)";
      durInput.style.cssText = "width:54px;font-size:10px;text-align:center;background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:4px;padding:2px;";
      durInput.addEventListener("click", function (e) { e.stopPropagation(); });
      durInput.addEventListener("change", function () {
        CTP.setFrameDuration(idx, durInput.value);
      });

      card.addEventListener("click", function () {
        CTP.selectFrame(idx);
      });

      card.appendChild(badge);
      card.appendChild(thumb);
      card.appendChild(durInput);
      listEl.appendChild(card);
    });

    var fpsIn = document.getElementById("animFpsInput");
    if (fpsIn) fpsIn.value = String(s.fps || 8);
    updatePlaybackButtons();
  };

  CTP.initFramesAndExport = function () {
    ensureFramesState();

    function bind(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    }

    bind("btnFrameAddEmpty", CTP.addEmptyFrame);
    bind("btnFrameDuplicate", CTP.duplicateFrame);
    bind("btnFrameCopy", CTP.copyFrame);
    bind("btnFrameCut", CTP.cutFrame);
    bind("btnFramePaste", CTP.pasteFrame);
    bind("btnFrameDelete", CTP.deleteFrame);
    bind("btnFrameMoveLeft", function () { CTP.moveFrame(-1); });
    bind("btnFrameMoveRight", function () { CTP.moveFrame(1); });
    bind("btnAnimPlay", CTP.togglePlayAnimation);
    bind("btnAnimLoop", CTP.toggleLoopAnimation);
    bind("btnAnimOnion", CTP.toggleOnionSkin);

    var fpsIn = document.getElementById("animFpsInput");
    if (fpsIn) {
      fpsIn.addEventListener("change", function () {
        CTP.setAnimationFPS(fpsIn.value);
      });
    }

    bind("btnSliceAtlas", function () {
      var cols = (document.getElementById("atlasColsInput") || {}).value || 4;
      var rows = (document.getElementById("atlasRowsInput") || {}).value || 1;
      var mc = document.getElementById("mainCanvas");
      if (mc) CTP.sliceSpriteSheetToFrames(mc, cols, rows, true);
    });

    var vidInput = document.getElementById("videoImportInput");
    if (vidInput) {
      vidInput.addEventListener("change", function () {
        var file = vidInput.files && vidInput.files[0];
        if (!file) return;
        var fps = (document.getElementById("videoExtractFps") || {}).value || 8;
        CTP.extractVideoFileToFrames(file, fps, 48, function (count) {
          if (typeof CTP.showToast === "function") CTP.showToast("Извлечено кадров: " + count);
        });
      });
    }

    bind("btnDoExport", function () {
      var fmt = ((document.getElementById("exportFormatSelect") || {}).value || "png").toLowerCase();
      var scale = parseInt((document.getElementById("exportScaleSelect") || {}).value || "4", 10);
      var quality = parseFloat((document.getElementById("exportQualityInput") || {}).value || "0.92");
      var bg = (document.getElementById("exportBgColorInput") || {}).value || "#ffffff";
      var cols = parseInt((document.getElementById("exportSheetColsInput") || {}).value || "0", 10);

      if (fmt === "spritesheet") {
        CTP.exportSpriteSheetPNG({ scale: scale, cols: cols });
      } else if (fmt === "gif") {
        CTP.exportAnimationGIF({ scale: scale });
      } else if (fmt === "webm") {
        CTP.exportAnimationWebM({ scale: scale, bgColor: bg });
      } else {
        CTP.exportCurrentFrame({ format: fmt, scale: scale, quality: quality, bgColor: bg });
      }
    });

    CTP.renderFramesTimeline();
  };
})();
