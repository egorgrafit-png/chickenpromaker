/* Chicken Pro Maker — 12 Canvases, Layers, 32 Projects, Color/Alpha Circles, Smart Import & Export (studio.js v6) */
window.CTP = window.CTP || {};

(function (CTP) {
  'use strict';

  const PROJECTS_KEY = 'cpm_projects_32_v6';

  const PALETTES = {
    minecraft: ['#5d7c15','#4b692f','#3c5426','#8b5a2b','#6d431e','#523216','#7f7f7f','#595959','#383838','#d8c88d','#3b5dc9','#284299','#c83232','#f5d742','#ffffff','#141414'],
    neon: ['#ff0055','#ff00aa','#cc00ff','#6600ff','#0033ff','#0099ff','#00ffff','#00ff99','#00ff33','#99ff00','#ffff00','#ff9900','#ff3300','#ffffff','#8892b0','#0a0e1a'],
    goldfire: ['#fff7cc','#ffea75','#ffd43b','#fab005','#f59f00','#e67700','#d9480f','#c92a2a','#9c1c1c','#661111','#3d0a0a','#ff922b','#ff6b6b','#fcc419','#862e08','#1a0804']
  };

  let wheelHue = 0, wheelSat = 100, wheelAlpha = 255;

  CTP.openModal = function (id) {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
    const el = CTP.$(id);
    if (el) el.classList.add('open');
  };

  CTP.closeModals = function () {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  };

  CTP.makeModal = function (id, titleKey, bodyHtml, extraClass) {
    const t = CTP.t ? CTP.t(titleKey) : titleKey;
    return `
      <div class="modal-backdrop" id="${id}">
        <div class="modal-card ${extraClass || ''}">
          <div class="modal-header">
            <h3 data-i18n="${titleKey}">${t}</h3>
            <button type="button" class="btn" data-close-modal="1">X</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>`;
  };

  CTP.buildStudioBaseModals = function () {
    const host = CTP.$('modalsHost');
    if (!host) return;
    const tr = (k) => (CTP.t ? CTP.t(k) : k);

    host.innerHTML = [
      // 1. 12 Canvas Presets + Custom X/Y up to 890x890
      CTP.makeModal('modalCanvas', 'canvasModalTitle', `
        <div style="font-size:11px;font-weight:700;color:#34d399;" data-i18n="freeNoLimit">${tr('freeNoLimit')}</div>
        <div class="presets-grid">
          <button type="button" class="preset-btn" data-csize="24"><strong>24x24</strong><span data-i18n="freeTier">${tr('freeTier')}</span></button>
          <button type="button" class="preset-btn" data-csize="60"><strong>60x60</strong><span data-i18n="freeTier">${tr('freeTier')}</span></button>
          <button type="button" class="preset-btn" data-csize="128"><strong>128x128</strong><span data-i18n="freeTier">${tr('freeTier')}</span></button>
        </div>
        <div style="font-size:11px;font-weight:700;color:#60a5fa;" data-i18n="free4Min">${tr('free4Min')}</div>
        <div class="presets-grid">
          <button type="button" class="preset-btn" data-csize="256"><strong>256x256</strong><span>4 min</span></button>
          <button type="button" class="preset-btn" data-csize="400"><strong>400x400</strong><span>4 min</span></button>
          <button type="button" class="preset-btn" data-csize="565"><strong>565x565</strong><span>4 min</span></button>
        </div>
        <div style="font-size:11px;font-weight:700;color:#fbbf24;" data-i18n="paid100">${tr('paid100')}</div>
        <div class="presets-grid">
          <button type="button" class="preset-btn paid" data-csize="670"><strong>670x670</strong><span>100 Seeds</span></button>
          <button type="button" class="preset-btn paid" data-csize="785"><strong>785x785</strong><span>100 Seeds</span></button>
          <button type="button" class="preset-btn paid" data-csize="890"><strong>890x890</strong><span>100 Seeds</span></button>
        </div>
        <div style="font-size:11px;font-weight:700;color:#f87171;" data-i18n="paid350">${tr('paid350')}</div>
        <div class="presets-grid">
          <button type="button" class="preset-btn paid" data-csize="1024"><strong>1K (1024)</strong><span>350 Seeds</span></button>
          <button type="button" class="preset-btn paid" data-csize="2048"><strong>2K (2048)</strong><span>350 Seeds</span></button>
          <button type="button" class="preset-btn paid" data-csize="3072"><strong>3K (3072)</strong><span>350 Seeds</span></button>
        </div>
        <div style="font-size:11px;font-weight:700;color:#9ca3af;" data-i18n="customUpTo890">${tr('customUpTo890')}</div>
        <div class="row-wrap">
          <input type="number" class="input-field" id="inpCanvasW" min="4" max="890" value="24" style="width:92px;">
          <span>x</span>
          <input type="number" class="input-field" id="inpCanvasH" min="4" max="890" value="24" style="width:92px;">
          <button type="button" class="btn btn-primary" id="btnApplyCanvasSize" data-i18n="apply">${tr('apply')}</button>
        </div>
      `),

      // 2. Layers Modal (#1-#8, no text names)
      CTP.makeModal('modalLayers', 'layersModalTitle', `
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnAddLayer" data-i18n="addLayer">${tr('addLayer')}</button>
          <button type="button" class="btn" id="btnMergeDown" data-i18n="mergeDown">${tr('mergeDown')}</button>
        </div>
        <div id="layersListContainer" style="display:flex;flex-direction:column;gap:7px;"></div>
      `),

      // 3. 32 Projects Modal
      CTP.makeModal('modalProjects', 'projectsModalTitle', `
        <div class="projects-grid" id="projectsGridContainer"></div>
      `),

      // 4. Color & Alpha Studio (with gray markers + 8 recent + 3 palettes)
      CTP.makeModal('modalColor', 'colorModalTitle', `
        <div class="color-wheels-wrap">
          <canvas id="hueWheelCanvas" class="wheel-canvas" width="150" height="150"></canvas>
          <canvas id="alphaWheelCanvas" class="wheel-canvas" width="150" height="150"></canvas>
        </div>
        <div class="row-wrap" style="justify-content:center;">
          <input type="color" id="nativeColorInput" value="#ef4444" style="width:68px;height:40px;border:0;background:none;cursor:pointer;">
          <input type="text" class="input-field" id="inpHexColor" value="#ef4444" style="width:100px;text-align:center;">
          <span id="alphaPctLabel" style="font-weight:800;color:#9ca3af;">100%</span>
        </div>
        <div style="font-size:11px;font-weight:700;color:#9ca3af;" data-i18n="recentColors">${tr('recentColors')}</div>
        <div class="palette-swatches" id="modalRecentSwatches"></div>
        <div class="row-wrap">
          <button type="button" class="btn" data-pal="minecraft" data-i18n="palMinecraft">${tr('palMinecraft')}</button>
          <button type="button" class="btn" data-pal="neon" data-i18n="palNeon">${tr('palNeon')}</button>
          <button type="button" class="btn" data-pal="goldfire" data-i18n="palGoldFire">${tr('palGoldFire')}</button>
        </div>
        <div class="palette-swatches" id="studioPaletteSwatches"></div>
      `),

      // 5. Smart Import Modal (Replace vs Overlay + Size Prompt)
      CTP.makeModal('modalImport', 'importModalTitle', `
        <div class="row-wrap">
          <label class="btn" style="flex:1;">
            <input type="radio" name="importBlendMode" value="replace" checked>
            <span data-i18n="importReplace">${tr('importReplace')}</span>
          </label>
          <label class="btn" style="flex:1;">
            <input type="radio" name="importBlendMode" value="overlay">
            <span data-i18n="importOverlay">${tr('importOverlay')}</span>
          </label>
        </div>
        <input type="file" id="inpImportFile" accept="image/*" class="input-field">
        <div id="importSizeDialog" style="display:none;padding:10px;background:#0b0f19;border:1.5px solid #f59e0b;border-radius:10px;flex-direction:column;gap:8px;">
          <div id="importSizePromptText" style="font-weight:700;color:#fbbf24;"></div>
          <div class="row-wrap">
            <button type="button" class="btn btn-green" id="btnImportSizeYes" style="flex:1;" data-i18n="yes">${tr('yes')}</button>
            <button type="button" class="btn btn-primary" id="btnImportSizeNo" style="flex:1;" data-i18n="no">${tr('no')}</button>
          </div>
        </div>
      `),

      // 6. Export Single Frame Modal (Crisp Nearest-Neighbor + Isolated Native Ad)
      CTP.makeModal('modalExport', 'exportModalTitle', `
        <div class="export-preview-box" id="exportPreviewBox"></div>
        <div class="row-wrap">
          <select class="select-field" id="selExportFormat" style="flex:1;">
            <option value="png">PNG (Lossless)</option>
            <option value="webp">WebP</option>
            <option value="jpg">JPG</option>
          </select>
          <select class="select-field" id="selExportScale" style="flex:1;">
            <option value="1">1x (Native)</option>
            <option value="4">4x</option>
            <option value="8" selected>8x (HD)</option>
            <option value="16">16x (Ultra HD)</option>
          </select>
        </div>
        <button type="button" class="btn btn-green" id="btnDownloadExport" style="width:100%;" data-i18n="downloadFile">${tr('downloadFile')}</button>
        <div class="native-ad-slot" id="exportNativeAdSlot"></div>
      `),

      // 7. Green Safe Progress Modal ("Your progress is safe. Watch an ad")
      CTP.makeModal('modalProgressSafe', 'progressSafeTitle', `
        <p style="color:#d1fae5;font-weight:600;" data-i18n="progressSafeDesc">${tr('progressSafeDesc')}</p>
        <div class="row-wrap">
          <button type="button" class="btn btn-green" id="btnSafeWatchAd" style="flex:1;" data-i18n="watchAdContinue">${tr('watchAdContinue')}</button>
          <button type="button" class="btn btn-primary" id="btnSafeUseSkip" style="flex:1;" data-i18n="useSkipContinue">${tr('useSkipContinue')}</button>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-blue" id="btnSafePaySeeds" style="flex:1;" data-i18n="paySeedsContinue">${tr('paySeedsContinue')}</button>
          <button type="button" class="btn" id="btnSafeShrink32" style="flex:1;" data-i18n="shrinkTo32">${tr('shrinkTo32')}</button>
        </div>
      `, 'modal-safe-green')
    ].join('');

    host.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', CTP.closeModals);
    });
  };

  CTP.applyCanvasResize = function (newW, newH, scaleArt) {
    newW = Math.max(4, Math.min(3072, parseInt(newW, 10) || 24));
    newH = Math.max(4, Math.min(3072, parseInt(newH, 10) || 24));
    CTP.pushUndo();
    const s = CTP.state;
    s.frames.forEach(f => {
      f.layers.forEach(l => {
        const next = new Uint32Array(newW * newH);
        if (scaleArt) {
          for (let y = 0; y < newH; y++) {
            const sy = Math.min(s.height - 1, Math.floor((y / newH) * s.height));
            for (let x = 0; x < newW; x++) {
              const sx = Math.min(s.width - 1, Math.floor((x / newW) * s.width));
              next[y * newW + x] = l.pixels[sy * s.width + sx];
            }
          }
        } else {
          const minW = Math.min(s.width, newW);
          const minH = Math.min(s.height, newH);
          for (let y = 0; y < minH; y++) {
            for (let x = 0; x < minW; x++) {
              next[y * newW + x] = l.pixels[y * s.width + x];
            }
          }
        }
        l.pixels = next;
      });
    });
    s.width = newW;
    s.height = newH;
    s.selection = null;
    CTP.updateSizeBadge();
    CTP.fitView();
    CTP.saveAutosave();
  };

  CTP.requestCanvasSize = function (w, h) {
    w = Math.max(4, Math.min(3072, parseInt(w, 10) || 24));
    h = Math.max(4, Math.min(3072, parseInt(h, 10) || 24));
    if (typeof CTP.authorizeCanvasTier === 'function') {
      if (!CTP.authorizeCanvasTier(w, h)) return;
    }
    CTP.applyCanvasResize(w, h, false);
    CTP.closeModals();
  };

  CTP.renderLayersList = function () {
    const box = CTP.$('layersListContainer');
    const f = CTP.state.frames[CTP.state.currentFrame];
    if (!box || !f) return;
    box.innerHTML = '';
    f.layers.forEach((layer, idx) => {
      const row = document.createElement('div');
      row.className = 'layer-item' + (idx === CTP.state.currentLayer ? ' active' : '');
      const thumb = document.createElement('canvas');
      thumb.className = 'layer-thumb';
      thumb.width = CTP.state.width;
      thumb.height = CTP.state.height;
      const tctx = thumb.getContext('2d');
      const imgData = tctx.createImageData(CTP.state.width, CTP.state.height);
      new Uint32Array(imgData.data.buffer).set(layer.pixels);
      tctx.putImageData(imgData, 0, 0);

      row.innerHTML = `
        <strong style="min-width:28px;color:#fbbf24;">#${idx + 1}</strong>
        <button type="button" class="btn" data-act="vis">${layer.visible ? 'ON' : 'OFF'}</button>
        <input type="range" min="0" max="100" value="${Math.round(layer.opacity * 100)}" style="width:75px;" data-act="op">
        <button type="button" class="btn" data-act="up">↑</button>
        <button type="button" class="btn" data-act="dn">↓</button>
        <button type="button" class="btn btn-red" data-act="del">X</button>
      `;
      row.insertBefore(thumb, row.children[1]);

      row.addEventListener('click', (e) => {
        if (e.target.dataset.act || e.target.tagName === 'INPUT') return;
        CTP.state.currentLayer = idx;
        CTP.renderLayersList();
      });
      row.querySelector('[data-act="vis"]').addEventListener('click', () => {
        layer.visible = !layer.visible;
        CTP.renderLayersList();
        CTP.render();
        CTP.saveAutosave();
      });
      row.querySelector('[data-act="op"]').addEventListener('input', (e) => {
        layer.opacity = (parseInt(e.target.value, 10) || 0) / 100;
        CTP.render();
        CTP.saveAutosave();
      });
      row.querySelector('[data-act="up"]').addEventListener('click', () => {
        if (idx <= 0) return;
        [f.layers[idx - 1], f.layers[idx]] = [f.layers[idx], f.layers[idx - 1]];
        CTP.state.currentLayer = idx - 1;
        CTP.renderLayersList();
        CTP.render();
        CTP.saveAutosave();
      });
      row.querySelector('[data-act="dn"]').addEventListener('click', () => {
        if (idx >= f.layers.length - 1) return;
        [f.layers[idx + 1], f.layers[idx]] = [f.layers[idx], f.layers[idx + 1]];
        CTP.state.currentLayer = idx + 1;
        CTP.renderLayersList();
        CTP.render();
        CTP.saveAutosave();
      });
      row.querySelector('[data-act="del"]').addEventListener('click', () => {
        if (f.layers.length <= 1) return;
        f.layers.splice(idx, 1);
        CTP.state.currentLayer = Math.max(0, CTP.state.currentLayer - 1);
        CTP.renderLayersList();
        CTP.render();
        CTP.saveAutosave();
      });
      box.appendChild(row);
    });
  };

  CTP.renderProjectsGrid = function () {
    const grid = CTP.$('projectsGridContainer');
    if (!grid) return;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PROJECTS_KEY) || '{}'); } catch (e) { saved = {}; }
    grid.innerHTML = '';
    const tr = (k) => (CTP.t ? CTP.t(k) : k);

    for (let i = 1; i <= 32; i++) {
      const slot = saved[i];
      const card = document.createElement('div');
      card.className = 'project-slot-card';
      card.innerHTML = `
        <div class="project-slot-top">
          ${slot ? `<img src="${slot.thumb}" class="project-thumb" alt="#${i}">` : `<div class="project-thumb"></div>`}
          <div>
            <div style="font-weight:800;color:#fbbf24;">${tr('slot')} #${i}</div>
            <div style="font-size:11px;color:#9ca3af;">${slot ? slot.w + 'x' + slot.h : tr('empty')}</div>
          </div>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" data-save="${i}" style="flex:1;">${tr('save')}</button>
          <button type="button" class="btn btn-green" data-load="${i}" style="flex:1;" ${slot ? '' : 'disabled'}>${tr('load')}</button>
        </div>
      `;
      card.querySelector('[data-save]').addEventListener('click', () => {
        const s = CTP.state;
        const thumb = CTP.compositeFrameToCanvas(s.currentFrame).toDataURL('image/png');
        saved[i] = {
          w: s.width, h: s.height, thumb,
          frames: s.frames.map(f => ({
            layers: f.layers.map(l => ({ visible: l.visible, opacity: l.opacity, data: Array.from(l.pixels) }))
          }))
        };
        try {
          localStorage.setItem(PROJECTS_KEY, JSON.stringify(saved));
          CTP.toast(tr('slot') + ' #' + i);
          CTP.renderProjectsGrid();
        } catch (err) { CTP.toast('Storage full'); }
      });
      card.querySelector('[data-load]').addEventListener('click', () => {
        const item = saved[i];
        if (!item) return;
        CTP.pushUndo();
        CTP.state.width = item.w;
        CTP.state.height = item.h;
        CTP.state.currentFrame = 0;
        CTP.state.currentLayer = 0;
        CTP.state.frames = item.frames.map(f => ({
          layers: f.layers.map(l => ({ visible: l.visible, opacity: l.opacity, pixels: new Uint32Array(l.data) }))
        }));
        CTP.updateSizeBadge();
        CTP.fitView();
        CTP.saveAutosave();
        CTP.closeModals();
      });
      grid.appendChild(card);
    }
  };

  CTP.drawColorAndAlphaWheels = function () {
    const hw = CTP.$('hueWheelCanvas');
    const aw = CTP.$('alphaWheelCanvas');
    if (hw) {
      const ctx = hw.getContext('2d');
      const r = hw.width / 2;
      ctx.clearRect(0, 0, hw.width, hw.height);
      for (let y = 0; y < hw.height; y++) {
        for (let x = 0; x < hw.width; x++) {
          const dx = x - r, dy = y - r;
          const dist = Math.hypot(dx, dy);
          if (dist <= r) {
            const hue = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
            const sat = Math.round((dist / r) * 100);
            ctx.fillStyle = `hsl(${hue}, ${sat}%, 52%)`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      // Gray indicator marker on color wheel
      const rad = (wheelHue * Math.PI) / 180;
      const mx = r + Math.cos(rad) * (wheelSat / 100) * (r - 6);
      const my = r + Math.sin(rad) * (wheelSat / 100) * (r - 6);
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#9ca3af';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1f2937';
      ctx.stroke();
    }

    if (aw) {
      const ctx = aw.getContext('2d');
      const r = aw.width / 2;
      ctx.clearRect(0, 0, aw.width, aw.height);
      for (let y = 0; y < aw.height; y++) {
        for (let x = 0; x < aw.width; x++) {
          const dx = x - r, dy = y - r;
          const dist = Math.hypot(dx, dy);
          if (dist <= r) {
            const a = Math.min(1, dist / r);
            ctx.fillStyle = `rgba(245, 158, 11, ${a.toFixed(2)})`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      // Gray indicator marker on alpha circle
      const ar = (wheelAlpha / 255) * (r - 6);
      ctx.beginPath();
      ctx.arc(r + ar, r, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#9ca3af';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1f2937';
      ctx.stroke();
    }
  };

  CTP.renderColorModalSwatches = function (palKey) {
    const recBox = CTP.$('modalRecentSwatches');
    if (recBox) {
      recBox.innerHTML = '';
      CTP.state.recentColors.forEach(hex => {
        const c = document.createElement('div');
        c.className = 'swatch-cell';
        c.style.background = hex;
        c.addEventListener('click', () => {
          CTP.setColor(hex, false);
          if (CTP.$('inpHexColor')) CTP.$('inpHexColor').value = hex;
          if (CTP.$('nativeColorInput')) CTP.$('nativeColorInput').value = hex;
        });
        recBox.appendChild(c);
      });
    }

    const swBox = CTP.$('studioPaletteSwatches');
    const list = PALETTES[palKey] || PALETTES.minecraft;
    if (swBox) {
      swBox.innerHTML = '';
      list.forEach(hex => {
        const c = document.createElement('div');
        c.className = 'swatch-cell';
        c.style.background = hex;
        c.addEventListener('click', () => {
          CTP.setColor(hex, true);
          CTP.renderColorModalSwatches(palKey);
          if (CTP.$('inpHexColor')) CTP.$('inpHexColor').value = hex;
          if (CTP.$('nativeColorInput')) CTP.$('nativeColorInput').value = hex;
        });
        swBox.appendChild(c);
      });
    }
  };

  CTP.initColorCircles = function () {
    const hw = CTP.$('hueWheelCanvas');
    const aw = CTP.$('alphaWheelCanvas');
    if (hw) {
      hw.addEventListener('pointerdown', (e) => {
        const rect = hw.getBoundingClientRect();
        const r = hw.width / 2;
        const dx = (e.clientX - rect.left) - r;
        const dy = (e.clientY - rect.top) - r;
        const dist = Math.min(r, Math.hypot(dx, dy));
        wheelHue = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
        wheelSat = Math.round((dist / r) * 100);
        const tmp = document.createElement('canvas');
        tmp.width = 1; tmp.height = 1;
        const tctx = tmp.getContext('2d');
        tctx.fillStyle = `hsl(${wheelHue}, ${wheelSat}%, 52%)`;
        tctx.fillRect(0, 0, 1, 1);
        const p = tctx.getImageData(0, 0, 1, 1).data;
        const hex = CTP.uint32ToHex(CTP.rgbaToUint32(p[0], p[1], p[2], 255));
        CTP.setColor(hex, true);
        CTP.renderColorModalSwatches('minecraft');
        if (CTP.$('inpHexColor')) CTP.$('inpHexColor').value = hex;
        if (CTP.$('nativeColorInput')) CTP.$('nativeColorInput').value = hex;
        CTP.drawColorAndAlphaWheels();
      });
    }
    if (aw) {
      aw.addEventListener('pointerdown', (e) => {
        const rect = aw.getBoundingClientRect();
        const r = aw.width / 2;
        const dx = (e.clientX - rect.left) - r;
        const dy = (e.clientY - rect.top) - r;
        const dist = Math.min(r, Math.hypot(dx, dy));
        wheelAlpha = Math.max(10, Math.min(255, Math.round((dist / r) * 255)));
        CTP.state.alpha = wheelAlpha;
        if (CTP.$('alphaPctLabel')) CTP.$('alphaPctLabel').textContent = Math.round((wheelAlpha / 255) * 100) + '%';
        CTP.drawColorAndAlphaWheels();
      });
    }
    CTP.drawColorAndAlphaWheels();
    CTP.renderColorModalSwatches('minecraft');
  };

  CTP.initSmartImport = function () {
    const inp = CTP.$('inpImportFile');
    const dialog = CTP.$('importSizeDialog');
    const promptTxt = CTP.$('importSizePromptText');
    let pendingImg = null;

    const executeLayerImport = (img, resizeCanvasToImg) => {
      const mode = document.querySelector('input[name="importBlendMode"]:checked')?.value || 'replace';
      if (resizeCanvasToImg) {
        const tw = Math.min(890, img.width);
        const th = Math.min(890, img.height);
        CTP.applyCanvasResize(tw, th, false);
      }
      CTP.pushUndo();
      const s = CTP.state;
      // Crisp Nearest-Neighbor draw into canvas resolution
      const tmp = document.createElement('canvas');
      tmp.width = s.width;
      tmp.height = s.height;
      const tctx = tmp.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(img, 0, 0, s.width, s.height);
      const data = tctx.getImageData(0, 0, s.width, s.height).data;
      const l = CTP.getActiveLayer();

      for (let i = 0; i < s.width * s.height; i++) {
        const o = i * 4;
        const a = data[o + 3];
        if (mode === 'overlay') {
          if (a > 20) l.pixels[i] = CTP.rgbaToUint32(data[o], data[o + 1], data[o + 2], a);
        } else {
          l.pixels[i] = a > 20 ? CTP.rgbaToUint32(data[o], data[o + 1], data[o + 2], a) : 0;
        }
      }
      if (dialog) dialog.style.display = 'none';
      pendingImg = null;
      CTP.render();
      CTP.saveAutosave();
      CTP.closeModals();
    };

    if (inp) {
      inp.addEventListener('change', function () {
        const file = this.files && this.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const s = CTP.state;
            if (img.width === s.width && img.height === s.height) {
              executeLayerImport(img, false);
              return;
            }
            pendingImg = img;
            if (dialog && promptTxt) {
              const isSmaller = (img.width < s.width || img.height < s.height) && (img.width <= s.width && img.height <= s.height);
              promptTxt.textContent = isSmaller
                ? (CTP.t ? CTP.t('smallerPrompt') : 'File is smaller than canvas. Shrink canvas?')
                : (CTP.t ? CTP.t('largerPrompt') : 'File is larger than canvas. Enlarge canvas? Otherwise we will have to compress the file.');
              dialog.style.display = 'flex';
            }
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
        this.value = '';
      });
    }

    CTP.bind('btnImportSizeYes', 'click', () => {
      if (pendingImg) executeLayerImport(pendingImg, true);
    });
    CTP.bind('btnImportSizeNo', 'click', () => {
      if (pendingImg) executeLayerImport(pendingImg, false);
    });
  };

  CTP.updateExportPreview = function () {
    const box = CTP.$('exportPreviewBox');
    if (!box) return;
    const raw = CTP.compositeFrameToCanvas(CTP.state.currentFrame);
    const crisp = CTP.scaleCanvasNearest(raw, 4);
    box.innerHTML = `<img src="${crisp.toDataURL('image/png')}" alt="Preview">`;
  };

  CTP.downloadSingleFrameExport = function () {
    const fmt = CTP.$('selExportFormat')?.value || 'png';
    const scale = parseInt(CTP.$('selExportScale')?.value || '8', 10);
    const raw = CTP.compositeFrameToCanvas(CTP.state.currentFrame);
    const scaled = CTP.scaleCanvasNearest(raw, scale);

    if (fmt === 'jpg') {
      const bg = document.createElement('canvas');
      bg.width = scaled.width;
      bg.height = scaled.height;
      const bctx = bg.getContext('2d');
      bctx.fillStyle = '#ffffff';
      bctx.fillRect(0, 0, bg.width, bg.height);
      bctx.drawImage(scaled, 0, 0);
      scaled.getContext('2d').drawImage(bg, 0, 0);
    }

    const mime = fmt === 'webp' ? 'image/webp' : (fmt === 'jpg' ? 'image/jpeg' : 'image/png');
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const len = 6 + Math.floor(Math.random() * 13);
    let rnd = '';
    for (let i = 0; i < len; i++) rnd += chars[Math.floor(Math.random() * chars.length)];

    const link = document.createElement('a');
    link.download = `chicken-pro-maker-${rnd}.${fmt}`;
    link.href = scaled.toDataURL(mime, 1.0);
    link.click();
    CTP.toast(link.download);
  };

  CTP.initStudioBase = function () {
    CTP.buildStudioBaseModals();
    CTP.initColorCircles();
    CTP.initSmartImport();

    CTP.bind('btnCanvasModal', 'click', () => {
      if (CTP.$('inpCanvasW')) CTP.$('inpCanvasW').value = Math.min(890, CTP.state.width);
      if (CTP.$('inpCanvasH')) CTP.$('inpCanvasH').value = Math.min(890, CTP.state.height);
      CTP.openModal('modalCanvas');
    });
    CTP.bind('btnLayersModal', 'click', () => { CTP.renderLayersList(); CTP.openModal('modalLayers'); });
    CTP.bind('btnProjectsModal', 'click', () => { CTP.renderProjectsGrid(); CTP.openModal('modalProjects'); });
    CTP.bind('btnColorModal', 'click', () => {
      CTP.drawColorAndAlphaWheels();
      CTP.renderColorModalSwatches('minecraft');
      CTP.openModal('modalColor');
    });
    CTP.bind('btnImportModal', 'click', () => CTP.openModal('modalImport'));
    CTP.bind('btnExportModal', 'click', () => { CTP.updateExportPreview(); CTP.openModal('modalExport'); });

    document.querySelectorAll('[data-csize]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sz = parseInt(btn.dataset.csize, 10);
        CTP.requestCanvasSize(sz, sz);
      });
    });
    CTP.bind('btnApplyCanvasSize', 'click', () => {
      const w = Math.min(890, parseInt(CTP.$('inpCanvasW')?.value || '24', 10));
      const h = Math.min(890, parseInt(CTP.$('inpCanvasH')?.value || '24', 10));
      CTP.requestCanvasSize(w, h);
    });

    CTP.bind('btnAddLayer', 'click', () => {
      const f = CTP.state.frames[CTP.state.currentFrame];
      if (!f || f.layers.length >= 8) return;
      CTP.pushUndo();
      f.layers.push(CTP.createLayer(CTP.state.width, CTP.state.height));
      CTP.state.currentLayer = f.layers.length - 1;
      CTP.renderLayersList();
      CTP.render();
      CTP.saveAutosave();
    });
    CTP.bind('btnMergeDown', 'click', () => {
      const f = CTP.state.frames[CTP.state.currentFrame];
      const idx = CTP.state.currentLayer;
      if (!f || idx <= 0) return;
      CTP.pushUndo();
      const top = f.layers[idx], bot = f.layers[idx - 1];
      for (let i = 0; i < top.pixels.length; i++) {
        if (top.pixels[i]) bot.pixels[i] = top.pixels[i];
      }
      f.layers.splice(idx, 1);
      CTP.state.currentLayer = idx - 1;
      CTP.renderLayersList();
      CTP.render();
      CTP.saveAutosave();
    });

    document.querySelectorAll('[data-pal]').forEach(btn => {
      btn.addEventListener('click', () => CTP.renderColorModalSwatches(btn.dataset.pal));
    });
    CTP.bind('nativeColorInput', 'input', function () {
      CTP.setColor(this.value, true);
      if (CTP.$('inpHexColor')) CTP.$('inpHexColor').value = this.value;
    });
    CTP.bind('inpHexColor', 'change', function () {
      if (/^#[0-9a-fA-F]{6}$/.test(this.value)) {
        CTP.setColor(this.value, true);
        if (CTP.$('nativeColorInput')) CTP.$('nativeColorInput').value = this.value;
      }
    });

    CTP.bind('btnDownloadExport', 'click', CTP.downloadSingleFrameExport);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', CTP.initStudioBase);
  } else {
    CTP.initStudioBase();
  }
})(window.CTP);
