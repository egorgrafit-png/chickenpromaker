(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});
  var copiedFrame = null;
  var isPlaying = false;
  var playTimer = null;
  var animFps = 10;
  var loopAnim = true;
  var importMode = "image";

  var FONT_5X5 = {
    A:["01110","10001","11111","10001","10001"], B:["11110","10001","11110","10001","11110"],
    C:["01111","10000","10000","10000","01111"], D:["11110","10001","10001","10001","11110"],
    E:["11111","10000","11110","10000","11111"], F:["11111","10000","11110","10000","10000"],
    G:["01111","10000","10111","10001","01111"], H:["10001","10001","11111","10001","10001"],
    I:["11111","00100","00100","00100","11111"], J:["00111","00010","00010","10010","01100"],
    K:["10001","10010","11100","10010","10001"], L:["10000","10000","10000","10000","11111"],
    M:["10001","11011","10101","10001","10001"], N:["10001","11001","10101","10011","10001"],
    O:["01110","10001","10001","10001","01110"], P:["11110","10001","11110","10000","10000"],
    Q:["01110","10001","10101","10010","01101"], R:["11110","10001","11110","10010","10001"],
    S:["01111","10000","01110","00001","11110"], T:["11111","00100","00100","00100","00100"],
    U:["10001","10001","10001","10001","01110"], V:["10001","10001","10001","01010","00100"],
    W:["10001","10001","10101","11011","10001"], X:["10001","01010","00100","01010","10001"],
    Y:["10001","01010","00100","00100","00100"], Z:["11111","00010","00100","01000","11111"],
    "0":["01110","10011","10101","11001","01110"], "1":["00100","01100","00100","00100","01110"],
    "2":["01110","10001","00110","01000","11111"], "3":["11110","00001","01110","00001","11110"],
    "4":["10010","10010","11111","00010","00010"], "5":["11111","10000","11110","00001","11110"],
    "6":["01110","10000","11110","10001","01110"], "7":["11111","00001","00010","00100","00100"],
    "8":["01110","10001","01110","10001","01110"], "9":["01110","10001","01111","00001","01110"],
    "!":["00100","00100","00100","00000","00100"], "?":["01110","10001","00110","00000","00100"],
    "+":["00000","00100","01110","00100","00000"], "-":["00000","00000","01110","00000","00000"],
    ":":["00000","00100","00000","00100","00000"], ".":["00000","00000","00000","00000","00100"],
    " ":["00000","00000","00000","00000","00000"]
  };

  function snapshotFrame(durationMs) {
    var s = CTP.state;
    return {
      duration: durationMs || Math.round(1000 / animFps),
      layers: s.layers.map(CTP.cloneLayerObject)
    };
  }

  CTP.syncActiveFrameFromEditor = function () {
    var s = CTP.state;
    if (!s.frames.length) {
      s.frames = [snapshotFrame()];
      s.activeFrameIdx = 0;
      return;
    }
    var cur = s.frames[s.activeFrameIdx];
    s.frames[s.activeFrameIdx] = snapshotFrame(cur ? cur.duration : Math.round(1000 / animFps));
  };

  CTP.resetFramesToCurrent = function () {
    var s = CTP.state;
    s.frames = [snapshotFrame(Math.round(1000 / animFps))];
    s.activeFrameIdx = 0;
  };

  function loadFrameIntoEditor(idx) {
    var s = CTP.state;
    if (idx < 0 || idx >= s.frames.length) return;
    s.activeFrameIdx = idx;
    s.layers = s.frames[idx].layers.map(CTP.cloneLayerObject);
    if (s.activeLayerIdx >= s.layers.length) s.activeLayerIdx = Math.max(0, s.layers.length - 1);
    CTP.renderLayersList();
    CTP.compositeLayers();
  }

  function renderFrameCanvas(frameObj, w, h) {
    var out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    frameObj.layers.forEach(function (l) {
      if (!l.visible) return;
      ctx.save();
      ctx.globalAlpha = typeof l.opacity === "number" ? l.opacity : 1;
      ctx.drawImage(l.canvas, 0, 0, w, h);
      ctx.restore();
    });
    return out;
  }

  CTP.drawOnionSkins = function () {
    var onion = document.getElementById("onionCanvas");
    if (!onion) return;
    var s = CTP.state;
    onion.width = s.w;
    onion.height = s.h;
    var ctx = onion.getContext("2d");
    ctx.clearRect(0, 0, s.w, s.h);
    if (isPlaying || s.frames.length < 2) return;

    ctx.imageSmoothingEnabled = false;
    var p2 = s.activeFrameIdx - 2;
    if (p2 >= 0 && s.frames[p2]) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.drawImage(renderFrameCanvas(s.frames[p2], s.w, s.h), 0, 0);
      ctx.restore();
    }
    var p1 = s.activeFrameIdx - 1;
    if (p1 >= 0 && s.frames[p1]) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(renderFrameCanvas(s.frames[p1], s.w, s.h), 0, 0);
      ctx.restore();
    }
  };

  function stopPlayback() {
    isPlaying = false;
    if (playTimer) {
      clearTimeout(playTimer);
      playTimer = null;
    }
    var btn = document.getElementById("btnFramePlay");
    if (btn) btn.textContent = "Play";
    CTP.drawOnionSkins();
  }

  function stepPlayback() {
    var s = CTP.state;
    if (!isPlaying || !s.frames.length) return;
    var next = s.activeFrameIdx + 1;
    if (next >= s.frames.length) {
      if (!loopAnim) {
        stopPlayback();
        CTP.renderFramesModal();
        return;
      }
      next = 0;
    }
    loadFrameIntoEditor(next);
    CTP.renderFramesModal();
    var delay = (s.frames[s.activeFrameIdx] && s.frames[s.activeFrameIdx].duration) || Math.round(1000 / animFps);
    playTimer = setTimeout(stepPlayback, Math.max(16, delay));
  }

  CTP.renderFramesModal = function () {
    CTP.syncActiveFrameFromEditor();
    var s = CTP.state;
    var strip = document.getElementById("framesStrip");
    if (!strip) return;
    strip.innerHTML = "";

    var msInp = document.getElementById("inpFrameMs");
    if (msInp && s.frames[s.activeFrameIdx]) {
      msInp.value = String(s.frames[s.activeFrameIdx].duration);
    }

    s.frames.forEach(function (f, idx) {
      var card = document.createElement("div");
      card.className = "frame-card" + (idx === s.activeFrameIdx ? " active-frame" : "");
      var thumb = renderFrameCanvas(f, 44, 44);
      thumb.style.cssText = "width:44px;height:44px;image-rendering:pixelated;background:#070a12;border-radius:4px;";
      var lbl = document.createElement("span");
      lbl.style.cssText = "font-size:10px;color:#cbd5e1;font-weight:700;";
      lbl.textContent = "#" + (idx + 1) + " (" + f.duration + "ms)";
      card.appendChild(thumb);
      card.appendChild(lbl);
      card.addEventListener("click", function () {
        stopPlayback();
        CTP.syncActiveFrameFromEditor();
        loadFrameIntoEditor(idx);
        CTP.renderFramesModal();
      });
      strip.appendChild(card);
    });
  };

  CTP.importFramesBatch = function (canvasList, targetFps, replaceAll) {
    if (!Array.isArray(canvasList) || !canvasList.length) return;
    stopPlayback();
    CTP.syncActiveFrameFromEditor();
    var s = CTP.state;
    animFps = CTP.clampInt(targetFps, 1, 60, 10);
    var dur = Math.round(1000 / animFps);

    var items = canvasList.map(function (src, i) {
      var l = CTP.createLayerObject("Frame " + (i + 1), s.w, s.h);
      l.ctx.drawImage(src, 0, 0, s.w, s.h);
      return { duration: dur, layers: [l] };
    });

    if (replaceAll) {
      s.frames = items;
      loadFrameIntoEditor(0);
    } else {
      var pos = s.activeFrameIdx + 1;
      Array.prototype.splice.apply(s.frames, [pos, 0].concat(items));
      loadFrameIntoEditor(pos);
    }
    CTP.pushHistory();
    CTP.renderFramesModal();
  };

  function buildTextCanvas(txt, mode, scale, outline) {
    var clean = (txt || "PETYA").trim() || "PETYA";
    var sc = CTP.clampInt(scale, 1, 8, 1);
    if (mode === "pixel") {
      var up = clean.toUpperCase();
      var pad = outline ? 1 : 0;
      var w = (up.length * 6 - 1 + pad * 2) * sc;
      var h = (5 + pad * 2) * sc;
      var c = document.createElement("canvas");
      c.width = Math.max(1, w);
      c.height = Math.max(1, h);
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      if (outline) {
        ctx.fillStyle = "#0b0f19";
        for (var i = 0; i < up.length; i++) {
          var g = FONT_5X5[up[i]] || FONT_5X5[" "];
          for (var y = 0; y < 5; y++) {
            for (var x = 0; x < 5; x++) {
              if (g[y][x] === "1") {
                for (var dy = -1; dy <= 1; dy++) {
                  for (var dx = -1; dx <= 1; dx++) {
                    ctx.fillRect((pad + i * 6 + x + dx) * sc, (pad + y + dy) * sc, sc, sc);
                  }
                }
              }
            }
          }
        }
      }
      ctx.fillStyle = CTP.rgbaToCss(CTP.state.color);
      for (var j = 0; j < up.length; j++) {
        var g2 = FONT_5X5[up[j]] || FONT_5X5[" "];
        for (var y2 = 0; y2 < 5; y2++) {
          for (var x2 = 0; x2 < 5; x2++) {
            if (g2[y2][x2] === "1") {
              ctx.fillRect((pad + j * 6 + x2) * sc, (pad + y2) * sc, sc, sc);
            }
          }
        }
      }
      return c;
    }

    var fs = Math.max(8, sc * 8);
    var mc = document.createElement("canvas");
    var mctx = mc.getContext("2d");
    mctx.font = "bold " + fs + "px monospace";
    mc.width = Math.max(1, Math.ceil(mctx.measureText(clean).width) + 4);
    mc.height = Math.max(1, fs + 4);
    mctx.imageSmoothingEnabled = false;
    mctx.font = "bold " + fs + "px monospace";
    mctx.textBaseline = "top";
    if (outline) {
      mctx.fillStyle = "#0b0f19";
      mctx.fillText(clean, 1, 2);
      mctx.fillText(clean, 3, 2);
      mctx.fillText(clean, 2, 1);
      mctx.fillText(clean, 2, 3);
    }
    mctx.fillStyle = CTP.rgbaToCss(CTP.state.color);
    mctx.fillText(clean, 2, 2);
    return mc;
  }

  CTP.updateTextPreview = function () {
    var prev = document.getElementById("textPreviewCanvas");
    var inp = document.getElementById("inpTextValue");
    if (!prev || !inp) return;
    var built = buildTextCanvas(
      inp.value,
      document.getElementById("selTextMode").value,
      document.getElementById("inpTextScale").value,
      document.getElementById("chkTextOutline").checked
    );
    var pctx = prev.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, prev.width, prev.height);
    var fit = Math.min(prev.width / built.width, prev.height / built.height, 4);
    var dw = Math.max(1, Math.round(built.width * fit));
    var dh = Math.max(1, Math.round(built.height * fit));
    pctx.drawImage(built, Math.floor((prev.width - dw) / 2), Math.floor((prev.height - dh) / 2), dw, dh);
  };

  function setImportStatus(msg, isErr) {
    var el = document.getElementById("impProgressText");
    if (!el) return;
    el.style.color = isErr ? "#f87171" : "#38bdf8";
    el.textContent = msg;
  }

  function handleMediaFile(file) {
    var s = CTP.state;
    if (importMode === "video") {
      var fps = CTP.clampInt(document.getElementById("inpVideoFps").value, 1, 30, 8);
      var maxF = CTP.clampInt(document.getElementById("inpVideoMaxFrames").value, 2, 90, 32);
      var repV = document.getElementById("chkVideoReplace").checked;
      var url = URL.createObjectURL(file);
      var vid = document.createElement("video");
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = "auto";
      vid.src = url;
      setImportStatus("Loading video...");

      vid.onloadedmetadata = function () {
        var dur = vid.duration;
        if (!dur || !isFinite(dur)) {
          URL.revokeObjectURL(url);
          setImportStatus("Invalid video", true);
          return;
        }
        var step = 1 / fps;
        var count = Math.max(1, Math.min(maxF, Math.floor(dur / step) || 1));
        var list = [];
        var idx = 0;

        function nextSeek() {
          if (idx >= count) {
            URL.revokeObjectURL(url);
            CTP.importFramesBatch(list, fps, repV);
            document.getElementById("modalMediaImport").classList.remove("open");
            document.getElementById("modalFrames").classList.add("open");
            return;
          }
          setImportStatus("Frame " + (idx + 1) + "/" + count);
          vid.currentTime = Math.min(dur - 0.01, idx * step);
        }

        vid.onseeked = function () {
          var fc = document.createElement("canvas");
          fc.width = s.w;
          fc.height = s.h;
          var fctx = fc.getContext("2d");
          fctx.imageSmoothingEnabled = false;
          fctx.drawImage(vid, 0, 0, s.w, s.h);
          list.push(fc);
          idx++;
          nextSeek();
        };
        nextSeek();
      };
      return;
    }

    var imgUrl = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(imgUrl);
      if (importMode === "image") {
        if (document.getElementById("chkImpNewLayer").checked && s.layers.length < 8) {
          s.layers.push(CTP.createLayerObject("Import " + (s.layers.length + 1), s.w, s.h));
          s.activeLayerIdx = s.layers.length - 1;
        }
        CTP.pushHistory();
        CTP.getActiveLayer().ctx.drawImage(img, 0, 0, s.w, s.h);
        CTP.renderLayersList();
        CTP.compositeLayers();
        CTP.saveState(false);
        document.getElementById("modalMediaImport").classList.remove("open");
      } else {
        var cols = CTP.clampInt(document.getElementById("inpAtlasCols").value, 1, 64, 4);
        var rows = CTP.clampInt(document.getElementById("inpAtlasRows").value, 1, 64, 1);
        var aFps = CTP.clampInt(document.getElementById("inpAtlasFps").value, 1, 60, 10);
        var repA = document.getElementById("chkAtlasReplace").checked;
        var cw = Math.floor(img.width / cols);
        var ch = Math.floor(img.height / rows);
        if (cw < 1 || ch < 1) {
          setImportStatus("Grid too large", true);
          return;
        }
        var framesOut = [];
        for (var r = 0; r < rows; r++) {
          for (var c = 0; c < cols; c++) {
            var fc = document.createElement("canvas");
            fc.width = s.w;
            fc.height = s.h;
            var fctx = fc.getContext("2d");
            fctx.imageSmoothingEnabled = false;
            fctx.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, s.w, s.h);
            var data = fctx.getImageData(0, 0, s.w, s.h).data;
            var hasPx = false;
            for (var p = 3; p < data.length; p += 4) {
              if (data[p] > 0) { hasPx = true; break; }
            }
            if (hasPx) framesOut.push(fc);
          }
        }
        if (!framesOut.length) {
          setImportStatus("No pixels found", true);
          return;
        }
        CTP.importFramesBatch(framesOut, aFps, repA);
        document.getElementById("modalMediaImport").classList.remove("open");
        document.getElementById("modalFrames").classList.add("open");
      }
    };
    img.src = imgUrl;
  }

  CTP.initFramesAndMedia = function () {
    var s = CTP.state;
    var playBtn = document.getElementById("btnFramePlay");
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        if (isPlaying) { stopPlayback(); return; }
        CTP.syncActiveFrameFromEditor();
        if (s.frames.length < 2) return;
        isPlaying = true;
        playBtn.textContent = "Pause";
        CTP.drawOnionSkins();
        var d = (s.frames[s.activeFrameIdx] && s.frames[s.activeFrameIdx].duration) || 100;
        playTimer = setTimeout(stepPlayback, Math.max(16, d));
      });
    }

    var addBtn = document.getElementById("btnFrameAdd");
    if (addBtn) {
      addBtn.addEventListener("click", function () {
        stopPlayback();
        CTP.syncActiveFrameFromEditor();
        s.frames.splice(s.activeFrameIdx + 1, 0, {
          duration: Math.round(1000 / animFps),
          layers: [CTP.createLayerObject("Layer 1", s.w, s.h)]
        });
        loadFrameIntoEditor(s.activeFrameIdx + 1);
        CTP.renderFramesModal();
      });
    }

    var dupBtn = document.getElementById("btnFrameDup");
    if (dupBtn) {
      dupBtn.addEventListener("click", function () {
        stopPlayback();
        CTP.syncActiveFrameFromEditor();
        var cur = s.frames[s.activeFrameIdx];
        if (!cur) return;
        s.frames.splice(s.activeFrameIdx + 1, 0, {
          duration: cur.duration,
          layers: cur.layers.map(CTP.cloneLayerObject)
        });
        loadFrameIntoEditor(s.activeFrameIdx + 1);
        CTP.renderFramesModal();
      });
    }

    var copyBtn = document.getElementById("btnFrameCopy");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        CTP.syncActiveFrameFromEditor();
        var cur = s.frames[s.activeFrameIdx];
        if (cur) copiedFrame = { duration: cur.duration, layers: cur.layers.map(CTP.cloneLayerObject) };
      });
    }

    var cutBtn = document.getElementById("btnFrameCut");
    if (cutBtn) {
      cutBtn.addEventListener("click", function () {
        stopPlayback();
        CTP.syncActiveFrameFromEditor();
        var cur = s.frames[s.activeFrameIdx];
        if (!cur) return;
        copiedFrame = { duration: cur.duration, layers: cur.layers.map(CTP.cloneLayerObject) };
        if (s.frames.length > 1) {
          s.frames.splice(s.activeFrameIdx, 1);
          loadFrameIntoEditor(Math.min(s.activeFrameIdx, s.frames.length - 1));
        } else {
          s.layers.forEach(function (l) { l.ctx.clearRect(0, 0, s.w, s.h); });
          CTP.syncActiveFrameFromEditor();
          CTP.compositeLayers();
        }
        CTP.renderFramesModal();
      });
    }

    var pasteBtn = document.getElementById("btnFramePaste");
    if (pasteBtn) {
      pasteBtn.addEventListener("click", function () {
        if (!copiedFrame) return;
        stopPlayback();
        CTP.syncActiveFrameFromEditor();
        s.frames.splice(s.activeFrameIdx + 1, 0, {
          duration: copiedFrame.duration,
          layers: copiedFrame.layers.map(CTP.cloneLayerObject)
        });
        loadFrameIntoEditor(s.activeFrameIdx + 1);
        CTP.renderFramesModal();
      });
    }

    var delBtn = document.getElementById("btnFrameDel");
    if (delBtn) {
      delBtn.addEventListener("click", function () {
        stopPlayback();
        if (s.frames.length <= 1) return;
        s.frames.splice(s.activeFrameIdx, 1);
        loadFrameIntoEditor(Math.min(s.activeFrameIdx, s.frames.length - 1));
        CTP.renderFramesModal();
      });
    }

    var fpsInp = document.getElementById("inpAnimFps");
    if (fpsInp) {
      fpsInp.addEventListener("change", function () {
        animFps = CTP.clampInt(fpsInp.value, 1, 60, 10);
        fpsInp.value = String(animFps);
        var ms = Math.round(1000 / animFps);
        s.frames.forEach(function (f) { f.duration = ms; });
        CTP.renderFramesModal();
      });
    }

    var msInp = document.getElementById("inpFrameMs");
    if (msInp) {
      msInp.addEventListener("change", function () {
        var val = CTP.clampInt(msInp.value, 16, 5000, 100);
        msInp.value = String(val);
        if (s.frames[s.activeFrameIdx]) s.frames[s.activeFrameIdx].duration = val;
        CTP.renderFramesModal();
      });
    }

    var loopBtn = document.getElementById("btnFrameLoop");
    if (loopBtn) {
      loopBtn.addEventListener("click", function () {
        loopAnim = !loopAnim;
        loopBtn.textContent = loopAnim ? "Loop: ON" : "Loop: OFF";
        loopBtn.classList.toggle("active", loopAnim);
      });
    }

    var sheetBtn = document.getElementById("btnExportSpriteSheet");
    if (sheetBtn) {
      sheetBtn.addEventListener("click", function () {
        CTP.syncActiveFrameFromEditor();
        var sheet = document.createElement("canvas");
        sheet.width = s.w * s.frames.length;
        sheet.height = s.h;
        var ctx = sheet.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        s.frames.forEach(function (f, i) {
          ctx.drawImage(renderFrameCanvas(f, s.w, s.h), i * s.w, 0);
        });
        sheet.toBlob(function (blob) {
          if (!blob) return;
          var u = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = u;
          a.download = "chicken_spritesheet_" + s.frames.length + "f.png";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
        }, "image/png");
      });
    }

    ["inpTextValue", "selTextMode", "inpTextScale", "chkTextOutline"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", CTP.updateTextPreview);
    });

    var placeTxt = document.getElementById("btnPlaceTextCenter");
    if (placeTxt) {
      placeTxt.addEventListener("click", function () {
        var built = buildTextCanvas(
          document.getElementById("inpTextValue").value,
          document.getElementById("selTextMode").value,
          document.getElementById("inpTextScale").value,
          document.getElementById("chkTextOutline").checked
        );
        CTP.pushHistory();
        var tx = Math.max(0, Math.floor((s.w - built.width) / 2));
        var ty = Math.max(0, Math.floor((s.h - built.height) / 2));
        CTP.getActiveLayer().ctx.drawImage(built, tx, ty);
        CTP.compositeLayers();
        CTP.saveState(false);
        document.getElementById("modalText").classList.remove("open");
      });
    }

    var stampTxt = document.getElementById("btnTextToStamp");
    if (stampTxt) {
      stampTxt.addEventListener("click", function () {
        var built = buildTextCanvas(
          document.getElementById("inpTextValue").value,
          document.getElementById("selTextMode").value,
          document.getElementById("inpTextScale").value,
          document.getElementById("chkTextOutline").checked
        );
        s.stampCanvas = built;
        s.clipboard = built;
        s.tool = "stamp";
        document.querySelectorAll("#toolsRow button[data-tool]").forEach(function (b) {
          b.classList.toggle("active", b.dataset.tool === "stamp");
        });
        document.getElementById("modalText").classList.remove("open");
      });
    }

    document.querySelectorAll(".imp-tab-btn").forEach(function (tab) {
      tab.addEventListener("click", function () {
        document.querySelectorAll(".imp-tab-btn").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        importMode = tab.dataset.mode;
        document.getElementById("impOptImage").style.display = importMode === "image" ? "flex" : "none";
        document.getElementById("impOptAtlas").style.display = importMode === "atlas" ? "flex" : "none";
        document.getElementById("impOptVideo").style.display = importMode === "video" ? "flex" : "none";
        document.getElementById("universalMediaInput").accept = importMode === "video" ? "video/*" : "image/*";
        setImportStatus("");
      });
    });

    var pickMedia = document.getElementById("btnPickMediaFile");
    var mediaInp = document.getElementById("universalMediaInput");
    if (pickMedia && mediaInp) {
      pickMedia.addEventListener("click", function () {
        mediaInp.value = "";
        mediaInp.click();
      });
      mediaInp.addEventListener("change", function (e) {
        var f = e.target.files && e.target.files[0];
        if (f) handleMediaFile(f);
      });
    }
  };
})();
