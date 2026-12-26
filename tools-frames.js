/* Chicken Pro Maker — Drawing Tools & Frame Studio (tools-frames.js) */
(function () {
  'use strict';

  function initToolsAndFrames() {
    const CTP = window.CTP;
    if (!CTP) return;

    let isDrawing = false;
    let startPt = null;
    let lastPt = null;
    let isPanning = false;
    let panStart = null;
    let pinchStartDist = 0;
    let pinchStartZoom = 1;

    function screenToGrid(clientX, clientY) {
      const mc = document.getElementById('mainCanvas');
      if (!mc) return null;
      const rect = mc.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const gx = Math.floor((sx - CTP.panX) / CTP.zoom);
      const gy = Math.floor((sy - CTP.panY) / CTP.zoom);
      return { x: gx, y: gy };
    }

    function inBounds(x, y) {
      if (x < 0 || y < 0 || x >= CTP.width || y >= CTP.height) return false;
      if (CTP.selection && CTP.tool !== 'select' && CTP.tool !== 'picker') {
        const s = CTP.selection;
        return x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h;
      }
      return true;
    }

    function plotSinglePixel(ctx, x, y, mode) {
      if (!inBounds(x, y)) return;
      if (mode === 'eraser') {
        ctx.clearRect(x, y, 1, 1);
        return;
      }
      if (mode === 'darken' || mode === 'lighten' || mode === 'blend') {
        const img = ctx.getImageData(x, y, 1, 1);
        const d = img.data;
        if (d[3] === 0 && mode !== 'blend') return;
        if (mode === 'darken') {
          d[0] = Math.max(0, d[0] - 18);
          d[1] = Math.max(0, d[1] - 18);
          d[2] = Math.max(0, d[2] - 18);
        } else if (mode === 'lighten') {
          d[0] = Math.min(255, d[0] + 18);
          d[1] = Math.min(255, d[1] + 18);
          d[2] = Math.min(255, d[2] + 18);
        } else if (mode === 'blend') {
          d[0] = Math.round(d[0] * 0.75 + CTP.color.r * 0.25);
          d[1] = Math.round(d[1] * 0.75 + CTP.color.g * 0.25);
          d[2] = Math.round(d[2] * 0.75 + CTP.color.b * 0.25);
          d[3] = Math.min(255, Math.max(d[3], Math.round(CTP.color.a * 0.5)));
        }
        ctx.putImageData(img, x, y);
        return;
      }

      if (mode === 'dither' && (x + y) % 2 !== 0) return;

      if (mode === 'noise') {
        if (Math.random() > 0.55) return;
        const delta = Math.floor((Math.random() - 0.5) * 44);
        const r = Math.max(0, Math.min(255, CTP.color.r + delta));
        const g = Math.max(0, Math.min(255, CTP.color.g + delta));
        const b = Math.max(0, Math.min(255, CTP.color.b + delta));
        ctx.fillStyle = `rgba(${r},${g},${b},${(CTP.color.a / 255).toFixed(3)})`;
        ctx.fillRect(x, y, 1, 1);
        return;
      }

      if (mode === 'airbrush') {
        const prob = (CTP.airFlow / 100) * 0.35;
        if (Math.random() > prob) return;
        ctx.fillStyle = `rgba(${CTP.color.r},${CTP.color.g},${CTP.color.b},${((CTP.color.a / 255) * 0.45).toFixed(3)})`;
        ctx.fillRect(x, y, 1, 1);
        return;
      }

      if (mode === 'brush') {
        ctx.fillStyle = `rgba(${CTP.color.r},${CTP.color.g},${CTP.color.b},${((CTP.color.a / 255) * 0.65).toFixed(3)})`;
        ctx.fillRect(x, y, 1, 1);
        return;
      }

      ctx.fillStyle = CTP.rgbaStr();
      ctx.fillRect(x, y, 1, 1);
    }

    function applyBrushAt(ctx, cx, cy, mode) {
      const size = Math.max(1, CTP.brushSize);
      const half = Math.floor(size / 2);
      const rSq = (size / 2) * (size / 2);

      const stampAt = (bx, by) => {
        for (let dy = -half; dy < size - half; dy++) {
          for (let dx = -half; dx < size - half; dx++) {
            if (CTP.brushForm === 'round' && size > 2) {
              const distSq = (dx + (size % 2 === 0 ? 0.5 : 0)) ** 2 + (dy + (size % 2 === 0 ? 0.5 : 0)) ** 2;
              if (distSq > rSq) continue;
            }
            plotSinglePixel(ctx, bx + dx, by + dy, mode);
          }
        }
      };

      stampAt(cx, cy);
      if (CTP.symX) {
        const mx = CTP.width - 1 - cx;
        stampAt(mx, cy);
      }
    }

    function plotLine(ctx, x0, y0, x1, y1, mode) {
      let dx = Math.abs(x1 - x0);
      let dy = Math.abs(y1 - y0);
      let sx = x0 < x1 ? 1 : -1;
      let sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;

      while (true) {
        applyBrushAt(ctx, x0, y0, mode);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    }

    function floodFill(ctx, startX, startY) {
      if (!inBounds(startX, startY)) return;
      const w = CTP.width;
      const h = CTP.height;
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      const idx0 = (startY * w + startX) * 4;
      const tr = d[idx0], tg = d[idx0 + 1], tb = d[idx0 + 2], ta = d[idx0 + 3];
      const nr = CTP.color.r, ng = CTP.color.g, nb = CTP.color.b, na = CTP.color.a;
      if (tr === nr && tg === ng && tb === nb && ta === na) return;

      const visited = new Uint8Array(w * h);
      const stack = [[startX, startY]];
      while (stack.length) {
        const [x, y] = stack.pop();
        if (!inBounds(x, y)) continue;
        const p = y * w + x;
        if (visited[p]) continue;
        const i = p * 4;
        if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb || d[i + 3] !== ta) continue;
        visited[p] = 1;
        d[i] = nr; d[i + 1] = ng; d[i + 2] = nb; d[i + 3] = na;
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      ctx.putImageData(img, 0, 0);
    }

    function pickColorAt(x, y) {
      if (x < 0 || y < 0 || x >= CTP.width || y >= CTP.height) return;
      const comp = CTP.compositeFrame(CTP.getFrame());
      const p = comp.getContext('2d').getImageData(x, y, 1, 1).data;
      if (p[3] === 0) return;
      CTP.color = { r: p[0], g: p[1], b: p[2], a: p[3] };
      CTP.pushRecentColor(CTP.hexFromColor());
      CTP.updateColorUI();
      CTP.toast('Picked ' + CTP.hexFromColor().toUpperCase());
    }

    function drawShape(ctx, tool, p0, p1) {
      const xMin = Math.min(p0.x, p1.x);
      const yMin = Math.min(p0.y, p1.y);
      const xMax = Math.max(p0.x, p1.x);
      const yMax = Math.max(p0.y, p1.y);

      if (tool === 'line') {
        plotLine(ctx, p0.x, p0.y, p1.x, p1.y, 'pencil');
      } else if (tool === 'rect') {
        for (let x = xMin; x <= xMax; x++) {
          applyBrushAt(ctx, x, yMin, 'pencil');
          applyBrushAt(ctx, x, yMax, 'pencil');
        }
        for (let y = yMin; y <= yMax; y++) {
          applyBrushAt(ctx, xMin, y, 'pencil');
          applyBrushAt(ctx, xMax, y, 'pencil');
        }
      } else if (tool === 'circle') {
        const cx = (p0.x + p1.x) / 2;
        const cy = (p0.y + p1.y) / 2;
        const rx = Math.max(0.5, Math.abs(p1.x - p0.x) / 2);
        const ry = Math.max(0.5, Math.abs(p1.y - p0.y) / 2);
        const steps = Math.max(24, Math.round((rx + ry) * 6));
        for (let i = 0; i <= steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          const px = Math.round(cx + Math.cos(ang) * rx);
          const py = Math.round(cy + Math.sin(ang) * ry);
          applyBrushAt(ctx, px, py, 'pencil');
        }
      }
    }

    CTP.drawShapePreview = function (ctx) {
      if (!isDrawing || !startPt || !lastPt) return;
      if (!['line', 'rect', 'circle'].includes(CTP.tool)) return;
      const tmp = CTP.createLayerCanvas(CTP.width, CTP.height);
      drawShape(tmp.getContext('2d'), CTP.tool, startPt, lastPt);
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.drawImage(tmp, CTP.panX, CTP.panY, CTP.width * CTP.zoom, CTP.height * CTP.zoom);
      ctx.restore();
    };

    CTP.copySelection = function () {
      const layer = CTP.getActiveLayer();
      if (!layer) return;
      const s = CTP.selection || { x: 0, y: 0, w: CTP.width, h: CTP.height };
      const c = CTP.createLayerCanvas(s.w, s.h);
      c.getContext('2d').drawImage(layer.canvas, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
      CTP.clipboard = c;
      CTP.stampData = c;
      CTP.toast('Copied ' + s.w + 'x' + s.h);
    };

    CTP.cutSelection = function () {
      const layer = CTP.getActiveLayer();
      if (!layer) return;
      CTP.copySelection();
      CTP.pushUndo();
      const s = CTP.selection || { x: 0, y: 0, w: CTP.width, h: CTP.height };
      layer.canvas.getContext('2d').clearRect(s.x, s.y, s.w, s.h);
      if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
      CTP.toast('Cut to clipboard');
    };

    CTP.pasteClipboard = function () {
      const layer = CTP.getActiveLayer();
      if (!layer || !CTP.clipboard) {
        CTP.toast('Clipboard is empty');
        return;
      }
      CTP.pushUndo();
      const tx = CTP.selection ? CTP.selection.x : 0;
      const ty = CTP.selection ? CTP.selection.y : 0;
      layer.canvas.getContext('2d').drawImage(CTP.clipboard, tx, ty);
      if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
      CTP.toast('Pasted');
    };

    const mc = document.getElementById('mainCanvas');
    if (mc) {
      mc.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = mc.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.15 : 0.87;
        const nextZoom = Math.max(0.2, Math.min(64, CTP.zoom * factor));
        CTP.panX = mx - ((mx - CTP.panX) / CTP.zoom) * nextZoom;
        CTP.panY = my - ((my - CTP.panY) / CTP.zoom) * nextZoom;
        CTP.zoom = nextZoom;
      }, { passive: false });

      mc.addEventListener('pointerdown', (e) => {
        if (e.button === 1 || e.button === 2 || e.altKey) {
          isPanning = true;
          panStart = { x: e.clientX - CTP.panX, y: e.clientY - CTP.panY };
          mc.setPointerCapture(e.pointerId);
          return;
        }
        const pt = screenToGrid(e.clientX, e.clientY);
        if (!pt) return;
        const layer = CTP.getActiveLayer();
        if (!layer) return;

        isDrawing = true;
        startPt = pt;
        lastPt = pt;
        mc.setPointerCapture(e.pointerId);

        if (CTP.tool === 'picker') {
          pickColorAt(pt.x, pt.y);
          return;
        }
        if (CTP.tool === 'select') {
          CTP.selection = {
            x: Math.max(0, Math.min(CTP.width - 1, pt.x)),
            y: Math.max(0, Math.min(CTP.height - 1, pt.y)),
            w: 1,
            h: 1
          };
          return;
        }

        CTP.pushUndo();
        const ctx = layer.canvas.getContext('2d');
        if (CTP.tool === 'fill') {
          floodFill(ctx, pt.x, pt.y);
        } else if (CTP.tool === 'stamp') {
          if (CTP.stampData) {
            const ox = pt.x - Math.floor(CTP.stampData.width / 2);
            const oy = pt.y - Math.floor(CTP.stampData.height / 2);
            ctx.drawImage(CTP.stampData, ox, oy);
          } else {
            CTP.toast('Use Select + Copy first to set Stamp');
          }
        } else if (!['line', 'rect', 'circle'].includes(CTP.tool)) {
          applyBrushAt(ctx, pt.x, pt.y, CTP.tool);
        }
      });

      mc.addEventListener('pointermove', (e) => {
        if (isPanning && panStart) {
          CTP.panX = e.clientX - panStart.x;
          CTP.panY = e.clientY - panStart.y;
          return;
        }
        if (!isDrawing) return;
        const pt = screenToGrid(e.clientX, e.clientY);
        if (!pt) return;
        const layer = CTP.getActiveLayer();
        if (!layer) return;

        if (CTP.tool === 'picker') {
          pickColorAt(pt.x, pt.y);
          return;
        }
        if (CTP.tool === 'select' && startPt) {
          const x0 = Math.max(0, Math.min(CTP.width - 1, Math.min(startPt.x, pt.x)));
          const y0 = Math.max(0, Math.min(CTP.height - 1, Math.min(startPt.y, pt.y)));
          const x1 = Math.max(0, Math.min(CTP.width - 1, Math.max(startPt.x, pt.x)));
          const y1 = Math.max(0, Math.min(CTP.height - 1, Math.max(startPt.y, pt.y)));
          CTP.selection = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
          lastPt = pt;
          return;
        }
        if (['line', 'rect', 'circle'].includes(CTP.tool)) {
          lastPt = pt;
          return;
        }
        if (!['fill', 'stamp'].includes(CTP.tool) && lastPt) {
          plotLine(layer.canvas.getContext('2d'), lastPt.x, lastPt.y, pt.x, pt.y, CTP.tool);
        }
        lastPt = pt;
      });

      const endPointer = () => {
        if (isDrawing && ['line', 'rect', 'circle'].includes(CTP.tool) && startPt && lastPt) {
          const layer = CTP.getActiveLayer();
          if (layer) drawShape(layer.canvas.getContext('2d'), CTP.tool, startPt, lastPt);
        }
        isDrawing = false;
        isPanning = false;
        startPt = null;
        lastPt = null;
        if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
        if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      };

      mc.addEventListener('pointerup', endPointer);
      mc.addEventListener('pointercancel', endPointer);
      mc.addEventListener('contextmenu', (e) => e.preventDefault());

      mc.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
          isDrawing = false;
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          pinchStartDist = Math.hypot(dx, dy);
          pinchStartZoom = CTP.zoom;
        }
      }, { passive: true });

      mc.addEventListener('touchmove', (e) => {
        if (e.touches.length === 2 && pinchStartDist > 0) {
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          const dist = Math.hypot(dx, dy);
          CTP.zoom = Math.max(0.2, Math.min(64, pinchStartZoom * (dist / pinchStartDist)));
        }
      }, { passive: true });
    }

    // Bind Tool Buttons
    document.querySelectorAll('#toolsDock [data-tool]').forEach((btn) => {
      CTP.safeBind(btn, 'click', () => {
        document.querySelectorAll('#toolsDock [data-tool]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        CTP.tool = btn.getAttribute('data-tool') || 'pencil';
      });
    });

    CTP.safeBind('btnBrushForm', 'click', (_, el) => {
      CTP.brushForm = CTP.brushForm === 'round' ? 'square' : 'round';
      el.textContent = CTP.brushForm === 'round' ? 'Round' : 'Square';
    });

    CTP.safeBind('rngSize', 'input', (e) => {
      CTP.brushSize = Math.max(1, Math.min(16, parseInt(e.target.value, 10) || 1));
      const lbl = document.getElementById('lblSize');
      if (lbl) lbl.textContent = CTP.brushSize + 'px';
    });

    CTP.safeBind('rngFlow', 'input', (e) => {
      CTP.airFlow = Math.max(5, Math.min(100, parseInt(e.target.value, 10) || 60));
      const lbl = document.getElementById('lblFlow');
      if (lbl) lbl.textContent = CTP.airFlow + '%';
    });

    // Animation Frame Studio Helpers
    CTP.addFrame = function (duplicateCurrent) {
      if (CTP.frames.length >= 64) {
        CTP.toast('Max 64 frames reached');
        return;
      }
      const src = CTP.getFrame();
      const next = {
        durationMs: src ? src.durationMs : Math.round(1000 / Math.max(1, CTP.fps)),
        layers: src.layers.map((l) => {
          const nl = CTP.createLayer(l.priority, CTP.width, CTP.height);
          nl.visible = l.visible;
          nl.opacity = l.opacity;
          if (duplicateCurrent) nl.canvas.getContext('2d').drawImage(l.canvas, 0, 0);
          return nl;
        })
      };
      CTP.frames.splice(CTP.currentFrame + 1, 0, next);
      CTP.currentFrame += 1;
      if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
    };

    CTP.deleteCurrentFrame = function () {
      if (CTP.frames.length <= 1) {
        CTP.toast('Cannot delete the only frame');
        return;
      }
      CTP.frames.splice(CTP.currentFrame, 1);
      CTP.currentFrame = Math.max(0, Math.min(CTP.currentFrame, CTP.frames.length - 1));
      if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
    };

    CTP.togglePlayFrames = function () {
      CTP.playing = !CTP.playing;
      clearTimeout(CTP.playTimer);
      if (CTP.playing) {
        const step = () => {
          if (!CTP.playing) return;
          CTP.currentFrame = (CTP.currentFrame + 1) % CTP.frames.length;
          if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
          const fr = CTP.getFrame();
          const delay = (fr && fr.durationMs) ? fr.durationMs : Math.round(1000 / Math.max(1, CTP.fps));
          CTP.playTimer = setTimeout(step, Math.max(20, delay));
        };
        step();
      }
      if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initToolsAndFrames);
  } else {
    initToolsAndFrames();
  }
})();
