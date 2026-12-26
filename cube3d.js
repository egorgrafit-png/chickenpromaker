(function () {
  "use strict";

  var CTP = window.CTP || (window.CTP = {});
  var rotX = -0.45;
  var rotY = 0.65;
  var dragging = false;
  var moved = false;
  var lastX = 0;
  var lastY = 0;
  var selectedFace = "front";
  var projectedFaces = [];

  var FACE_LIST = [
    { key: "front", label: "Front", idx: [4, 5, 6, 7], normal: [0, 0, 1] },
    { key: "back", label: "Back", idx: [1, 0, 3, 2], normal: [0, 0, -1] },
    { key: "right", label: "Right", idx: [5, 1, 2, 6], normal: [1, 0, 0] },
    { key: "left", label: "Left", idx: [0, 4, 7, 3], normal: [-1, 0, 0] },
    { key: "top", label: "Top", idx: [0, 1, 5, 4], normal: [0, -1, 0] },
    { key: "bottom", label: "Bottom", idx: [7, 6, 2, 3], normal: [0, 1, 0] }
  ];

  var VERTS = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
  ];

  var faceSources = {
    front: "current",
    back: "current",
    top: "current",
    bottom: "current",
    left: "current",
    right: "current"
  };

  var slotCanvasCache = {};

  function getFaceTextureCanvas(faceKey) {
    var srcKey = faceSources[faceKey] || "current";
    if (srcKey === "current") {
      return document.getElementById("mainCanvas");
    }
    if (slotCanvasCache[srcKey]) {
      return slotCanvasCache[srcKey];
    }
    var slots = typeof CTP.getProjectSlots === "function" ? CTP.getProjectSlots() : [];
    var slotIdx = parseInt(String(srcKey).replace("slot_", ""), 10);
    var slot = slots[slotIdx];
    if (!slot || !slot.previewUrl) {
      return document.getElementById("mainCanvas");
    }
    var c = document.createElement("canvas");
    c.width = slot.w || 32;
    c.height = slot.h || 32;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    var img = new Image();
    img.onload = function () {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      CTP.render3DCube();
    };
    img.src = slot.previewUrl;
    slotCanvasCache[srcKey] = c;
    return c;
  }

  function rotateVec(x, y, z) {
    var cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    var x1 = x * cosY - z * sinY;
    var z1 = x * sinY + z * cosY;
    var y2 = y * cosX - z1 * sinX;
    var z2 = y * sinX + z1 * cosX;
    return [x1, y2, z2];
  }

  function pointInQuad(px, py, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i].x, yi = pts[i].y;
      var xj = pts[j].x, yj = pts[j].y;
      var intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / ((yj - yi) || 0.0001) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function drawTexturedTriangle(ctx, img, sx0, sy0, sx1, sy1, sx2, sy2, dx0, dy0, dx1, dy1, dx2, dy2) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dx0, dy0);
    ctx.lineTo(dx1, dy1);
    ctx.lineTo(dx2, dy2);
    ctx.closePath();
    ctx.clip();

    var denom = (sx0 - sx2) * (sy1 - sy2) - (sx1 - sx2) * (sy0 - sy2);
    if (Math.abs(denom) < 0.0001) {
      ctx.restore();
      return;
    }
    var m11 = ((dx0 - dx2) * (sy1 - sy2) - (dx1 - dx2) * (sy0 - sy2)) / denom;
    var m12 = ((dy0 - dy2) * (sy1 - sy2) - (dy1 - dy2) * (sy0 - sy2)) / denom;
    var m21 = ((dx1 - dx2) * (sx0 - sx2) - (dx0 - dx2) * (sx1 - sx2)) / denom;
    var m22 = ((dy1 - dy2) * (sx0 - sx2) - (dy0 - dy2) * (sx1 - sx2)) / denom;
    var dx = dx2 - m11 * sx2 - m21 * sy2;
    var dy = dy2 - m12 * sx2 - m22 * sy2;

    ctx.transform(m11, m12, m21, m22, dx, dy);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  function drawTexturedQuad(ctx, img, p0, p1, p2, p3, shade) {
    var w = img.width || 32;
    var h = img.height || 32;
    drawTexturedTriangle(ctx, img, 0, 0, w, 0, w, h, p0.x, p0.y, p1.x, p1.y, p2.x, p2.y);
    drawTexturedTriangle(ctx, img, 0, 0, w, h, 0, h, p0.x, p0.y, p2.x, p2.y, p3.x, p3.y);

    if (shade < 0.99) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fillStyle = "rgba(0,0,0," + (1 - shade).toFixed(2) + ")";
      ctx.fill();
      ctx.restore();
    }
  }

  CTP.render3DCube = function () {
    var c = document.getElementById("cubeCanvas");
    if (!c) return;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);

    var cx = c.width / 2;
    var cy = c.height / 2;
    var size = 66;
    var camDist = 3.8;

    var projVerts = VERTS.map(function (v) {
      var r = rotateVec(v[0], v[1], v[2]);
      var scale = camDist / (camDist - r[2]);
      return {
        x: cx + r[0] * size * scale,
        y: cy + r[1] * size * scale,
        z: r[2],
        wx: r[0],
        wy: r[1],
        wz: r[2]
      };
    });

    var lightDir = [-0.35, -0.65, 0.72];
    var lLen = Math.hypot(lightDir[0], lightDir[1], lightDir[2]);
    lightDir = [lightDir[0] / lLen, lightDir[1] / lLen, lightDir[2] / lLen];

    var visible = [];
    FACE_LIST.forEach(function (f) {
      var nRot = rotateVec(f.normal[0], f.normal[1], f.normal[2]);
      var p0 = projVerts[f.idx[0]];
      var p1 = projVerts[f.idx[1]];
      var p2 = projVerts[f.idx[2]];
      var p3 = projVerts[f.idx[3]];

      var avgZ = (p0.z + p1.z + p2.z + p3.z) / 4;
      var viewVec = [-((p0.wx + p2.wx) / 2), -((p0.wy + p2.wy) / 2), camDist - avgZ];
      var dotView = nRot[0] * viewVec[0] + nRot[1] * viewVec[1] + nRot[2] * viewVec[2];

      if (dotView <= 0) return;

      var ndotl = Math.max(0, nRot[0] * lightDir[0] + nRot[1] * lightDir[1] + nRot[2] * lightDir[2]);
      var shade = 0.56 + ndotl * 0.44;
      visible.push({
        key: f.key,
        label: f.label,
        pts: [p0, p1, p2, p3],
        avgZ: avgZ,
        shade: shade
      });
    });

    visible.sort(function (a, b) {
      return a.avgZ - b.avgZ;
    });

    projectedFaces = visible;

    visible.forEach(function (item) {
      var tex = getFaceTextureCanvas(item.key);
      if (tex) {
        drawTexturedQuad(ctx, tex, item.pts[0], item.pts[1], item.pts[2], item.pts[3], item.shade);
      }
      ctx.beginPath();
      ctx.moveTo(item.pts[0].x, item.pts[0].y);
      ctx.lineTo(item.pts[1].x, item.pts[1].y);
      ctx.lineTo(item.pts[2].x, item.pts[2].y);
      ctx.lineTo(item.pts[3].x, item.pts[3].y);
      ctx.closePath();
      ctx.strokeStyle = item.key === selectedFace ? "#f59e0b" : "rgba(255,255,255,0.22)";
      ctx.lineWidth = item.key === selectedFace ? 2 : 1;
      ctx.stroke();
    });
  };

  CTP.populateCubeTextureSelect = function () {
    var sel = document.getElementById("cubeFaceTexSelect");
    if (!sel) return;
    sel.innerHTML = '<option value="current">Current Active Canvas</option>';
    var slots = typeof CTP.getProjectSlots === "function" ? CTP.getProjectSlots() : [];
    slots.forEach(function (sl, idx) {
      if (!sl) return;
      var opt = document.createElement("option");
      opt.value = "slot_" + idx;
      opt.textContent = "#" + (idx + 1) + " " + (sl.title || "Project") + " (" + sl.w + "x" + sl.h + ")";
      sel.appendChild(opt);
    });
    sel.value = faceSources[selectedFace] || "current";
  };

  function selectCubeFace(faceKey) {
    selectedFace = faceKey;
    document.querySelectorAll(".cube-face-btn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.face === faceKey);
    });
    var sel = document.getElementById("cubeFaceTexSelect");
    if (sel) sel.value = faceSources[faceKey] || "current";
    CTP.render3DCube();
  }

  CTP.open3DCubeModal = function () {
    slotCanvasCache = {};
    CTP.populateCubeTextureSelect();
    selectCubeFace(selectedFace);
    CTP.openModal("modalCube");
    CTP.render3DCube();
  };

  CTP.init3DCube = function () {
    var c = document.getElementById("cubeCanvas");
    if (c) {
      c.addEventListener("pointerdown", function (e) {
        dragging = true;
        moved = false;
        lastX = e.clientX;
        lastY = e.clientY;
        c.setPointerCapture(e.pointerId);
      });

      c.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        var dx = e.clientX - lastX;
        var dy = e.clientY - lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
        rotY += dx * 0.015;
        rotX += dy * 0.015;
        lastX = e.clientX;
        lastY = e.clientY;
        CTP.render3DCube();
      });

      c.addEventListener("pointerup", function (e) {
        if (!dragging) return;
        dragging = false;
        if (!moved) {
          var rect = c.getBoundingClientRect();
          var px = ((e.clientX - rect.left) / rect.width) * c.width;
          var py = ((e.clientY - rect.top) / rect.height) * c.height;
          for (var i = projectedFaces.length - 1; i >= 0; i--) {
            if (pointInQuad(px, py, projectedFaces[i].pts)) {
              selectCubeFace(projectedFaces[i].key);
              break;
            }
          }
        }
      });
    }

    document.querySelectorAll(".cube-face-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectCubeFace(btn.dataset.face);
      });
    });

    var texSel = document.getElementById("cubeFaceTexSelect");
    if (texSel) {
      texSel.addEventListener("change", function () {
        faceSources[selectedFace] = texSel.value;
        delete slotCanvasCache[texSel.value];
        CTP.render3DCube();
      });
    }

    var applyAllBtn = document.getElementById("btnCubeApplyAll");
    if (applyAllBtn) {
      applyAllBtn.addEventListener("click", function () {
        var val = (texSel && texSel.value) || "current";
        FACE_LIST.forEach(function (f) {
          faceSources[f.key] = val;
        });
        CTP.render3DCube();
        CTP.showToast("Applied to all 6 sides");
      });
    }
  };
})();
