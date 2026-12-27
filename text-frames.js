/* Chicken Pro Maker — Frames Studio (Video/Atlas Import & Export) + 3D Text Studio & Glyph Editor (text-frames.js v6) */
window.CTP = window.CTP || {};

(function (CTP) {
  'use strict';

  const GLYPHS_KEY = 'cpm_custom_glyphs_v6';

  const REAL_FONTS = [
    { name: '01. Pixel Mono (Monospace)', css: 'monospace' },
    { name: '02. Courier New', css: '"Courier New", Courier, monospace' },
    { name: '03. Lucida Console', css: '"Lucida Console", Monaco, monospace' },
    { name: '04. Consolas', css: 'Consolas, "Liberation Mono", monospace' },
    { name: '05. Monaco', css: 'Monaco, "DejaVu Sans Mono", monospace' },
    { name: '06. Impact Bold', css: 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif' },
    { name: '07. Arial Black', css: '"Arial Black", Gadget, sans-serif' },
    { name: '08. Verdana', css: 'Verdana, Geneva, sans-serif' },
    { name: '09. Tahoma', css: 'Tahoma, Geneva, sans-serif' },
    { name: '10. Trebuchet MS', css: '"Trebuchet MS", Helvetica, sans-serif' },
    { name: '11. Comic Sans MS', css: '"Comic Sans MS", "Chalkboard SE", cursive' },
    { name: '12. Georgia Serif', css: 'Georgia, serif' },
    { name: '13. Times New Roman', css: '"Times New Roman", Times, serif' },
    { name: '14. Palatino Linotype', css: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
    { name: '15. Garamond', css: 'Garamond, Baskerville, serif' },
    { name: '16. Bookman Old Style', css: '"Bookman Old Style", serif' },
    { name: '17. Copperplate Gothic', css: 'Copperplate, "Copperplate Gothic Light", fantasy' },
    { name: '18. Papyrus Fantasy', css: 'Papyrus, fantasy' },
    { name: '19. Brush Script', css: '"Brush Script MT", cursive' },
    { name: '20. Segoe UI Bold', css: '"Segoe UI", Roboto, sans-serif' },
    { name: '21. Helvetica Neue', css: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
    { name: '22. Gill Sans', css: '"Gill Sans", "Gill Sans MT", sans-serif' },
    { name: '23. Century Gothic', css: '"Century Gothic", Futura, sans-serif' },
    { name: '24. Rockwell Slab', css: 'Rockwell, "Courier Bold", serif' },
    { name: '25. Didot Classic', css: 'Didot, "Bodoni MT", serif' },
    { name: '26. American Typewriter', css: '"American Typewriter", "Courier New", monospace' },
    { name: '27. Chalkduster', css: 'Chalkduster, fantasy' },
    { name: '28. Luminari', css: 'Luminari, fantasy' },
    { name: '29. System UI Heavy', css: 'system-ui, -apple-system, sans-serif' },
    { name: '30. Custom Uploaded Font', css: '"CPMCustomFont", monospace' }
  ];

  let glyphGridSize = 16;
  let glyphBrushMode = 'pixel'; // 'pixel' | 'round'
  let glyphBuffer = new Uint8Array(16 * 16);
  let customGlyphs = {};

  CTP.buildTextAndFramesModals = function () {
    const host = CTP.$('modalsHost');
    if (!host) return;
    const tr = (k) => (CTP.t ? CTP.t(k) : k);

    const fontOptions = REAL_FONTS.map((f, i) => `<option value="${i}">${f.name}</option>`).join('');

    const html = [
      // Frames Modal (Video & Atlas Import + Sprite Sheet & Video Export)
      CTP.makeModal('modalFrames', 'framesModalTitle', `
        <div class="row-wrap">
          <button type="button" class="btn btn-primary" id="btnNewFrame" data-i18n="newFrame">${tr('newFrame')}</button>
          <button type="button" class="btn" id="btnDupFrame" data-i18n="dupFrame">${tr('dupFrame')}</button>
          <button type="button" class="btn btn-red" id="btnDelFrame" data-i18n="delFrame">${tr('delFrame')}</button>
          <button type="button" class="btn btn-green" id="btnPlayFrames" data-i18n="playStop">${tr('playStop')}</button>
        </div>
        <div class="slider-group">
          <span data-i18n="speedFps">${tr('speedFps')}</span>:
          <input type="range" id="fpsRange" min="1" max="24" value="6">
          <span id="fpsVal">6 FPS</span>
        </div>
        <div class="frames-grid" id="framesGridContainer"></div>

        <hr style="border-color:#2c3854;">
        <div class="row-wrap">
          <label class="btn" style="flex:1;cursor:pointer;">
            <span data-i18n="importVideoFrames">${tr('importVideoFrames')}</span>
            <input type="file" id="inpVideoToFrames" accept="video/*" style="display:none;">
          </label>
        </div>
        <div class="row-wrap">
          <span data-i18n="atlasCols">${tr('atlasCols')}</span>:
          <input type="number" id="inpAtlasCols" class="input-field" value="4" min="1" max="32" style="width:60px;">
          <span data-i18n="atlasRows">${tr('atlasRows')}</span>:
          <input type="number" id="inpAtlasRows" class="input-field" value="1" min="1" max="32" style="width:60px;">
          <label class="btn" style="flex:1;cursor:pointer;">
            <span data-i18n="importAtlasFrames">${tr('importAtlasFrames')}</span>
            <input type="file" id="inpAtlasToFrames" accept="image/*" style="display:none;">
          </label>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-blue" id="btnExportFramesAtlas" style="flex:1;" data-i18n="exportSpriteSheet">${tr('exportSpriteSheet')}</button>
          <button type="button" class="btn btn-green" id="btnExportFramesVideo" style="flex:1;" data-i18n="exportVideoWebm">${tr('exportVideoWebm')}</button>
        </div>
      `),

      // Text Studio Modal (Live Preview, 30 Fonts, Upload Font, X/Y/Z Stretch, 4x4-456x456 + Round Glyph Editor)
      CTP.makeModal('modalText', 'textModalTitle', `
        <div class="text-preview-stage">
          <canvas id="textLivePreviewCanvas" width="320" height="96"></canvas>
        </div>
        <input type="text" class="input-field" id="inpTextContent" value="CHICKEN" data-i18n-placeholder="enterText" placeholder="${tr('enterText')}">
        <div class="row-wrap">
          <select class="select-field" id="selFontFamily" style="flex:1;">${fontOptions}</select>
          <label class="btn" style="cursor:pointer;">
            <span data-i18n="uploadFont">${tr('uploadFont')}</span>
            <input type="file" id="inpCustomFontFile" accept=".ttf,.otf,.woff,.woff2" style="display:none;">
          </label>
        </div>
        <div class="row-wrap">
          <div class="slider-group" style="flex:1;">
            <span data-i18n="scaleX">${tr('scaleX')}</span>:
            <input type="range" id="rngTextScaleX" min="25" max="300" value="100">
            <span id="valTextScaleX">100%</span>
          </div>
          <div class="slider-group" style="flex:1;">
            <span data-i18n="scaleY">${tr('scaleY')}</span>:
            <input type="range" id="rngTextScaleY" min="25" max="300" value="100">
            <span id="valTextScaleY">100%</span>
          </div>
        </div>
        <div class="row-wrap">
          <div class="slider-group" style="flex:1;">
            <span data-i18n="skewZ">${tr('skewZ')}</span>:
            <input type="range" id="rngTextSkewZ" min="-60" max="60" value="0">
            <span id="valTextSkewZ">0°</span>
          </div>
          <div class="slider-group">
            <span data-i18n="posX">${tr('posX')}</span>:
            <input type="number" id="inpTextX" class="input-field" value="2" style="width:62px;">
            <span data-i18n="posY">${tr('posY')}</span>:
            <input type="number" id="inpTextY" class="input-field" value="4" style="width:62px;">
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btnStampText" style="width:100%;" data-i18n="stampText">${tr('stampText')}</button>

        <hr style="border-color:#2c3854;">
        <div style="font-weight:800;color:#fbbf24;" data-i18n="glyphStudio">${tr('glyphStudio')}</div>
        <div class="row-wrap">
          <input type="text" class="input-field" id="inpGlyphChar" maxlength="1" value="A" style="width:46px;text-align:center;">
          <span data-i18n="glyphSize">${tr('glyphSize')}</span>:
          <input type="number" class="input-field" id="inpGlyphGridSize" min="4" max="456" value="16" style="width:74px;">
          <button type="button" class="btn" id="btnApplyGlyphGrid" data-i18n="apply">${tr('apply')}</button>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn active" id="btnGlyphModePixel" style="flex:1;" data-i18n="modePixel">${tr('modePixel')}</button>
          <button type="button" class="btn" id="btnGlyphModeRound" style="flex:1;" data-i18n="modeRound">${tr('modeRound')}</button>
        </div>
        <div class="glyph-canvas-wrap">
          <canvas id="glyphStudioCanvas" width="240" height="240"></canvas>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn" id="btnLoadGlyph" style="flex:1;" data-i18n="loadGlyph">${tr('loadGlyph')}</button>
          <button type="button" class="btn btn-green" id="btnSaveGlyph" style="flex:1;" data-i18n="saveGlyph">${tr('saveGlyph')}</button>
          <button type="button" class="btn btn-red" id="btnClearGlyph" style="flex:1;" data-i18n="clearGlyph">${tr('clearGlyph')}</button>
        </div>
      `)
    ].join('');

    host.insertAdjacentHTML('beforeend', html);
    host.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.removeEventListener('click', CTP.closeModals);
      btn.addEventListener('click', CTP.closeModals);
    });
  };

  /* ================= FRAMES STUDIO ================= */
  CTP.renderFramesGrid = function () {
    const grid = CTP.$('framesGridContainer');
    if (!grid) return;
    grid.innerHTML = '';
    CTP.state.frames.forEach((f, idx) => {
      const card = document.createElement('div');
      card.className = 'frame-card' + (idx === CTP.state.currentFrame ? ' active' : '');
      const url = CTP.compositeFrameToCanvas(idx).toDataURL('image/png');
      card.innerHTML = `<img src="${url}" alt="#${idx + 1}"><span style="position:absolute;bottom:2px;right:4px;font-size:10px;font-weight:800;color:#fbbf24;background:rgba(0,0,0,0.7);padding:1px 4px;border-radius:4px;">#${idx + 1}</span>`;
      card.addEventListener('click', () => {
        CTP.state.currentFrame = idx;
        CTP.renderFramesGrid();
        CTP.render();
      });
      grid.appendChild(card);
    });
  };

  CTP.toggleFramesPlay = function () {
    const s = CTP.state;
    if (s.isPlaying) {
      s.isPlaying = false;
      clearInterval(s.playTimer);
      CTP.render();
      return;
    }
    if (s.frames.length < 2) return;
    s.isPlaying = true;
    s.playTimer = setInterval(() => {
      s.currentFrame = (s.currentFrame + 1) % s.frames.length;
      CTP.render();
    }, Math.max(40, Math.round(1000 / s.fps)));
  };

  CTP.initFramesMediaTools = function () {
    // Import Video -> Frames
    const vidInp = CTP.$('inpVideoToFrames');
    if (vidInp) {
      vidInp.addEventListener('change', function () {
        const file = this.files && this.files[0];
        if (!file) return;
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.src = URL.createObjectURL(file);
        video.onloadedmetadata = async () => {
          CTP.pushUndo();
          const s = CTP.state;
          const totalFrames = Math.min(24, Math.max(2, Math.floor(video.duration * 6)));
          const newFrames = [];
          const tmp = document.createElement('canvas');
          tmp.width = s.width;
          tmp.height = s.height;
          const tctx = tmp.getContext('2d');
          tctx.imageSmoothingEnabled = false;

          for (let i = 0; i < totalFrames; i++) {
            video.currentTime = (i / totalFrames) * video.duration;
            await new Promise(res => { video.onseeked = res; });
            tctx.clearRect(0, 0, s.width, s.height);
            tctx.drawImage(video, 0, 0, s.width, s.height);
            const data = tctx.getImageData(0, 0, s.width, s.height).data;
            const fr = CTP.createFrame(s.width, s.height);
            for (let p = 0; p < s.width * s.height; p++) {
              const o = p * 4;
              if (data[o + 3] > 20) fr.layers[0].pixels[p] = CTP.rgbaToUint32(data[o], data[o + 1], data[o + 2], data[o + 3]);
            }
            newFrames.push(fr);
          }
          if (newFrames.length) {
            s.frames = newFrames;
            s.currentFrame = 0;
            s.currentLayer = 0;
            CTP.renderFramesGrid();
            CTP.render();
            CTP.saveAutosave();
          }
          URL.revokeObjectURL(video.src);
        };
        this.value = '';
      });
    }

    // Import Sprite Atlas -> Frames
    const atlasInp = CTP.$('inpAtlasToFrames');
    if (atlasInp) {
      atlasInp.addEventListener('change', function () {
        const file = this.files && this.files[0];
        if (!file) return;
        const cols = Math.max(1, parseInt(CTP.$('inpAtlasCols')?.value || '4', 10));
        const rows = Math.max(1, parseInt(CTP.$('inpAtlasRows')?.value || '1', 10));
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            CTP.pushUndo();
            const s = CTP.state;
            const cellW = Math.max(1, Math.floor(img.width / cols));
            const cellH = Math.max(1, Math.floor(img.height / rows));
            const newFrames = [];
            const tmp = document.createElement('canvas');
            tmp.width = s.width;
            tmp.height = s.height;
            const tctx = tmp.getContext('2d');
            tctx.imageSmoothingEnabled = false;

            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                tctx.clearRect(0, 0, s.width, s.height);
                tctx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, s.width, s.height);
                const data = tctx.getImageData(0, 0, s.width, s.height).data;
                const fr = CTP.createFrame(s.width, s.height);
                for (let p = 0; p < s.width * s.height; p++) {
                  const o = p * 4;
                  if (data[o + 3] > 20) fr.layers[0].pixels[p] = CTP.rgbaToUint32(data[o], data[o + 1], data[o + 2], data[o + 3]);
                }
                newFrames.push(fr);
              }
            }
            if (newFrames.length) {
              s.frames = newFrames;
              s.currentFrame = 0;
              s.currentLayer = 0;
              CTP.renderFramesGrid();
              CTP.render();
              CTP.saveAutosave();
            }
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
        this.value = '';
      });
    }

    // Export Sprite Sheet (Nearest-Neighbor 4x)
    CTP.bind('btnExportFramesAtlas', 'click', () => {
      const s = CTP.state;
      const scale = 4;
      const sheet = document.createElement('canvas');
      sheet.width = s.width * scale * s.frames.length;
      sheet.height = s.height * scale;
      const ctx = sheet.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < s.frames.length; i++) {
        const fc = CTP.scaleCanvasNearest(CTP.compositeFrameToCanvas(i), scale);
        ctx.drawImage(fc, i * s.width * scale, 0);
      }
      const link = document.createElement('a');
      link.download = `chicken-pro-atlas-${s.frames.length}f.png`;
      link.href = sheet.toDataURL('image/png');
      link.click();
    });

    // Export Video (WebM)
    CTP.bind('btnExportFramesVideo', 'click', () => {
      const s = CTP.state;
      if (typeof MediaRecorder === 'undefined') {
        CTP.toast('MediaRecorder not supported');
        return;
      }
      const scale = 8;
      const recCanvas = document.createElement('canvas');
      recCanvas.width = s.width * scale;
      recCanvas.height = s.height * scale;
      const rctx = recCanvas.getContext('2d');
      rctx.imageSmoothingEnabled = false;

      const stream = recCanvas.captureStream(s.fps);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'chicken-pro-animation.webm';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

      recorder.start();
      let idx = 0;
      const totalLoops = Math.max(s.frames.length, s.fps * 2);
      const iv = setInterval(() => {
        const fc = CTP.scaleCanvasNearest(CTP.compositeFrameToCanvas(idx % s.frames.length), scale);
        rctx.fillStyle = '#0b0f19';
        rctx.fillRect(0, 0, recCanvas.width, recCanvas.height);
        rctx.drawImage(fc, 0, 0);
        idx++;
        if (idx >= totalLoops) {
          clearInterval(iv);
          recorder.stop();
        }
      }, Math.round(1000 / s.fps));
    });
  };

  /* ================= 3D TEXT STUDIO & 4x4-456x456 GLYPH EDITOR ================= */
  CTP.renderTextToOffscreen = function () {
    const txt = (CTP.$('inpTextContent')?.value || 'CHICKEN');
    const fontIdx = parseInt(CTP.$('selFontFamily')?.value || '0', 10);
    const fontCss = (REAL_FONTS[fontIdx] || REAL_FONTS[0]).css;
    const sx = (parseInt(CTP.$('rngTextScaleX')?.value || '100', 10)) / 100;
    const sy = (parseInt(CTP.$('rngTextScaleY')?.value || '100', 10)) / 100;
    const skewZ = (parseInt(CTP.$('rngTextSkewZ')?.value || '0', 10)) * Math.PI / 180;

    const baseSize = 24;
    const measureC = document.createElement('canvas');
    const mctx = measureC.getContext('2d');
    mctx.font = `bold ${baseSize}px ${fontCss}`;
    const rawW = Math.max(16, Math.ceil(mctx.measureText(txt).width + 12));
    const rawH = Math.max(20, Math.ceil(baseSize * 1.4));

    const outW = Math.max(8, Math.min(890, Math.ceil(rawW * sx + Math.abs(Math.tan(skewZ)) * rawH * sy)));
    const outH = Math.max(8, Math.min(890, Math.ceil(rawH * sy)));

    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    ctx.transform(sx, 0, Math.tan(skewZ), sy, 0, 0);
    ctx.font = `bold ${baseSize}px ${fontCss}`;
    ctx.fillStyle = CTP.state.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 0, 0);
    ctx.restore();
    return out;
  };

  CTP.updateTextLivePreview = function () {
    const prev = CTP.$('textLivePreviewCanvas');
    if (!prev) return;
    const rendered = CTP.renderTextToOffscreen();
    prev.width = Math.max(160, rendered.width + 16);
    prev.height = Math.max(64, rendered.height + 16);
    const pctx = prev.getContext('2d');
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, prev.width, prev.height);
    pctx.drawImage(
      rendered,
      Math.floor((prev.width - rendered.width) / 2),
      Math.floor((prev.height - rendered.height) / 2)
    );
  };

  CTP.renderGlyphEditorCanvas = function () {
    const gc = CTP.$('glyphStudioCanvas');
    if (!gc) return;
    const ctx = gc.getContext('2d');
    const N = glyphGridSize;
    const cell = gc.width / N;
    ctx.clearRect(0, 0, gc.width, gc.height);

    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const v = glyphBuffer[y * N + x];
        if (v > 0) {
          ctx.fillStyle = `rgba(245, 158, 11, ${(v / 255).toFixed(2)})`;
          ctx.fillRect(x * cell, y * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
    if (N <= 48) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, gc.height);
        ctx.moveTo(0, i * cell); ctx.lineTo(gc.width, i * cell);
      }
      ctx.stroke();
    }
  };

  CTP.initTextAndGlyphStudio = function () {
    try { customGlyphs = JSON.parse(localStorage.getItem(GLYPHS_KEY) || '{}'); } catch (e) { customGlyphs = {}; }

    // Upload Custom Font (.ttf, .otf, .woff, .woff2)
    const fontInp = CTP.$('inpCustomFontFile');
    if (fontInp) {
      fontInp.addEventListener('change', async function () {
        const file = this.files && this.files[0];
        if (!file) return;
        try {
          const buf = await file.arrayBuffer();
          const ff = new FontFace('CPMCustomFont', buf);
          await ff.load();
          document.fonts.add(ff);
          if (CTP.$('selFontFamily')) CTP.$('selFontFamily').value = '29';
          CTP.updateTextLivePreview();
          CTP.toast(file.name);
        } catch (err) {
          CTP.toast('Font load error');
        }
        this.value = '';
      });
    }

    ['inpTextContent', 'selFontFamily', 'rngTextScaleX', 'rngTextScaleY', 'rngTextSkewZ'].forEach(id => {
      CTP.bind(id, 'input', () => {
        if (CTP.$('valTextScaleX')) CTP.$('valTextScaleX').textContent = (CTP.$('rngTextScaleX')?.value || '100') + '%';
        if (CTP.$('valTextScaleY')) CTP.$('valTextScaleY').textContent = (CTP.$('rngTextScaleY')?.value || '100') + '%';
        if (CTP.$('valTextSkewZ')) CTP.$('valTextSkewZ').textContent = (CTP.$('rngTextSkewZ')?.value || '0') + '°';
        CTP.updateTextLivePreview();
      });
    });

    // Stamp Text onto active layer
    CTP.bind('btnStampText', 'click', () => {
      const s = CTP.state;
      const l = CTP.getActiveLayer();
      if (!l) return;
      const ox = parseInt(CTP.$('inpTextX')?.value || '2', 10);
      const oy = parseInt(CTP.$('inpTextY')?.value || '4', 10);
      const rendered = CTP.renderTextToOffscreen();
      const rctx = rendered.getContext('2d');
      const data = rctx.getImageData(0, 0, rendered.width, rendered.height).data;

      CTP.pushUndo();
      for (let y = 0; y < rendered.height; y++) {
        for (let x = 0; x < rendered.width; x++) {
          const o = (y * rendered.width + x) * 4;
          const a = data[o + 3];
          if (a > 40) {
            const px = ox + x;
            const py = oy + y;
            if (px >= 0 && py >= 0 && px < s.width && py < s.height) {
              l.pixels[py * s.width + px] = CTP.rgbaToUint32(data[o], data[o + 1], data[o + 2], a);
            }
          }
        }
      }
      CTP.render();
      CTP.saveAutosave();
      CTP.closeModals();
    });

    // Glyph Grid Size (4x4 to 456x456) & Pixel vs Smooth Round Brush
    CTP.bind('btnApplyGlyphGrid', 'click', () => {
      const sz = Math.max(4, Math.min(456, parseInt(CTP.$('inpGlyphGridSize')?.value || '16', 10)));
      glyphGridSize = sz;
      glyphBuffer = new Uint8Array(sz * sz);
      CTP.renderGlyphEditorCanvas();
    });

    CTP.bind('btnGlyphModePixel', 'click', function () {
      glyphBrushMode = 'pixel';
      this.classList.add('active');
      CTP.$('btnGlyphModeRound')?.classList.remove('active');
    });
    CTP.bind('btnGlyphModeRound', 'click', function () {
      glyphBrushMode = 'round';
      this.classList.add('active');
      CTP.$('btnGlyphModePixel')?.classList.remove('active');
    });

    const gc = CTP.$('glyphStudioCanvas');
    if (gc) {
      let gDraw = false;
      const paintGlyph = (e) => {
        const rect = gc.getBoundingClientRect();
        const fx = ((e.clientX - rect.left) / rect.width) * glyphGridSize;
        const fy = ((e.clientY - rect.top) / rect.height) * glyphGridSize;
        const gx = Math.floor(fx);
        const gy = Math.floor(fy);
        if (gx < 0 || gy < 0 || gx >= glyphGridSize || gy >= glyphGridSize) return;

        if (glyphBrushMode === 'pixel') {
          glyphBuffer[gy * glyphGridSize + gx] = 255;
        } else {
          // Smooth anti-aliased round brush
          const rad = Math.max(1.5, glyphGridSize / 14);
          const rCeil = Math.ceil(rad);
          for (let dy = -rCeil; dy <= rCeil; dy++) {
            for (let dx = -rCeil; dx <= rCeil; dx++) {
              const px = gx + dx, py = gy + dy;
              if (px < 0 || py < 0 || px >= glyphGridSize || py >= glyphGridSize) continue;
              const d = Math.hypot(dx, dy);
              if (d <= rad) {
                const alpha = Math.round((1 - (d / (rad + 0.5)) * 0.65) * 255);
                const idx = py * glyphGridSize + px;
                glyphBuffer[idx] = Math.max(glyphBuffer[idx], alpha);
              }
            }
          }
        }
        CTP.renderGlyphEditorCanvas();
      };
      gc.addEventListener('pointerdown', (e) => { gDraw = true; gc.setPointerCapture(e.pointerId); paintGlyph(e); });
      gc.addEventListener('pointermove', (e) => { if (gDraw) paintGlyph(e); });
      gc.addEventListener('pointerup', () => { gDraw = false; });
    }

    CTP.bind('btnClearGlyph', 'click', () => {
      glyphBuffer.fill(0);
      CTP.renderGlyphEditorCanvas();
    });

    CTP.bind('btnSaveGlyph', 'click', () => {
      const ch = (CTP.$('inpGlyphChar')?.value || 'A').toUpperCase();
      customGlyphs[ch] = { size: glyphGridSize, data: Array.from(glyphBuffer) };
      try { localStorage.setItem(GLYPHS_KEY, JSON.stringify(customGlyphs)); } catch (e) {}
      CTP.toast('Saved glyph: ' + ch);
    });

    CTP.bind('btnLoadGlyph', 'click', () => {
      const ch = (CTP.$('inpGlyphChar')?.value || 'A').toUpperCase();
      const saved = customGlyphs[ch];
      if (!saved) { glyphBuffer.fill(0); CTP.renderGlyphEditorCanvas(); return; }
      glyphGridSize = saved.size;
      if (CTP.$('inpGlyphGridSize')) CTP.$('inpGlyphGridSize').value = glyphGridSize;
      glyphBuffer = new Uint8Array(saved.data);
      CTP.renderGlyphEditorCanvas();
    });
  };

  CTP.initTextAndFrames = function () {
    CTP.buildTextAndFramesModals();
    CTP.initFramesMediaTools();
    CTP.initTextAndGlyphStudio();

    CTP.bind('btnFramesModal', 'click', () => {
      CTP.renderFramesGrid();
      CTP.openModal('modalFrames');
    });
    CTP.bind('btnNewFrame', 'click', () => {
      CTP.pushUndo();
      CTP.state.frames.push(CTP.createFrame(CTP.state.width, CTP.state.height));
      CTP.state.currentFrame = CTP.state.frames.length - 1;
      CTP.renderFramesGrid();
      CTP.render();
      CTP.saveAutosave();
    });
    CTP.bind('btnDupFrame', 'click', () => {
      const s = CTP.state;
      const cur = s.frames[s.currentFrame];
      if (!cur) return;
      CTP.pushUndo();
      const copy = {
        layers: cur.layers.map(l => ({ visible: l.visible, opacity: l.opacity, pixels: new Uint32Array(l.pixels) }))
      };
      s.frames.splice(s.currentFrame + 1, 0, copy);
      s.currentFrame++;
      CTP.renderFramesGrid();
      CTP.render();
      CTP.saveAutosave();
    });
    CTP.bind('btnDelFrame', 'click', () => {
      const s = CTP.state;
      if (s.frames.length <= 1) return;
      CTP.pushUndo();
      s.frames.splice(s.currentFrame, 1);
      s.currentFrame = Math.max(0, s.currentFrame - 1);
      CTP.renderFramesGrid();
      CTP.render();
      CTP.saveAutosave();
    });
    CTP.bind('btnPlayFrames', 'click', CTP.toggleFramesPlay);
    CTP.bind('fpsRange', 'input', function () {
      CTP.state.fps = parseInt(this.value, 10) || 6;
      if (CTP.$('fpsVal')) CTP.$('fpsVal').textContent = CTP.state.fps + ' FPS';
    });

    CTP.bind('btnTextModal', 'click', () => {
      CTP.updateTextLivePreview();
      CTP.renderGlyphEditorCanvas();
      CTP.openModal('modalText');
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', CTP.initTextAndFrames);
  } else {
    CTP.initTextAndFrames();
  }
})(window.CTP);
