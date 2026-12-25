(function () {
  var selectedMode = "image";

  function buildImportModalDOM() {
    if (document.getElementById("modalMediaImport")) return;

    var modal = document.createElement("div");
    modal.id = "modalMediaImport";
    modal.className = "modal-backdrop";
    modal.innerHTML =
      '<div class="modal-card">' +
        '<div class="modal-head">' +
          '<h3>Import Media</h3>' +
          '<button data-close="modalMediaImport">X</button>' +
        '</div>' +
        '<div style="display:flex;gap:5px;">' +
          '<button class="imp-tab-btn active" data-mode="image" style="flex:1;">Image</button>' +
          '<button class="imp-tab-btn" data-mode="atlas" style="flex:1;">Atlas (Grid)</button>' +
          '<button class="imp-tab-btn" data-mode="video" style="flex:1;">Video</button>' +
        '</div>' +
        '<div id="impOptImage" style="display:flex;flex-direction:column;gap:6px;font-size:11px;color:#cbd5e1;">' +
          '<label style="display:flex;align-items:center;gap:6px;">' +
            '<input type="checkbox" id="chkImpNewLayer" checked /> Import as a new layer' +
          '</label>' +
          '<span style="color:#94a3b8;">Supports PNG, JPG, WebP, GIF (first frame).</span>' +
        '</div>' +
        '<div id="impOptAtlas" style="display:none;flex-direction:column;gap:6px;font-size:11px;color:#cbd5e1;">' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<label>Cols: <input type="number" id="inpAtlasCols" min="1" max="64" value="4" style="width:56px;" /></label>' +
            '<label>Rows: <input type="number" id="inpAtlasRows" min="1" max="64" value="1" style="width:56px;" /></label>' +
            '<label>FPS: <input type="number" id="inpAtlasFps" min="1" max="60" value="10" style="width:56px;" /></label>' +
          '</div>' +
          '<label style="display:flex;align-items:center;gap:6px;">' +
            '<input type="checkbox" id="chkAtlasReplace" /> Replace existing frames' +
          '</label>' +
          '<span style="color:#94a3b8;">Slices sprite sheet left-to-right into Animation Frames.</span>' +
        '</div>' +
        '<div id="impOptVideo" style="display:none;flex-direction:column;gap:6px;font-size:11px;color:#cbd5e1;">' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
            '<label>Capture FPS: <input type="number" id="inpVideoFps" min="1" max="30" value="8" style="width:56px;" /></label>' +
            '<label>Max Frames: <input type="number" id="inpVideoMaxFrames" min="2" max="90" value="32" style="width:60px;" /></label>' +
          '</div>' +
          '<label style="display:flex;align-items:center;gap:6px;">' +
            '<input type="checkbox" id="chkVideoReplace" checked /> Replace existing frames' +
          '</label>' +
          '<span style="color:#94a3b8;">Extracts crisp pixel frames from MP4 / WebM / MOV locally on your device.</span>' +
        '</div>' +
        '<div id="impProgressText" style="font-size:11px;color:#38bdf8;min-height:16px;"></div>' +
        '<button id="btnPickMediaFile" class="primary" style="width:100%;">Choose File...</button>' +
        '<input type="file" id="universalMediaInput" accept="image/*" style="display:none;" />' +
      '</div>';

    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) modal.classList.remove("open");
    });
    modal.querySelector('[data-close="modalMediaImport"]').addEventListener("click", function () {
      modal.classList.remove("open");
    });

    var tabs = modal.querySelectorAll(".imp-tab-btn");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        selectedMode = tab.dataset.mode;

        document.getElementById("impOptImage").style.display = selectedMode === "image" ? "flex" : "none";
        document.getElementById("impOptAtlas").style.display = selectedMode === "atlas" ? "flex" : "none";
        document.getElementById("impOptVideo").style.display = selectedMode === "video" ? "flex" : "none";

        var fileInp = document.getElementById("universalMediaInput");
        fileInp.accept = selectedMode === "video" ? "video/*" : "image/*";
        document.getElementById("impProgressText").textContent = "";
      });
    });

    document.getElementById("btnPickMediaFile").addEventListener("click", function () {
      var fileInp = document.getElementById("universalMediaInput");
      fileInp.value = "";
      fileInp.click();
    });

    document.getElementById("universalMediaInput").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      if (selectedMode === "image") {
        handleImageImport(file);
      } else if (selectedMode === "atlas") {
        handleAtlasImport(file);
      } else if (selectedMode === "video") {
        handleVideoImport(file);
      }
    });
  }

  function loadImageFromFile(file, callback) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      callback(img);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      setStatus("Failed to load image file.", true);
    };
    img.src = url;
  }

  function setStatus(msg, isError) {
    var el = document.getElementById("impProgressText");
    if (!el) return;
    el.style.color = isError ? "#f87171" : "#38bdf8";
    el.textContent = msg;
  }

  function isCanvasCompletelyTransparent(canvas) {
    var ctx = canvas.getContext("2d");
    var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (var i = 3; i < data.length; i += 4) {
      if (data[i] > 0) return false;
    }
    return true;
  }

  function handleImageImport(file) {
    setStatus("Importing image...");
    loadImageFromFile(file, function (img) {
      if (!window.AppState) return;
      var asNewLayer = document.getElementById("chkImpNewLayer").checked;
      if (asNewLayer && AppState.layers.length < 8 && typeof createLayerObject === "function") {
        var nl = createLayerObject("Import " + (AppState.layers.length + 1), AppState.width, AppState.height);
        AppState.layers.push(nl);
        AppState.activeLayerIdx = AppState.layers.length - 1;
      }
      var targetLayer = AppState.layers[AppState.activeLayerIdx];
      if (!targetLayer) return;

      targetLayer.ctx.imageSmoothingEnabled = false;
      targetLayer.ctx.drawImage(img, 0, 0, AppState.width, AppState.height);

      if (typeof pushHistory === "function") pushHistory();
      if (typeof renderLayersUI === "function") renderLayersUI();
      if (typeof compositeLayers === "function") compositeLayers();

      setStatus("Done!");
      document.getElementById("modalMediaImport").classList.remove("open");
    });
  }

  function handleAtlasImport(file) {
    setStatus("Slicing atlas...");
    loadImageFromFile(file, function (img) {
      var cols = Math.max(1, Math.min(64, parseInt(document.getElementById("inpAtlasCols").value, 10) || 4));
      var rows = Math.max(1, Math.min(64, parseInt(document.getElementById("inpAtlasRows").value, 10) || 1));
      var fps = Math.max(1, Math.min(60, parseInt(document.getElementById("inpAtlasFps").value, 10) || 10));
      var replaceAll = document.getElementById("chkAtlasReplace").checked;

      var cellW = Math.floor(img.width / cols);
      var cellH = Math.floor(img.height / rows);
      if (cellW < 1 || cellH < 1) {
        setStatus("Grid exceeds image resolution.", true);
        return;
      }

      var extracted = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var frameC = document.createElement("canvas");
          frameC.width = AppState.width;
          frameC.height = AppState.height;
          var fCtx = frameC.getContext("2d");
          fCtx.imageSmoothingEnabled = false;
          fCtx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, AppState.width, AppState.height);
          if (!isCanvasCompletelyTransparent(frameC)) {
            extracted.push(frameC);
          }
        }
      }

      if (!extracted.length) {
        setStatus("No non-empty frames found in atlas.", true);
        return;
      }

      if (typeof window.importFramesBatch === "function") {
        window.importFramesBatch(extracted, fps, replaceAll);
      }

      setStatus("Imported " + extracted.length + " frames!");
      document.getElementById("modalMediaImport").classList.remove("open");
      var framesModal = document.getElementById("modalFrames");
      if (framesModal) framesModal.classList.add("open");
    });
  }

  function handleVideoImport(file) {
    var fps = Math.max(1, Math.min(30, parseInt(document.getElementById("inpVideoFps").value, 10) || 8));
    var maxFrames = Math.max(2, Math.min(90, parseInt(document.getElementById("inpVideoMaxFrames").value, 10) || 32));
    var replaceAll = document.getElementById("chkVideoReplace").checked;

    var url = URL.createObjectURL(file);
    var video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;

    setStatus("Reading video metadata...");

    video.onloadedmetadata = function () {
      var duration = video.duration;
      if (!duration || !isFinite(duration) || duration <= 0) {
        URL.revokeObjectURL(url);
        setStatus("Invalid video duration.", true);
        return;
      }

      var step = 1 / fps;
      var totalPossible = Math.floor(duration / step);
      var count = Math.max(1, Math.min(maxFrames, totalPossible || 1));
      var captured = [];
      var currentIdx = 0;

      function captureNext() {
        if (currentIdx >= count) {
          URL.revokeObjectURL(url);
          if (captured.length && typeof window.importFramesBatch === "function") {
            window.importFramesBatch(captured, fps, replaceAll);
          }
          setStatus("Extracted " + captured.length + " frames!");
          document.getElementById("modalMediaImport").classList.remove("open");
          var framesModal = document.getElementById("modalFrames");
          if (framesModal) framesModal.classList.add("open");
          return;
        }

        var targetTime = Math.min(duration - 0.01, currentIdx * step);
        setStatus("Extracting frame " + (currentIdx + 1) + " / " + count + "...");
        video.currentTime = Math.max(0, targetTime);
      }

      video.onseeked = function () {
        var fc = document.createElement("canvas");
        fc.width = AppState.width;
        fc.height = AppState.height;
        var fCtx = fc.getContext("2d");
        fCtx.imageSmoothingEnabled = false;
        fCtx.drawImage(video, 0, 0, AppState.width, AppState.height);
        captured.push(fc);
        currentIdx++;
        captureNext();
      };

      video.onerror = function () {
        URL.revokeObjectURL(url);
        setStatus("Error decoding video frame.", true);
      };

      captureNext();
    };

    video.onerror = function () {
      URL.revokeObjectURL(url);
      setStatus("Unsupported video format on this browser.", true);
    };
  }

  window.initMediaImport = function () {
    buildImportModalDOM();
    var btnImport = document.getElementById("btnImport");
    if (btnImport) {
      var cloned = btnImport.cloneNode(true);
      btnImport.parentNode.replaceChild(cloned, btnImport);
      cloned.addEventListener("click", function () {
        setStatus("");
        document.getElementById("modalMediaImport").classList.add("open");
      });
      if (typeof window.hydrateAtlasButtons === "function") {
        window.hydrateAtlasButtons();
      }
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(window.initMediaImport, 120);
    });
  } else {
    setTimeout(window.initMediaImport, 120);
  }
})();
