/* Chicken TEXTURE Pro - Bootstrap, Event Binding & Starter Pixel Art (app.js) */
(function () {
  'use strict';

  const CTP = window.CTP;
  if (!CTP) return;

  function drawStarterChickenArt() {
    const layer = CTP.getActiveLayer();
    if (!layer) return;
    const ctx = layer.ctx;
    ctx.clearRect(0, 0, CTP.w, CTP.h);

    const put = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    put(13, 5, 6, 2, '#dc2626');
    put(12, 7, 8, 2, '#ef4444');
    put(10, 9, 12, 13, '#ffffff');
    put(9, 11, 14, 9, '#ffffff');
    put(10, 20, 12, 2, '#d1d5db');
    put(9, 18, 2, 3, '#e5e7eb');
    put(21, 18, 2, 3, '#e5e7eb');
    put(12, 12, 2, 2, '#111827');
    put(18, 12, 2, 2, '#111827');
    put(14, 14, 4, 2, '#fbbf24');
    put(15, 16, 2, 1, '#d97706');
    put(15, 17, 2, 2, '#dc2626');
    put(12, 22, 2, 3, '#f59e0b');
    put(18, 22, 2, 3, '#f59e0b');
    put(11, 25, 4, 1, '#d97706');
    put(17, 25, 4, 1, '#d97706');
  }

  function bindClick(id, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', handler);
  }

  function initBindings() {
    bindClick('btnOpenGeneratorHud', () => CTP.openModal('modalGenerator'));
    bindClick('btnOpenGenerator', () => CTP.openModal('modalGenerator'));
    bindClick('btnUndo', () => CTP.undo());

    bindClick('btnOpenProjects', () => {
      CTP.renderProjectsList();
      CTP.openModal('modalProjects');
    });

    bindClick('btnOpenCanvasSize', () => {
      const cw = document.getElementById('customWInput');
      const ch = document.getElementById('customHInput');
      if (cw) cw.value = CTP.w;
      if (ch) ch.value = CTP.h;
      CTP.openModal('modalCanvasSize');
    });

    bindClick('btnOpenLayers', () => {
      CTP.renderLayersUI();
      CTP.openModal('modalLayers');
    });

    bindClick('btnOpen3D', () => {
      CTP.openModal('modal3D');
      CTP.render3DCube();
    });

    bindClick('btnToggleGrid', (e) => {
      CTP.grid = !CTP.grid;
      e.currentTarget.classList.toggle('active', CTP.grid);
      CTP.render();
    });

    bindClick('btnToggleTile', (e) => {
      CTP.tile = !CTP.tile;
      e.currentTarget.classList.toggle('active', CTP.tile);
      CTP.render();
    });

    bindClick('btnToggleSymX', (e) => {
      CTP.symX = !CTP.symX;
      e.currentTarget.classList.toggle('active', CTP.symX);
      CTP.render();
    });

    bindClick('btnFitView', () => CTP.fitCanvasToWorkspace());
    bindClick('btnCopySel', () => CTP.copySelection());
    bindClick('btnPasteSel', () => CTP.pasteClipboard());
    bindClick('btnRotate90', () => CTP.rotateActive90());
    bindClick('btnClearSel', () => CTP.clearSelection());
    bindClick('btnDeselect', () => CTP.deselect());

    bindClick('btnOpenExport', () => {
      CTP.updateExportPreview();
      if (typeof CTP.mountAdsterraNative === 'function') {
        CTP.mountAdsterraNative('exportNativeAd');
      }
      CTP.openModal('modalExport');
    });

    bindClick('btnAddFrame', () => CTP.addFrame(false));
    bindClick('btnDupFrame', () => CTP.addFrame(true));
    bindClick('btnDelFrame', () => CTP.deleteFrame());
    bindClick('btnPlayAnim', () => CTP.togglePlay());

    const fpsInput = document.getElementById('fpsInput');
    if (fpsInput) {
      fpsInput.addEventListener('change', (e) => {
        CTP.fps = Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 8));
        if (CTP.isPlaying) {
          CTP.togglePlay();
          CTP.togglePlay();
        }
      });
    }

    bindClick('btnToggleLoop', (e) => {
      CTP.loop = !CTP.loop;
      e.currentTarget.classList.toggle('active', CTP.loop);
    });

    bindClick('btnOpenPalette', () => {
      CTP.drawColorWheels();
      CTP.renderPaletteUI();
      CTP.openModal('modalPalette');
    });

    bindClick('btnBrushShape', (e) => {
      CTP.brushShape = CTP.brushShape === 'square' ? 'circle' : 'square';
      e.currentTarget.textContent = CTP.brushShape === 'square' ? 'Form: Square' : 'Form: Circle';
    });

    const sizeRange = document.getElementById('brushSizeRange');
    const sizeVal = document.getElementById('brushSizeVal');
    if (sizeRange) {
      sizeRange.addEventListener('input', (e) => {
        CTP.brushSize = Math.max(1, Math.min(16, parseInt(e.target.value, 10) || 1));
        if (sizeVal) sizeVal.textContent = String(CTP.brushSize);
      });
    }

    const airRange = document.getElementById('airFlowRange');
    const airVal = document.getElementById('airFlowVal');
    if (airRange) {
      airRange.addEventListener('input', (e) => {
        CTP.airbrushFlow = Math.max(10, Math.min(100, parseInt(e.target.value, 10) || 50));
        if (airVal) airVal.textContent = String(CTP.airbrushFlow);
      });
    }

    const hexInput = document.getElementById('hexColorInput');
    if (hexInput) {
      hexInput.addEventListener('change', (e) => {
        const c = CTP.hexToRgba(e.target.value);
        CTP.setColor(c.r, c.g, c.b, 255);
        CTP.pushRecentColor();
      });
    }

    const nativePicker = document.getElementById('nativeColorPicker');
    if (nativePicker) {
      nativePicker.addEventListener('input', (e) => {
        const c = CTP.hexToRgba(e.target.value);
        CTP.setColor(c.r, c.g, c.b, 255);
      });
      nativePicker.addEventListener('change', () => CTP.pushRecentColor());
    }

    document.querySelectorAll('#toolsDock [data-tool]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#toolsDock [data-tool]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        CTP.tool = btn.getAttribute('data-tool') || 'pencil';
      });
    });

    bindClick('btnAddLayer', () => CTP.addLayer());
    bindClick('btnMergeDown', () => CTP.mergeLayerDown());

    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sz = parseInt(btn.getAttribute('data-preset'), 10) || 32;
        const preserve = document.getElementById('preserveArtCheck');
        if (CTP.applyCanvasChoice(sz, sz, preserve ? preserve.checked : true)) {
          CTP.closeAllModals();
        }
      });
    });

    bindClick('btnApplyCustomSize', () => {
      const cw = parseInt((document.getElementById('customWInput') || {}).value, 10) || 32;
      const ch = parseInt((document.getElementById('customHInput') || {}).value, 10) || 32;
      const preserve = document.getElementById('preserveArtCheck');
      if (CTP.applyCanvasChoice(cw, ch, preserve ? preserve.checked : true)) {
        CTP.closeAllModals();
      }
    });

    bindClick('cubeRotLeft', () => CTP.rotateCubeBy(-0.35, 0));
    bindClick('cubeRotRight', () => CTP.rotateCubeBy(0.35, 0));
    bindClick('cubeRotUp', () => CTP.rotateCubeBy(0, -0.30));
    bindClick('cubeRotDown', () => CTP.rotateCubeBy(0, 0.30));

    document.querySelectorAll('[data-cube-face]').forEach(btn => {
      btn.addEventListener('click', () => {
        CTP.assignCurrentToCubeFace(btn.getAttribute('data-cube-face'));
      });
    });
    bindClick('btnCubeAllFaces', () => CTP.assignCurrentToAllCubeFaces());

    bindClick('btnDailyBonus', () => CTP.claimDailyBonus());
    bindClick('btnAdSeeds', () => {
      CTP.runAdGatedAction('Reward: +60 Seeds', () => CTP.claimGeneratorReward('ad_seeds'), false);
    });
    bindClick('btnAdSkipTicket', () => {
      CTP.runAdGatedAction('Reward: +1 Ad-Skip Ticket', () => CTP.claimGeneratorReward('ad_skip'), false);
    });
    bindClick('btnAdGoldenTool', () => {
      CTP.runAdGatedAction('Golden Tool (2 Hours)', () => CTP.claimGeneratorReward('golden_tool'), false);
    });

    const exportScale = document.getElementById('exportScale');
    const exportMode = document.getElementById('exportMode');
    if (exportScale) exportScale.addEventListener('change', () => CTP.updateExportPreview());
    if (exportMode) exportMode.addEventListener('change', () => CTP.updateExportPreview());

    bindClick('btnDownloadPng', () => {
      CTP.runAdGatedAction('Export PNG', () => CTP.downloadExportPng(), true);
    });

    bindClick('btnExtendHdAd', () => {
      CTP.runAdGatedAction('Extend HD Canvas (+4 Min)', () => CTP.extendHdSession(4), true);
    });
    bindClick('btnExtendHdSeeds', () => {
      if (CTP.spendSeeds(30)) {
        CTP.extendHdSession(4);
      } else {
        CTP.toast('Not enough Seeds (30 required)');
      }
    });
    bindClick('btnConvert32', () => CTP.convertToFreeCanvas32());

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => CTP.closeAllModals());
    });
    document.querySelectorAll('.modal-backdrop').forEach(bg => {
      if (bg.id === 'modalTimeLock' || bg.id === 'modalRewardAd') return;
      bg.addEventListener('click', (e) => {
        if (e.target === bg) CTP.closeAllModals();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        CTP.undo();
      } else if (ctrl && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        CTP.copySelection();
      } else if (ctrl && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        CTP.pasteClipboard();
      } else if (e.key === 'Escape') {
        CTP.deselect();
      }
    });
  }

  function bootApp() {
    CTP.initCore();
    drawStarterChickenArt();
    CTP.resetFramesToCurrent();
    CTP.renderLayersUI();
    CTP.render();

    if (typeof CTP.initToolsInput === 'function') CTP.initToolsInput();
    if (typeof CTP.initColorWheels === 'function') CTP.initColorWheels();
    if (typeof CTP.init3DCube === 'function') CTP.init3DCube();
    if (typeof CTP.initAds === 'function') CTP.initAds();

    initBindings();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp);
  } else {
    bootApp();
  }
})();
