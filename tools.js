/* Chicken TEXTURE Pro - Drawing Tools & Input Engine (tools.js) */
(function () {
  'use strict';

  const CTP = window.CTP;
  if (!CTP) return;

  // Color Helpers
  CTP.rgbaToHex = function (r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
  };

  CTP.hexToRgba = function (hex) {
    const clean = String(hex || '#ff0000').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16) || 0;
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
      a: 255
    };
  };

  CTP.setColor = function (r, g, b, a) {
    CTP.color = {
      r: Math.max(0, Math.min(255, r | 0)),
      g: Math.max(0, Math.min(255, g | 0)),
      b: Math.max(0, Math.min(255, b | 0)),
      a: a !== undefined ? Math.max(0, Math.min(255, a | 0)) : 255
    };
    const hex = CTP.rgbaToHex(CTP.color.r, CTP.color.g, CTP.color.b);
    const swatch = document.getElementById('activeColorSwatch');
    if (swatch) swatch.style.background = hex;
    const hexInput = document.getElementById('hexColorInput');
    if (hexInput && document.activeElement !== hexInput) hexInput.value = hex;
  };

  CTP.pushRecentColor = function () {
    const hex = CTP.rgbaToHex(CTP.color.r, CTP.color.g, CTP.color.b);
    const idx = CTP.recentColors.indexOf(hex);
    if (idx !== -1) CTP.recentColors.splice(idx, 1);
    CTP.recentColors.unshift(hex);
    if (CTP.recentColors.length > 16) CTP.recentColors.pop();
    if (typeof CTP.renderPaletteUI === 'function') CTP.renderPaletteUI();
  };

  CTP.getActiveLayer = function () {
    if (!CTP.layers || CTP.layers.length === 0) return null;
    if (CTP.activeLayerIdx < 0 || CTP.activeLayerIdx >= CTP.layers.length) {
      CTP.activeLayerIdx = CTP.layers.length - 1;
    }
    return CTP.layers[CTP.activeLayerIdx];
  };

  // Screen to Pixel Coordinate Conversion
  CTP.screenToPixel = function (clientX, clientY) {
    const mc = document.getElementById('mainCanvas');
    if (!mc) return { x: 0, y: 0 };
    const rect = mc.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: Math.floor((sx - CTP.panX) / CTP.zoom),
      y: Math.floor((sy - CTP.panY) / CTP.zoom)
    };
  };

  // Plot single pixel with optional Symmetry X & Selection Clip
  CTP.plotPixel = function (ctx, x, y, r, g, b, a, erase) {
    if (x < 0 || y < 0 || x >= CTP.w || y >= CTP.h) return;
    if (CTP.selection) {
      const s = CTP.selection;
      if (x < s.x || y < s.y || x >= s.x + s.w || y >= s.y + s.h) return;
    }
    if (erase) {
      ctx.clearRect(x, y, 1, 1);
    } else {
      ctx.fillStyle = `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  };

  // Apply Brush Stamp (Square or Circle, Size 1..16, Symmetry X)
  CTP.applyBrushAt = function (px, py, mode) {
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    const ctx = layer.ctx;
    const size = Math.max(1, Math.min(16, CTP.brushSize || 1));
    const half = Math.floor(size / 2);
    const shape = CTP.brushShape || 'square';

    const drawDot = (cx, cy) => {
      for (let dy = 0; dy < size; dy++) {
        for (let dx = 0; dx < size; dx++) {
          const tx = cx - half + dx;
          const ty = cy - half + dy;
          if (shape === 'circle' && size > 2) {
            const distSq = Math.pow(dx - (size - 1) / 2, 2) + Math.pow(dy - (size - 1) / 2, 2);
            if (distSq > Math.pow(size / 2, 2)) continue;
          }
          if (mode === 'airbrush') {
            const flow = (CTP.airbrushFlow || 50) / 100;
            if (Math.random() > flow * 0.45) continue;
            CTP.plotPixel(ctx, tx, ty, CTP.color.r, CTP.color.g, CTP.color.b, Math.max(40, CTP.color.a * 0.5), false);
          } else if (mode === 'spray') {
            if (Math.random() > 0.25) continue;
            CTP.plotPixel(ctx, tx, ty, CTP.color.r, CTP.color.g, CTP.color.b, CTP.color.a, false);
          } else if (mode === 'eraser') {
            CTP.plotPixel(ctx, tx, ty, 0, 0, 0, 0, true);
          } else if (mode === 'darken' || mode === 'lighten') {
            if (tx < 0 || ty < 0 || tx >= CTP.w || ty >= CTP.h) continue;
            const img = ctx.getImageData(tx, ty, 1, 1);
            const d = img.data;
            if (d[3] === 0) continue;
            const step = mode === 'lighten' ? 18 : -18;
            d[0] = Math.max(0, Math.min(255, d[0] + step));
            d[1] = Math.max(0, Math.min(255, d[1] + step));
            d[2] = Math.max(0, Math.min(255, d[2] + step));
            ctx.putImageData(img, tx, ty);
          } else if (mode === 'blur') {
            if (tx < 1 || ty < 1 || tx >= CTP.w - 1 || ty >= CTP.h - 1) continue;
            const area = ctx.getImageData(tx - 1, ty - 1, 3, 3).data;
            let sr = 0, sg = 0, sb = 0, sa = 0;
            for (let i = 0; i < area.length; i += 4) {
              sr += area[i]; sg += area[i + 1]; sb += area[i + 2]; sa += area[i + 3];
            }
            CTP.plotPixel(ctx, tx, ty, (sr / 9) | 0, (sg / 9) | 0, (sb / 9) | 0, (sa / 9) | 0, false);
          } else {
            CTP.plotPixel(ctx, tx, ty, CTP.color.r, CTP.color.g, CTP.color.b, CTP.color.a, false);
          }
        }
      }
    };

    drawDot(px, py);
    if (CTP.symX) {
      const mirrorX = (CTP.w - 1) - px;
      drawDot(mirrorX, py);
    }
  };

  // Bresenham Line Algorithm
  CTP.drawPixelLine = function (x0, y0, x1, y1, mode) {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1;
    let sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      CTP.applyBrushAt(x0, y0, mode);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };

  // Rectangle & Circle Primitives
  CTP.drawPixelRect = function (x0, y0, x1, y1, filled) {
    const minX = Math.max(0, Math.min(x0, x1));
    const maxX = Math.min(CTP.w - 1, Math.max(x0, x1));
    const minY = Math.max(0, Math.min(y0, y1));
    const maxY = Math.min(CTP.h - 1, Math.max(y0, y1));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (!filled && x !== minX && x !== maxX && y !== minY && y !== maxY) continue;
        CTP.applyBrushAt(x, y, 'pencil');
      }
    }
  };

  CTP.drawPixelCircle = function (x0, y0, x1, y1) {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const rx = Math.max(1, Math.abs(x1 - x0) / 2);
    const ry = Math.max(1, Math.abs(y1 - y0) / 2);
    const steps = Math.max(24, Math.ceil(Math.max(rx, ry) * 8));
    for (let i = 0; i < steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const px = Math.round(cx + Math.cos(ang) * rx);
      const py = Math.round(cy + Math.sin(ang) * ry);
      CTP.applyBrushAt(px, py, 'pencil');
    }
  };

  // Flood Fill (Bucket)
  CTP.floodFill = function (startX, startY) {
    if (startX < 0 || startY < 0 || startX >= CTP.w || startY >= CTP.h) return;
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    const img = layer.ctx.getImageData(0, 0, CTP.w, CTP.h);
    const d = img.data;
    const w = CTP.w;
    const h = CTP.h;

    const idx0 = (startY * w + startX) * 4;
    const tr = d[idx0], tg = d[idx0 + 1], tb = d[idx0 + 2], ta = d[idx0 + 3];
    const nr = CTP.color.r, ng = CTP.color.g, nb = CTP.color.b, na = CTP.color.a;

    if (tr === nr && tg === ng && tb === nb && ta === na) return;

    const visited = new Uint8Array(w * h);
    const stack = [[startX, startY]];

    while (stack.length > 0) {
      const [x, y] = stack.pop();
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      if (CTP.selection) {
        const s = CTP.selection;
        if (x < s.x || y < s.y || x >= s.x + s.w || y >= s.y + s.h) continue;
      }
      const pos = y * w + x;
      if (visited[pos]) continue;
      const idx = pos * 4;
      if (d[idx] !== tr || d[idx + 1] !== tg || d[idx + 2] !== tb || d[idx + 3] !== ta) continue;

      visited[pos] = 1;
      d[idx] = nr;
      d[idx + 1] = ng;
      d[idx + 2] = nb;
      d[idx + 3] = na;

      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }

    layer.ctx.putImageData(img, 0, 0);
  };

  // Replace All Matching Color on Active Layer
  CTP.replaceColor = function (startX, startY) {
    if (startX < 0 || startY < 0 || startX >= CTP.w || startY >= CTP.h) return;
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    const img = layer.ctx.getImageData(0, 0, CTP.w, CTP.h);
    const d = img.data;
    const idx0 = (startY * CTP.w + startX) * 4;
    const tr = d[idx0], tg = d[idx0 + 1], tb = d[idx0 + 2], ta = d[idx0 + 3];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] === tr && d[i + 1] === tg && d[i + 2] === tb && d[i + 3] === ta) {
        d[i] = CTP.color.r;
        d[i + 1] = CTP.color.g;
        d[i + 2] = CTP.color.b;
        d[i + 3] = CTP.color.a;
      }
    }
    layer.ctx.putImageData(img, 0, 0);
  };

  // Eyedropper (reads composite color)
  CTP.pickColorAt = function (px, py) {
    if (px < 0 || py < 0 || px >= CTP.w || py >= CTP.h) return;
    const comp = document.createElement('canvas');
    CTP.compositeToCanvas(comp, CTP.layers);
    const p = comp.getContext('2d').getImageData(px, py, 1, 1).data;
    if (p[3] > 0) {
      CTP.setColor(p[0], p[1], p[2], p[3]);
      CTP.pushRecentColor();
      CTP.toast('Цвет: ' + CTP.rgbaToHex(p[0], p[1], p[2]));
    }
  };

  // Selection, Clipboard (Copy/Paste/Clear) & Rotate 90°
  CTP.copySelection = function () {
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    const s = CTP.selection || { x: 0, y: 0, w: CTP.w, h: CTP.h };
    CTP.clipboard = layer.ctx.getImageData(s.x, s.y, s.w, s.h);
    CTP.stampData = CTP.clipboard;
    CTP.toast('Скопировано (' + s.w + 'x' + s.h + ')');
  };

  CTP.pasteClipboard = function () {
    const layer = CTP.getActiveLayer();
    if (!layer || !CTP.clipboard) {
      CTP.toast('Буфер обмена пуст');
      return;
    }
    CTP.pushHistory();
    const tx = CTP.selection ? CTP.selection.x : 0;
    const ty = CTP.selection ? CTP.selection.y : 0;
    layer.ctx.putImageData(CTP.clipboard, tx, ty);
    CTP.render();
    if (typeof CTP.syncCurrentFrame === 'function') CTP.syncCurrentFrame();
    CTP.toast('Вставлено на слой');
  };

  CTP.clearSelection = function () {
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    CTP.pushHistory();
    if (CTP.selection) {
      const s = CTP.selection;
      layer.ctx.clearRect(s.x, s.y, s.w, s.h);
    } else {
      layer.ctx.clearRect(0, 0, CTP.w, CTP.h);
    }
    CTP.render();
    if (typeof CTP.syncCurrentFrame === 'function') CTP.syncCurrentFrame();
  };

  CTP.deselect = function () {
    CTP.selection = null;
    CTP.render();
  };

  CTP.rotateActive90 = function () {
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    CTP.pushHistory();
    const s = CTP.selection || { x: 0, y: 0, w: CTP.w, h: CTP.h };
    const sub = document.createElement('canvas');
    sub.width = s.w;
    sub.height = s.h;
    sub.getContext('2d').drawImage(layer.canvas, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);

    const rot = document.createElement('canvas');
    rot.width = s.h;
    rot.height = s.w;
    const rCtx = rot.getContext('2d');
    rCtx.imageSmoothingEnabled = false;
    rCtx.translate(rot.width / 2, rot.height / 2);
    rCtx.rotate(Math.PI / 2);
    rCtx.drawImage(sub, -sub.width / 2, -sub.height / 2);

    layer.ctx.clearRect(s.x, s.y, s.w, s.h);
    layer.ctx.drawImage(rot, s.x, s.y);
    if (CTP.selection) {
      CTP.selection = {
        x: s.x,
        y: s.y,
        w: Math.min(CTP.w - s.x, s.h),
        h: Math.min(CTP.h - s.y, s.w)
      };
    }
    CTP.render();
    if (typeof CTP.syncCurrentFrame === 'function') CTP.syncCurrentFrame();
    CTP.toast('Поворот 90°');
  };

  // Pointer & Multi-Touch Handling (1 finger draw, 2 fingers pan/zoom, PC wheel/right-click)
  CTP.initToolsInput = function () {
    if (CTP._toolsInited) return;
    CTP._toolsInited = true;

    const mc = document.getElementById('mainCanvas');
    if (!mc) return;

    const pointers = new Map();
    let isDrawing = false;
    let isPanning = false;
    let startPx = { x: 0, y: 0 };
    let lastPx = { x: 0, y: 0 };
    let lastPanCenter = { x: 0, y: 0 };
    let lastPinchDist = 0;
    let previewSnapshot = null;

    const getCenter = () => {
      const pts = Array.from(pointers.values());
      const sx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
      const sy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
      return { x: sx, y: sy };
    };

    const getDist = () => {
      const pts = Array.from(pointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    mc.addEventListener('contextmenu', e => e.preventDefault());

    mc.addEventListener('pointerdown', (e) => {
      mc.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Right click on desktop -> Eyedropper
      if (e.button === 2) {
        const px = CTP.screenToPixel(e.clientX, e.clientY);
        CTP.pickColorAt(px.x, px.y);
        return;
      }

      // Middle click or 2+ fingers or Pan tool -> Pan & Pinch Zoom
      if (e.button === 1 || pointers.size >= 2 || CTP.tool === 'pan') {
        isDrawing = false;
        isPanning = true;
        if (previewSnapshot && CTP.getActiveLayer()) {
          CTP.getActiveLayer().ctx.putImageData(previewSnapshot, 0, 0);
          previewSnapshot = null;
        }
        lastPanCenter = getCenter();
        lastPinchDist = getDist();
        return;
      }

      const px = CTP.screenToPixel(e.clientX, e.clientY);
      startPx = px;
      lastPx = px;
      isDrawing = true;

      if (CTP.tool === 'picker') {
        CTP.pickColorAt(px.x, px.y);
        isDrawing = false;
        return;
      }

      if (CTP.tool === 'select') {
        CTP.selection = { x: Math.max(0, px.x), y: Math.max(0, px.y), w: 1, h: 1 };
        CTP.render();
        return;
      }

      CTP.pushHistory();
      CTP.pushRecentColor();

      if (['line', 'rect', 'rect_fill', 'circle'].includes(CTP.tool)) {
        const l = CTP.getActiveLayer();
        if (l) previewSnapshot = l.ctx.getImageData(0, 0, CTP.w, CTP.h);
      } else if (CTP.tool === 'bucket') {
        CTP.floodFill(px.x, px.y);
        CTP.render();
      } else if (CTP.tool === 'replace') {
        CTP.replaceColor(px.x, px.y);
        CTP.render();
      } else if (CTP.tool === 'stamp') {
        if (CTP.stampData && CTP.getActiveLayer()) {
          CTP.getActiveLayer().ctx.putImageData(CTP.stampData, px.x, px.y);
          CTP.render();
        } else {
          CTP.toast('Сначала скопируйте область (Copy)');
        }
      } else {
        CTP.applyBrushAt(px.x, px.y, CTP.tool);
        CTP.render();
      }
    });

    mc.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (isPanning || pointers.size >= 2) {
        const center = getCenter();
        CTP.panX += center.x - lastPanCenter.x;
        CTP.panY += center.y - lastPanCenter.y;
        lastPanCenter = center;

        if (pointers.size >= 2) {
          const dist = getDist();
          if (lastPinchDist > 0 && dist > 0) {
            const factor = dist / lastPinchDist;
            const newZoom = Math.max(1, Math.min(64, CTP.zoom * factor));
            const rect = mc.getBoundingClientRect();
            const cx = center.x - rect.left;
            const cy = center.y - rect.top;
            CTP.panX = cx - (cx - CTP.panX) * (newZoom / CTP.zoom);
            CTP.panY = cy - (cy - CTP.panY) * (newZoom / CTP.zoom);
            CTP.zoom = newZoom;
          }
          lastPinchDist = dist;
        }
        CTP.render();
        return;
      }

      if (!isDrawing) return;
      const px = CTP.screenToPixel(e.clientX, e.clientY);

      if (CTP.tool === 'select') {
        const minX = Math.max(0, Math.min(startPx.x, px.x));
        const minY = Math.max(0, Math.min(startPx.y, px.y));
        const maxX = Math.min(CTP.w - 1, Math.max(startPx.x, px.x));
        const maxY = Math.min(CTP.h - 1, Math.max(startPx.y, px.y));
        CTP.selection = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
        CTP.render();
        return;
      }

      if (['line', 'rect', 'rect_fill', 'circle'].includes(CTP.tool)) {
        const l = CTP.getActiveLayer();
        if (l && previewSnapshot) l.ctx.putImageData(previewSnapshot, 0, 0);
        if (CTP.tool === 'line') CTP.drawPixelLine(startPx.x, startPx.y, px.x, px.y, 'pencil');
        if (CTP.tool === 'rect') CTP.drawPixelRect(startPx.x, startPx.y, px.x, px.y, false);
        if (CTP.tool === 'rect_fill') CTP.drawPixelRect(startPx.x, startPx.y, px.x, px.y, true);
        if (CTP.tool === 'circle') CTP.drawPixelCircle(startPx.x, startPx.y, px.x, px.y);
        CTP.render();
        return;
      }

      if (!['bucket', 'replace', 'stamp', 'picker'].includes(CTP.tool)) {
        CTP.drawPixelLine(lastPx.x, lastPx.y, px.x, px.y, CTP.tool);
        lastPx = px;
        CTP.render();
      }
    });

    const endPointer = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        if (isDrawing) {
          CTP.renderLayersUI();
          if (typeof CTP.syncCurrentFrame === 'function') CTP.syncCurrentFrame();
        }
        isDrawing = false;
        isPanning = false;
        previewSnapshot = null;
        lastPinchDist = 0;
      }
    };

    mc.addEventListener('pointerup', endPointer);
    mc.addEventListener('pointercancel', endPointer);

    // Desktop Mouse Wheel Zoom around Cursor
    mc.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = mc.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      const newZoom = Math.max(1, Math.min(64, CTP.zoom * factor));
      CTP.panX = cx - (cx - CTP.panX) * (newZoom / CTP.zoom);
      CTP.panY = cy - (cy - CTP.panY) * (newZoom / CTP.zoom);
      CTP.zoom = newZoom;
      CTP.render();
    }, { passive: false });
  };
})();
