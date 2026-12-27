/* Chicken Pro Maker — Core Engine, Crisp Android Render, Symmetries & Auto-Save (app.js v6) */
window.CTP = window.CTP || {};

(function (CTP) {
  'use strict';

  const AUTOSAVE_KEY = 'cpm_autosave_v6';
  const RECENT_COLORS_KEY = 'cpm_recent_colors_v6';
  const MAX_UNDO = 30;
  const DEFAULT_COLORS = [
    '#1f2937', '#ef4444', '#f59e0b', '#10b981',
    '#3b82f6', '#8b5cf6', '#ec4899', '#ffffff'
  ];

  CTP.state = {
    width: 24,
    height: 24,
    frames: [],
    currentFrame: 0,
    currentLayer: 0,
    tool: 'pencil',
    color: '#ef4444',
    alpha: 255,
    brushSize: 1,
    airFlow: 45,
    showGrid: true,
    tile3x3: false,
    symX: false,
    symY: false,
    kaleido: false,
    zoom: 12,
    panX: 0,
    panY: 0,
    selection: null,
    clipboard: null,
    undoStack: [],
    isPlaying: false,
    playTimer: null,
    fps: 6,
    recentColors: [...DEFAULT_COLORS]
  };

  CTP.$ = function (id) {
    return document.getElementById(id);
  };

  CTP.bind = function (id, event, handler) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el && typeof handler === 'function') {
      el.addEventListener(event, handler);
    }
    return el;
  };

  CTP.toast = function (msg) {
    const el = CTP.$('toastMsg');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(CTP._toastTimer);
    CTP._toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  };

  CTP.createLayer = function (w, h) {
    return {
      visible: true,
      opacity: 1,
      pixels: new Uint32Array(w * h)
    };
  };

  CTP.createFrame = function (w, h) {
    return {
      layers: [CTP.createLayer(w, h)]
    };
  };

  CTP.rgbaToUint32 = function (r, g, b, a) {
    return (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
  };

  CTP.uint32ToRgba = function (u) {
    return {
      r: u & 255,
      g: (u >>> 8) & 255,
      b: (u >>> 16) & 255,
      a: (u >>> 24) & 255
    };
  };

  CTP.hexToUint32 = function (hex, alphaOverride) {
    let h = (hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const r = parseInt(h.slice(0, 2), 16) || 0;
    const g = parseInt(h.slice(2, 4), 16) || 0;
    const b = parseInt(h.slice(4, 6), 16) || 0;
    const a = typeof alphaOverride === 'number' ? alphaOverride : (CTP.state.alpha ?? 255);
    return CTP.rgbaToUint32(r, g, b, a);
  };

  CTP.uint32ToHex = function (u) {
    const c = CTP.uint32ToRgba(u);
    const toH = (v) => v.toString(16).padStart(2, '0');
    return '#' + toH(c.r) + toH(c.g) + toH(c.b);
  };

  CTP.getActiveLayer = function () {
    const f = CTP.state.frames[CTP.state.currentFrame];
    if (!f) return null;
    if (!f.layers[CTP.state.currentLayer]) CTP.state.currentLayer = 0;
    return f.layers[CTP.state.currentLayer];
  };

  CTP.saveAutosave = function () {
    clearTimeout(CTP._autoTimer);
    CTP._autoTimer = setTimeout(() => {
      try {
        const s = CTP.state;
        if (s.width * s.height > 1000 * 1000) return;
        const payload = {
          w: s.width,
          h: s.height,
          cf: s.currentFrame,
          cl: s.currentLayer,
          frames: s.frames.map(f => ({
            layers: f.layers.map(l => ({
              v: l.visible,
              o: l.opacity,
              d: Array.from(l.pixels)
            }))
          }))
        };
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
      } catch (e) {}
    }, 450);
  };

  CTP.loadAutosave = function () {
    try {
      const raw = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || 'null');
      if (!raw || !raw.w || !raw.h || !Array.isArray(raw.frames) || !raw.frames.length) return false;
      CTP.state.width = raw.w;
      CTP.state.height = raw.h;
      CTP.state.currentFrame = Math.min(raw.cf || 0, raw.frames.length - 1);
      CTP.state.currentLayer = raw.cl || 0;
      CTP.state.frames = raw.frames.map(f => ({
        layers: f.layers.map(l => ({
          visible: l.v !== false,
          opacity: typeof l.o === 'number' ? l.o : 1,
          pixels: new Uint32Array(l.d || [])
        }))
      }));
      return true;
    } catch (e) {
      return false;
    }
  };

  CTP.pushRecentColor = function (hex) {
    const h = (hex || '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(h)) return;
    const arr = CTP.state.recentColors.filter(c => c.toLowerCase() !== h);
    arr.unshift(h);
    CTP.state.recentColors = arr.slice(0, 8);
    try { localStorage.setItem(RECENT_COLORS_KEY, JSON.stringify(CTP.state.recentColors)); } catch (e) {}
    CTP.renderQuickPalette();
  };

  CTP.renderQuickPalette = function () {
    const qp = CTP.$('quickPalette');
    if (!qp) return;
    qp.innerHTML = '';
    CTP.state.recentColors.forEach(hex => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quick-dot' + (hex.toLowerCase() === CTP.state.color.toLowerCase() ? ' active' : '');
      b.style.background = hex;
      b.dataset.color = hex;
      b.addEventListener('click', () => CTP.setColor(hex, false));
      qp.appendChild(b);
    });
  };

  CTP.pushUndo = function () {
    const s = CTP.state;
    const snap = {
      width: s.width,
      height: s.height,
      currentFrame: s.currentFrame,
      currentLayer: s.currentLayer,
      frames: s.frames.map(f => ({
        layers: f.layers.map(l => ({
          visible: l.visible,
          opacity: l.opacity,
          pixels: new Uint32Array(l.pixels)
        }))
      }))
    };
    s.undoStack.push(snap);
    if (s.undoStack.length > MAX_UNDO) s.undoStack.shift();
  };

  CTP.undo = function () {
    const s = CTP.state;
    if (!s.undoStack.length) {
      CTP.toast(CTP.t ? CTP.t('undo') : 'Undo');
      return;
    }
    const snap = s.undoStack.pop();
    s.width = snap.width;
    s.height = snap.height;
    s.currentFrame = snap.currentFrame;
    s.currentLayer = snap.currentLayer;
    s.frames = snap.frames;
    CTP.updateSizeBadge();
    CTP.render();
    CTP.saveAutosave();
  };

  CTP.updateSizeBadge = function () {
    const badge = CTP.$('canvasSizeBadge');
    if (badge) badge.textContent = CTP.state.width + 'x' + CTP.state.height;
  };

  // Crisp integer pixel dimensions for Android (avoids subpixel blur)
  CTP.fitView = function () {
    const wrap = CTP.$('workspaceWrap');
    const canvas = CTP.$('mainCanvas');
    if (!wrap || !canvas) return;
    const rect = wrap.getBoundingClientRect();
    const cw = Math.max(120, Math.floor(rect.width - 36));
    const ch = Math.max(120, Math.floor(rect.height - 36));
    canvas.width = cw;
    canvas.height = ch;
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';

    const zx = Math.floor((cw - 16) / CTP.state.width);
    const zy = Math.floor((ch - 16) / CTP.state.height);
    CTP.state.zoom = Math.max(1, Math.min(zx, zy));
    CTP.state.panX = Math.floor((cw - CTP.state.width * CTP.state.zoom) / 2);
    CTP.state.panY = Math.floor((ch - CTP.state.height * CTP.state.zoom) / 2);
    CTP.render();
  };

  // True Nearest-Neighbor pixel scaler (0 blur at 1x, 4x, 8x, 16x, 3K)
  CTP.scaleCanvasNearest = function (srcCanvas, scale) {
    const sw = srcCanvas.width;
    const sh = srcCanvas.height;
    const dw = Math.max(1, Math.round(sw * scale));
    const dh = Math.max(1, Math.round(sh * scale));
    const dst = document.createElement('canvas');
    dst.width = dw;
    dst.height = dh;
    const sctx = srcCanvas.getContext('2d');
    const dctx = dst.getContext('2d');
    const sData = new Uint32Array(sctx.getImageData(0, 0, sw, sh).data.buffer);
    const dImg = dctx.createImageData(dw, dh);
    const dData = new Uint32Array(dImg.data.buffer);

    for (let y = 0; y < dh; y++) {
      const sy = Math.min(sh - 1, Math.floor(y / scale));
      const rowOffD = y * dw;
      const rowOffS = sy * sw;
      for (let x = 0; x < dw; x++) {
        const sx = Math.min(sw - 1, Math.floor(x / scale));
        dData[rowOffD + x] = sData[rowOffS + sx];
      }
    }
    dctx.putImageData(dImg, 0, 0);
    return dst;
  };

  CTP.compositeFrameToCanvas = function (frameIdx, targetCanvas) {
    const s = CTP.state;
    const f = s.frames[frameIdx];
    const c = targetCanvas || document.createElement('canvas');
    c.width = s.width;
    c.height = s.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, s.width, s.height);
    if (!f) return c;

    const tmp = document.createElement('canvas');
    tmp.width = s.width;
    tmp.height = s.height;
    const tctx = tmp.getContext('2d');
    const imgData = tctx.createImageData(s.width, s.height);
    const u32 = new Uint32Array(imgData.data.buffer);

    for (let i = 0; i < f.layers.length; i++) {
      const layer = f.layers[i];
      if (!layer.visible || layer.opacity <= 0) continue;
      u32.set(layer.pixels);
      tctx.putImageData(imgData, 0, 0);
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
    }
    return c;
  };

  CTP.render = function () {
    const canvas = CTP.$('mainCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const s = CTP.state;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const z = Math.max(1, Math.floor(s.zoom));
    const ox = Math.floor(s.panX);
    const oy = Math.floor(s.panY);
    const pw = s.width * z;
    const ph = s.height * z;

    // Checkerboard background
    const sq = Math.max(6, Math.floor(z / 2));
    for (let y = 0; y < ph; y += sq) {
      for (let x = 0; x < pw; x += sq) {
        const isDark = ((Math.floor(x / sq) + Math.floor(y / sq)) % 2) === 0;
        ctx.fillStyle = isDark ? '#161d2e' : '#1f283d';
        ctx.fillRect(ox + x, oy + y, Math.min(sq, pw - x), Math.min(sq, ph - y));
      }
    }

    // Onion skin trails (N-2 at 25%, N-1 at 65%)
    if (!s.isPlaying && s.currentFrame > 1) {
      const f2 = CTP.compositeFrameToCanvas(s.currentFrame - 2);
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.drawImage(f2, ox, oy, pw, ph);
      ctx.restore();
    }
    if (!s.isPlaying && s.currentFrame > 0) {
      const f1 = CTP.compositeFrameToCanvas(s.currentFrame - 1);
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(f1, ox, oy, pw, ph);
      ctx.restore();
    }

    // Current frame
    const curC = CTP.compositeFrameToCanvas(s.currentFrame);
    if (s.tile3x3) {
      for (let ty = -1; ty <= 1; ty++) {
        for (let tx = -1; tx <= 1; tx++) {
          ctx.save();
          ctx.globalAlpha = (tx === 0 && ty === 0) ? 1 : 0.45;
          ctx.drawImage(curC, ox + tx * pw, oy + ty * ph, pw, ph);
          ctx.restore();
        }
      }
    } else {
      ctx.drawImage(curC, ox, oy, pw, ph);
    }

    // Pixel Grid
    if (s.showGrid && z >= 5) {
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= s.width; x++) {
        ctx.moveTo(ox + x * z + 0.5, oy);
        ctx.lineTo(ox + x * z + 0.5, oy + ph);
      }
      for (let y = 0; y <= s.height; y++) {
        ctx.moveTo(ox, oy + y * z + 0.5);
        ctx.lineTo(ox + pw, oy + y * z + 0.5);
      }
      ctx.stroke();
    }

    // Symmetry Guide Lines
    if (s.symX || s.kaleido) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ox + Math.floor(pw / 2) + 0.5, oy);
      ctx.lineTo(ox + Math.floor(pw / 2) + 0.5, oy + ph);
      ctx.stroke();
    }
    if (s.symY || s.kaleido) {
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ox, oy + Math.floor(ph / 2) + 0.5);
      ctx.lineTo(ox + pw, oy + Math.floor(ph / 2) + 0.5);
      ctx.stroke();
    }

    // Active Selection Highlight (only while Select tool is active)
    if (s.selection && s.tool === 'select') {
      const sel = s.selection;
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
      ctx.fillRect(ox + sel.x * z, oy + sel.y * z, sel.w * z, sel.h * z);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox + sel.x * z + 0.5, oy + sel.y * z + 0.5, sel.w * z, sel.h * z);
      ctx.restore();
    }

    // Canvas border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox - 0.5, oy - 0.5, pw + 1, ph + 1);
  };

  CTP.clearSelectionUI = function () {
    CTP.state.selection = null;
    const bar = CTP.$('selectionFloatingBar');
    if (bar) bar.classList.remove('show');
    CTP.render();
  };

  CTP.plotPixelRaw = function (layer, x, y, mode, val) {
    const s = CTP.state;
    if (x < 0 || y < 0 || x >= s.width || y >= s.height) return;
    const idx = y * s.width + x;
    const cur = layer.pixels[idx];

    if (mode === 'set') {
      layer.pixels[idx] = val;
    } else if (mode === 'erase') {
      layer.pixels[idx] = 0;
    } else if (mode === 'darken' || mode === 'lighten') {
      if (!cur) return;
      const c = CTP.uint32ToRgba(cur);
      const d = mode === 'darken' ? -18 : 18;
      layer.pixels[idx] = CTP.rgbaToUint32(
        Math.max(0, Math.min(255, c.r + d)),
        Math.max(0, Math.min(255, c.g + d)),
        Math.max(0, Math.min(255, c.b + d)),
        c.a
      );
    } else if (mode === 'blend') {
      if (!cur) { layer.pixels[idx] = val; return; }
      const c1 = CTP.uint32ToRgba(cur);
      const c2 = CTP.uint32ToRgba(val);
      layer.pixels[idx] = CTP.rgbaToUint32(
        (c1.r + c2.r) >> 1,
        (c1.g + c2.g) >> 1,
        (c1.b + c2.b) >> 1,
        Math.max(c1.a, c2.a)
      );
    }
  };

  CTP.applyBrushAt = function (gx, gy) {
    const s = CTP.state;
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    const col32 = CTP.hexToUint32(s.color, s.alpha);
    const sz = s.tool === 'pencil' ? 1 : s.brushSize;
    const r0 = -Math.floor(sz / 2);
    const r1 = r0 + sz - 1;

    const stampAt = (cx, cy) => {
      for (let dy = r0; dy <= r1; dy++) {
        for (let dx = r0; dx <= r1; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (s.tool === 'airbrush' && Math.random() * 100 > s.airFlow) continue;
          if (s.tool === 'noise' && Math.random() > 0.45) continue;
          if (s.tool === 'dither' && ((px + py) % 2 !== 0)) continue;

          if (s.tool === 'eraser') CTP.plotPixelRaw(layer, px, py, 'erase', 0);
          else if (s.tool === 'darken') CTP.plotPixelRaw(layer, px, py, 'darken', 0);
          else if (s.tool === 'lighten') CTP.plotPixelRaw(layer, px, py, 'lighten', 0);
          else if (s.tool === 'blend') CTP.plotPixelRaw(layer, px, py, 'blend', col32);
          else CTP.plotPixelRaw(layer, px, py, 'set', col32);
        }
      }
    };

    const mx = s.width - 1 - gx;
    const my = s.height - 1 - gy;
    stampAt(gx, gy);
    if (s.symX || s.kaleido) stampAt(mx, gy);
    if (s.symY || s.kaleido) stampAt(gx, my);
    if (s.kaleido || (s.symX && s.symY)) stampAt(mx, my);
  };

  CTP.drawLine = function (x0, y0, x1, y1) {
    let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    while (true) {
      CTP.applyBrushAt(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };

  CTP.drawRect = function (x0, y0, x1, y1) {
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    for (let x = minX; x <= maxX; x++) {
      CTP.applyBrushAt(x, minY);
      CTP.applyBrushAt(x, maxY);
    }
    for (let y = minY; y <= maxY; y++) {
      CTP.applyBrushAt(minX, y);
      CTP.applyBrushAt(maxX, y);
    }
  };

  CTP.drawCircle = function (x0, y0, x1, y1) {
    const r = Math.round(Math.hypot(x1 - x0, y1 - y0));
    const steps = Math.max(16, r * 8);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      CTP.applyBrushAt(Math.round(x0 + Math.cos(a) * r), Math.round(y0 + Math.sin(a) * r));
    }
  };

  CTP.floodFill = function (sx, sy) {
    const s = CTP.state;
    const layer = CTP.getActiveLayer();
    if (!layer || sx < 0 || sy < 0 || sx >= s.width || sy >= s.height) return;
    const target = layer.pixels[sy * s.width + sx];
    const fillCol = CTP.hexToUint32(s.color, s.alpha);
    if (target === fillCol) return;

    const stack = [[sx, sy]];
    const seen = new Uint8Array(s.width * s.height);
    while (stack.length) {
      const [x, y] = stack.pop();
      if (x < 0 || y < 0 || x >= s.width || y >= s.height) continue;
      const idx = y * s.width + x;
      if (seen[idx] || layer.pixels[idx] !== target) continue;
      seen[idx] = 1;
      layer.pixels[idx] = fillCol;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  };

  CTP.offsetWrapLayer = function (dx, dy) {
    const s = CTP.state;
    const l = CTP.getActiveLayer();
    if (!l) return;
    CTP.pushUndo();
    const copy = new Uint32Array(l.pixels);
    for (let y = 0; y < s.height; y++) {
      for (let x = 0; x < s.width; x++) {
        const nx = (x + dx + s.width) % s.width;
        const ny = (y + dy + s.height) % s.height;
        l.pixels[ny * s.width + nx] = copy[y * s.width + x];
      }
    }
    CTP.render();
    CTP.saveAutosave();
  };

  CTP.rotateLayer90 = function () {
    const s = CTP.state;
    const l = CTP.getActiveLayer();
    if (!l) return;
    if (s.width !== s.height) {
      CTP.toast('Rotate 90° works on square canvases');
      return;
    }
    CTP.pushUndo();
    const n = s.width;
    const copy = new Uint32Array(l.pixels);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        l.pixels[x * n + (n - 1 - y)] = copy[y * n + x];
      }
    }
    CTP.render();
    CTP.saveAutosave();
  };

  CTP.pasteClipboardAt = function (gx, gy) {
    const s = CTP.state;
    const layer = CTP.getActiveLayer();
    if (!layer || !s.clipboard) {
      CTP.toast('Clipboard empty');
      return;
    }
    const cb = s.clipboard;
    for (let y = 0; y < cb.h; y++) {
      for (let x = 0; x < cb.w; x++) {
        const px = gx + x;
        const py = gy + y;
        const val = cb.pixels[y * cb.w + x];
        if (val && px >= 0 && py >= 0 && px < s.width && py < s.height) {
          layer.pixels[py * s.width + px] = val;
        }
      }
    }
  };

  CTP.setColor = function (hex, addRecent) {
    CTP.state.color = hex;
    const sw = CTP.$('activeColorSwatch');
    if (sw) sw.style.background = hex;
    if (addRecent !== false) CTP.pushRecentColor(hex);
    else CTP.renderQuickPalette();
  };

  CTP.setTool = function (tool) {
    if (CTP.state.tool === 'select' && tool !== 'select') {
      CTP.clearSelectionUI();
    }
    CTP.state.tool = tool;
    document.querySelectorAll('#toolsDock [data-tool]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
    const airWrap = CTP.$('airFlowWrap');
    if (airWrap) airWrap.style.display = tool === 'airbrush' ? 'flex' : 'none';
  };

  CTP.screenToGrid = function (clientX, clientY) {
    const canvas = CTP.$('mainCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left - CTP.state.panX;
    const y = clientY - rect.top - CTP.state.panY;
    return {
      gx: Math.floor(x / CTP.state.zoom),
      gy: Math.floor(y / CTP.state.zoom)
    };
  };

  CTP.initPointerEvents = function () {
    const canvas = CTP.$('mainCanvas');
    if (!canvas) return;
    let drawing = false;
    let panning = false;
    let startGrid = null;
    let lastGrid = null;
    let panStart = null;
    let preShapeSnap = null;
    let pinchDist = 0;

    const saveSnap = () => {
      const l = CTP.getActiveLayer();
      return l ? new Uint32Array(l.pixels) : null;
    };
    const restoreSnap = (snap) => {
      const l = CTP.getActiveLayer();
      if (l && snap) l.pixels.set(snap);
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (CTP.state.isPlaying) return;
      canvas.setPointerCapture(e.pointerId);
      if (e.button === 1 || e.button === 2 || e.altKey) {
        panning = true;
        panStart = { x: e.clientX - CTP.state.panX, y: e.clientY - CTP.state.panY };
        return;
      }
      const g = CTP.screenToGrid(e.clientX, e.clientY);
      const t = CTP.state.tool;

      if (t === 'picker') {
        const l = CTP.getActiveLayer();
        if (l && g.gx >= 0 && g.gy >= 0 && g.gx < CTP.state.width && g.gy < CTP.state.height) {
          const val = l.pixels[g.gy * CTP.state.width + g.gx];
          if (val) {
            CTP.setColor(CTP.uint32ToHex(val), true);
            CTP.toast(CTP.state.color);
          }
        }
        return;
      }

      if (t === 'select') {
        drawing = true;
        startGrid = g;
        const bar = CTP.$('selectionFloatingBar');
        if (bar) bar.classList.remove('show');
        CTP.state.selection = {
          x: Math.max(0, Math.min(CTP.state.width - 1, g.gx)),
          y: Math.max(0, Math.min(CTP.state.height - 1, g.gy)),
          w: 1,
          h: 1
        };
        CTP.render();
        return;
      }

      CTP.pushUndo();
      drawing = true;
      startGrid = g;
      lastGrid = g;
      preShapeSnap = saveSnap();

      if (t === 'fill') {
        CTP.floodFill(g.gx, g.gy);
        CTP.render();
        CTP.saveAutosave();
        drawing = false;
      } else if (t === 'stamp') {
        CTP.pasteClipboardAt(g.gx, g.gy);
        CTP.render();
        CTP.saveAutosave();
        drawing = false;
      } else if (['line', 'rect', 'circle'].includes(t)) {
        CTP.applyBrushAt(g.gx, g.gy);
        CTP.render();
      } else {
        CTP.drawLine(g.gx, g.gy, g.gx, g.gy);
        CTP.render();
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (panning && panStart) {
        CTP.state.panX = Math.floor(e.clientX - panStart.x);
        CTP.state.panY = Math.floor(e.clientY - panStart.y);
        CTP.render();
        return;
      }
      if (!drawing || !startGrid) return;
      const g = CTP.screenToGrid(e.clientX, e.clientY);
      const t = CTP.state.tool;

      if (t === 'select') {
        const x0 = Math.max(0, Math.min(startGrid.gx, g.gx));
        const y0 = Math.max(0, Math.min(startGrid.gy, g.gy));
        const x1 = Math.min(CTP.state.width - 1, Math.max(startGrid.gx, g.gx));
        const y1 = Math.min(CTP.state.height - 1, Math.max(startGrid.gy, g.gy));
        CTP.state.selection = { x: x0, y: y0, w: Math.max(1, x1 - x0 + 1), h: Math.max(1, y1 - y0 + 1) };
        CTP.render();
      } else if (t === 'line') {
        restoreSnap(preShapeSnap);
        CTP.drawLine(startGrid.gx, startGrid.gy, g.gx, g.gy);
        CTP.render();
      } else if (t === 'rect') {
        restoreSnap(preShapeSnap);
        CTP.drawRect(startGrid.gx, startGrid.gy, g.gx, g.gy);
        CTP.render();
      } else if (t === 'circle') {
        restoreSnap(preShapeSnap);
        CTP.drawCircle(startGrid.gx, startGrid.gy, g.gx, g.gy);
        CTP.render();
      } else {
        CTP.drawLine(lastGrid.gx, lastGrid.gy, g.gx, g.gy);
        lastGrid = g;
        CTP.render();
      }
    });

    const stopPointer = () => {
      if (drawing && CTP.state.tool === 'select' && CTP.state.selection) {
        const bar = CTP.$('selectionFloatingBar');
        if (bar) bar.classList.add('show');
      } else if (drawing) {
        CTP.saveAutosave();
      }
      drawing = false;
      panning = false;
      preShapeSnap = null;
    };
    canvas.addEventListener('pointerup', stopPointer);
    canvas.addEventListener('pointercancel', stopPointer);
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1 : -1;
      CTP.state.zoom = Math.max(1, Math.min(48, CTP.state.zoom + delta));
      CTP.render();
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (pinchDist > 0) {
          if (d - pinchDist > 12) { CTP.state.zoom = Math.min(48, CTP.state.zoom + 1); pinchDist = d; CTP.render(); }
          else if (pinchDist - d > 12) { CTP.state.zoom = Math.max(1, CTP.state.zoom - 1); pinchDist = d; CTP.render(); }
        } else {
          pinchDist = d;
        }
      }
    }, { passive: true });
    canvas.addEventListener('touchend', () => { pinchDist = 0; });
  };

  CTP.loadFaviconToCanvas = function () {
    const img = new Image();
    img.onload = function () {
      const s = CTP.state;
      const tmp = document.createElement('canvas');
      tmp.width = s.width;
      tmp.height = s.height;
      const tctx = tmp.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(img, 0, 0, s.width, s.height);
      const data = tctx.getImageData(0, 0, s.width, s.height).data;
      const layer = CTP.getActiveLayer();
      if (!layer) return;
      for (let i = 0; i < s.width * s.height; i++) {
        const o = i * 4;
        if (data[o + 3] > 20) {
          layer.pixels[i] = CTP.rgbaToUint32(data[o], data[o + 1], data[o + 2], data[o + 3]);
        }
      }
      CTP.render();
      CTP.saveAutosave();
    };
    img.src = 'favicon.png';
  };

  CTP.initCore = function () {
    try {
      const rc = JSON.parse(localStorage.getItem(RECENT_COLORS_KEY) || 'null');
      if (Array.isArray(rc) && rc.length) CTP.state.recentColors = rc.slice(0, 8);
    } catch (e) {}

    const restored = CTP.loadAutosave();
    if (!restored) {
      CTP.state.frames = [CTP.createFrame(24, 24)];
    }
    CTP.updateSizeBadge();
    CTP.setColor(CTP.state.color, false);

    // Floating Selection Buttons (Copy / Cut / Paste -> auto-hide selection)
    const captureSelection = (cut) => {
      const s = CTP.state;
      const l = CTP.getActiveLayer();
      const sel = s.selection;
      if (!l || !sel) return;
      const buf = new Uint32Array(sel.w * sel.h);
      if (cut) CTP.pushUndo();
      for (let y = 0; y < sel.h; y++) {
        for (let x = 0; x < sel.w; x++) {
          const idx = (sel.y + y) * s.width + (sel.x + x);
          buf[y * sel.w + x] = l.pixels[idx];
          if (cut) l.pixels[idx] = 0;
        }
      }
      s.clipboard = { w: sel.w, h: sel.h, pixels: buf };
      if (cut) CTP.saveAutosave();
      CTP.clearSelectionUI();
    };
    CTP.bind('btnFloatCopy', 'click', () => captureSelection(false));
    CTP.bind('btnFloatCut', 'click', () => captureSelection(true));
    CTP.bind('btnFloatPaste', 'click', () => {
      const sel = CTP.state.selection;
      if (!CTP.state.clipboard) {
        CTP.clearSelectionUI();
        return;
      }
      CTP.pushUndo();
      const tx = sel ? sel.x : Math.floor((CTP.state.width - CTP.state.clipboard.w) / 2);
      const ty = sel ? sel.y : Math.floor((CTP.state.height - CTP.state.clipboard.h) / 2);
      CTP.pasteClipboardAt(tx, ty);
      CTP.saveAutosave();
      CTP.clearSelectionUI();
    });

    // Core action buttons
    CTP.bind('btnUndo', 'click', CTP.undo);
    CTP.bind('btnClear', 'click', () => {
      const msg = CTP.t ? CTP.t('confirmClear') : 'Clear current canvas?';
      if (!window.confirm(msg)) return;
      CTP.pushUndo();
      const l = CTP.getActiveLayer();
      if (l) l.pixels.fill(0);
      CTP.clearSelectionUI();
      CTP.saveAutosave();
    });
    CTP.bind('btnToggleGrid', 'click', function () {
      CTP.state.showGrid = !CTP.state.showGrid;
      this.classList.toggle('active', CTP.state.showGrid);
      CTP.render();
    });
    CTP.bind('btnToggleTile', 'click', function () {
      CTP.state.tile3x3 = !CTP.state.tile3x3;
      this.classList.toggle('active', CTP.state.tile3x3);
      CTP.render();
    });
    CTP.bind('btnToggleSymX', 'click', function () {
      CTP.state.symX = !CTP.state.symX;
      this.classList.toggle('active', CTP.state.symX);
      CTP.render();
    });
    CTP.bind('btnToggleSymY', 'click', function () {
      CTP.state.symY = !CTP.state.symY;
      this.classList.toggle('active', CTP.state.symY);
      CTP.render();
    });
    CTP.bind('btnToggleKaleido', 'click', function () {
      CTP.state.kaleido = !CTP.state.kaleido;
      this.classList.toggle('active', CTP.state.kaleido);
      CTP.render();
    });
    CTP.bind('btnOffsetWrap', 'click', () => CTP.offsetWrapLayer(1, 1));
    CTP.bind('btnRotate90', 'click', CTP.rotateLayer90);
    CTP.bind('btnFitView', 'click', CTP.fitView);

    // Brush sliders
    CTP.bind('brushSizeRange', 'input', function () {
      CTP.state.brushSize = parseInt(this.value, 10) || 1;
      const v = CTP.$('brushSizeVal');
      if (v) v.textContent = CTP.state.brushSize + 'px';
    });
    CTP.bind('airFlowRange', 'input', function () {
      CTP.state.airFlow = parseInt(this.value, 10) || 45;
      const v = CTP.$('airFlowVal');
      if (v) v.textContent = CTP.state.airFlow + '%';
    });

    // Tools dock
    document.querySelectorAll('#toolsDock [data-tool]').forEach(btn => {
      btn.addEventListener('click', () => CTP.setTool(btn.dataset.tool));
    });

    CTP.initPointerEvents();
    CTP.fitView();
    if (!restored) CTP.loadFaviconToCanvas();
    window.addEventListener('resize', CTP.fitView);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', CTP.initCore);
  } else {
    CTP.initCore();
  }
})(window.CTP);
