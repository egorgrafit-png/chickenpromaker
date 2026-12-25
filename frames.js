(function () {
  var frames = [];
  var activeFrameIdx = 0;
  var copiedFrame = null;
  var isPlaying = false;
  var playTimer = null;
  var animFps = 10;
  var loopAnim = true;

  function cloneLayerData(layer) {
    var c = document.createElement("canvas");
    c.width = layer.canvas.width;
    c.height = layer.canvas.height;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(layer.canvas, 0, 0);
    return {
      id: layer.id || ("l_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
      name: layer.name || "Layer",
      visible: layer.visible !== false,
      opacity: typeof layer.opacity === "number" ? layer.opacity : 1,
      canvas: c,
      ctx: ctx
    };
  }

  function snapshotCurrentState(durationMs) {
    if (!window.AppState || !Array.isArray(AppState.layers)) return null;
    return {
      duration: durationMs || Math.round(1000 / animFps),
      layers: AppState.layers.map(cloneLayerData)
    };
  }

  function syncActiveFrameFromEditor() {
    if (!frames.length) {
      var snap = snapshotCurrentState();
      if (snap) frames.push(snap);
      activeFrameIdx = 0;
      return;
    }
    var cur = frames[activeFrameIdx];
    var dur = cur ? cur.duration : Math.round(1000 / animFps);
    var updated = snapshotCurrentState(dur);
    if (updated) frames[activeFrameIdx] = updated;
  }

  function loadFrameIntoEditor(idx) {
    if (idx < 0 || idx >= frames.length) return;
    activeFrameIdx = idx;
    var f = frames[idx];
    AppState.layers = f.layers.map(cloneLayerData);
    if (AppState.activeLayerIdx >= AppState.layers.length) {
      AppState.activeLayerIdx = Math.max(0, AppState.layers.length - 1);
    }
    if (typeof renderLayersUI === "function") renderLayersUI();
    if (typeof compositeLayers === "function") compositeLayers();
  }

  function renderFrameToCanvas(frameObj, w, h) {
    var out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    frameObj.layers.forEach(function (l) {
      if (l.visible === false) return;
      ctx.save();
      ctx.globalAlpha = typeof l.opacity === "number" ? l.opacity : 1;
      ctx.drawImage(l.canvas, 0, 0, w, h);
      ctx.restore();
    });
    return out;
  }

  window.drawOnionSkins = function () {
    var onion = document.getElementById("onionCanvas");
    if (!onion || !window.AppState) return;
    onion.width = AppState.width;
    onion.height = AppState.height;
    var ctx = onion.getContext("2d");
    ctx.clearRect(0, 0, onion.width, onion.height);
    if (isPlaying || frames.length < 2) return;

    ctx.imageSmoothingEnabled = false;
    var prev2 = activeFrameIdx - 2;
    if (prev2 >= 0 && frames[prev2]) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.drawImage(renderFrameToCanvas(frames[prev2], AppState.width, AppState.height), 0, 0);
      ctx.restore();
    }
    var prev1 = activeFrameIdx - 1;
    if (prev1 >= 0 && frames[prev1]) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(renderFrameToCanvas(frames[prev1], AppState.width, AppState.height), 0, 0);
      ctx.restore();
    }
  };

  window.syncFrameAfterEdit = function () {
    syncActiveFrameFromEditor();
    window.drawOnionSkins();
  };

  window.importFramesBatch = function (canvasList, targetFps, replaceAll) {
    if (!Array.isArray(canvasList) || !canvasList.length || !window.AppState) return;
    stopPlayback();
    syncActiveFrameFromEditor();

    if (typeof targetFps === "number" && targetFps >= 1 && targetFps <= 60) {
      animFps = targetFps;
    }
    var dur = Math.round(1000 / animFps);

    var imported = canvasList.map(function (srcCanvas, i) {
      var c = document.createElement("canvas");
      c.width = AppState.width;
      c.height = AppState.height;
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(srcCanvas, 0, 0, AppState.width, AppState.height);
      return {
        duration: dur,
        layers: [{
          id: "imp_" + Date.now() + "_" + i,
          name: "Frame " + (i + 1),
          visible: true,
          opacity: 1,
          canvas: c,
          ctx: ctx
        }]
      };
    });

    if (replaceAll) {
      frames = imported;
      loadFrameIntoEditor(0);
    } else {
      var insertPos = activeFrameIdx + 1;
      Array.prototype.splice.apply(frames, [insertPos, 0].concat(imported));
      loadFrameIntoEditor(insertPos);
    }

    if (typeof pushHistory === "function") pushHistory();
    renderFramesModal();
  };

  function stopPlayback() {
    isPlaying = false;
    if (playTimer) {
      clearTimeout(playTimer);
      playTimer = null;
    }
    var btn = document.getElementById("btnFramePlay");
    if (btn) btn.textContent = "Play";
    window.drawOnionSkins();
  }

  function stepPlayback() {
    if (!isPlaying || !frames.length) return;
    var nextIdx = activeFrameIdx + 1;
    if (nextIdx >= frames.length) {
      if (!loopAnim) {
        stopPlayback();
        renderFramesModal();
        return;
      }
      nextIdx = 0;
    }
    loadFrameIntoEditor(nextIdx);
    renderFramesModal();
    var delay = (frames[activeFrameIdx] && frames[activeFrameIdx].duration) || Math.round(1000 / animFps);
    playTimer = setTimeout(stepPlayback, Math.max(16, delay));
  }

  function togglePlayback() {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    syncActiveFrameFromEditor();
    if (frames.length < 2) return;
    isPlaying = true;
    var btn = document.getElementById("btnFramePlay");
    if (btn) btn.textContent = "Pause";
    window.drawOnionSkins();
    var delay = (frames[activeFrameIdx] && frames[activeFrameIdx].duration) || Math.round(1000 / animFps);
    playTimer = setTimeout(stepPlayback, Math.max(16, delay));
  }

  function exportSpriteSheet() {
    syncActiveFrameFromEditor();
    if (!frames.length || !window.AppState) return;
    var w = AppState.width;
    var h = AppState.height;
    var sheet = document.createElement("canvas");
    sheet.width = w * frames.length;
    sheet.height = h;
    var ctx = sheet.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    frames.forEach(function (f, idx) {
      ctx.drawImage(renderFrameToCanvas(f, w, h), idx * w, 0);
    });
    sheet.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "chicken_spritesheet_" + frames.length + "f_" + w + "x" + h + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    }, "image/png");
  }

  function buildFramesModalDOM() {
    if (document.getElementById("modalFrames")) return;
    var modal = document.createElement("div");
    modal.id = "modalFrames";
    modal.className = "modal-backdrop";
    modal.innerHTML =
      '<div class="modal-card">' +
        '<div class="modal-head">' +
          '<h3>Animation Frames (Onion Skin 65% / 25%)</h3>' +
          '<button data-close="modalFrames">X</button>' +
        '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
          '<button id="btnFramePlay" class="success" style="flex:1;">Play</button>' +
          '<button id="btnFrameAdd" class="primary">+ Blank</button>' +
          '<button id="btnFrameDup">Duplicate</button>' +
        '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
          '<button id="btnFrameCopy" style="flex:1;">Copy</button>' +
          '<button id="btnFrameCut" style="flex:1;">Cut</button>' +
          '<button id="btnFramePaste" style="flex:1;">Paste</button>' +
          '<button id="btnFrameDel" class="danger">Del</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0f172a;padding:6px 8px;border-radius:6px;border:1px solid #334155;font-size:11px;">' +
          '<label>FPS: <input type="number" id="inpAnimFps" min="1" max="60" value="10" style="width:52px;" /></label>' +
          '<label>Frame ms: <input type="number" id="inpFrameMs" min="16" max="5000" step="10" value="100" style="width:66px;" /></label>' +
          '<button id="btnFrameLoop" class="active">Loop: ON</button>' +
        '</div>' +
        '<div id="framesStrip" style="display:flex;gap:6px;overflow-x:auto;padding:4px 0;"></div>' +
        '<button id="btnExportSpriteSheet" class="primary" style="width:100%;">Export Sprite Sheet PNG</button>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) {
        stopPlayback();
        modal.classList.remove("open");
      }
    });
    modal.querySelector('[data-close="modalFrames"]').addEventListener("click", function () {
      stopPlayback();
      modal.classList.remove("open");
    });

    document.getElementById("btnFramePlay").addEventListener("click", togglePlayback);

    document.getElementById("btnFrameAdd").addEventListener("click", function () {
      stopPlayback();
      syncActiveFrameFromEditor();
      var c = document.createElement("canvas");
      c.width = AppState.width;
      c.height = AppState.height;
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      var blankFrame = {
        duration: Math.round(1000 / animFps),
        layers: [{
          id: "l_" + Date.now(),
          name: "Layer 1",
          visible: true,
          opacity: 1,
          canvas: c,
          ctx: ctx
        }]
      };
      frames.splice(activeFrameIdx + 1, 0, blankFrame);
      loadFrameIntoEditor(activeFrameIdx + 1);
      renderFramesModal();
    });

    document.getElementById("btnFrameDup").addEventListener("click", function () {
      stopPlayback();
      syncActiveFrameFromEditor();
      var src = frames[activeFrameIdx];
      if (!src) return;
      var dup = {
        duration: src.duration,
        layers: src.layers.map(cloneLayerData)
      };
      frames.splice(activeFrameIdx + 1, 0, dup);
      loadFrameIntoEditor(activeFrameIdx + 1);
      renderFramesModal();
    });

    document.getElementById("btnFrameCopy").addEventListener("click", function () {
      syncActiveFrameFromEditor();
      var src = frames[activeFrameIdx];
      if (!src) return;
      copiedFrame = {
        duration: src.duration,
        layers: src.layers.map(cloneLayerData)
      };
    });

    document.getElementById("btnFrameCut").addEventListener("click", function () {
      stopPlayback();
      syncActiveFrameFromEditor();
      var src = frames[activeFrameIdx];
      if (!src) return;
      copiedFrame = {
        duration: src.duration,
        layers: src.layers.map(cloneLayerData)
      };
      if (frames.length > 1) {
        frames.splice(activeFrameIdx, 1);
        loadFrameIntoEditor(Math.min(activeFrameIdx, frames.length - 1));
      } else {
        AppState.layers.forEach(function (l) { l.ctx.clearRect(0, 0, AppState.width, AppState.height); });
        syncActiveFrameFromEditor();
        if (typeof compositeLayers === "function") compositeLayers();
      }
      renderFramesModal();
    });

    document.getElementById("btnFramePaste").addEventListener("click", function () {
      if (!copiedFrame) return;
      stopPlayback();
      syncActiveFrameFromEditor();
      var pasted = {
        duration: copiedFrame.duration,
        layers: copiedFrame.layers.map(cloneLayerData)
      };
      frames.splice(activeFrameIdx + 1, 0, pasted);
      loadFrameIntoEditor(activeFrameIdx + 1);
      renderFramesModal();
    });

    document.getElementById("btnFrameDel").addEventListener("click", function () {
      stopPlayback();
      if (frames.length <= 1) return;
      frames.splice(activeFrameIdx, 1);
      loadFrameIntoEditor(Math.min(activeFrameIdx, frames.length - 1));
      renderFramesModal();
    });

    document.getElementById("inpAnimFps").addEventListener("change", function (e) {
      var val = Math.max(1, Math.min(60, parseInt(e.target.value, 10) || 10));
      animFps = val;
      e.target.value = val;
      var defMs = Math.round(1000 / animFps);
      frames.forEach(function (f) { f.duration = defMs; });
      var msInp = document.getElementById("inpFrameMs");
      if (msInp) msInp.value = defMs;
      renderFramesModal();
    });

    document.getElementById("inpFrameMs").addEventListener("change", function (e) {
      var val = Math.max(16, Math.min(5000, parseInt(e.target.value, 10) || 100));
      e.target.value = val;
      if (frames[activeFrameIdx]) frames[activeFrameIdx].duration = val;
      renderFramesModal();
    });

    document.getElementById("btnFrameLoop").addEventListener("click", function (e) {
      loopAnim = !loopAnim;
      e.target.textContent = loopAnim ? "Loop: ON" : "Loop: OFF";
      e.target.classList.toggle("active", loopAnim);
    });

    document.getElementById("btnExportSpriteSheet").addEventListener("click", exportSpriteSheet);
  }

  function renderFramesModal() {
    syncActiveFrameFromEditor();
    var strip = document.getElementById("framesStrip");
    if (!strip) return;
    strip.innerHTML = "";

    var msInp = document.getElementById("inpFrameMs");
    if (msInp && frames[activeFrameIdx]) {
      msInp.value = frames[activeFrameIdx].duration;
    }

    frames.forEach(function (f, idx) {
      var card = document.createElement("div");
      card.style.cssText =
        "display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px;" +
        "border-radius:6px;background:#0f172a;cursor:pointer;flex-shrink:0;" +
        "border:2px solid " + (idx === activeFrameIdx ? "#f59e0b" : "#334155") + ";";

      var thumb = renderFrameToCanvas(f, 44, 44);
      thumb.style.cssText = "width:44px;height:44px;image-rendering:pixelated;background:#070a12;border-radius:4px;";
      var lbl = document.createElement("span");
      lbl.style.cssText = "font-size:10px;color:#cbd5e1;font-weight:700;";
      lbl.textContent = "#" + (idx + 1) + " (" + f.duration + "ms)";

      card.appendChild(thumb);
      card.appendChild(lbl);
      card.addEventListener("click", function () {
        stopPlayback();
        syncActiveFrameFromEditor();
        loadFrameIntoEditor(idx);
        renderFramesModal();
      });
      strip.appendChild(card);
    });
  }

  window.initFramesStudio = function () {
    buildFramesModalDOM();
    syncActiveFrameFromEditor();

    var topRow = document.getElementById("topActionsRow");
    if (topRow && !document.getElementById("btnOpenFrames")) {
      var btn = document.createElement("button");
      btn.id = "btnOpenFrames";
      btn.textContent = "Frames";
      btn.addEventListener("click", function () {
        syncActiveFrameFromEditor();
        renderFramesModal();
        document.getElementById("modalFrames").classList.add("open");
      });
      topRow.appendChild(btn);
      if (typeof window.hydrateAtlasButtons === "function") {
        window.hydrateAtlasButtons();
      }
    }
  };
})();
