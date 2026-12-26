/* Chicken Pro Maker — Modals, Layers, Projects & 3D Cube (ui-cube.js) */
(function () {
  'use strict';

  function initUICube() {
    const CTP = window.CTP;
    if (!CTP) return;

    const host = document.getElementById('modalsHost');
    if (host) {
      host.innerHTML = `
        <div class="modal-backdrop hidden" id="modalCanvas">
          <div class="modal-box">
            <div class="modal-head"><h3>Canvas Size</h3><button class="btn-close" data-close="modalCanvas">X</button></div>
            <div class="modal-body">
              <div class="preset-grid">
                <button class="btn" data-size="16">16x16 (Free)</button>
                <button class="btn" data-size="32">32x32 (Free)</button>
                <button class="btn" data-size="64">64x64 (Free)</button>
                <button class="btn" data-size="96">96x96 (25 Seeds)</button>
                <button class="btn" data-size="128">128x128 (40 Seeds)</button>
                <button class="btn" data-size="256">256x256 (70 Seeds)</button>
                <button class="btn" data-size="512">512x512 (120 Seeds)</button>
                <button class="btn" data-size="1024">1024x1024 (200 Seeds)</button>
                <button class="btn" data-size="2048">2048x2048 (350 Seeds)</button>
              </div>
              <div class="row-gap" style="margin-top:10px">
                <input type="number" id="inpCustomW" min="8" max="2048" value="32" style="width:80px" />
                <span>x</span>
                <input type="number" id="inpCustomH" min="8" max="2048" value="32" style="width:80px" />
                <label><input type="checkbox" id="chkPreserveArt" checked /> Keep Art</label>
                <button class="btn btn-primary" id="btnApplyCustomSize">Apply</button>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalLayers">
          <div class="modal-box">
            <div class="modal-head"><h3>Layers (#1-#8)</h3><button class="btn-close" data-close="modalLayers">X</button></div>
            <div class="modal-body">
              <div class="row-gap" style="margin-bottom:8px">
                <button class="btn btn-primary" id="btnAddLayer">+ Add Layer</button>
                <button class="btn" id="btnMergeDown">Merge Down</button>
              </div>
              <div class="layers-list" id="layersList"></div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalProjects">
          <div class="modal-box modal-wide">
            <div class="modal-head"><h3>Projects (32 Slots)</h3><button class="btn-close" data-close="modalProjects">X</button></div>
            <div class="modal-body">
              <div class="projects-grid" id="projectsGrid"></div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalCube">
          <div class="modal-box">
            <div class="modal-head"><h3>3D Cube Preview</h3><button class="btn-close" data-close="modalCube">X</button></div>
            <div class="modal-body">
              <div class="cube-stage" id="cubeStage">
                <div class="cube-3d" id="cube3d">
                  <div class="cube-face face-front"><canvas id="cfFront"></canvas></div>
                  <div class="cube-face face-back"><canvas id="cfBack"></canvas></div>
                  <div class="cube-face face-right"><canvas id="cfRight"></canvas></div>
                  <div class="cube-face face-left"><canvas id="cfLeft"></canvas></div>
                  <div class="cube-face face-top"><canvas id="cfTop"></canvas></div>
                  <div class="cube-face face-bottom"><canvas id="cfBottom"></canvas></div>
                </div>
              </div>
              <div class="row-gap" style="margin-top:10px;justify-content:center">
                <button class="btn" id="btnCubeReset">Reset Angle</button>
                <button class="btn btn-primary" id="btnCubeRefresh">Sync Texture</button>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalFrames">
          <div class="modal-box modal-wide">
            <div class="modal-head"><h3>Frames Studio</h3><button class="btn-close" data-close="modalFrames">X</button></div>
            <div class="modal-body">
              <div class="row-gap" style="margin-bottom:8px">
                <button class="btn btn-primary" id="btnFramePlay">Play / Stop</button>
                <button class="btn" id="btnFrameAdd">+ Blank</button>
                <button class="btn" id="btnFrameDup">+ Duplicate</button>
                <button class="btn" id="btnFrameDel">Delete</button>
                <label>FPS <input type="number" id="inpFps" min="1" max="60" value="8" style="width:58px" /></label>
              </div>
              <div class="frames-strip" id="framesStrip"></div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalText">
          <div class="modal-box modal-wide">
            <div class="modal-head"><h3>Pixel Text & Glyph Studio</h3><button class="btn-close" data-close="modalText">X</button></div>
            <div class="modal-body" id="textModalBody"></div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalColor">
          <div class="modal-box">
            <div class="modal-head"><h3>Color Picker</h3><button class="btn-close" data-close="modalColor">X</button></div>
            <div class="modal-body">
              <div class="row-gap">
                <input type="color" id="inpNativeColor" value="#dc2626" style="width:64px;height:40px" />
                <input type="text" id="inpHexColor" value="#dc2626" maxlength="7" style="width:96px" />
                <label>Alpha <input type="range" id="rngAlpha" min="0" max="255" value="255" /></label>
              </div>
              <div class="swatches-grid" id="modalSwatches" style="margin-top:10px"></div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalClipboard">
          <div class="modal-box">
            <div class="modal-head"><h3>Clipboard</h3><button class="btn-close" data-close="modalClipboard">X</button></div>
            <div class="modal-body">
              <div class="row-gap">
                <button class="btn" id="btnClipCopy">Copy</button>
                <button class="btn" id="btnClipCut">Cut</button>
                <button class="btn btn-primary" id="btnClipPaste">Paste</button>
                <button class="btn" id="btnClipClearSel">Clear Selection</button>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalImport">
          <div class="modal-box">
            <div class="modal-head"><h3>Import Image</h3><button class="btn-close" data-close="modalImport">X</button></div>
            <div class="modal-body">
              <input type="file" id="inpImportFile" accept="image/*" />
              <div class="row-gap" style="margin-top:10px">
                <button class="btn btn-primary" id="btnImportFit">Import to Current Layer</button>
                <button class="btn" id="btnImportNewCanvas">Import & Resize Canvas</button>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalExport">
          <div class="modal-box">
            <div class="modal-head"><h3>Export Artwork</h3><button class="btn-close" data-close="modalExport">X</button></div>
            <div class="modal-body">
              <div class="row-gap" style="margin-bottom:8px">
                <label>Type
                  <select id="selExportMode">
                    <option value="single">Current Frame</option>
                    <option value="sheet">Sprite Sheet (All Frames)</option>
                  </select>
                </label>
                <label>Scale
                  <select id="selExportScale">
                    <option value="1">1x</option>
                    <option value="2">2x</option>
                    <option value="4" selected>4x</option>
                    <option value="8">8x</option>
                    <option value="16">16x</option>
                  </select>
                </label>
                <label>Format
                  <select id="selExportFormat">
                    <option value="png">PNG</option>
                    <option value="webp">WEBP</option>
                    <option value="jpg">JPG</option>
                  </select>
                </label>
              </div>
              <button class="btn btn-primary" id="btnDoExport">Download File</button>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalRoulette">
          <div class="modal-box">
            <div class="modal-head"><h3>Seed Roulette</h3><button class="btn-close" data-close="modalRoulette">X</button></div>
            <div class="modal-body" id="rouletteModalBody"></div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalHdExpired">
          <div class="modal-box">
            <div class="modal-head"><h3>HD Session Expired</h3><button class="btn-close" data-close="modalHdExpired">X</button></div>
            <div class="modal-body">
              <p>Your 4-minute HD canvas session has ended. Keep working in HD or convert to 64x64 for free:</p>
              <div class="row-gap" style="margin-top:10px">
                <button class="btn btn-primary" id="btnHdExtend">Extend 4m (30 Seeds)</button>
                <button class="btn" id="btnHdConvert64">Convert to 64x64 (Free)</button>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop hidden" id="modalNoAds">
          <div class="modal-box">
            <div class="modal-head"><h3>Ad-Free & Rewards</h3><button class="btn-close" data-close="modalNoAds">X</button></div>
            <div class="modal-body" id="noAdsModalBody"></div>
          </div>
        </div>
      `;
    }

    CTP.openModal = function (id) {
      document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
      const el = document.getElementById(id);
      if (el) el.classList.remove('hidden');
      if (id === 'modalLayers' && typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
      if (id === 'modalProjects' && typeof CTP.refreshProjectsUI === 'function') CTP.refreshProjectsUI();
      if (id === 'modalFrames' && typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
      if (id === 'modalCube' && typeof CTP.syncCubeTextures === 'function') CTP.syncCubeTextures();
      if (id === 'modalText' && typeof CTP.openTextStudio === 'function') CTP.openTextStudio();
    };

    CTP.closeAllModals = function () {
      document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
    };

    document.querySelectorAll('[data-close]').forEach((btn) => {
      CTP.safeBind(btn, 'click', () => {
        const id = btn.getAttribute('data-close');
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
    });

    // Top Ribbon Buttons
    CTP.safeBind('btnUndo', 'click', () => CTP.undo());
    CTP.safeBind('btnCanvas', 'click', () => CTP.openModal('modalCanvas'));
    CTP.safeBind('btnLayers', 'click', () => CTP.openModal('modalLayers'));
    CTP.safeBind('btnProjects', 'click', () => CTP.openModal('modalProjects'));
    CTP.safeBind('btnCube', 'click', () => CTP.openModal('modalCube'));
    CTP.safeBind('btnFrames', 'click', () => CTP.openModal('modalFrames'));
    CTP.safeBind('btnText', 'click', () => CTP.openModal('modalText'));
    CTP.safeBind('btnRoulette', 'click', () => CTP.openModal('modalRoulette'));
    CTP.safeBind('btnDaily', 'click', () => CTP.claimDaily());
    CTP.safeBind('btnClipboard', 'click', () => CTP.openModal('modalClipboard'));
    CTP.safeBind('btnImport', 'click', () => CTP.openModal('modalImport'));
    CTP.safeBind('btnExport', 'click', () => CTP.openModal('modalExport'));
    CTP.safeBind('btnColor', 'click', () => CTP.openModal('modalColor'));
    CTP.safeBind('btnTopSeeds', 'click', () => CTP.openModal('modalNoAds'));

    CTP.safeBind('btnGrid', 'click', (_, el) => {
      CTP.grid = !CTP.grid;
      el.classList.toggle('active', CTP.grid);
    });
    CTP.safeBind('btnTile', 'click', (_, el) => {
      CTP.tile3x3 = !CTP.tile3x3;
      el.classList.toggle('active', CTP.tile3x3);
    });
    CTP.safeBind('btnSymX', 'click', (_, el) => {
      CTP.symX = !CTP.symX;
      el.classList.toggle('active', CTP.symX);
    });
    CTP.safeBind('btnFit', 'click', () => CTP.fitCanvas());

    // Canvas Size Modal
    document.querySelectorAll('#modalCanvas [data-size]').forEach((btn) => {
      CTP.safeBind(btn, 'click', () => {
        const s = parseInt(btn.getAttribute('data-size'), 10) || 32;
        const keep = document.getElementById('chkPreserveArt')?.checked !== false;
        if (CTP.resizeCanvas(s, s, keep, false)) CTP.closeAllModals();
      });
    });

    CTP.safeBind('btnApplyCustomSize', 'click', () => {
      const w = parseInt(document.getElementById('inpCustomW')?.value, 10) || 32;
      const h = parseInt(document.getElementById('inpCustomH')?.value, 10) || 32;
      const keep = document.getElementById('chkPreserveArt')?.checked !== false;
      if (CTP.resizeCanvas(w, h, keep, false)) CTP.closeAllModals();
    });

    // HD Expired Modal
    CTP.safeBind('btnHdExtend', 'click', () => {
      if (CTP.spendSeeds(30)) {
        CTP.hdActive = true;
        CTP.hdSeconds = 240;
        CTP.updateHUD();
        CTP.closeAllModals();
        CTP.toast('HD extended +4 min');
      } else {
        CTP.toast('Need 30 Seeds');
      }
    });

    CTP.safeBind('btnHdConvert64', 'click', () => {
      CTP.resizeCanvas(64, 64, true, true);
      CTP.closeAllModals();
    });

    // Layers UI (#1-#8 without text names)
    CTP.refreshLayersUI = function () {
      const list = document.getElementById('layersList');
      const fr = CTP.getFrame();
      if (!list || !fr) return;
      list.innerHTML = '';

      fr.layers.forEach((layer, idx) => {
        const row = document.createElement('div');
        row.className = 'layer-row' + (idx === CTP.activeLayerIdx ? ' active' : '');

        const thumb = document.createElement('canvas');
        thumb.width = 32;
        thumb.height = 32;
        thumb.className = 'layer-thumb';
        const tctx = thumb.getContext('2d');
        tctx.imageSmoothingEnabled = false;
        tctx.drawImage(layer.canvas, 0, 0, 32, 32);

        const sel = document.createElement('select');
        sel.className = 'layer-prio-select';
        for (let p = 1; p <= 8; p++) {
          const opt = document.createElement('option');
          opt.value = String(p);
          opt.textContent = '#' + p;
          if (layer.priority === p) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener('change', (e) => {
          e.stopPropagation();
          layer.priority = parseInt(sel.value, 10) || 1;
          CTP.sortLayersAllFrames();
          CTP.syncLayerStructure();
          CTP.refreshLayersUI();
        });

        const visBtn = document.createElement('button');
        visBtn.className = 'btn btn-sm';
        visBtn.textContent = layer.visible ? 'ON' : 'OFF';
        visBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          layer.visible = !layer.visible;
          CTP.refreshLayersUI();
        });

        const delBtn = document.createElement('button');
        delBtn.className = 'btn btn-sm';
        delBtn.textContent = 'Del';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (fr.layers.length <= 1) {
            CTP.toast('Need at least 1 layer');
            return;
          }
          fr.layers.splice(idx, 1);
          CTP.activeLayerIdx = Math.max(0, CTP.activeLayerIdx - 1);
          CTP.syncLayerStructure();
          CTP.refreshLayersUI();
        });

        row.addEventListener('click', () => {
          CTP.activeLayerIdx = idx;
          CTP.refreshLayersUI();
        });

        row.appendChild(thumb);
        row.appendChild(sel);
        row.appendChild(visBtn);
        row.appendChild(delBtn);
        list.appendChild(row);
      });
    };

    CTP.safeBind('btnAddLayer', 'click', () => {
      const fr = CTP.getFrame();
      if (!fr || fr.layers.length >= 8) {
        CTP.toast('Max 8 layers (#1-#8)');
        return;
      }
      const used = new Set(fr.layers.map((l) => l.priority));
      let nextP = 1;
      while (used.has(nextP) && nextP < 8) nextP++;
      fr.layers.push(CTP.createLayer(nextP, CTP.width, CTP.height));
      CTP.activeLayerIdx = fr.layers.length - 1;
      CTP.sortLayersAllFrames();
      CTP.syncLayerStructure();
      CTP.refreshLayersUI();
    });

    CTP.safeBind('btnMergeDown', 'click', () => {
      const fr = CTP.getFrame();
      if (!fr || CTP.activeLayerIdx <= 0) {
        CTP.toast('Select layer above #1 to merge down');
        return;
      }
      CTP.pushUndo();
      const topL = fr.layers[CTP.activeLayerIdx];
      const botL = fr.layers[CTP.activeLayerIdx - 1];
      const bctx = botL.canvas.getContext('2d');
      bctx.save();
      bctx.globalAlpha = topL.opacity;
      bctx.drawImage(topL.canvas, 0, 0);
      bctx.restore();
      fr.layers.splice(CTP.activeLayerIdx, 1);
      CTP.activeLayerIdx -= 1;
      CTP.syncLayerStructure();
      CTP.refreshLayersUI();
      CTP.toast('Merged down');
    });

    // Projects UI (32 Slots)
    CTP.refreshProjectsUI = function () {
      const grid = document.getElementById('projectsGrid');
      if (!grid) return;
      const list = CTP.getProjectsList();
      grid.innerHTML = '';
      for (let i = 0; i < 32; i++) {
        const item = list[i];
        const card = document.createElement('div');
        card.className = 'project-card';
        const title = item ? item.name : ('Slot #' + (i + 1) + ' (Empty)');
        const meta = item ? `${item.width}x${item.height} • ${item.date}` : 'Ready to save';
        card.innerHTML = `
          <div class="project-thumb">${item && item.thumb ? `<img src="${item.thumb}" alt="" />` : '<span>+</span>'}</div>
          <div class="project-info">
            <div class="project-title">${title}</div>
            <div class="project-meta">${meta}</div>
            <div class="row-gap">
              <button class="btn btn-sm btn-primary" data-psave="${i}">Save</button>
              ${item ? `<button class="btn btn-sm" data-pload="${i}">Load</button><button class="btn btn-sm" data-pdel="${i}">Del</button>` : ''}
            </div>
          </div>
        `;
        grid.appendChild(card);
      }

      grid.querySelectorAll('[data-psave]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = parseInt(b.getAttribute('data-psave'), 10);
          CTP.saveProjectSlot(idx);
          CTP.refreshProjectsUI();
        });
      });
      grid.querySelectorAll('[data-pload]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = parseInt(b.getAttribute('data-pload'), 10);
          CTP.loadProjectSlot(idx);
          CTP.closeAllModals();
        });
      });
      grid.querySelectorAll('[data-pdel]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = parseInt(b.getAttribute('data-pdel'), 10);
          CTP.deleteProjectSlot(idx);
          CTP.refreshProjectsUI();
        });
      });
    };

    // Frames Studio UI
    CTP.refreshFramesUI = function () {
      const strip = document.getElementById('framesStrip');
      if (!strip) return;
      strip.innerHTML = '';
      CTP.frames.forEach((fr, idx) => {
        const card = document.createElement('div');
        card.className = 'frame-card' + (idx === CTP.currentFrame ? ' active' : '');
        const c = CTP.compositeFrame(fr);
        c.className = 'frame-thumb';
        const lbl = document.createElement('span');
        lbl.textContent = '#' + (idx + 1);
        card.appendChild(c);
        card.appendChild(lbl);
        card.addEventListener('click', () => {
          CTP.currentFrame = idx;
          CTP.refreshFramesUI();
          CTP.refreshLayersUI();
        });
        strip.appendChild(card);
      });
    };

    CTP.safeBind('btnFramePlay', 'click', () => CTP.togglePlayFrames());
    CTP.safeBind('btnFrameAdd', 'click', () => CTP.addFrame(false));
    CTP.safeBind('btnFrameDup', 'click', () => CTP.addFrame(true));
    CTP.safeBind('btnFrameDel', 'click', () => CTP.deleteCurrentFrame());
    CTP.safeBind('inpFps', 'change', (e) => {
      CTP.fps = Math.max(1, Math.min(60, parseInt(e.target.value, 10) || 8));
      const ms = Math.round(1000 / CTP.fps);
      CTP.frames.forEach((f) => { f.durationMs = ms; });
    });

    // Color Modal
    const PRESET_COLORS = [
      '#000000', '#1f2937', '#6b7280', '#ffffff', '#dc2626', '#ea580c',
      '#f59e0b', '#eab308', '#84cc16', '#10b981', '#06b6d4', '#3b82f6',
      '#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#78350f', '#fde047'
    ];
    const swGrid = document.getElementById('modalSwatches');
    if (swGrid) {
      PRESET_COLORS.forEach((hex) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'swatch-cell';
        b.style.background = hex;
        b.addEventListener('click', () => {
          CTP.setColorFromHex(hex, 255);
          const nc = document.getElementById('inpNativeColor');
          const hc = document.getElementById('inpHexColor');
          if (nc) nc.value = hex;
          if (hc) hc.value = hex;
        });
        swGrid.appendChild(b);
      });
    }

    CTP.safeBind('inpNativeColor', 'input', (e) => {
      CTP.setColorFromHex(e.target.value);
      const hc = document.getElementById('inpHexColor');
      if (hc) hc.value = e.target.value;
    });
    CTP.safeBind('inpHexColor', 'change', (e) => {
      CTP.setColorFromHex(e.target.value);
    });
    CTP.safeBind('rngAlpha', 'input', (e) => {
      CTP.color.a = Math.max(0, Math.min(255, parseInt(e.target.value, 10) || 255));
      CTP.updateColorUI();
    });

    // Clipboard, Import & Export
    CTP.safeBind('btnClipCopy', 'click', () => { CTP.copySelection(); CTP.closeAllModals(); });
    CTP.safeBind('btnClipCut', 'click', () => { CTP.cutSelection(); CTP.closeAllModals(); });
    CTP.safeBind('btnClipPaste', 'click', () => { CTP.pasteClipboard(); CTP.closeAllModals(); });
    CTP.safeBind('btnClipClearSel', 'click', () => { CTP.selection = null; CTP.closeAllModals(); });

    function handleImportImage(resizeToImage) {
      const inp = document.getElementById('inpImportFile');
      const file = inp && inp.files && inp.files[0];
      if (!file) {
        CTP.toast('Choose an image file first');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          if (resizeToImage) {
            const w = Math.max(8, Math.min(2048, img.width));
            const h = Math.max(8, Math.min(2048, img.height));
            if (!CTP.resizeCanvas(w, h, false, false)) return;
          }
          CTP.pushUndo();
          const layer = CTP.getActiveLayer();
          if (layer) {
            const ctx = layer.canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, 0, 0, CTP.width, CTP.height);
          }
          CTP.refreshLayersUI();
          CTP.refreshFramesUI();
          CTP.closeAllModals();
          CTP.toast('Imported');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }

    CTP.safeBind('btnImportFit', 'click', () => handleImportImage(false));
    CTP.safeBind('btnImportNewCanvas', 'click', () => handleImportImage(true));

    CTP.safeBind('btnDoExport', 'click', () => {
      const mode = document.getElementById('selExportMode')?.value || 'single';
      const scale = document.getElementById('selExportScale')?.value || '4';
      const format = document.getElementById('selExportFormat')?.value || 'png';
      CTP.downloadExport(mode, scale, format);
      CTP.closeAllModals();
    });

    // 3D Cube Preview with Touch & Mouse Drag Rotation
    let rotX = -22;
    let rotY = 34;
    let cubeDragging = false;
    let cubeLast = { x: 0, y: 0 };

    function updateCubeTransform() {
      const cube = document.getElementById('cube3d');
      if (cube) cube.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    }

    CTP.syncCubeTextures = function () {
      const comp = CTP.compositeFrame(CTP.getFrame());
      ['cfFront', 'cfBack', 'cfRight', 'cfLeft', 'cfTop', 'cfBottom'].forEach((id) => {
        const c = document.getElementById(id);
        if (!c) return;
        c.width = CTP.width;
        c.height = CTP.height;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(comp, 0, 0);
      });
      updateCubeTransform();
    };

    const stage = document.getElementById('cubeStage');
    if (stage) {
      stage.addEventListener('pointerdown', (e) => {
        cubeDragging = true;
        cubeLast = { x: e.clientX, y: e.clientY };
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', (e) => {
        if (!cubeDragging) return;
        rotY += (e.clientX - cubeLast.x) * 0.65;
        rotX -= (e.clientY - cubeLast.y) * 0.65;
        cubeLast = { x: e.clientX, y: e.clientY };
        updateCubeTransform();
      });
      stage.addEventListener('pointerup', () => { cubeDragging = false; });
      stage.addEventListener('pointercancel', () => { cubeDragging = false; });
    }

    CTP.safeBind('btnCubeReset', 'click', () => {
      rotX = -22;
      rotY = 34;
      updateCubeTransform();
    });
    CTP.safeBind('btnCubeRefresh', 'click', () => CTP.syncCubeTextures());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUICube);
  } else {
    initUICube();
  }
})();
