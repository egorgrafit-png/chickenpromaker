/* Chicken Pro Maker — Core Engine (core.js) */
(function () {
  'use strict';

  const MAX_SEEDS = 999999;
  const STORAGE_KEY = 'cpm_state_v1';
  const PROJECTS_KEY = 'cpm_projects_32_v1';

  const CTP = {
    version: '1.0.0',
    width: 32,
    height: 32,
    seeds: 100,
    skips: 0,
    dailyDate: '',
    lastOfflineTs: Date.now(),
    hdSeconds: 0,
    hdActive: false,
    noAdsUntil: 0,
    directLink: 'https://araplhn.org/4/d1a65f3cfcabc6e584218a06193293a6',

    tool: 'pencil',
    brushForm: 'round',
    brushSize: 1,
    airFlow: 60,
    color: { r: 220, g: 38, b: 38, a: 255 },
    recentColors: [
      '#dc2626', '#f59e0b', '#10b981', '#3b82f6',
      '#8b5cf6', '#ec4899', '#ffffff', '#111827'
    ],

    grid: true,
    tile3x3: false,
    symX: false,

    zoom: 12,
    panX: 0,
    panY: 0,

    frames: [],
    currentFrame: 0,
    activeLayerIdx: 0,
    fps: 8,
    playing: false,
    playTimer: null,

    undoStack: [],
    selection: null,
    clipboard: null,
    stampData: null,

    cubeFaces: {
      front: 'current',
      back: 'current',
      top: 'current',
      bottom: 'current',
      left: 'current',
      right: 'current'
    },

    safeBind(elOrId, eventName, handler) {
      try {
        const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
        if (!el) return;
        el.addEventListener(eventName, function (e) {
          try {
            handler(e, el);
          } catch (err) {
            console.error('[CTP Handler Error]', elOrId, err);
          }
        });
      } catch (err) {
        console.error('[CTP Bind Error]', elOrId, err);
      }
    },

    toast(msg) {
      const el = document.getElementById('toastMsg');
      if (!el) return;
      el.textContent = String(msg);
      el.classList.add('show');
      clearTimeout(CTP._toastTimer);
      CTP._toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
    },

    clampSeeds(val) {
      const n = Number(val);
      if (!Number.isFinite(n) || Number.isNaN(n)) return 0;
      return Math.max(0, Math.min(MAX_SEEDS, Math.floor(n)));
    },

    addSeeds(delta) {
      const d = Number(delta);
      if (!Number.isFinite(d) || Number.isNaN(d)) return;
      CTP.seeds = CTP.clampSeeds(CTP.seeds + Math.floor(d));
      CTP.saveMeta();
      CTP.updateHUD();
    },

    spendSeeds(cost) {
      const c = Math.max(0, Math.floor(Number(cost) || 0));
      if (CTP.seeds < c) return false;
      CTP.seeds = CTP.clampSeeds(CTP.seeds - c);
      CTP.saveMeta();
      CTP.updateHUD();
      return true;
    },

    addSkips(delta) {
      const d = Math.floor(Number(delta) || 0);
      CTP.skips = Math.max(0, Math.min(9999, CTP.skips + d));
      CTP.saveMeta();
      CTP.updateHUD();
    },

    saveMeta() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          seeds: CTP.seeds,
          skips: CTP.skips,
          dailyDate: CTP.dailyDate,
          lastOfflineTs: CTP.lastOfflineTs,
          noAdsUntil: CTP.noAdsUntil,
          recentColors: CTP.recentColors
        }));
      } catch (e) {}
    },

    loadMeta() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const data = JSON.parse(raw);
          CTP.seeds = CTP.clampSeeds(data.seeds !== undefined ? data.seeds : 100);
          CTP.skips = Math.max(0, Math.min(9999, Math.floor(Number(data.skips) || 0)));
          CTP.dailyDate = typeof data.dailyDate === 'string' ? data.dailyDate : '';
          CTP.lastOfflineTs = Number(data.lastOfflineTs) || Date.now();
          CTP.noAdsUntil = Number(data.noAdsUntil) || 0;
          if (Array.isArray(data.recentColors) && data.recentColors.length) {
            CTP.recentColors = data.recentColors.slice(0, 8);
          }
        }
      } catch (e) {}

      const now = Date.now();
      const elapsed = now - CTP.lastOfflineTs;
      const intervals = Math.floor(elapsed / (15 * 60 * 1000));
      if (intervals > 0) {
        const bonus = Math.min(48, intervals) * 20;
        CTP.lastOfflineTs = now;
        CTP.addSeeds(bonus);
        setTimeout(() => CTP.toast('Offline bonus: +' + bonus + ' Seeds'), 900);
      } else {
        CTP.lastOfflineTs = now;
        CTP.saveMeta();
      }
    },

    claimDaily() {
      const today = new Date().toISOString().slice(0, 10);
      if (CTP.dailyDate === today) {
        CTP.toast('Daily +50 already claimed today');
        return;
      }
      CTP.dailyDate = today;
      CTP.addSeeds(50);
      CTP.toast('Daily bonus: +50 Seeds!');
    },

    rgbaStr(c) {
      const col = c || CTP.color;
      return `rgba(${col.r},${col.g},${col.b},${(col.a / 255).toFixed(3)})`;
    },

    hexFromColor(c) {
      const col = c || CTP.color;
      const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
      return '#' + h(col.r) + h(col.g) + h(col.b);
    },

    setColorFromHex(hex, alpha) {
      const clean = String(hex).replace('#', '').trim();
      if (clean.length === 6) {
        CTP.color.r = parseInt(clean.slice(0, 2), 16) || 0;
        CTP.color.g = parseInt(clean.slice(2, 4), 16) || 0;
        CTP.color.b = parseInt(clean.slice(4, 6), 16) || 0;
        if (alpha !== undefined) CTP.color.a = Math.max(0, Math.min(255, alpha));
        CTP.pushRecentColor(CTP.hexFromColor());
        CTP.updateColorUI();
      }
    },

    pushRecentColor(hex) {
      const norm = hex.toLowerCase();
      CTP.recentColors = [norm, ...CTP.recentColors.filter((x) => x !== norm)].slice(0, 8);
      CTP.saveMeta();
    },

    updateColorUI() {
      const sw = document.getElementById('activeColorSwatch');
      if (sw) sw.style.background = CTP.rgbaStr();
      const qp = document.getElementById('quickPalette');
      if (qp) {
        qp.innerHTML = '';
        CTP.recentColors.forEach((hex) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'quick-dot' + (CTP.hexFromColor() === hex ? ' active' : '');
          btn.style.background = hex;
          btn.addEventListener('click', () => CTP.setColorFromHex(hex, 255));
          qp.appendChild(btn);
        });
      }
    },

    createLayerCanvas(w, h) {
      const c = document.createElement('canvas');
      c.width = w || CTP.width;
      c.height = h || CTP.height;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      return c;
    },

    createLayer(priority, w, h) {
      return {
        priority: Math.max(1, Math.min(8, priority || 1)),
        visible: true,
        opacity: 1,
        canvas: CTP.createLayerCanvas(w, h)
      };
    },

    createFrame(w, h, durationMs) {
      return {
        durationMs: durationMs || Math.round(1000 / Math.max(1, CTP.fps)),
        layers: [CTP.createLayer(1, w, h)]
      };
    },

    getFrame(idx) {
      const i = idx !== undefined ? idx : CTP.currentFrame;
      return CTP.frames[i] || CTP.frames[0];
    },

    getActiveLayer() {
      const fr = CTP.getFrame();
      if (!fr) return null;
      if (CTP.activeLayerIdx >= fr.layers.length) CTP.activeLayerIdx = fr.layers.length - 1;
      return fr.layers[CTP.activeLayerIdx];
    },

    sortLayersAllFrames() {
      const activeLayer = CTP.getActiveLayer();
      CTP.frames.forEach((fr) => {
        fr.layers.sort((a, b) => a.priority - b.priority);
      });
      const curFr = CTP.getFrame();
      if (activeLayer && curFr) {
        const found = curFr.layers.indexOf(activeLayer);
        if (found >= 0) CTP.activeLayerIdx = found;
      }
    },

    syncLayerStructure() {
      const base = CTP.getFrame();
      if (!base) return;
      base.layers.sort((a, b) => a.priority - b.priority);
      const count = base.layers.length;
      CTP.frames.forEach((fr, fIdx) => {
        if (fIdx === CTP.currentFrame) return;
        while (fr.layers.length < count) {
          const p = base.layers[fr.layers.length].priority;
          fr.layers.push(CTP.createLayer(p, CTP.width, CTP.height));
        }
        if (fr.layers.length > count) {
          fr.layers.length = count;
        }
        for (let i = 0; i < count; i++) {
          fr.layers[i].priority = base.layers[i].priority;
        }
        fr.layers.sort((a, b) => a.priority - b.priority);
      });
    },

    pushUndo() {
      const fr = CTP.getFrame();
      if (!fr) return;
      const snap = {
        frameIdx: CTP.currentFrame,
        width: CTP.width,
        height: CTP.height,
        layers: fr.layers.map((l) => {
          const copy = CTP.createLayerCanvas(CTP.width, CTP.height);
          copy.getContext('2d').drawImage(l.canvas, 0, 0);
          return { priority: l.priority, visible: l.visible, opacity: l.opacity, canvas: copy };
        })
      };
      CTP.undoStack.push(snap);
      if (CTP.undoStack.length > 25) CTP.undoStack.shift();
    },

    undo() {
      if (!CTP.undoStack.length) {
        CTP.toast('Nothing to undo');
        return;
      }
      const snap = CTP.undoStack.pop();
      if (snap.width !== CTP.width || snap.height !== CTP.height) {
        CTP.toast('Canvas size changed');
        return;
      }
      CTP.currentFrame = Math.min(snap.frameIdx, CTP.frames.length - 1);
      CTP.frames[CTP.currentFrame].layers = snap.layers;
      if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
      if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      CTP.toast('Undone');
    },

    compositeFrame(frameObj, targetCanvas) {
      const c = targetCanvas || CTP.createLayerCanvas(CTP.width, CTP.height);
      c.width = CTP.width;
      c.height = CTP.height;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, CTP.width, CTP.height);
      const sorted = [...frameObj.layers].sort((a, b) => a.priority - b.priority);
      sorted.forEach((l) => {
        if (!l.visible) return;
        ctx.save();
        ctx.globalAlpha = l.opacity;
        ctx.drawImage(l.canvas, 0, 0);
        ctx.restore();
      });
      return c;
    },

    loadFaviconToCanvas() {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const layer = CTP.getActiveLayer();
        if (!layer) return;
        const ctx = layer.canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, CTP.width, CTP.height);
        ctx.drawImage(img, 0, 0, CTP.width, CTP.height);
        if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
        if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      };
      img.src = 'favicon.png?v=' + Date.now();
    },

    resizeCanvas(newW, newH, preserveArt, isFreeConversion) {
      const w = Math.max(8, Math.min(2048, Math.floor(Number(newW) || 32)));
      const h = Math.max(8, Math.min(2048, Math.floor(Number(newH) || 32)));
      const isHD = w > 64 || h > 64;

      if (isHD && !isFreeConversion) {
        const costMap = { 96: 25, 128: 40, 256: 70, 512: 120, 1024: 200, 2048: 350 };
        const maxSide = Math.max(w, h);
        let cost = costMap[maxSide] || Math.min(400, Math.round(maxSide / 5));
        if (!CTP.spendSeeds(cost)) {
          CTP.toast('Need ' + cost + ' Seeds for HD canvas');
          return false;
        }
        CTP.hdActive = true;
        CTP.hdSeconds = 240;
      } else if (!isHD) {
        CTP.hdActive = false;
        CTP.hdSeconds = 0;
      }

      CTP.frames.forEach((fr) => {
        fr.layers.forEach((l) => {
          const next = CTP.createLayerCanvas(w, h);
          if (preserveArt) {
            const nctx = next.getContext('2d');
            nctx.imageSmoothingEnabled = false;
            nctx.drawImage(l.canvas, 0, 0, w, h);
          }
          l.canvas = next;
        });
      });

      CTP.width = w;
      CTP.height = h;
      CTP.selection = null;
      CTP.undoStack = [];
      CTP.fitCanvas();
      CTP.updateHUD();
      if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
      if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      CTP.toast('Canvas: ' + w + 'x' + h);
      return true;
    },

    fitCanvas() {
      const mc = document.getElementById('mainCanvas');
      if (!mc) return;
      const rect = mc.getBoundingClientRect();
      const cw = rect.width || 300;
      const ch = rect.height || 300;
      const pad = 28;
      const zx = (cw - pad * 2) / CTP.width;
      const zy = (ch - pad * 2) / CTP.height;
      CTP.zoom = Math.max(0.2, Math.min(48, Math.min(zx, zy)));
      CTP.panX = (cw - CTP.width * CTP.zoom) / 2;
      CTP.panY = (ch - CTP.height * CTP.zoom) / 2;
    },

    updateHUD() {
      const bs = document.getElementById('badgeSize');
      if (bs) bs.textContent = CTP.width + 'x' + CTP.height;
      const ss = document.getElementById('statSeeds');
      if (ss) ss.textContent = String(CTP.seeds);
      const sk = document.getElementById('statSkips');
      if (sk) sk.textContent = String(CTP.skips);
      const pill = document.getElementById('statTimerPill');
      const tm = document.getElementById('statTimer');
      if (pill && tm) {
        if (CTP.hdActive && CTP.hdSeconds > 0) {
          pill.classList.remove('hidden');
          const m = String(Math.floor(CTP.hdSeconds / 60)).padStart(2, '0');
          const s = String(CTP.hdSeconds % 60).padStart(2, '0');
          tm.textContent = m + ':' + s;
        } else {
          pill.classList.add('hidden');
        }
      }
    },

    startTimers() {
      setInterval(() => {
        if (CTP.hdActive && CTP.hdSeconds > 0) {
          CTP.hdSeconds -= 1;
          CTP.updateHUD();
          if (CTP.hdSeconds <= 0) {
            CTP.hdActive = false;
            if (typeof CTP.openModal === 'function') CTP.openModal('modalHdExpired');
          }
        }
      }, 1000);
    },

    randomExportCode() {
      const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
      const len = 6 + Math.floor(Math.random() * 13);
      let out = '';
      for (let i = 0; i < len; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
      }
      return out;
    },

    buildExportCanvas(mode, scale, format) {
      const sc = Math.max(1, Math.min(16, Math.floor(Number(scale) || 1)));
      const isSheet = mode === 'sheet';
      const count = isSheet ? CTP.frames.length : 1;
      const out = document.createElement('canvas');
      out.width = CTP.width * sc * count;
      out.height = CTP.height * sc;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      if (format === 'jpg') {
        ctx.fillStyle = '#0b0f19';
        ctx.fillRect(0, 0, out.width, out.height);
      }

      if (isSheet) {
        CTP.frames.forEach((fr, idx) => {
          const comp = CTP.compositeFrame(fr);
          ctx.drawImage(comp, idx * CTP.width * sc, 0, CTP.width * sc, CTP.height * sc);
        });
      } else {
        const comp = CTP.compositeFrame(CTP.getFrame());
        ctx.drawImage(comp, 0, 0, CTP.width * sc, CTP.height * sc);
      }
      return out;
    },

    downloadExport(mode, scale, format) {
      const fmt = ['png', 'webp', 'jpg'].includes(format) ? format : 'png';
      const mime = fmt === 'jpg' ? 'image/jpeg' : (fmt === 'webp' ? 'image/webp' : 'image/png');
      const canvas = CTP.buildExportCanvas(mode, scale, fmt);
      const dataUrl = canvas.toDataURL(mime, 0.95);
      const filename = 'chicken-pro-maker-' + CTP.randomExportCode() + '.' + fmt;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      CTP.toast('Saved: ' + filename);
    },

    getProjectsList() {
      try {
        const raw = localStorage.getItem(PROJECTS_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    },

    saveProjectSlot(slotIdx, customName) {
      const list = CTP.getProjectsList();
      const comp = CTP.compositeFrame(CTP.getFrame());
      const thumb = comp.toDataURL('image/png');
      const framesData = CTP.frames.map((fr) => ({
        durationMs: fr.durationMs,
        layers: fr.layers.map((l) => ({
          priority: l.priority,
          visible: l.visible,
          opacity: l.opacity,
          dataUrl: l.canvas.toDataURL('image/png')
        }))
      }));
      list[slotIdx] = {
        name: customName || ('Project #' + (slotIdx + 1)),
        width: CTP.width,
        height: CTP.height,
        fps: CTP.fps,
        date: new Date().toLocaleDateString(),
        thumb,
        frames: framesData
      };
      try {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
        CTP.toast('Saved to Slot #' + (slotIdx + 1));
      } catch (e) {
        CTP.toast('Storage full — clear old slots');
      }
    },

    loadProjectSlot(slotIdx) {
      const list = CTP.getProjectsList();
      const item = list[slotIdx];
      if (!item || !Array.isArray(item.frames) || !item.frames.length) {
        CTP.toast('Slot #' + (slotIdx + 1) + ' is empty');
        return;
      }
      CTP.width = item.width || 32;
      CTP.height = item.height || 32;
      CTP.fps = item.fps || 8;
      CTP.hdActive = CTP.width > 64 || CTP.height > 64;
      CTP.hdSeconds = CTP.hdActive ? 240 : 0;

      const loadedFrames = [];
      let pending = 0;
      item.frames.forEach((frData, fIdx) => {
        const fr = { durationMs: frData.durationMs || 125, layers: [] };
        (frData.layers || []).forEach((lData, lIdx) => {
          const layer = CTP.createLayer(lData.priority || (lIdx + 1), CTP.width, CTP.height);
          layer.visible = lData.visible !== false;
          layer.opacity = lData.opacity !== undefined ? lData.opacity : 1;
          fr.layers.push(layer);
          if (lData.dataUrl) {
            pending++;
            const img = new Image();
            img.onload = () => {
              const ctx = layer.canvas.getContext('2d');
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(img, 0, 0, CTP.width, CTP.height);
              pending--;
              if (pending <= 0) {
                if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
                if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
              }
            };
            img.src = lData.dataUrl;
          }
        });
        if (!fr.layers.length) fr.layers.push(CTP.createLayer(1, CTP.width, CTP.height));
        loadedFrames[fIdx] = fr;
      });

      CTP.frames = loadedFrames;
      CTP.currentFrame = 0;
      CTP.activeLayerIdx = 0;
      CTP.undoStack = [];
      CTP.selection = null;
      CTP.fitCanvas();
      CTP.updateHUD();
      if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
      if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      CTP.toast('Loaded: ' + item.name);
    },

    deleteProjectSlot(slotIdx) {
      const list = CTP.getProjectsList();
      list[slotIdx] = null;
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
      CTP.toast('Cleared Slot #' + (slotIdx + 1));
    },

    renderLoop() {
      const mc = document.getElementById('mainCanvas');
      if (mc) {
        const dpr = window.devicePixelRatio || 1;
        const rect = mc.getBoundingClientRect();
        const targetW = Math.max(1, Math.round(rect.width * dpr));
        const targetH = Math.max(1, Math.round(rect.height * dpr));
        if (mc.width !== targetW || mc.height !== targetH) {
          mc.width = targetW;
          mc.height = targetH;
          CTP.fitCanvas();
        }

        const ctx = mc.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.imageSmoothingEnabled = false;

        const cw = rect.width;
        const ch = rect.height;
        ctx.clearRect(0, 0, cw, ch);

        const drawW = CTP.width * CTP.zoom;
        const drawH = CTP.height * CTP.zoom;

        const drawArtworkAt = (ox, oy, isCenter) => {
          const cell = Math.max(4, CTP.zoom);
          const cols = Math.ceil(drawW / cell);
          const rows = Math.ceil(drawH / cell);
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              ctx.fillStyle = (x + y) % 2 === 0 ? '#1e2638' : '#151c2b';
              const px = ox + x * cell;
              const py = oy + y * cell;
              const pw = Math.min(cell, ox + drawW - px);
              const ph = Math.min(cell, oy + drawH - py);
              ctx.fillRect(px, py, pw, ph);
            }
          }

          if (isCenter && !CTP.playing && CTP.frames.length > 1) {
            if (CTP.currentFrame - 2 >= 0) {
              const c2 = CTP.compositeFrame(CTP.frames[CTP.currentFrame - 2]);
              ctx.save();
              ctx.globalAlpha = 0.25;
              ctx.drawImage(c2, ox, oy, drawW, drawH);
              ctx.restore();
            }
            if (CTP.currentFrame - 1 >= 0) {
              const c1 = CTP.compositeFrame(CTP.frames[CTP.currentFrame - 1]);
              ctx.save();
              ctx.globalAlpha = 0.65;
              ctx.drawImage(c1, ox, oy, drawW, drawH);
              ctx.restore();
            }
          }

          const fr = CTP.getFrame();
          if (fr) {
            const sorted = [...fr.layers].sort((a, b) => a.priority - b.priority);
            sorted.forEach((l) => {
              if (!l.visible) return;
              ctx.save();
              ctx.globalAlpha = l.opacity;
              ctx.drawImage(l.canvas, ox, oy, drawW, drawH);
              ctx.restore();
            });
          }

          if (!isCenter) {
            ctx.fillStyle = 'rgba(11, 15, 25, 0.28)';
            ctx.fillRect(ox, oy, drawW, drawH);
          }
        };

        if (CTP.tile3x3) {
          for (let ty = -1; ty <= 1; ty++) {
            for (let tx = -1; tx <= 1; tx++) {
              drawArtworkAt(CTP.panX + tx * drawW, CTP.panY + ty * drawH, tx === 0 && ty === 0);
            }
          }
        } else {
          drawArtworkAt(CTP.panX, CTP.panY, true);
        }

        if (CTP.grid && CTP.zoom >= 4) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let x = 0; x <= CTP.width; x++) {
            const gx = Math.round(CTP.panX + x * CTP.zoom) + 0.5;
            ctx.moveTo(gx, CTP.panY);
            ctx.lineTo(gx, CTP.panY + drawH);
          }
          for (let y = 0; y <= CTP.height; y++) {
            const gy = Math.round(CTP.panY + y * CTP.zoom) + 0.5;
            ctx.moveTo(CTP.panX, gy);
            ctx.lineTo(CTP.panX + drawW, gy);
          }
          ctx.stroke();
        }

        if (CTP.symX) {
          const sx = Math.round(CTP.panX + drawW / 2) + 0.5;
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, CTP.panY);
          ctx.lineTo(sx, CTP.panY + drawH);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(CTP.panX, CTP.panY, drawW, drawH);

        if (CTP.selection) {
          const s = CTP.selection;
          const sx = Math.round(CTP.panX + s.x * CTP.zoom) + 0.5;
          const sy = Math.round(CTP.panY + s.y * CTP.zoom) + 0.5;
          const sw = Math.round(s.w * CTP.zoom);
          const sh = Math.round(s.h * CTP.zoom);
          ctx.save();
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = '#ffffff';
          ctx.strokeRect(sx, sy, sw, sh);
          ctx.lineDashOffset = 3.5;
          ctx.strokeStyle = '#000000';
          ctx.strokeRect(sx, sy, sw, sh);
          ctx.restore();
        }

        if (typeof CTP.drawShapePreview === 'function') {
          CTP.drawShapePreview(ctx);
        }

        ctx.restore();
      }
      requestAnimationFrame(CTP.renderLoop);
    },

    init() {
      CTP.loadMeta();
      CTP.frames = [CTP.createFrame(32, 32, 125)];
      CTP.currentFrame = 0;
      CTP.activeLayerIdx = 0;
      CTP.updateColorUI();
      CTP.updateHUD();
      CTP.loadFaviconToCanvas();
      CTP.startTimers();
      window.addEventListener('resize', () => CTP.fitCanvas());
      requestAnimationFrame(CTP.renderLoop);
    }
  };

  window.CTP = CTP;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', CTP.init);
  } else {
    CTP.init();
  }
})();
