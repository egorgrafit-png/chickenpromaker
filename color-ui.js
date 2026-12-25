/* color-ui.js - Isolated button bindings, Color/Alpha wheels, Layers #1-#8, Custom Canvas, 3D Cube, Clipboard & Scaled Export */

let isDraggingColor = false;
let isDraggingAlpha = false;
let cubeRotX = -0.45;
let cubeRotY = 0.65;
let isDraggingCube = false;
let lastCubeX = 0;
let lastCubeY = 0;
let deselectConfirmTimer = null;

function safeBind(id, handler) {
  try {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', (e) => {
      try {
        handler(e, el);
      } catch (err) {
        console.warn('Action error on #' + id, err);
      }
    });
  } catch (err) {
    console.warn('Bind error on #' + id, err);
  }
}

function openModalSafe(id) {
  try {
    const m = document.getElementById(id);
    if (m) m.classList.add('open');
  } catch (e) {}
}

function closeModalSafe(id) {
  try {
    const m = document.getElementById(id);
    if (m) m.classList.remove('open');
  } catch (e) {}
}

function showToast(msg) {
  try {
    let t = document.getElementById('ctpToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'ctpToast';
      t.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);background:#1e293b;color:#f8fafc;border:1px solid #f59e0b;padding:7px 14px;border-radius:10px;font-size:12px;font-weight:700;z-index:9999;box-shadow:0 6px 18px rgba(0,0,0,0.5);pointer-events:none;transition:opacity 0.25s;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.opacity = '0'; }, 2000);
  } catch (e) {}
}

function hsvToRgb(h, s, v) {
  let c = v * s;
  let x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  let m = v - c;
  let r1 = 0, g1 = 0, b1 = 0;
  if (h >= 0 && h < 60) { r1 = c; g1 = x; b1 = 0; }
  else if (h >= 60 && h < 120) { r1 = x; g1 = c; b1 = 0; }
  else if (h >= 120 && h < 180) { r1 = 0; g1 = c; b1 = x; }
  else if (h >= 180 && h < 240) { r1 = 0; g1 = x; b1 = c; }
  else if (h >= 240 && h < 300) { r1 = x; g1 = 0; b1 = c; }
  else { r1 = c; g1 = 0; b1 = x; }
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255)
  };
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (max !== min) {
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, v };
}

function updateActiveColorPreview() {
  try {
    const { r, g, b, a } = state.color;
    const rgbaStr = `rgba(${r},${g},${b},${(a / 255).toFixed(2)})`;
    const dot = document.getElementById('activeColorDot');
    if (dot) dot.style.background = rgbaStr;
    const preview = document.getElementById('colorPreviewBox');
    if (preview) preview.style.background = rgbaStr;

    const rIn = document.getElementById('inpR');
    const gIn = document.getElementById('inpG');
    const bIn = document.getElementById('inpB');
    const aIn = document.getElementById('inpA');
    if (rIn) rIn.value = r;
    if (gIn) gIn.value = g;
    if (bIn) bIn.value = b;
    if (aIn) aIn.value = a;
  } catch (e) {}
}

function pushRecentColor() {
  try {
    const { r, g, b, a } = state.color;
    const hex = `${r},${g},${b},${a}`;
    if (!Array.isArray(state.recentColors)) state.recentColors = [];
    state.recentColors = state.recentColors.filter(c => `${c.r},${c.g},${c.b},${c.a}` !== hex);
    state.recentColors.unshift({ r, g, b, a });
    if (state.recentColors.length > 8) state.recentColors.length = 8;
    renderRecentColors();
  } catch (e) {}
}

function renderRecentColors() {
  try {
    const row = document.getElementById('recentColorsRow');
    if (!row) return;
    row.innerHTML = '';
    (state.recentColors || []).forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'swatch-btn';
      btn.style.background = `rgba(${c.r},${c.g},${c.b},${(c.a / 255).toFixed(2)})`;
      btn.onclick = () => {
        state.color = { ...c };
        const hsv = rgbToHsv(c.r, c.g, c.b);
        state.hsv = hsv;
        drawColorWheels();
        updateActiveColorPreview();
      };
      row.appendChild(btn);
    });
  } catch (e) {}
}

function renderPaletteSwatches(paletteKey) {
  try {
    const grid = document.getElementById('paletteGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const colors = (typeof PALETTES !== 'undefined' && PALETTES[paletteKey]) ? PALETTES[paletteKey] : [];
    colors.forEach(hex => {
      const btn = document.createElement('button');
      btn.className = 'swatch-btn';
      btn.style.background = hex;
      btn.onclick = () => {
        const clean = hex.replace('#', '');
        const r = parseInt(clean.substring(0, 2), 16) || 0;
        const g = parseInt(clean.substring(2, 4), 16) || 0;
        const b = parseInt(clean.substring(4, 6), 16) || 0;
        state.color = { r, g, b, a: 255 };
        state.hsv = rgbToHsv(r, g, b);
        drawColorWheels();
        updateActiveColorPreview();
        pushRecentColor();
      };
      grid.appendChild(btn);
    });
  } catch (e) {}
}

function drawColorWheels() {
  try {
    const cw = document.getElementById('colorWheelCanvas');
    const aw = document.getElementById('alphaWheelCanvas');
    if (!cw || !aw) return;
    const ctx = cw.getContext('2d');
    const actx = aw.getContext('2d');
    const w = cw.width, h = cw.height;
    const cx = w / 2, cy = h / 2, radius = w / 2 - 4;

    ctx.clearRect(0, 0, w, h);
    for (let angle = 0; angle < 360; angle += 1) {
      const start = (angle - 1) * Math.PI / 180;
      const end = (angle + 1) * Math.PI / 180;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, `hsl(${angle}, 100%, 50%)`);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    const hsv = state.hsv || rgbToHsv(state.color.r, state.color.g, state.color.b);
    const rad = (hsv.h * Math.PI) / 180;
    const dist = hsv.s * radius;
    const ix = cx + Math.cos(rad) * dist;
    const iy = cy + Math.sin(rad) * dist;
    ctx.beginPath();
    ctx.arc(ix, iy, 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    actx.clearRect(0, 0, w, h);
    const { r, g, b, a } = state.color;
    for (let angle = 0; angle < 360; angle += 2) {
      const alphaVal = angle / 360;
      actx.beginPath();
      actx.moveTo(cx, cy);
      actx.arc(cx, cy, radius, (angle - 1) * Math.PI / 180, (angle + 2) * Math.PI / 180);
      actx.closePath();
      actx.fillStyle = `rgba(${r},${g},${b},${alphaVal.toFixed(2)})`;
      actx.fill();
    }
    actx.beginPath();
    actx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
    actx.fillStyle = '#111827';
    actx.fill();

    const aAngle = (a / 255) * Math.PI * 2;
    const ax = cx + Math.cos(aAngle) * (radius * 0.78);
    const ay = cy + Math.sin(aAngle) * (radius * 0.78);
    actx.beginPath();
    actx.arc(ax, ay, 6, 0, Math.PI * 2);
    actx.strokeStyle = '#9ca3af';
    actx.lineWidth = 2.5;
    actx.stroke();
  } catch (e) {}
}

function handleColorWheelPointer(e) {
  try {
    const cw = document.getElementById('colorWheelCanvas');
    if (!cw) return;
    const rect = cw.getBoundingClientRect();
    const cx = rect.width / 2, cy = rect.height / 2;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    const radius = rect.width / 2 - 4;
    let angle = Math.atan2(dy, dx) * (180 / Math.PI);
    if (angle < 0) angle += 360;
    const sat = Math.min(1, Math.hypot(dx, dy) / radius);
    state.hsv = { h: angle, s: sat, v: 1 };
    const rgb = hsvToRgb(angle, sat, 1);
    state.color.r = rgb.r;
    state.color.g = rgb.g;
    state.color.b = rgb.b;
    drawColorWheels();
    updateActiveColorPreview();
  } catch (e) {}
}

function handleAlphaWheelPointer(e) {
  try {
    const aw = document.getElementById('alphaWheelCanvas');
    if (!aw) return;
    const rect = aw.getBoundingClientRect();
    const cx = rect.width / 2, cy = rect.height / 2;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    let angle = Math.atan2(dy, dx);
    if (angle < 0) angle += Math.PI * 2;
    state.color.a = Math.round((angle / (Math.PI * 2)) * 255);
    drawColorWheels();
    updateActiveColorPreview();
  } catch (e) {}
}

function renderCanvasPresets() {
  try {
    const grid = document.getElementById('canvasPresetGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const presets = (typeof CANVAS_PRESETS !== 'undefined') ? CANVAS_PRESETS : [
      { w: 24, h: 24, label: '24x24', cost: 0 },
      { w: 32, h: 32, label: '32x32', cost: 0 },
      { w: 48, h: 48, label: '48x48', cost: 0 },
      { w: 64, h: 64, label: '64x64', cost: 0 },
      { w: 100, h: 100, label: '100x100', cost: 15 },
      { w: 128, h: 128, label: '128x128', cost: 20 },
      { w: 256, h: 256, label: '256x256', cost: 35 },
      { w: 512, h: 512, label: '512x512', cost: 60 }
    ];
    presets.forEach(p => {
      const btn = document.createElement('button');
      btn.className = 'preset-btn';
      const isFree = !p.cost || p.cost <= 0;
      btn.innerHTML = `<div>${p.label}</div><div class="${isFree ? 'tag-free' : 'tag-paid'}">${isFree ? 'FREE' : p.cost + ' Seeds'}</div>`;
      btn.onclick = () => applyCanvasSelection(p.w, p.h, p.cost || 0);
      grid.appendChild(btn);
    });
  } catch (e) {}
}

function applyCanvasSelection(w, h, cost) {
  try {
    if (cost > 0) {
      if ((state.seeds || 0) < cost) {
        showToast('Need ' + cost + ' Seeds!');
        return;
      }
      state.seeds -= cost;
      state.paidUnlockUntil = Date.now() + 5 * 60 * 1000;
    } else {
      state.paidUnlockUntil = 0;
    }
    if (typeof saveEconomy === 'function') saveEconomy();
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof resizeProjectCanvas === 'function') {
      resizeProjectCanvas(w, h);
    } else {
      state.width = w;
      state.height = h;
      if (typeof initLayers === 'function') initLayers();
      if (typeof compositeLayers === 'function') compositeLayers();
    }
    if (typeof syncAdsModeForCanvas === 'function') syncAdsModeForCanvas();
    closeModalSafe('modalCanvasSize');
    showToast(`Canvas: ${w}x${h}`);
  } catch (err) {
    console.warn(err);
  }
}

function setLayerPriority(index, newRank1to8) {
  try {
    const targetIdx = Math.max(0, Math.min(state.layers.length - 1, newRank1to8 - 1));
    if (targetIdx === index) return;
    const [moved] = state.layers.splice(index, 1);
    state.layers.splice(targetIdx, 0, moved);
    state.activeLayer = targetIdx;

    if (Array.isArray(state.frames)) {
      state.frames.forEach(fr => {
        if (Array.isArray(fr.layers) && fr.layers.length > Math.max(index, targetIdx)) {
          const [fMoved] = fr.layers.splice(index, 1);
          fr.layers.splice(targetIdx, 0, fMoved);
        }
      });
    }
    if (typeof compositeLayers === 'function') compositeLayers();
    renderLayersList();
  } catch (e) {}
}

function renderLayersList() {
  try {
    const list = document.getElementById('layersList');
    if (!list) return;
    list.innerHTML = '';
    for (let i = state.layers.length - 1; i >= 0; i--) {
      const layer = state.layers[i];
      const rank = i + 1;
      const item = document.createElement('div');
      item.className = 'layer-item' + (i === state.activeLayer ? ' active' : '');

      let rankOptions = '';
      for (let r = 1; r <= 8; r++) {
        const tag = r === 1 ? ' (Bg)' : (r === 8 ? ' (Top)' : '');
        rankOptions += `<option value="${r}" ${r === rank ? 'selected' : ''}>#${r}${tag}</option>`;
      }

      item.innerHTML = `
        <select class="layer-rank-sel" title="Priority 1 (Low) to 8 (High)">${rankOptions}</select>
        <span class="layer-name" style="flex:1;font-weight:700;font-size:12px;">${layer.name || ('Layer ' + rank)}</span>
        <button class="btn-vis">${layer.visible ? 'ON' : 'OFF'}</button>
        <input type="range" min="0" max="100" value="${Math.round((layer.opacity ?? 1) * 100)}" style="width:62px;">
      `;

      item.onclick = (e) => {
        if (e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
        state.activeLayer = i;
        renderLayersList();
      };

      const sel = item.querySelector('.layer-rank-sel');
      sel.onchange = () => setLayerPriority(i, parseInt(sel.value, 10));

      const visBtn = item.querySelector('.btn-vis');
      visBtn.onclick = () => {
        layer.visible = !layer.visible;
        if (typeof compositeLayers === 'function') compositeLayers();
        renderLayersList();
      };

      const opSlider = item.querySelector('input[type="range"]');
      opSlider.oninput = () => {
        layer.opacity = parseInt(opSlider.value, 10) / 100;
        if (typeof compositeLayers === 'function') compositeLayers();
      };

      list.appendChild(item);
    }
  } catch (e) {}
}

function renderProjectsList() {
  try {
    const list = document.getElementById('projectsList');
    if (!list) return;
    list.innerHTML = '';
    for (let s = 1; s <= 3; s++) {
      const raw = localStorage.getItem('ctp_slot_' + s);
      const row = document.createElement('div');
      row.className = 'layer-item';
      row.innerHTML = `
        <div style="flex:1;font-size:12px;"><b>Slot ${s}</b> ${raw ? '(Saved)' : '(Empty)'}</div>
        <button class="btn-save-slot">Save</button>
        <button class="btn-load-slot" ${raw ? '' : 'disabled'}>Load</button>
      `;
      row.querySelector('.btn-save-slot').onclick = () => {
        if (typeof saveProjectSlot === 'function') saveProjectSlot(s);
        renderProjectsList();
        showToast('Saved to Slot ' + s);
      };
      row.querySelector('.btn-load-slot').onclick = () => {
        if (typeof loadProjectSlot === 'function') loadProjectSlot(s);
        closeModalSafe('modalProjects');
        showToast('Loaded Slot ' + s);
      };
      list.appendChild(row);
    }
  } catch (e) {}
}

function render3DCube() {
  try {
    const c = document.getElementById('cubeCanvas');
    const src = document.getElementById('mainCanvas');
    if (!c || !src) return;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);

    const cx = c.width / 2, cy = c.height / 2, size = 72;
    const verts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
    ];
    const cosY = Math.cos(cubeRotY), sinY = Math.sin(cubeRotY);
    const cosX = Math.cos(cubeRotX), sinX = Math.sin(cubeRotX);

    const proj = verts.map(([x, y, z]) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const scale = 3.2 / (3.2 + z2);
      return { x: cx + x1 * size * scale, y: cy + y2 * size * scale, z: z2 };
    });

    const faces = [
      { idx: [4, 5, 6, 7], shade: 1.0 },
      { idx: [1, 0, 3, 2], shade: 0.72 },
      { idx: [5, 1, 2, 6], shade: 0.86 },
      { idx: [0, 4, 7, 3], shade: 0.80 },
      { idx: [0, 1, 5, 4], shade: 0.94 },
      { idx: [7, 6, 2, 3], shade: 0.62 }
    ];

    faces.sort((a, b) => {
      const za = a.idx.reduce((s, i) => s + proj[i].z, 0);
      const zb = b.idx.reduce((s, i) => s + proj[i].z, 0);
      return zb - za;
    });

    faces.forEach(f => {
      const p0 = proj[f.idx[0]], p1 = proj[f.idx[1]], p2 = proj[f.idx[2]], p3 = proj[f.idx[3]];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.clip();

      const minX = Math.min(p0.x, p1.x, p2.x, p3.x);
      const minY = Math.min(p0.y, p1.y, p2.y, p3.y);
      const maxX = Math.max(p0.x, p1.x, p2.x, p3.x);
      const maxY = Math.max(p0.y, p1.y, p2.y, p3.y);
      ctx.drawImage(src, minX, minY, Math.max(1, maxX - minX), Math.max(1, maxY - minY));
      ctx.fillStyle = `rgba(0,0,0,${(1 - f.shade).toFixed(2)})`;
      ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
      ctx.restore();

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  } catch (e) {}
}

function copySelectionToClipboard(cutMode) {
  try {
    if (!state.selection) {
      showToast('Select an area first');
      return;
    }
    const { x, y, w, h } = state.selection;
    const layer = state.layers[state.activeLayer];
    if (!layer || !layer.canvas) return;
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const tctx = tmp.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(layer.canvas, x, y, w, h, 0, 0, w, h);
    state.clipboard = tmp;
    state.stampCanvas = tmp;

    if (cutMode) {
      if (typeof saveUndo === 'function') saveUndo();
      layer.ctx.clearRect(x, y, w, h);
      if (typeof compositeLayers === 'function') compositeLayers();
      showToast('Cut to Clipboard');
    } else {
      showToast('Copied to Clipboard');
    }
  } catch (e) {}
}

function pasteClipboardToLayer() {
  try {
    if (!state.clipboard) {
      showToast('Clipboard is empty');
      return;
    }
    if (typeof saveUndo === 'function') saveUndo();
    const layer = state.layers[state.activeLayer];
    const tx = state.selection ? state.selection.x : 0;
    const ty = state.selection ? state.selection.y : 0;
    layer.ctx.imageSmoothingEnabled = false;
    layer.ctx.drawImage(state.clipboard, tx, ty);
    if (typeof compositeLayers === 'function') compositeLayers();
    showToast('Pasted');
  } catch (e) {}
}

function updateExportPreview(scale) {
  try {
    state.exportScale = scale;
    document.querySelectorAll('.scale-chip').forEach(ch => {
      ch.classList.toggle('active', parseInt(ch.dataset.scale, 10) === scale);
    });
    const outW = (state.width || 32) * scale;
    const outH = (state.height || 32) * scale;
    const info = document.getElementById('exportInfoLabel');
    if (info) info.textContent = `Output: ${outW}x${outH} px (Crisp Nearest-Neighbor)`;

    const prev = document.getElementById('exportPreviewCanvas');
    const src = document.getElementById('mainCanvas');
    if (prev && src) {
      const pctx = prev.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      pctx.clearRect(0, 0, prev.width, prev.height);
      const fit = Math.min(prev.width / src.width, prev.height / src.height);
      const dw = src.width * fit, dh = src.height * fit;
      pctx.drawImage(src, (prev.width - dw) / 2, (prev.height - dh) / 2, dw, dh);
    }
  } catch (e) {}
}

function bindUIControls() {
  // Top buttons
  safeBind('btnOpenCanvas', () => {
    renderCanvasPresets();
    const cw = document.getElementById('inpCustomW');
    const ch = document.getElementById('inpCustomH');
    if (cw) cw.value = state.width || 32;
    if (ch) ch.value = state.height || 32;
    openModalSafe('modalCanvasSize');
  });
  safeBind('btnCloseCanvas', () => closeModalSafe('modalCanvasSize'));

  safeBind('btnApplyCustomCanvas', () => {
    const w = Math.max(8, Math.min(3072, parseInt(document.getElementById('inpCustomW')?.value || '32', 10)));
    const h = Math.max(8, Math.min(3072, parseInt(document.getElementById('inpCustomH')?.value || '32', 10)));
    const cost = (typeof calculateCustomCanvasPrice === 'function')
      ? calculateCustomCanvasPrice(w, h)
      : ((w <= 64 && h <= 64) ? 0 : Math.max(15, Math.round((w * h) / 700)));
    applyCanvasSelection(w, h, cost);
  });

  safeBind('btnOpenLayers', () => {
    renderLayersList();
    openModalSafe('modalLayers');
  });
  safeBind('btnCloseLayers', () => closeModalSafe('modalLayers'));

  safeBind('btnAddLayer', () => {
    if (state.layers.length >= 8) {
      showToast('Max 8 layers');
      return;
    }
    const c = document.createElement('canvas');
    c.width = state.width;
    c.height = state.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    state.layers.push({ name: 'Layer ' + (state.layers.length + 1), canvas: c, ctx, visible: true, opacity: 1 });
    state.activeLayer = state.layers.length - 1;
    renderLayersList();
    if (typeof compositeLayers === 'function') compositeLayers();
  });

  safeBind('btnMergeDown', () => {
    if (state.activeLayer <= 0) {
      showToast('Already bottom layer');
      return;
    }
    const top = state.layers[state.activeLayer];
    const bot = state.layers[state.activeLayer - 1];
    bot.ctx.globalAlpha = top.opacity ?? 1;
    bot.ctx.drawImage(top.canvas, 0, 0);
    bot.ctx.globalAlpha = 1;
    state.layers.splice(state.activeLayer, 1);
    state.activeLayer -= 1;
    renderLayersList();
    if (typeof compositeLayers === 'function') compositeLayers();
  });

  safeBind('btnOpenProjects', () => {
    renderProjectsList();
    openModalSafe('modalProjects');
  });
  safeBind('btnCloseProjects', () => closeModalSafe('modalProjects'));

  safeBind('btnOpenCube', () => {
    openModalSafe('modalCube');
    render3DCube();
  });
  safeBind('btnCloseCube', () => closeModalSafe('modalCube'));

  safeBind('btnOpenRoulette', () => {
    openModalSafe('modalRoulette');
    if (typeof drawRouletteWheel === 'function') drawRouletteWheel();
  });
  safeBind('btnCloseRoulette', () => closeModalSafe('modalRoulette'));

  safeBind('btnDailyReward', () => {
    const now = Date.now();
    const last = parseInt(localStorage.getItem('ctp_daily_ts') || '0', 10);
    if (now - last < 20 * 3600 * 1000) {
      showToast('Daily reward already claimed today');
      return;
    }
    localStorage.setItem('ctp_daily_ts', String(now));
    state.seeds = (state.seeds || 0) + 50;
    if (typeof saveEconomy === 'function') saveEconomy();
    if (typeof updateHUD === 'function') updateHUD();
    showToast('+50 Daily Seeds!');
  });

  safeBind('btnExport', () => {
    updateExportPreview(state.exportScale || 4);
    if (typeof renderExportAdSlot === 'function') renderExportAdSlot();
    openModalSafe('modalExport');
  });
  safeBind('btnCloseExport', () => closeModalSafe('modalExport'));

  document.querySelectorAll('.scale-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const sc = parseInt(chip.dataset.scale || '4', 10);
      updateExportPreview(sc);
    });
  });

  safeBind('btnConfirmDownloadPNG', () => {
    const sc = state.exportScale || 4;
    if (typeof downloadScaledPNG === 'function') {
      downloadScaledPNG(sc);
    } else {
      const src = document.getElementById('mainCanvas');
      const out = document.createElement('canvas');
      out.width = src.width * sc;
      out.height = src.height * sc;
      const octx = out.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.drawImage(src, 0, 0, out.width, out.height);
      const a = document.createElement('a');
      a.download = `chicken-texture-${out.width}x${out.height}.png`;
      a.href = out.toDataURL('image/png');
      a.click();
    }
    closeModalSafe('modalExport');
  });

  // Color Picker modal & wheels
  safeBind('btnOpenColor', () => {
    openModalSafe('modalColorPicker');
    drawColorWheels();
    updateActiveColorPreview();
    renderRecentColors();
    renderPaletteSwatches('minecraft');
  });
  safeBind('btnCloseColor', () => {
    pushRecentColor();
    closeModalSafe('modalColorPicker');
  });

  const cw = document.getElementById('colorWheelCanvas');
  if (cw) {
    cw.addEventListener('pointerdown', (e) => { isDraggingColor = true; handleColorWheelPointer(e); });
    window.addEventListener('pointermove', (e) => { if (isDraggingColor) handleColorWheelPointer(e); });
    window.addEventListener('pointerup', () => { if (isDraggingColor) { isDraggingColor = false; pushRecentColor(); } });
  }

  const aw = document.getElementById('alphaWheelCanvas');
  if (aw) {
    aw.addEventListener('pointerdown', (e) => { isDraggingAlpha = true; handleAlphaWheelPointer(e); });
    window.addEventListener('pointermove', (e) => { if (isDraggingAlpha) handleAlphaWheelPointer(e); });
    window.addEventListener('pointerup', () => { if (isDraggingAlpha) { isDraggingAlpha = false; pushRecentColor(); } });
  }

  ['inpR', 'inpG', 'inpB', 'inpA'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const val = Math.max(0, Math.min(255, parseInt(el.value || '0', 10)));
      if (id === 'inpR') state.color.r = val;
      if (id === 'inpG') state.color.g = val;
      if (id === 'inpB') state.color.b = val;
      if (id === 'inpA') state.color.a = val;
      state.hsv = rgbToHsv(state.color.r, state.color.g, state.color.b);
      drawColorWheels();
      updateActiveColorPreview();
    });
  });

  document.querySelectorAll('.palette-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.palette-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderPaletteSwatches(tab.dataset.pal);
    });
  });

  // Tool switching buttons
  document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.tool = btn.dataset.tool;
      if (typeof updateBrushSubbar === 'function') updateBrushSubbar();
    });
  });

  // Bottom action buttons
  safeBind('btnUndo', () => {
    if (typeof performUndo === 'function') performUndo();
  });

  safeBind('btnSymmetry', (e, el) => {
    const modes = ['off', 'x', 'y', 'kaleido'];
    const labels = ['Sym: OFF', 'Sym: X', 'Sym: Y', 'Sym: Kaleido'];
    const idx = (modes.indexOf(state.symmetry || 'off') + 1) % modes.length;
    state.symmetry = modes[idx];
    el.textContent = labels[idx];
    if (typeof drawGridAndGuides === 'function') drawGridAndGuides();
  });

  safeBind('btnToggleGrid', (e, el) => {
    state.showGrid = !state.showGrid;
    el.classList.toggle('active', state.showGrid);
    el.textContent = state.showGrid ? 'Grid: ON' : 'Grid: OFF';
    if (typeof drawGridAndGuides === 'function') drawGridAndGuides();
  });

  safeBind('btnToggleTile', (e, el) => {
    state.showTile = !state.showTile;
    el.classList.toggle('active', state.showTile);
    el.textContent = state.showTile ? 'Tile: ON' : 'Tile: OFF';
    const box = document.getElementById('tilePreviewBox');
    if (box) box.style.display = state.showTile ? 'block' : 'none';
    if (state.showTile && typeof updateTilePreview === 'function') updateTilePreview();
  });

  safeBind('btnCopySel', () => copySelectionToClipboard(false));
  safeBind('btnPasteSel', () => pasteClipboardToLayer());

  safeBind('btnDeselect', (e, el) => {
    if (!state.selection) {
      showToast('No active selection');
      return;
    }
    if (el.dataset.confirming === '1') {
      state.selection = null;
      el.dataset.confirming = '0';
      el.textContent = 'Deselect (x2)';
      el.style.borderColor = '';
      clearTimeout(deselectConfirmTimer);
      if (typeof drawGridAndGuides === 'function') drawGridAndGuides();
      showToast('Selection cleared');
    } else {
      el.dataset.confirming = '1';
      el.textContent = 'Confirm?';
      el.style.borderColor = '#f59e0b';
      clearTimeout(deselectConfirmTimer);
      deselectConfirmTimer = setTimeout(() => {
        el.dataset.confirming = '0';
        el.textContent = 'Deselect (x2)';
        el.style.borderColor = '';
      }, 2500);
    }
  });

  safeBind('btnOpenClipboard', () => {
    const prev = document.getElementById('clipboardPreviewCanvas');
    if (prev) {
      const pctx = prev.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      pctx.clearRect(0, 0, prev.width, prev.height);
      if (state.clipboard) {
        const fit = Math.min(prev.width / state.clipboard.width, prev.height / state.clipboard.height);
        const dw = state.clipboard.width * fit, dh = state.clipboard.height * fit;
        pctx.drawImage(state.clipboard, (prev.width - dw) / 2, (prev.height - dh) / 2, dw, dh);
      }
    }
    openModalSafe('modalClipboard');
  });
  safeBind('btnCloseClipboard', () => closeModalSafe('modalClipboard'));
  safeBind('btnClipCopy', () => copySelectionToClipboard(false));
  safeBind('btnClipCut', () => copySelectionToClipboard(true));
  safeBind('btnClipPaste', () => { pasteClipboardToLayer(); closeModalSafe('modalClipboard'); });
  safeBind('btnClipUseStamp', () => {
    if (!state.clipboard) { showToast('Clipboard is empty'); return; }
    state.stampCanvas = state.clipboard;
    state.tool = 'stamp';
    document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === 'stamp'));
    closeModalSafe('modalClipboard');
    showToast('Stamp ready');
  });

  safeBind('btnShift', () => {
    if (typeof shiftCanvas === 'function') shiftCanvas(1, 0);
  });

  safeBind('btnRotate', () => {
    if (typeof rotateCanvas90 === 'function') rotateCanvas90();
  });

  safeBind('btnClear', () => {
    if (typeof saveUndo === 'function') saveUndo();
    const layer = state.layers[state.activeLayer];
    if (layer && layer.ctx) {
      layer.ctx.clearRect(0, 0, state.width, state.height);
      if (typeof compositeLayers === 'function') compositeLayers();
    }
  });

  // 3D Cube drag rotation
  const cubeCanvas = document.getElementById('cubeCanvas');
  if (cubeCanvas) {
    cubeCanvas.addEventListener('pointerdown', (e) => {
      isDraggingCube = true;
      lastCubeX = e.clientX;
      lastCubeY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDraggingCube) return;
      cubeRotY += (e.clientX - lastCubeX) * 0.015;
      cubeRotX += (e.clientY - lastCubeY) * 0.015;
      lastCubeX = e.clientX;
      lastCubeY = e.clientY;
      render3DCube();
    });
    window.addEventListener('pointerup', () => { isDraggingCube = false; });
  }

  // Close modals on backdrop tap
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', (e) => {
      if (e.target === m) m.classList.remove('open');
    });
  });

  updateActiveColorPreview();
}
