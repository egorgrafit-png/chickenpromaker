(function () {
  var PIXEL_FONT_5X5 = {
    "A": ["01110", "10001", "11111", "10001", "10001"],
    "B": ["11110", "10001", "11110", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "11110", "10000", "11111"],
    "F": ["11111", "10000", "11110", "10000", "10000"],
    "G": ["01111", "10000", "10111", "10001", "01111"],
    "H": ["10001", "10001", "11111", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "10010", "01100"],
    "K": ["10001", "10010", "11100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001"],
    "O": ["01110", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "11110", "10000", "10000"],
    "Q": ["01110", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "11110", "10010", "10001"],
    "S": ["01111", "10000", "01110", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10101", "11011", "10001"],
    "X": ["10001", "01010", "00100", "01010", "10001"],
    "Y": ["10001", "01010", "00100", "00100", "00100"],
    "Z": ["11111", "00010", "00100", "01000", "11111"],
    "0": ["01110", "10011", "10101", "11001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00110", "01000", "11111"],
    "3": ["11110", "00001", "01110", "00001", "11110"],
    "4": ["10010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "11110"],
    "6": ["01110", "10000", "11110", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "00100"],
    "8": ["01110", "10001", "01110", "10001", "01110"],
    "9": ["01110", "10001", "01111", "00001", "01110"],
    "!": ["00100", "00100", "00100", "00000", "00100"],
    "?": ["01110", "10001", "00110", "00000", "00100"],
    "+": ["00000", "00100", "01110", "00100", "00000"],
    "-": ["00000", "00000", "01110", "00000", "00000"],
    ":": ["00000", "00100", "00000", "00100", "00000"],
    ".": ["00000", "00000", "00000", "00000", "00100"],
    " ": ["00000", "00000", "00000", "00000", "00000"]
  };

  function buildTextCanvas(txt, mode, scale, outline) {
    var clean = (txt || "CHICKEN").trim() || "CHICKEN";
    var sc = Math.max(1, Math.min(8, parseInt(scale, 10) || 1));

    if (mode === "pixel") {
      var upper = clean.toUpperCase();
      var charW = 5;
      var charH = 5;
      var gap = 1;
      var pad = outline ? 1 : 0;
      var totalW = (upper.length * (charW + gap) - gap + pad * 2) * sc;
      var totalH = (charH + pad * 2) * sc;

      var c = document.createElement("canvas");
      c.width = Math.max(1, totalW);
      c.height = Math.max(1, totalH);
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      if (outline) {
        ctx.fillStyle = "#0b0f19";
        for (var i = 0; i < upper.length; i++) {
          var glyph = PIXEL_FONT_5X5[upper[i]] || PIXEL_FONT_5X5[" "];
          var ox = pad + i * (charW + gap);
          for (var gy = 0; gy < charH; gy++) {
            for (var gx = 0; gx < charW; gx++) {
              if (glyph[gy][gx] === "1") {
                for (var dy = -1; dy <= 1; dy++) {
                  for (var dx = -1; dx <= 1; dx++) {
                    ctx.fillRect((ox + gx + dx) * sc, (pad + gy + dy) * sc, sc, sc);
                  }
                }
              }
            }
          }
        }
      }

      ctx.fillStyle = window.rgbaToCss(APP.color);
      for (var j = 0; j < upper.length; j++) {
        var g2 = PIXEL_FONT_5X5[upper[j]] || PIXEL_FONT_5X5[" "];
        var ox2 = pad + j * (charW + gap);
        for (var y2 = 0; y2 < charH; y2++) {
          for (var x2 = 0; x2 < charW; x2++) {
            if (g2[y2][x2] === "1") {
              ctx.fillRect((ox2 + x2) * sc, (pad + y2) * sc, sc, sc);
            }
          }
        }
      }
      return c;
    }

    var fontSize = Math.max(8, sc * 8);
    var mc = document.createElement("canvas");
    var mctx = mc.getContext("2d");
    mctx.font = "bold " + fontSize + "px monospace";
    var w = Math.ceil(mctx.measureText(clean).width) + 4;
    var h = fontSize + 4;
    mc.width = Math.max(1, w);
    mc.height = Math.max(1, h);
    mctx.imageSmoothingEnabled = false;
    mctx.font = "bold " + fontSize + "px monospace";
    mctx.textBaseline = "top";
    if (outline) {
      mctx.fillStyle = "#0b0f19";
      mctx.fillText(clean, 1, 2);
      mctx.fillText(clean, 3, 2);
      mctx.fillText(clean, 2, 1);
      mctx.fillText(clean, 2, 3);
    }
    mctx.fillStyle = window.rgbaToCss(APP.color);
    mctx.fillText(clean, 2, 2);
    return mc;
  }

  function updateTextPreview() {
    var inp = document.getElementById("inpTextValue");
    var modeSel = document.getElementById("selTextMode");
    var scaleInp = document.getElementById("inpTextScale");
    var outChk = document.getElementById("chkTextOutline");
    var prev = document.getElementById("textPreviewCanvas");
    if (!inp || !prev) return;

    var built = buildTextCanvas(
      inp.value,
      modeSel ? modeSel.value : "pixel",
      scaleInp ? scaleInp.value : 1,
      outChk ? outChk.checked : true
    );
    var pctx = prev.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, prev.width, prev.height);
    var fit = Math.min(prev.width / built.width, prev.height / built.height, 4);
    var dw = Math.max(1, Math.round(built.width * fit));
    var dh = Math.max(1, Math.round(built.height * fit));
    pctx.drawImage(built, Math.floor((prev.width - dw) / 2), Math.floor((prev.height - dh) / 2), dw, dh);
  }

  function initTextToolModal() {
    var topRow = document.getElementById("topActionsRow");
    if (topRow && !document.getElementById("btnOpenText")) {
      var btn = document.createElement("button");
      btn.id = "btnOpenText";
      btn.textContent = "Text & Font";
      btn.addEventListener("click", function () {
        updateTextPreview();
        document.getElementById("modalText").classList.add("open");
      });
      topRow.appendChild(btn);
    }

    if (document.getElementById("modalText")) return;

    var modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.id = "modalText";
    modal.innerHTML =
      '<div class="modal-card">' +
        '<div class="modal-head">' +
          '<h3>Pixel Text & Stamp</h3>' +
          '<button data-close="modalText">X</button>' +
        '</div>' +
        '<input type="text" id="inpTextValue" value="CHICKEN" maxlength="24" placeholder="Enter text...">' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
          '<select id="selTextMode">' +
            '<option value="pixel">5x5 Bitmap Pixel Font</option>' +
            '<option value="mono">Smooth Monospace</option>' +
          '</select>' +
          '<label style="font-size:11px;display:flex;align-items:center;gap:4px;">Scale: <input type="number" id="inpTextScale" min="1" max="8" value="1" style="width:48px;"></label>' +
          '<label style="font-size:11px;display:flex;align-items:center;gap:4px;"><input type="checkbox" id="chkTextOutline" checked> Outline</label>' +
        '</div>' +
        '<canvas id="textPreviewCanvas" width="240" height="64" style="width:100%;height:64px;background:#070a12;border:1px solid #334155;border-radius:6px;image-rendering:pixelated;"></canvas>' +
        '<div style="display:flex;gap:6px;">' +
          '<button id="btnPlaceTextCenter" class="primary" style="flex:1;">Place on Canvas</button>' +
          '<button id="btnTextToStamp" style="flex:1;">Load as Stamp</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) modal.classList.remove("open");
    });
    modal.querySelector('[data-close="modalText"]').addEventListener("click", function () {
      modal.classList.remove("open");
    });

    ["inpTextValue", "selTextMode", "inpTextScale", "chkTextOutline"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", updateTextPreview);
    });

    document.getElementById("btnPlaceTextCenter").addEventListener("click", function () {
      var built = buildTextCanvas(
        document.getElementById("inpTextValue").value,
        document.getElementById("selTextMode").value,
        document.getElementById("inpTextScale").value,
        document.getElementById("chkTextOutline").checked
      );
      window.pushHistory();
      var tx = Math.max(0, Math.floor((APP.w - built.width) / 2));
      var ty = Math.max(0, Math.floor((APP.h - built.height) / 2));
      window.getActiveLayer().ctx.drawImage(built, tx, ty);
      window.compositeLayers();
      window.saveState(false);
      modal.classList.remove("open");
    });

    document.getElementById("btnTextToStamp").addEventListener("click", function () {
      var built = buildTextCanvas(
        document.getElementById("inpTextValue").value,
        document.getElementById("selTextMode").value,
        document.getElementById("inpTextScale").value,
        document.getElementById("chkTextOutline").checked
      );
      APP.stampData = built;
      APP.clipboard = built;
      APP.tool = "stamp";
      document.querySelectorAll("#toolsRow button").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-tool") === "stamp");
      });
      modal.classList.remove("open");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTextToolModal);
  } else {
    initTextToolModal();
  }
})();
