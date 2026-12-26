/* Chicken Pro Maker - Unified Core, Economy, Layers (#1-#8) & 32 Projects (core.js) */
(function () {
  'use strict';

  const MAX_SEEDS = 999999;
  const STORAGE_KEY_ECON = 'ctp_econ_v1';
  const STORAGE_KEY_PROJ = 'ctp_projects_32_v1';

  const CTP = {
    w: 32,
    h: 32,
    zoom: 12,
    panX: 0,
    panY: 0,
    grid: true,
    tile: false,
    symX: false,
    onionSkin: false,

    tool: 'pencil',
    brushSize: 1,
    brushShape: 'square',
    airbrushFlow: 50,
    color: { r: 220, g: 38, b: 38, a: 255 },
    recentColors: ['#dc2626', '#fbbf24', '#ffffff', '#111827', '#2563eb', '#16a34a'],

    layers: [],
    activeLayerIdx: 0,
    undoStack: [],
    maxUndo: 25,

    selection: null,
    clipboard: null,
    stampBuffer: null,

    frames: [],
    currentFrameIdx: 0,
    fps: 8,
    loop: true,
    isPlaying: false,
    playTimer: null,

    seeds: 100,
    adSkips: 0,
    goldenToolUntil: 0,
    lastDailyClaim: '',
    lastOfflineTick: Date.now(),

    hdExpiresAt: 0,
    hdTimer: null,

    mainCanvas: null,
    mainCtx: null,
    compCanvas: null,
    compCtx: null
  };

  window.CTP = CTP;
  window.APP = CTP;
  window.state = CTP;
  window.AppState = CTP;

  /* Safe Economy & Seeds System */
  CTP.sanitizeNumber = function (val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n) || Number.isNaN(n)) return fallback;
    return Math.max(0, Math.min(MAX_SEEDS, Math.floor(n)));
  };

  CTP.loadEconomy = function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_ECON);
      if (raw) {
        const data = JSON.parse(raw);
        CTP.seeds = CTP.sanitizeNumber(data.seeds, 100);
        CTP.adSkips = CTP.sanitizeNumber(data.adSkips, 0);
        CTP.goldenToolUntil = Number(data.goldenToolUntil) || 0;
        CTP.lastDailyClaim = String(data.lastDailyClaim || '');
        CTP.lastOfflineTick = Number(data.lastOfflineTick) || Date.now();
      }
    } catch (e) {
      CTP.seeds = 100;
    }

    const now = Date.now();
    const elapsed = now - CTP.lastOfflineTick;
    const intervals = Math.floor(elapsed / (15 * 60 * 1000));
    if (intervals > 0) {
      const bonus = Math.min(200, intervals * 20);
      CTP.addSeeds(bonus, true);
      CTP.lastOfflineTick = now;
      CTP.saveEconomy();
      setTimeout(() => CTP.toast('Offline bonus: +' + bonus + ' Seeds'), 800);
    }
  };

  CTP.saveEconomy = function () {
    try {
      CTP.seeds = CTP.sanitizeNumber(CTP.seeds, 0);
      CTP.adSkips = CTP.sanitizeNumber(CTP.adSkips, 0);
      localStorage.setItem(STORAGE_KEY_ECON, JSON.stringify({
        seeds: CTP.seeds,
        adSkips: CTP.adSkips,
        goldenToolUntil: CTP.goldenToolUntil,
        lastDailyClaim: CTP.lastDailyClaim,
        lastOfflineTick: CTP.lastOfflineTick
      }));
    } catch (e) {}
  };

  CTP.addSeeds = function (amount, silent) {
    const safeAdd = CTP.sanitizeNumber(amount, 0);
    CTP.seeds = Math.min(MAX_SEEDS, CTP.sanitizeNumber(CTP.seeds, 0) + safeAdd);
    CTP.saveEconomy();
    CTP.updateHud();
    if (!silent && safeAdd > 0) {
      CTP.toast('+' + safeAdd + ' Seeds');
    }
  };

  CTP.spendSeeds = function (cost) {
    const safeCost = CTP.sanitizeNumber(cost, 0);
    if (CTP.seeds < safeCost) return false;
    CTP.seeds = Math.max(0, CTP.seeds - safeCost);
    CTP.saveEconomy();
    CTP.updateHud();
    return true;
  };

  CTP.isGoldenToolActive = function () {
    return Date.now() < (CTP.goldenToolUntil || 0);
  };

  /* Color Utilities */
  CTP.rgbaToHex = function (r, g, b) {
    const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + toHex(r) + toHex(g) + toHex(b);
  };

  CTP.hexToRgba = function (hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length === 3) {
      return {
        r: parseInt(clean[0] + clean[0], 16) || 0,
        g: parseInt(clean[1] + clean[1], 16) || 0,
        b: parseInt(clean[2] + clean[2], 16) || 0,
        a: 255
      };
    }
    return {
      r: parseInt(clean.slice(0, 2), 16) || 0,
      g: parseInt(clean.slice(2, 4), 16) || 0,
      b: parseInt(clean.slice(4, 6), 16) || 0,
      a: 255
    };
  };

  CTP.setColor = function (r, g, b, a) {
    CTP.color = {
      r: Math.max(0, Math.min(255, Math.round(r))),
      g: Math.max(0, Math.min(255, Math.round(g))),
      b: Math.max(0, Math.min(255, Math.round(b))),
      a: a === undefined ? 255 : Math.max(0, Math.min(255, Math.round(a)))
    };
    const hex = CTP.rgbaToHex(CTP.color.r, CTP.color.g, CTP.color.b);
    const sw = document.getElementById('activeColorSwatch');
    if (sw) sw.style.background = hex;
    const hexIn = document.getElementById('hexColorInput');
    if (hexIn) hexIn.value = hex;
    const nat = document.getElementById('nativeColorPicker');
    if (nat) nat.value = hex;
  };

  CTP.pushRecentColor = function () {
    const hex = CTP.rgbaToHex(CTP.color.r, CTP.color.g, CTP.color.b).toLowerCase();
    CTP.recentColors = [hex, ...CTP.recentColors.filter(c => c.toLowerCase() !== hex)].slice(0, 12);
    if (typeof CTP.renderPaletteUI === 'function') CTP.renderPaletteUI();
  };

  /* Layers (#1-#8 Priority Only, Strictly No Text Names) */
  CTP.createLayer = function (priority) {
    const c = document.createElement('canvas');
    c.width = CTP.w;
    c.height = CTP.h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    return {
      id: 'layer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      priority: Math.max(1, Math.min(8, Number(priority) || 1)),
      visible: true,
      opacity: 1,
      canvas: c,
      ctx: ctx
    };
  };

  CTP.getSortedLayers = function () {
    return [...CTP.layers].sort((a, b) => a.priority - b.priority);
  };

  CTP.getActiveLayer = function () {
    if (!CTP.layers.length) {
      CTP.layers.push(CTP.createLayer(1));
      CTP.activeLayerIdx = 0;
    }
    if (CTP.activeLayerIdx < 0 || CTP.activeLayerIdx >= CTP.layers.length) {
      CTP.activeLayerIdx = 0;
    }
    return CTP.layers[CTP.activeLayerIdx];
  };

  CTP.addLayer = function () {
    if (CTP.layers.length >= 8) {
      CTP.toast('Maximum 8 layers (#1-#8)');
      return;
    }
    CTP.saveUndo();
    const used = new Set(CTP.layers.map(l => l.priority));
    let nextPrio = 1;
    for (let p = 1; p <= 8; p++) {
      if (!used.has(p)) {
        nextPrio = p;
        break;
      }
    }
    const nl = CTP.createLayer(nextPrio);
    CTP.layers.push(nl);
    CTP.activeLayerIdx = CTP.layers.length - 1;
    CTP.renderLayersUI();
    CTP.render();
  };

  CTP.deleteLayer = function (idx) {
    if (CTP.layers.length <= 1) {
      CTP.toast('At least 1 layer is required');
      return;
    }
    CTP.saveUndo();
    CTP.layers.splice(idx, 1);
    CTP.activeLayerIdx = Math.max(0, Math.min(CTP.layers.length - 1, CTP.activeLayerIdx));
    CTP.renderLayersUI();
    CTP.render();
  };

  CTP.mergeLayerDown = function () {
    const sorted = CTP.getSortedLayers();
    const active = CTP.getActiveLayer();
    const sIdx = sorted.indexOf(active);
    if (sIdx <= 0) {
      CTP.toast('No lower layer to merge');
      return;
    }
    CTP.saveUndo();
    const below = sorted[sIdx - 1];
    below.ctx.save();
    below.ctx.globalAlpha = active.opacity;
    below.ctx.drawImage(active.canvas, 0, 0);
    below.ctx.restore();

    const rawIdx = CTP.layers.indexOf(active);
    CTP.layers.splice(rawIdx, 1);
    CTP.activeLayerIdx = CTP.layers.indexOf(below);
    CTP.renderLayersUI();
    CTP.render();
    CTP.toast('Layers merged');
  };

  CTP.renderLayersUI = function () {
    const list = document.getElementById('layersList');
    if (!list) return;
    list.innerHTML = '';

    const displayOrder = [...CTP.layers]
      .map((layer, rawIdx) => ({ layer, rawIdx }))
      .sort((a, b) => b.layer.priority - a.layer.priority);

    displayOrder.forEach(({ layer, rawIdx }) => {
      const row = document.createElement('div');
      row.className = 'layer-row' + (rawIdx === CTP.activeLayerIdx ? ' active' : '');
      row.addEventListener('click', (e) => {
        if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;
        CTP.activeLayerIdx = rawIdx;
        CTP.renderLayersUI();
      });

      const prioSel = document.createElement('select');
      prioSel.className = 'select-field';
      prioSel.style.padding = '4px 6px';
      for (let p = 1; p <= 8; p++) {
        const opt = document.createElement('option');
        opt.value = String(p);
        opt.textContent = '#' + p;
        if (layer.priority === p) opt.selected = true;
        prioSel.appendChild(opt);
      }
      prioSel.addEventListener('change', () => {
        layer.priority = parseInt(prioSel.value, 10) || 1;
        CTP.renderLayersUI();
        CTP.render();
      });

      const thumb = document.createElement('canvas');
      thumb.width = 28;
      thumb.height = 28;
      thumb.className = 'layer-thumb';
      const tctx = thumb.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(layer.canvas, 0, 0, 28, 28);

      const visBtn = document.createElement('button');
      visBtn.type = 'button';
      visBtn.className = 'btn' + (layer.visible ? ' active' : '');
      visBtn.style.minHeight = '30px';
      visBtn.style.padding = '4px 8px';
      visBtn.textContent = layer.visible ? 'ON' : 'OFF';
      visBtn.addEventListener('click', () => {
        layer.visible = !layer.visible;
        CTP.renderLayersUI();
        CTP.render();
      });

      const opRange = document.createElement('input');
      opRange.type = 'range';
      opRange.min = '0';
      opRange.max = '100';
      opRange.value = String(Math.round(layer.opacity * 100));
      opRange.style.flex = '1';
      opRange.addEventListener('input', () => {
        layer.opacity = (parseInt(opRange.value, 10) || 0) / 100;
        CTP.render();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-red';
      delBtn.style.minHeight = '30px';
      delBtn.style.padding = '4px 8px';
      delBtn.textContent = 'X';
      delBtn.addEventListener('click', () => CTP.deleteLayer(rawIdx));

      row.appendChild(prioSel);
      row.appendChild(thumb);
      row.appendChild(visBtn);
      row.appendChild(opRange);
      row.appendChild(delBtn);
      list.appendChild(row);
    });
  };

  /* Undo Stack */
  CTP.saveUndo = function () {
    const snap = {
      w: CTP.w,
      h: CTP.h,
      activeLayerIdx: CTP.activeLayerIdx,
      layers: CTP.layers.map(l => ({
        priority: l.priority,
        visible: l.visible,
        opacity: l.opacity,
        data: l.ctx.getImageData(0, 0, CTP.w, CTP.h)
      }))
    };
    CTP.undoStack.push(snap);
    if (CTP.undoStack.length > CTP.maxUndo) CTP.undoStack.shift();
  };

  CTP.undo = function () {
    if (!CTP.undoStack.length) {
      CTP.toast('Nothing to undo');
      return;
    }
    const snap = CTP.undoStack.pop();
    CTP.w = snap.w;
    CTP.h = snap.h;
    CTP.layers = snap.layers.map(item => {
      const l = CTP.createLayer(item.priority);
      l.visible = item.visible;
      l.opacity = item.opacity;
      l.ctx.putImageData(item.data, 0, 0);
      return l;
    });
    CTP.activeLayerIdx = Math.max(0, Math.min(CTP.layers.length - 1, snap.activeLayerIdx));
    CTP.updateHud();
    CTP.renderLayersUI();
    CTP.render();
    if (typeof CTP.syncCurrentFrameFromLayers === 'function') CTP.syncCurrentFrameFromLayers();
  };

  /* Canvas Size & Paid HD Timer */
  CTP.getPresetCost = function (size) {
    if (size <= 64) return 0;
    if (size <= 96) return 25;
    if (size <= 128) return 40;
    if (size <= 256) return 70;
    if (size <= 512) return 120;
    if (size <= 1024) return 200;
    return 350;
  };

  CTP.resizeCanvas = function (newW, newH, preserveArt) {
    newW = Math.max(8, Math.min(2048, Math.round(newW)));
    newH = Math.max(8, Math.min(2048, Math.round(newH)));
    CTP.saveUndo();

    const oldW = CTP.w;
    const oldH = CTP.h;
    CTP.w = newW;
    CTP.h = newH;

    CTP.layers.forEach(l => {
      const tmp = document.createElement('canvas');
      tmp.width = oldW;
      tmp.height = oldH;
      tmp.getContext('2d').drawImage(l.canvas, 0, 0);

      l.canvas.width = newW;
      l.canvas.height = newH;
      l.ctx = l.canvas.getContext('2d', { willReadFrequently: true });
      l.ctx.imageSmoothingEnabled = false;
      if (preserveArt) {
        l.ctx.drawImage(tmp, 0, 0, oldW, oldH, 0, 0, newW, newH);
      }
    });

    CTP.frames.forEach(f => {
      if (!f || !f.layers) return;
      f.layers.forEach(fl => {
        const tmp = document.createElement('canvas');
        tmp.width = oldW;
        tmp.height = oldH;
        tmp.getContext('2d').drawImage(fl.canvas, 0, 0);

        fl.canvas.width = newW;
        fl.canvas.height = newH;
        fl.ctx = fl.canvas.getContext('2d', { willReadFrequently: true });
        fl.ctx.imageSmoothingEnabled = false;
        if (preserveArt) {
          fl.ctx.drawImage(tmp, 0, 0, oldW, oldH, 0, 0, newW, newH);
        }
      });
      if (typeof CTP.refreshFrameThumb === 'function') CTP.refreshFrameThumb(f);
    });

    CTP.selection = null;
    CTP.fitCanvasToWorkspace();
    CTP.updateHud();
    CTP.renderLayersUI();
    if (typeof CTP.renderFramesUI === 'function') CTP.renderFramesUI();
    CTP.render();
  };

  CTP.applyCanvasChoice = function (newW, newH, preserveArt) {
    const maxDim = Math.max(newW, newH);
    const cost = CTP.getPresetCost(maxDim);
    if (cost > 0) {
      if (!CTP.spendSeeds(cost)) {
        CTP.toast('Not enough Seeds (' + cost + ' required)');
        return false;
      }
      CTP.startHdTimer(4 * 60);
    } else {
      CTP.stopHdTimer();
    }
    CTP.resizeCanvas(newW, newH, preserveArt);
    return true;
  };

  CTP.startHdTimer = function (seconds) {
    CTP.hdExpiresAt = Date.now() + seconds * 1000;
    clearInterval(CTP.hdTimer);
    CTP.updateHud();
    CTP.hdTimer = setInterval(() => {
      const rem = Math.max(0, Math.ceil((CTP.hdExpiresAt - Date.now()) / 1000));
      CTP.updateHud();
      if (rem <= 0) {
        clearInterval(CTP.hdTimer);
        CTP.openModal('modalTimeLock');
      }
    }, 1000);
  };

  CTP.stopHdTimer = function () {
    CTP.hdExpiresAt = 0;
    clearInterval(CTP.hdTimer);
    CTP.updateHud();
  };

  CTP.extendHdSession = function (minutes) {
    CTP.closeAllModals();
    CTP.startHdTimer(minutes * 60);
    CTP.toast('HD Canvas extended by +' + minutes + ' min');
  };

  CTP.convertToFreeCanvas32 = function () {
    CTP.stopHdTimer();
    CTP.resizeCanvas(32, 32, true);
    CTP.closeAllModals();
    CTP.toast('Converted to free 32x32 canvas');
  };

  /* 32 Project Slots */
  CTP.getProjectsArray = function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROJ);
      const arr = raw ? JSON.parse(raw) : [];
      const res = new Array(32).fill(null);
      if (Array.isArray(arr)) {
        for (let i = 0; i < 32; i++) res[i] = arr[i] || null;
      }
      return res;
    } catch (e) {
      return new Array(32).fill(null);
    }
  };

  CTP.saveProjectSlot = function (slotIdx) {
    try {
      CTP.render();
      const projects = CTP.getProjectsArray();
      const thumb = document.createElement('canvas');
      thumb.width = 48;
      thumb.height = 48;
      const tctx = thumb.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(CTP.compCanvas, 0, 0, 48, 48);

      projects[slotIdx] = {
        w: CTP.w,
        h: CTP.h,
        updatedAt: Date.now(),
        thumb: thumb.toDataURL('image/png'),
        layers: CTP.layers.map(l => ({
          priority: l.priority,
          visible: l.visible,
          opacity: l.opacity,
          png: l.canvas.toDataURL('image/png')
        }))
      };
      localStorage.setItem(STORAGE_KEY_PROJ, JSON.stringify(projects));
      CTP.renderProjectsList();
      CTP.toast('Saved to Slot #' + (slotIdx + 1));
    } catch (e) {
      CTP.toast('Storage limit reached — clear an unused slot');
    }
  };

  CTP.loadProjectSlot = function (slotIdx) {
    const projects = CTP.getProjectsArray();
    const item = projects[slotIdx];
    if (!item) return;

    CTP.saveUndo();
    CTP.w = item.w || 32;
    CTP.h = item.h || 32;
    if (Math.max(CTP.w, CTP.h) > 64) {
      CTP.startHdTimer(4 * 60);
    } else {
      CTP.stopHdTimer();
    }

    const loadedLayers = [];
    let pending = item.layers.length;
    if (!pending) return;

    item.layers.forEach((ld, idx) => {
      const nl = CTP.createLayer(ld.priority || idx + 1);
      nl.visible = ld.visible !== false;
      nl.opacity = ld.opacity === undefined ? 1 : ld.opacity;
      loadedLayers[idx] = nl;

      const img = new Image();
      img.onload = () => {
        nl.ctx.clearRect(0, 0, CTP.w, CTP.h);
        nl.ctx.drawImage(img, 0, 0, CTP.w, CTP.h);
        pending--;
        if (pending === 0) {
          CTP.layers = loadedLayers;
          CTP.activeLayerIdx = 0;
          if (typeof CTP.resetFramesToCurrent === 'function') CTP.resetFramesToCurrent();
          CTP.fitCanvasToWorkspace();
          CTP.updateHud();
          CTP.renderLayersUI();
          CTP.render();
          CTP.closeAllModals();
          CTP.toast('Loaded Slot #' + (slotIdx + 1));
        }
      };
      img.src = ld.png;
    });
  };

  CTP.deleteProjectSlot = function (slotIdx) {
    const projects = CTP.getProjectsArray();
    projects[slotIdx] = null;
    localStorage.setItem(STORAGE_KEY_PROJ, JSON.stringify(projects));
    CTP.renderProjectsList();
    CTP.toast('Slot #' + (slotIdx + 1) + ' cleared');
  };

  CTP.renderProjectsList = function () {
    const grid = document.getElementById('projectsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const projects = CTP.getProjectsArray();

    for (let i = 0; i < 32; i++) {
      const item = projects[i];
      const card = document.createElement('div');
      card.className = 'project-card';

      const title = document.createElement('div');
      title.className = 'slot-label';
      title.textContent = item ? ('#' + (i + 1) + ' (' + item.w + 'x' + item.h + ')') : ('Slot #' + (i + 1) + ' — Empty');

      const preview = document.createElement('div');
      preview.style.cssText = 'width:52px;height:52px;background:#0b0f19;border:1px solid #2c3854;border-radius:6px;display:flex;align-items:center;justify-content:center;';
      if (item && item.thumb) {
        const img = document.createElement('img');
        img.src = item.thumb;
        img.style.cssText = 'width:48px;height:48px;image-rendering:pixelated;';
        preview.appendChild(img);
      }

      const actions = document.createElement('div');
      actions.className = 'row-wrap';
      actions.style.justifyContent = 'center';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-primary';
      saveBtn.style.cssText = 'min-height:28px;padding:3px 7px;font-size:11px;';
      saveBtn.textContent = 'Save';
      saveBtn.addEventListener('click', () => CTP.saveProjectSlot(i));
      actions.appendChild(saveBtn);

      if (item) {
        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'btn btn-green';
        loadBtn.style.cssText = 'min-height:28px;padding:3px 7px;font-size:11px;';
        loadBtn.textContent = 'Load';
        loadBtn.addEventListener('click', () => CTP.loadProjectSlot(i));
        actions.appendChild(loadBtn);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-red';
        delBtn.style.cssText = 'min-height:28px;padding:3px 7px;font-size:11px;';
        delBtn.textContent = 'X';
        delBtn.addEventListener('click', () => CTP.deleteProjectSlot(i));
        actions.appendChild(delBtn);
      }

      card.appendChild(title);
      card.appendChild(preview);
      card.appendChild(actions);
      grid.appendChild(card);
    }
  };

  /* Workspace Viewport & Rendering */
  CTP.fitCanvasToWorkspace = function () {
    const ws = document.getElementById('workspace');
    if (!ws) return;
    const rect = ws.getBoundingClientRect();
    const availW = Math.max(80, rect.width - 36);
    const availH = Math.max(80, rect.height - 36);
    CTP.zoom = Math.max(1, Math.min(48, Math.floor(Math.min(availW / CTP.w, availH / CTP.h))));
    CTP.panX = Math.round((rect.width - CTP.w * CTP.zoom) / 2);
    CTP.panY = Math.round((rect.height - CTP.h * CTP.zoom) / 2);
    CTP.render();
  };

  CTP.composeLayersTo = function (targetCtx, layersList) {
    targetCtx.clearRect(0, 0, CTP.w, CTP.h);
    const sorted = [...layersList].sort((a, b) => a.priority - b.priority);
    sorted.forEach(l => {
      if (!l.visible) return;
      targetCtx.save();
      targetCtx.globalAlpha = l.opacity;
      targetCtx.drawImage(l.canvas, 0, 0);
      targetCtx.restore();
    });
  };

  CTP.render = function () {
    const mc = CTP.mainCanvas;
    const ctx = CTP.mainCtx;
    if (!mc || !ctx) return;

    const ws = document.getElementById('workspace');
    if (ws) {
      const r = ws.getBoundingClientRect();
      if (mc.width !== Math.round(r.width) || mc.height !== Math.round(r.height)) {
        mc.width = Math.round(r.width);
        mc.height = Math.round(r.height);
      }
    }

    if (!CTP.compCanvas) {
      CTP.compCanvas = document.createElement('canvas');
      CTP.compCtx = CTP.compCanvas.getContext('2d');
    }
    CTP.compCanvas.width = CTP.w;
    CTP.compCanvas.height = CTP.h;
    CTP.compCtx.imageSmoothingEnabled = false;
    CTP.composeLayersTo(CTP.compCtx, CTP.layers);

    ctx.clearRect(0, 0, mc.width, mc.height);
    ctx.imageSmoothingEnabled = false;

    const cw = CTP.w * CTP.zoom;
    const ch = CTP.h * CTP.zoom;

    // Transparency Checkerboard
    const sq = Math.max(6, Math.min(16, CTP.zoom));
    for (let y = 0; y < ch; y += sq) {
      for (let x = 0; x < cw; x += sq) {
        const dark = ((Math.floor(x / sq) + Math.floor(y / sq)) % 2) === 0;
        ctx.fillStyle = dark ? '#1f2937' : '#2c374b';
        ctx.fillRect(
          CTP.panX + x,
          CTP.panY + y,
          Math.min(sq, cw - x),
          Math.min(sq, ch - y)
        );
      }
    }

    // Tile 3x3 Preview
    if (CTP.tile) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      for (let ty = -1; ty <= 1; ty++) {
        for (let tx = -1; tx <= 1; tx++) {
          if (tx === 0 && ty === 0) continue;
          ctx.drawImage(CTP.compCanvas, CTP.panX + tx * cw, CTP.panY + ty * ch, cw, ch);
        }
      }
      ctx.restore();
    }

    // Main Composite Art
    ctx.drawImage(CTP.compCanvas, CTP.panX, CTP.panY, cw, ch);

    // Pixel Grid
    if (CTP.grid && CTP.zoom >= 4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= CTP.w; x++) {
        const px = Math.round(CTP.panX + x * CTP.zoom) + 0.5;
        ctx.moveTo(px, CTP.panY);
        ctx.lineTo(px, CTP.panY + ch);
      }
      for (let y = 0; y <= CTP.h; y++) {
        const py = Math.round(CTP.panY + y * CTP.zoom) + 0.5;
        ctx.moveTo(CTP.panX, py);
        ctx.lineTo(CTP.panX + cw, py);
      }
      ctx.stroke();
    }

    // Symmetry X Axis
    if (CTP.symX) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const midX = CTP.panX + cw / 2;
      ctx.moveTo(midX, CTP.panY);
      ctx.lineTo(midX, CTP.panY + ch);
      ctx.stroke();
    }

    // Outer Canvas Border
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(CTP.panX - 0.5, CTP.panY - 0.5, cw + 1, ch + 1);

    // Active Selection Marching Border
    if (CTP.selection) {
      const s = CTP.selection;
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(
        CTP.panX + s.x * CTP.zoom,
        CTP.panY + s.y * CTP.zoom,
        s.w * CTP.zoom,
        s.h * CTP.zoom
      );
      ctx.restore();
    }
  };

  /* Export PNG / Sprite Sheet */
  CTP.generateExportDataUrl = function () {
    const scale = parseInt((document.getElementById('exportScale') || {}).value, 10) || 4;
    const mode = (document.getElementById('exportMode') || {}).value || 'single';
    const out = document.createElement('canvas');
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;

    if (mode === 'sheet' && CTP.frames.length > 1) {
      if (typeof CTP.syncCurrentFrameFromLayers === 'function') CTP.syncCurrentFrameFromLayers();
      out.width = CTP.w * scale * CTP.frames.length;
      out.height = CTP.h * scale;
      octx.imageSmoothingEnabled = false;
      CTP.frames.forEach((f, idx) => {
        if (f && f.thumb) {
          octx.drawImage(f.thumb, idx * CTP.w * scale, 0, CTP.w * scale, CTP.h * scale);
        }
      });
    } else {
      CTP.render();
      out.width = CTP.w * scale;
      out.height = CTP.h * scale;
      octx.imageSmoothingEnabled = false;
      octx.drawImage(CTP.compCanvas, 0, 0, out.width, out.height);
    }
    return out.toDataURL('image/png');
  };

  CTP.updateExportPreview = function () {
    const img = document.getElementById('exportPreviewImg');
    if (img) img.src = CTP.generateExportDataUrl();
  };

  CTP.generateRandomCode = function () {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const len = Math.floor(Math.random() * 13) + 6; // random length from 6 to 18 characters
    let code = '';
    for (let i = 0; i < len; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  CTP.downloadExportPng = function () {
    const dataUrl = CTP.generateExportDataUrl();
    const randomCode = CTP.generateRandomCode();
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'chicken-pro-maker-' + randomCode + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    CTP.toast('PNG exported successfully');
  };

  /* HUD, Modals & Toast */
  CTP.updateHud = function () {
    const sEl = document.getElementById('seedsVal');
    if (sEl) sEl.textContent = String(CTP.seeds);
    const kEl = document.getElementById('skipsVal');
    if (kEl) kEl.textContent = String(CTP.adSkips);
    const bEl = document.getElementById('canvasSizeBadge');
    if (bEl) bEl.textContent = CTP.w + 'x' + CTP.h;

    const tEl = document.getElementById('canvasTimerBadge');
    if (tEl) {
      if (CTP.hdExpiresAt > Date.now()) {
        const rem = Math.max(0, Math.ceil((CTP.hdExpiresAt - Date.now()) / 1000));
        const mm = String(Math.floor(rem / 60)).padStart(2, '0');
        const ss = String(rem % 60).padStart(2, '0');
        tEl.style.display = 'inline-flex';
        tEl.textContent = 'HD ' + mm + ':' + ss;
      } else {
        tEl.style.display = 'none';
      }
    }
  };

  CTP.openModal = function (id) {
    CTP.closeAllModals();
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  };

  CTP.closeAllModals = function () {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  };

  CTP.toast = function (msg) {
    let el = document.getElementById('ctpToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ctpToast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(CTP._toastTimer);
    CTP._toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  };

  CTP.initCore = function () {
    CTP.mainCanvas = document.getElementById('mainCanvas');
    if (CTP.mainCanvas) {
      CTP.mainCtx = CTP.mainCanvas.getContext('2d', { willReadFrequently: true });
    }
    CTP.loadEconomy();
    CTP.layers = [CTP.createLayer(1)];
    CTP.activeLayerIdx = 0;
    CTP.setColor(220, 38, 38, 255);
    CTP.fitCanvasToWorkspace();
    CTP.updateHud();
    window.addEventListener('resize', () => CTP.fitCanvasToWorkspace());
  };
})();
