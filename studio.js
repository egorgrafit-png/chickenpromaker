/* Chicken Pro Maker — Studio Modals, 3D Cube, 30 Fonts & Glyph Editor (studio.js) */
window.CTP = window.CTP || {};

(function (CTP) {
  'use strict';

  const PROJECTS_KEY = 'cpm_projects_32_v5';
  const CUSTOM_GLYPHS_KEY = 'cpm_custom_glyphs_v5';

  // Compact 5x7 bitmap glyphs for crisp pixel text rendering across 30 font styles
  const GLYPHS_5X7 = {
    'A': [0x0E,0x11,0x11,0x1F,0x11,0x11,0x11], 'B': [0x1E,0x11,0x11,0x1E,0x11,0x11,0x1E],
    'C': [0x0E,0x11,0x10,0x10,0x10,0x11,0x0E], 'D': [0x1C,0x12,0x11,0x11,0x11,0x12,0x1C],
    'E': [0x1F,0x10,0x10,0x1E,0x10,0x10,0x1F], 'F': [0x1F,0x10,0x10,0x1E,0x10,0x10,0x10],
    'G': [0x0E,0x11,0x10,0x17,0x11,0x11,0x0F], 'H': [0x11,0x11,0x11,0x1F,0x11,0x11,0x11],
    'I': [0x0E,0x04,0x04,0x04,0x04,0x04,0x0E], 'J': [0x07,0x02,0x02,0x02,0x02,0x12,0x0C],
    'K': [0x11,0x12,0x14,0x18,0x14,0x12,0x11], 'L': [0x10,0x10,0x10,0x10,0x10,0x10,0x1F],
    'M': [0x11,0x1B,0x15,0x15,0x11,0x11,0x11], 'N': [0x11,0x19,0x15,0x13,0x11,0x11,0x11],
    'O': [0x0E,0x11,0x11,0x11,0x11,0x11,0x0E], 'P': [0x1E,0x11,0x11,0x1E,0x10,0x10,0x10],
    'Q': [0x0E,0x11,0x11,0x11,0x15,0x12,0x0D], 'R': [0x1E,0x11,0x11,0x1E,0x14,0x12,0x11],
    'S': [0x0F,0x10,0x10,0x0E,0x01,0x01,0x1E], 'T': [0x1F,0x04,0x04,0x04,0x04,0x04,0x04],
    'U': [0x11,0x11,0x11,0x11,0x11,0x11,0x0E], 'V': [0x11,0x11,0x11,0x11,0x11,0x0A,0x04],
    'W': [0x11,0x11,0x11,0x15,0x15,0x1B,0x11], 'X': [0x11,0x11,0x0A,0x04,0x0A,0x11,0x11],
    'Y': [0x11,0x11,0x0A,0x04,0x04,0x04,0x04], 'Z': [0x1F,0x01,0x02,0x04,0x08,0x10,0x1F],
    '0': [0x0E,0x11,0x13,0x15,0x19,0x11,0x0E], '1': [0x04,0x0C,0x04,0x04,0x04,0x04,0x0E],
    '2': [0x0E,0x11,0x01,0x02,0x04,0x08,0x1F], '3': [0x1E,0x01,0x01,0x0E,0x01,0x01,0x1E],
    '4': [0x02,0x06,0x0A,0x12,0x1F,0x02,0x02], '5': [0x1F,0x10,0x1E,0x01,0x01,0x11,0x0E],
    '6': [0x06,0x08,0x10,0x1E,0x11,0x11,0x0E], '7': [0x1F,0x01,0x02,0x04,0x08,0x08,0x08],
    '8': [0x0E,0x11,0x11,0x0E,0x11,0x11,0x0E], '9': [0x0E,0x11,0x11,0x0F,0x01,0x02,0x0C],
    '!': [0x04,0x04,0x04,0x04,0x04,0x00,0x04], '?': [0x0E,0x11,0x01,0x02,0x04,0x00,0x04],
    '.': [0x00,0x00,0x00,0x00,0x00,0x00,0x04], ',': [0x00,0x00,0x00,0x00,0x00,0x04,0x08],
    '-': [0x00,0x00,0x00,0x1F,0x00,0x00,0x00], '+': [0x00,0x04,0x04,0x1F,0x04,0x04,0x00],
    ':': [0x00,0x04,0x00,0x00,0x00,0x04,0x00], '/': [0x01,0x02,0x02,0x04,0x08,0x08,0x10],
    ' ': [0x00,0x00,0x00,0x00,0x00,0x00,0x00]
  };

  const FONT_STYLES = [
    '01 Classic Pixel', '02 Bold Arcade', '03 Slant Italic', '04 Shadow Drop', '05 Outline Box',
    '06 Tall Banner', '07 Wide Retro', '08 Cyber Scanline', '09 Double Strike', '10 Chicken Crest',
    '11 Mini 8-Bit', '12 Heavy Voxel', '13 Neon Tube', '14 Glitch Split', '15 Stencil Cut',
    '16 Brick Wall', '17 Checker Dot', '18 Hollow Core', '19 Underlined', '20 Overlined',
    '21 Framed Tag', '22 Echo Trail', '23 Italic Bold', '24 Micro Chip', '25 Robo Block',
    '26 RPG Dialog', '27 Quest Gold', '28 Boss Title', '29 Pixel Script', '30 Custom User Glyphs'
  ];

  let customGlyphs = {};
  try {
    customGlyphs = JSON.parse(localStorage.getItem(CUSTOM_GLYPHS_KEY) || '{}');
  } catch (e) { customGlyphs = {}; }

  let editGlyphBits = new Array(64).fill(0);
  let cubeRotX = -0.45, cubeRotY = 0.65;
  let cubeFaces = [0, 0, 0, 0, 0, 0];

  CTP.openModal = function (id) {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
    const el = CTP.$(id);
    if (el) el.classList.add('open');
  };

  CTP.closeModals = function () {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  };

  function makeModal(id, title, bodyHtml) {
    return `
      <div class="modal-backdrop" id="${id}">
        <div class="modal-card">
          <div class="modal-header">
            <h3>${title}</h3>
            <button type="button" class="btn" data-close-modal="1">X</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>`;
  }

  CTP.buildStudioModals = function () {
    const host = CTP.$('modalsHost');
    if (!host) return;

    const fontOptions = FONT_STYLES.map((name, idx) => `<option value="${idx}">${name}</option>`).join('');

    host.innerHTML = [
      // 1. Canvas Size Modal
      makeModal('modalCanvas', 'Canvas Size', `
        <div class="row-wrap">
          <button type="button" class="btn" data-preset="16">16x16</button>
          <button type="button" class="btn" data-preset="32">32x32</button>
          <button type="button" class="btn" data-preset="48">48x48</button>
          <button type="button" class="btn" data-preset="64">64x64</button>
          <button type="button" class="btn" data-preset="96">96x96</button>
          <button type="button" class="btn" data-preset="128">128x128</button>
        </div>
        <div class="row-wrap">
          <input type="number" class="input-field" id="inpCanvasW" min="8" max="256" value="32" style="width:90px;">
          <span>x</span>
          <input type="number" class="input-field" id="inpCanvasH" min="8" max="256" value="32" style="width:90px;">
          <button type="button" class="btn btn-primary" id="btnApplyCanvasSize">Apply</button>
        </div>
        <button type="button" class="btn btn-red" id="btnClearCanvas">Clear Current Layer</button>
      `),

      // 2. Layers Modal (#1-#8, no text names)
      makeModal('modalLayers', 'Layers (#1 - #8)', `
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnAddLayer">+ Add Layer</button>
          <button type="button" class="btn" id="btnMergeDown">Merge Down</button>
        </div>
        <div id="layersListContainer" style="display:flex;flex-direction:column;gap:7px;"></div>
      `),

      // 3. 32 Projects Modal
      makeModal('modalProjects', 'Projects (32 Slots)', `
        <div class="projects-grid" id="projectsGridContainer"></div>
      `),

      // 4. 3D Cube Modal
      makeModal('modalCube', '3D Voxel Cube Preview', `
        <div class="cube-stage" id="cubeStage"><canvas id="cubeCanvas" width="320" height="220"></canvas></div>
        <div class="cube-faces-grid" id="cubeFacesControls"></div>
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnResetCube">Reset Angle</button>
          <button type="button" class="btn btn-green" id="btnExportCubePng">Save 3D PNG</button>
        </div>
      `),

      // 5. Frames Animation Modal
      makeModal('modalFrames', 'Animation Frames', `
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnAddFrame">+ New Frame</button>
          <button type="button" class="btn" id="btnDupFrame">Duplicate</button>
          <button type="button" class="btn btn-red" id="btnDelFrame">Delete</button>
          <button type="button" class="btn btn-green" id="btnPlayFrames">Play / Stop</button>
        </div>
        <div class="slider-group">
          <label for="fpsRange">Speed (FPS):</label>
          <input type="range" id="fpsRange" min="1" max="24" value="6">
          <span id="fpsVal">6 FPS</span>
        </div>
        <div class="frames-grid" id="framesGridContainer"></div>
      `),

      // 6. Pixel Text & 30 Fonts + 8x8 Custom Glyph Constructor Modal
      makeModal('modalText', 'Pixel Text & 30 Fonts', `
        <input type="text" class="input-field" id="inpPixelText" value="CHICKEN PRO" placeholder="Enter text...">
        <div class="row-wrap">
          <select class="select-field" id="selFontStyle" style="flex:1;">${fontOptions}</select>
          <label>Scale: <input type="number" class="input-field" id="inpTextScale" min="1" max="6" value="1" style="width:58px;"></label>
        </div>
        <div class="row-wrap">
          <label>X: <input type="number" class="input-field" id="inpTextX" value="2" style="width:64px;"></label>
          <label>Y: <input type="number" class="input-field" id="inpTextY" value="4" style="width:64px;"></label>
          <button type="button" class="btn btn-green" id="btnStampText">Stamp to Canvas</button>
        </div>
        <details style="background:#0b0f19;padding:8px;border-radius:8px;border:1px solid #2c3854;">
          <summary style="cursor:pointer;font-weight:700;color:#f59e0b;">Custom 8x8 Glyph Constructor (Font #30)</summary>
          <div style="margin-top:8px;display:flex;flex-direction:column;gap:8px;">
            <div class="row-wrap">
              <span>Char:</span>
              <input type="text" class="input-field" id="inpGlyphChar" maxlength="1" value="A" style="width:52px;text-align:center;">
              <button type="button" class="btn" id="btnLoadGlyph">Load</button>
              <button type="button" class="btn btn-primary" id="btnSaveGlyph">Save Glyph</button>
              <button type="button" class="btn btn-red" id="btnClearGlyph">Clear</button>
            </div>
            <div class="glyph-editor-grid" id="glyphEditorGrid"></div>
          </div>
        </details>
      `),

      // 7. Color Picker Modal
      makeModal('modalColor', 'Color Studio', `
        <div class="color-wheels-wrap">
          <canvas id="hueWheelCanvas" class="wheel-canvas" width="160" height="160"></canvas>
          <div style="display:flex;flex-direction:column;gap:8px;align-items:center;">
            <input type="color" id="nativeColorInput" value="#ef4444" style="width:74px;height:44px;border:0;background:none;cursor:pointer;">
            <input type="text" class="input-field" id="inpHexColor" value="#ef4444" style="width:100px;text-align:center;">
          </div>
        </div>
        <div class="palette-swatches" id="studioPaletteSwatches"></div>
      `),

      // 8. Clipboard Modal
      makeModal('modalClipboard', 'Selection & Clipboard', `
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnCopySel">Copy</button>
          <button type="button" class="btn" id="btnCutSel">Cut</button>
          <button type="button" class="btn btn-green" id="btnPasteCenter">Paste Center</button>
          <button type="button" class="btn btn-red" id="btnClearSel">Deselect</button>
        </div>
      `),

      // 9. Import Image Modal
      makeModal('modalImport', 'Import Image to Canvas', `
        <input type="file" id="inpImportFile" accept="image/*" class="input-field">
        <p style="color:#9ca3af;font-size:12px;">Image will be pixel-fitted cleanly to your current canvas resolution.</p>
      `),

      // 10. Universal Export Modal (Isolated Native Ad Below Preview)
      makeModal('modalExport', 'Export Artwork', `
        <div class="export-preview-box" id="exportPreviewBox"></div>
        <div class="row-wrap">
          <select class="select-field" id="selExportFormat">
            <option value="png">PNG (Lossless)</option>
            <option value="webp">WebP</option>
            <option value="jpg">JPG</option>
            <option value="sheet">Sprite Sheet (All Frames PNG)</option>
          </select>
          <select class="select-field" id="selExportScale">
            <option value="1">1x (Native)</option>
            <option value="4">4x</option>
            <option value="8" selected>8x (HD)</option>
            <option value="16">16x (Ultra HD)</option>
          </select>
        </div>
        <button type="button" class="btn btn-green" id="btnDownloadExport" style="width:100%;">Download File</button>
        <div class="native-ad-slot" id="exportNativeAdSlot"></div>
      `),

      // 11. Seed Roulette Modal
      makeModal('modalRoulette', 'Seed Roulette', `
        <p style="color:#9ca3af;">Spin for free Seeds or Ad-Skip tickets!</p>
        <div id="rouletteDisplay" style="padding:14px;text-align:center;font-size:18px;font-weight:800;background:#0b0f19;border:1px solid #f59e0b;border-radius:10px;color:#fbbf24;">Ready to Spin</div>
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnSpinFree" style="flex:1;">Free Spin (Ad)</button>
          <button type="button" class="btn btn-blue" id="btnSpinSeeds" style="flex:1;">Spin (25 Seeds)</button>
        </div>
        <div class="native-ad-slot" id="rouletteNativeAdSlot"></div>
      `),

      // 12. HD Session Expired Modal
      makeModal('modalHdExpired', 'HD Export Timer Expired', `
        <p>Your 4-minute HD export session ended. Unlock another 4 minutes of HD exports:</p>
        <div class="row-wrap">
          <button type="button" class="btn btn-green" id="btnUnlockHdSkip" style="flex:1;">Use 1 Ad-Skip</button>
          <button type="button" class="btn btn-primary" id="btnUnlockHdSeeds" style="flex:1;">Pay 30 Seeds</button>
        </div>
      `),

      // 13. Rewards & Ad-Free Shop Modal
      makeModal('modalRewards', 'Rewards & Ad-Free Shop', `
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnBuySkipTicket" style="flex:1;">Buy 1 Ad-Skip (40 Seeds)</button>
          <button type="button" class="btn btn-green" id="btnBuyAdFreeHour" style="flex:1;">1 Hour Ad-Free (150 Seeds)</button>
        </div>
        <div id="adFreeStatusText" style="font-size:12px;color:#34d399;font-weight:700;"></div>
        <div class="native-ad-slot" id="shopNativeAdSlot"></div>
      `)
    ].join('');

    host.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', CTP.closeModals);
    });
    host.querySelectorAll('.modal-backdrop').forEach(bg => {
      bg.addEventListener('click', (e) => { if (e.target === bg) CTP.closeModals(); });
    });
  };

  CTP.resizeCanvas = function (newW, newH) {
    newW = Math.max(8, Math.min(256, parseInt(newW, 10) || 32));
    newH = Math.max(8, Math.min(256, parseInt(newH, 10) || 32));
    CTP.pushUndo();
    const s = CTP.state;
    s.frames.forEach(f => {
      f.layers.forEach(l => {
        const next = new Uint32Array(newW * newH);
        const minW = Math.min(s.width, newW);
        const minH = Math.min(s.height, newH);
        for (let y = 0; y < minH; y++) {
          for (let x = 0; x < minW; x++) {
            next[y * newW + x] = l.pixels[y * s.width + x];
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
    CTP.toast('Canvas resized to ' + newW + 'x' + newH);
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
      });
      row.querySelector('[data-act="op"]').addEventListener('input', (e) => {
        layer.opacity = (parseInt(e.target.value, 10) || 0) / 100;
        CTP.render();
      });
      row.querySelector('[data-act="up"]').addEventListener('click', () => {
        if (idx <= 0) return;
        [f.layers[idx - 1], f.layers[idx]] = [f.layers[idx], f.layers[idx - 1]];
        CTP.state.currentLayer = idx - 1;
        CTP.renderLayersList();
        CTP.render();
      });
      row.querySelector('[data-act="dn"]').addEventListener('click', () => {
        if (idx >= f.layers.length - 1) return;
        [f.layers[idx + 1], f.layers[idx]] = [f.layers[idx], f.layers[idx + 1]];
        CTP.state.currentLayer = idx + 1;
        CTP.renderLayersList();
        CTP.render();
      });
      row.querySelector('[data-act="del"]').addEventListener('click', () => {
        if (f.layers.length <= 1) { CTP.toast('At least 1 layer required'); return; }
        f.layers.splice(idx, 1);
        CTP.state.currentLayer = Math.max(0, CTP.state.currentLayer - 1);
        CTP.renderLayersList();
        CTP.render();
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
    for (let i = 1; i <= 32; i++) {
      const slot = saved[i];
      const card = document.createElement('div');
      card.className = 'project-slot-card';
      card.innerHTML = `
        <div class="project-slot-top">
          ${slot ? `<img src="${slot.thumb}" class="project-thumb" alt="Slot ${i}">` : `<div class="project-thumb"></div>`}
          <div>
            <div style="font-weight:800;color:#fbbf24;">Slot #${i}</div>
            <div style="font-size:11px;color:#9ca3af;">${slot ? slot.w + 'x' + slot.h : 'Empty'}</div>
          </div>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" data-save="${i}" style="flex:1;">Save</button>
          <button type="button" class="btn btn-green" data-load="${i}" style="flex:1;" ${slot ? '' : 'disabled'}>Load</button>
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
          CTP.toast('Saved to Slot #' + i);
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
        CTP.closeModals();
        CTP.toast('Loaded Slot #' + i);
      });
      grid.appendChild(card);
    }
  };

  CTP.renderFramesGrid = function () {
    const grid = CTP.$('framesGridContainer');
    if (!grid) return;
    grid.innerHTML = '';
    CTP.state.frames.forEach((_, idx) => {
      const card = document.createElement('div');
      card.className = 'frame-card' + (idx === CTP.state.currentFrame ? ' active' : '');
      const url = CTP.compositeFrameToCanvas(idx).toDataURL('image/png');
      card.innerHTML = `<img src="${url}" alt="Frame ${idx + 1}"><span style="position:absolute;bottom:2px;left:4px;font-size:10px;font-weight:800;background:rgba(0,0,0,0.7);padding:1px 4px;border-radius:4px;">#${idx + 1}</span>`;
      card.addEventListener('click', () => {
        CTP.state.currentFrame = idx;
        CTP.renderFramesGrid();
        CTP.render();
      });
      grid.appendChild(card);
    });
  };

  CTP.render3DCube = function () {
    const canvas = CTP.$('cubeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const frameImgs = CTP.state.frames.map((_, i) => CTP.compositeFrameToCanvas(i));
    const verts = [
      [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
      [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]
    ];
    const cosY = Math.cos(cubeRotY), sinY = Math.sin(cubeRotY);
    const cosX = Math.cos(cubeRotX), sinX = Math.sin(cubeRotX);

    const proj = verts.map(([x, y, z]) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const scale = 175 / (z2 + 4.2);
      return { x: canvas.width / 2 + x1 * scale, y: canvas.height / 2 + y2 * scale, z: z2 };
    });

    const faces = [
      { idx: [4,5,6,7], fSlot: 0 }, // Front
      { idx: [1,0,3,2], fSlot: 1 }, // Back
      { idx: [5,1,2,6], fSlot: 2 }, // Right
      { idx: [0,4,7,3], fSlot: 3 }, // Left
      { idx: [3,2,6,7], fSlot: 4 }, // Top
      { idx: [0,1,5,4], fSlot: 5 }  // Bottom
    ];

    faces.sort((a, b) => {
      const za = a.idx.reduce((s, i) => s + proj[i].z, 0);
      const zb = b.idx.reduce((s, i) => s + proj[i].z, 0);
      return zb - za;
    });

    faces.forEach(face => {
      const p = face.idx.map(i => proj[i]);
      const cross = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x);
      if (cross <= 0) return;

      const tex = frameImgs[cubeFaces[face.fSlot] % frameImgs.length];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      ctx.lineTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.closePath();
      ctx.clip();

      const dx1 = p[1].x - p[0].x, dy1 = p[1].y - p[0].y;
      const dx2 = p[3].x - p[0].x, dy2 = p[3].y - p[0].y;
      ctx.setTransform(dx1 / tex.width, dy1 / tex.width, dx2 / tex.height, dy2 / tex.height, p[0].x, p[0].y);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tex, 0, 0);
      ctx.restore();

      ctx.strokeStyle = 'rgba(245,158,11,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      ctx.lineTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.closePath();
      ctx.stroke();
    });
  };

  CTP.stampPixelText = function () {
    const text = (CTP.$('inpPixelText')?.value || '').toUpperCase();
    const fontIdx = parseInt(CTP.$('selFontStyle')?.value || '0', 10);
    const scale = Math.max(1, Math.min(6, parseInt(CTP.$('inpTextScale')?.value || '1', 10)));
    let curX = parseInt(CTP.$('inpTextX')?.value || '2', 10);
    const startY = parseInt(CTP.$('inpTextY')?.value || '4', 10);
    const layer = CTP.getActiveLayer();
    if (!layer || !text) return;

    CTP.pushUndo();
    const col32 = CTP.hexToUint32(CTP.state.color);
    const shadow32 = CTP.rgbaToUint32(15, 23, 42, 255);

    const putScaled = (gx, gy, c32) => {
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          CTP.plotPixelRaw(layer, gx + sx, gy + sy, 'set', c32);
        }
      }
    };

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (fontIdx === 29 && customGlyphs[ch]) {
        const bits = customGlyphs[ch];
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if (bits[r * 8 + c]) putScaled(curX + c * scale, startY + r * scale, col32);
          }
        }
        curX += 9 * scale;
        continue;
      }

      const rows = GLYPHS_5X7[ch] || GLYPHS_5X7[' '];
      const slant = (fontIdx === 2 || fontIdx === 22) ? 1 : 0;
      const bold = (fontIdx === 1 || fontIdx === 8 || fontIdx === 11 || fontIdx === 22) ? 1 : 0;
      const wide = (fontIdx === 6) ? 2 : 1;
      const tall = (fontIdx === 5) ? 2 : 1;

      for (let r = 0; r < 7; r++) {
        const rowBits = rows[r];
        for (let c = 0; c < 5; c++) {
          if ((rowBits >> (4 - c)) & 1) {
            const xOff = (c * wide + (slant && r < 3 ? 1 : 0)) * scale;
            const yOff = (r * tall) * scale;
            if (fontIdx === 3 || fontIdx === 25) putScaled(curX + xOff + scale, startY + yOff + scale, shadow32);
            putScaled(curX + xOff, startY + yOff, col32);
            if (bold) putScaled(curX + xOff + scale, startY + yOff, col32);
          }
        }
      }
      curX += (5 * wide + 1 + bold) * scale;
    }
    CTP.render();
    CTP.closeModals();
    CTP.toast('Text stamped');
  };

  CTP.initGlyphGrid = function () {
    const grid = CTP.$('glyphEditorGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (let i = 0; i < 64; i++) {
      const cell = document.createElement('div');
      cell.className = 'glyph-cell' + (editGlyphBits[i] ? ' on' : '');
      cell.addEventListener('click', () => {
        editGlyphBits[i] = editGlyphBits[i] ? 0 : 1;
        cell.classList.toggle('on', !!editGlyphBits[i]);
      });
      grid.appendChild(cell);
    }
  };

  CTP.initHueWheel = function () {
    const wheel = CTP.$('hueWheelCanvas');
    if (!wheel) return;
    const ctx = wheel.getContext('2d');
    const r = wheel.width / 2;
    for (let y = 0; y < wheel.height; y++) {
      for (let x = 0; x < wheel.width; x++) {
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
    wheel.addEventListener('click', (e) => {
      const rect = wheel.getBoundingClientRect();
      const x = Math.floor(e.clientX - rect.left);
      const y = Math.floor(e.clientY - rect.top);
      const p = ctx.getImageData(x, y, 1, 1).data;
      if (p[3] > 0) {
        const hex = CTP.uint32ToHex(CTP.rgbaToUint32(p[0], p[1], p[2], 255));
        CTP.setColor(hex);
        if (CTP.$('inpHexColor')) CTP.$('inpHexColor').value = hex;
        if (CTP.$('nativeColorInput')) CTP.$('nativeColorInput').value = hex;
      }
    });

    const swBox = CTP.$('studioPaletteSwatches');
    if (swBox) {
      const colors = [
        '#000000','#1f2937','#4b5563','#9ca3af','#ffffff','#ef4444','#dc2626','#991b1b',
        '#f97316','#f59e0b','#eab308','#84cc16','#22c55e','#10b981','#14b8a6','#06b6d4',
        '#0ea5e9','#3b82f6','#2563eb','#6366f1','#8b5cf6','#a855f7','#d946ef','#ec4899'
      ];
      swBox.innerHTML = '';
      colors.forEach(hex => {
        const c = document.createElement('div');
        c.className = 'swatch-cell';
        c.style.background = hex;
        c.addEventListener('click', () => {
          CTP.setColor(hex);
          if (CTP.$('inpHexColor')) CTP.$('inpHexColor').value = hex;
          if (CTP.$('nativeColorInput')) CTP.$('nativeColorInput').value = hex;
        });
        swBox.appendChild(c);
      });
    }
  };

  CTP.updateExportPreview = function () {
    const box = CTP.$('exportPreviewBox');
    if (!box) return;
    const url = CTP.compositeFrameToCanvas(CTP.state.currentFrame).toDataURL('image/png');
    box.innerHTML = `<img src="${url}" alt="Export Preview">`;
  };

  CTP.downloadExport = function () {
    if (typeof CTP.canExportHD === 'function' && !CTP.canExportHD()) {
      CTP.openModal('modalHdExpired');
      return;
    }
    const fmt = CTP.$('selExportFormat')?.value || 'png';
    const scale = parseInt(CTP.$('selExportScale')?.value || '8', 10);
    const s = CTP.state;

    const out = document.createElement('canvas');
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    if (fmt === 'sheet') {
      out.width = s.width * s.frames.length * scale;
      out.height = s.height * scale;
      s.frames.forEach((_, idx) => {
        const fc = CTP.compositeFrameToCanvas(idx);
        ctx.drawImage(fc, idx * s.width * scale, 0, s.width * scale, s.height * scale);
      });
    } else {
      out.width = s.width * scale;
      out.height = s.height * scale;
      const fc = CTP.compositeFrameToCanvas(s.currentFrame);
      if (fmt === 'jpg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, out.width, out.height);
      }
      ctx.drawImage(fc, 0, 0, out.width, out.height);
    }

    const mime = fmt === 'webp' ? 'image/webp' : (fmt === 'jpg' ? 'image/jpeg' : 'image/png');
    const ext = fmt === 'sheet' ? 'png' : fmt;
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const len = 6 + Math.floor(Math.random() * 13);
    let rnd = '';
    for (let i = 0; i < len; i++) rnd += chars[Math.floor(Math.random() * chars.length)];

    const link = document.createElement('a');
    link.download = `chicken-pro-maker-${rnd}.${ext}`;
    link.href = out.toDataURL(mime, 0.95);
    link.click();
    CTP.toast('Exported ' + link.download);
  };

  CTP.initStudio = function () {
    CTP.buildStudioModals();
    CTP.initGlyphGrid();
    CTP.initHueWheel();

    // Ribbon modal triggers
    CTP.bind('btnCanvasModal', 'click', () => {
      if (CTP.$('inpCanvasW')) CTP.$('inpCanvasW').value = CTP.state.width;
      if (CTP.$('inpCanvasH')) CTP.$('inpCanvasH').value = CTP.state.height;
      CTP.openModal('modalCanvas');
    });
    CTP.bind('btnLayersModal', 'click', () => { CTP.renderLayersList(); CTP.openModal('modalLayers'); });
    CTP.bind('btnProjectsModal', 'click', () => { CTP.renderProjectsGrid(); CTP.openModal('modalProjects'); });
    CTP.bind('btnCubeModal', 'click', () => {
      const ctrl = CTP.$('cubeFacesControls');
      if (ctrl) {
        const names = ['Front','Back','Right','Left','Top','Bottom'];
        ctrl.innerHTML = names.map((n, i) => `<button type="button" class="btn" data-cface="${i}">${n}: F${(cubeFaces[i] % CTP.state.frames.length) + 1}</button>`).join('');
        ctrl.querySelectorAll('[data-cface]').forEach(b => {
          b.addEventListener('click', () => {
            const idx = parseInt(b.dataset.cface, 10);
            cubeFaces[idx] = (cubeFaces[idx] + 1) % CTP.state.frames.length;
            b.textContent = names[idx] + ': F' + (cubeFaces[idx] + 1);
            CTP.render3DCube();
          });
        });
      }
      CTP.openModal('modalCube');
      CTP.render3DCube();
    });
    CTP.bind('btnFramesModal', 'click', () => { CTP.renderFramesGrid(); CTP.openModal('modalFrames'); });
    CTP.bind('btnTextModal', 'click', () => CTP.openModal('modalText'));
    CTP.bind('btnColorModal', 'click', () => CTP.openModal('modalColor'));
    CTP.bind('btnClipboardModal', 'click', () => CTP.openModal('modalClipboard'));
    CTP.bind('btnImportModal', 'click', () => CTP.openModal('modalImport'));
    CTP.bind('btnExportModal', 'click', () => { CTP.updateExportPreview(); CTP.openModal('modalExport'); });

    // Canvas Size controls
    document.querySelectorAll('[data-preset]').forEach(b => {
      b.addEventListener('click', () => {
        const sz = parseInt(b.dataset.preset, 10);
        CTP.resizeCanvas(sz, sz);
        CTP.closeModals();
      });
    });
    CTP.bind('btnApplyCanvasSize', 'click', () => {
      CTP.resizeCanvas(CTP.$('inpCanvasW')?.value, CTP.$('inpCanvasH')?.value);
      CTP.closeModals();
    });
    CTP.bind('btnClearCanvas', 'click', () => {
      CTP.pushUndo();
      const l = CTP.getActiveLayer();
      if (l) l.pixels.fill(0);
      CTP.render();
      CTP.closeModals();
      CTP.toast('Layer cleared');
    });

    // Layers controls
    CTP.bind('btnAddLayer', 'click', () => {
      const f = CTP.state.frames[CTP.state.currentFrame];
      if (!f) return;
      if (f.layers.length >= 8) { CTP.toast('Max 8 layers'); return; }
      CTP.pushUndo();
      f.layers.push(CTP.createLayer(CTP.state.width, CTP.state.height));
      CTP.state.currentLayer = f.layers.length - 1;
      CTP.renderLayersList();
      CTP.render();
    });
    CTP.bind('btnMergeDown', 'click', () => {
      const f = CTP.state.frames[CTP.state.currentFrame];
      const idx = CTP.state.currentLayer;
      if (!f || idx <= 0) { CTP.toast('Cannot merge bottom layer'); return; }
      CTP.pushUndo();
      const top = f.layers[idx], bot = f.layers[idx - 1];
      for (let i = 0; i < top.pixels.length; i++) {
        if (top.pixels[i]) bot.pixels[i] = top.pixels[i];
      }
      f.layers.splice(idx, 1);
      CTP.state.currentLayer = idx - 1;
      CTP.renderLayersList();
      CTP.render();
    });

    // 3D Cube drag rotation
    const cStage = CTP.$('cubeStage');
    if (cStage) {
      let dragging = false, lx = 0, ly = 0;
      cStage.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
      window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        cubeRotY += (e.clientX - lx) * 0.015;
        cubeRotX += (e.clientY - ly) * 0.015;
        lx = e.clientX; ly = e.clientY;
        CTP.render3DCube();
      });
      window.addEventListener('pointerup', () => { dragging = false; });
    }
    CTP.bind('btnResetCube', 'click', () => { cubeRotX = -0.45; cubeRotY = 0.65; CTP.render3DCube(); });
    CTP.bind('btnExportCubePng', 'click', () => {
      const c = CTP.$('cubeCanvas');
      if (!c) return;
      const a = document.createElement('a');
      a.download = 'chicken-pro-maker-3d.png';
      a.href = c.toDataURL('image/png');
      a.click();
    });

    // Frames controls
    CTP.bind('btnAddFrame', 'click', () => {
      CTP.pushUndo();
      CTP.state.frames.push(CTP.createFrame(CTP.state.width, CTP.state.height));
      CTP.state.currentFrame = CTP.state.frames.length - 1;
      CTP.state.currentLayer = 0;
      CTP.renderFramesGrid();
      CTP.render();
    });
    CTP.bind('btnDupFrame', 'click', () => {
      CTP.pushUndo();
      const cur = CTP.state.frames[CTP.state.currentFrame];
      const copy = {
        layers: cur.layers.map(l => ({ visible: l.visible, opacity: l.opacity, pixels: new Uint32Array(l.pixels) }))
      };
      CTP.state.frames.splice(CTP.state.currentFrame + 1, 0, copy);
      CTP.state.currentFrame++;
      CTP.renderFramesGrid();
      CTP.render();
    });
    CTP.bind('btnDelFrame', 'click', () => {
      if (CTP.state.frames.length <= 1) { CTP.toast('At least 1 frame required'); return; }
      CTP.pushUndo();
      CTP.state.frames.splice(CTP.state.currentFrame, 1);
      CTP.state.currentFrame = Math.max(0, CTP.state.currentFrame - 1);
      CTP.renderFramesGrid();
      CTP.render();
    });
    CTP.bind('btnPlayFrames', 'click', () => {
      const s = CTP.state;
      s.isPlaying = !s.isPlaying;
      clearInterval(s.playTimer);
      if (s.isPlaying) {
        s.playTimer = setInterval(() => {
          s.currentFrame = (s.currentFrame + 1) % s.frames.length;
          CTP.render();
        }, Math.round(1000 / s.fps));
        CTP.toast('Playing animation');
      } else {
        CTP.render();
        CTP.toast('Stopped');
      }
    });
    CTP.bind('fpsRange', 'input', function () {
      CTP.state.fps = parseInt(this.value, 10) || 6;
      if (CTP.$('fpsVal')) CTP.$('fpsVal').textContent = CTP.state.fps + ' FPS';
    });

    // Text & Glyph Editor
    CTP.bind('btnStampText', 'click', CTP.stampPixelText);
    CTP.bind('btnLoadGlyph', 'click', () => {
      const ch = (CTP.$('inpGlyphChar')?.value || 'A').toUpperCase();
      editGlyphBits = customGlyphs[ch] ? [...customGlyphs[ch]] : new Array(64).fill(0);
      CTP.initGlyphGrid();
    });
    CTP.bind('btnSaveGlyph', 'click', () => {
      const ch = (CTP.$('inpGlyphChar')?.value || 'A').toUpperCase();
      customGlyphs[ch] = [...editGlyphBits];
      try { localStorage.setItem(CUSTOM_GLYPHS_KEY, JSON.stringify(customGlyphs)); } catch (e) {}
      CTP.toast('Saved glyph "' + ch + '"');
    });
    CTP.bind('btnClearGlyph', 'click', () => {
      editGlyphBits = new Array(64).fill(0);
      CTP.initGlyphGrid();
    });

    // Color inputs
    CTP.bind('nativeColorInput', 'input', function () {
      CTP.setColor(this.value);
      if (CTP.$('inpHexColor')) CTP.$('inpHexColor').value = this.value;
    });
    CTP.bind('inpHexColor', 'change', function () {
      if (/^#[0-9a-fA-F]{6}$/.test(this.value)) {
        CTP.setColor(this.value);
        if (CTP.$('nativeColorInput')) CTP.$('nativeColorInput').value = this.value;
      }
    });

    // Clipboard
    const captureSel = (cut) => {
      const s = CTP.state;
      const l = CTP.getActiveLayer();
      if (!l) return;
      const sel = s.selection || { x: 0, y: 0, w: s.width, h: s.height };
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
      if (cut) CTP.render();
      CTP.toast(cut ? 'Cut to clipboard' : 'Copied to clipboard');
      CTP.closeModals();
    };
    CTP.bind('btnCopySel', 'click', () => captureSel(false));
    CTP.bind('btnCutSel', 'click', () => captureSel(true));
    CTP.bind('btnPasteCenter', 'click', () => {
      if (!CTP.state.clipboard) { CTP.toast('Clipboard empty'); return; }
      CTP.pushUndo();
      const cx = Math.floor((CTP.state.width - CTP.state.clipboard.w) / 2);
      const cy = Math.floor((CTP.state.height - CTP.state.clipboard.h) / 2);
      CTP.pasteClipboardAt(cx, cy);
      CTP.render();
      CTP.closeModals();
    });
    CTP.bind('btnClearSel', 'click', () => { CTP.state.selection = null; CTP.render(); CTP.closeModals(); });

    // Import Image
    CTP.bind('inpImportFile', 'change', function () {
      const file = this.files && this.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          CTP.pushUndo();
          const s = CTP.state;
          const tmp = document.createElement('canvas');
          tmp.width = s.width; tmp.height = s.height;
          const tctx = tmp.getContext('2d');
          tctx.imageSmoothingEnabled = false;
          tctx.drawImage(img, 0, 0, s.width, s.height);
          const data = tctx.getImageData(0, 0, s.width, s.height).data;
          const l = CTP.getActiveLayer();
          for (let i = 0; i < s.width * s.height; i++) {
            const o = i * 4;
            l.pixels[i] = data[o + 3] > 20 ? CTP.rgbaToUint32(data[o], data[o + 1], data[o + 2], data[o + 3]) : 0;
          }
          CTP.render();
          CTP.closeModals();
          CTP.toast('Image imported');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    // Export Download
    CTP.bind('btnDownloadExport', 'click', CTP.downloadExport);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', CTP.initStudio);
  } else {
    CTP.initStudio();
  }
})(window.CTP);
