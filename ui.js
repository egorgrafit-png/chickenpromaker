/* Chicken TEXTURE Pro - Frames, Dual Color Wheels, 3D Cube & Rewards UI (ui.js) */
(function () {
  'use strict';

  const CTP = window.CTP;
  if (!CTP) return;

  const BASE_PALETTE = [
    '#000000', '#111827', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#f3f4f6', '#ffffff',
    '#7f1d1d', '#b91c1c', '#dc2626', '#ef4444', '#f87171', '#fca5a5', '#7c2d12', '#c2410c',
    '#ea580c', '#f97316', '#fb923c', '#78350f', '#b45309', '#d97706', '#f59e0b', '#fbbf24',
    '#fde047', '#365314', '#4d7c0f', '#65a30d', '#84cc16', '#14532d', '#15803d', '#16a34a',
    '#22c55e', '#4ade80', '#064e3b', '#0f766e', '#0d9488', '#14b8a6', '#2dd4bf', '#164e63',
    '#0e7490', '#06b6d4', '#22d3ee', '#1e3a8a', '#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa',
    '#312e81', '#4338ca', '#6366f1', '#818cf8', '#4c1d95', '#6d28d9', '#7c3aed', '#a855f7',
    '#701a75', '#a21caf', '#c026d3', '#e879f9', '#831843', '#be185d', '#db2777', '#f472b6'
  ];

  /* Frame-by-Frame Animation Timeline */
  CTP.cloneLayersArray = function (srcLayers) {
    return srcLayers.map(l => {
      const c = document.createElement('canvas');
      c.width = CTP.w;
      c.height = CTP.h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(l.canvas, 0, 0);
      return {
        id: 'layer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        priority: l.priority,
        visible: l.visible,
        opacity: l.opacity,
        canvas: c,
        ctx: ctx
      };
    });
  };

  CTP.refreshFrameThumb = function (frame) {
    if (!frame) return;
    if (!frame.thumb) {
      frame.thumb = document.createElement('canvas');
    }
    frame.thumb.width = CTP.w;
    frame.thumb.height = CTP.h;
    const tctx = frame.thumb.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    CTP.composeLayersTo(tctx, frame.layers);
  };

  CTP.syncCurrentFrameFromLayers = function () {
    if (!CTP.frames.length) return;
    const f = CTP.frames[CTP.currentFrameIdx];
    if (!f) return;
    f.layers = CTP.cloneLayersArray(CTP.layers);
    CTP.refreshFrameThumb(f);
    CTP.renderFramesUI();
  };

  CTP.resetFramesToCurrent = function () {
    const thumb = document.createElement('canvas');
    thumb.width = CTP.w;
    thumb.height = CTP.h;
    CTP.frames = [{
      layers: CTP.cloneLayersArray(CTP.layers),
      thumb: thumb
    }];
    CTP.currentFrameIdx = 0;
    CTP.refreshFrameThumb(CTP.frames[0]);
    CTP.renderFramesUI();
  };

  CTP.selectFrame = function (idx) {
    if (idx < 0 || idx >= CTP.frames.length) return;
    CTP.syncCurrentFrameFromLayers();
    CTP.currentFrameIdx = idx;
    CTP.layers = CTP.cloneLayersArray(CTP.frames[idx].layers);
    CTP.activeLayerIdx = Math.min(CTP.layers.length - 1, CTP.activeLayerIdx);
    CTP.renderLayersUI();
    CTP.renderFramesUI();
    CTP.render();
  };

  CTP.addFrame = function (duplicateCurrent) {
    if (CTP.frames.length >= 32) {
      CTP.toast('Maximum 32 frames');
      return;
    }
    CTP.syncCurrentFrameFromLayers();
    let newLayers;
    if (duplicateCurrent && CTP.frames[CTP.currentFrameIdx]) {
      newLayers = CTP.cloneLayersArray(CTP.frames[CTP.currentFrameIdx].layers);
    } else {
      newLayers = [CTP.createLayer(1)];
    }
    const frameObj = { layers: newLayers, thumb: document.createElement('canvas') };
    CTP.refreshFrameThumb(frameObj);
    CTP.frames.splice(CTP.currentFrameIdx + 1, 0, frameObj);
    CTP.selectFrame(CTP.currentFrameIdx + 1);
  };

  CTP.deleteFrame = function () {
    if (CTP.frames.length <= 1) {
      CTP.toast('At least 1 frame is required');
      return;
    }
    CTP.frames.splice(CTP.currentFrameIdx, 1);
    CTP.currentFrameIdx = Math.max(0, Math.min(CTP.frames.length - 1, CTP.currentFrameIdx));
    CTP.layers = CTP.cloneLayersArray(CTP.frames[CTP.currentFrameIdx].layers);
    CTP.activeLayerIdx = 0;
    CTP.renderLayersUI();
    CTP.renderFramesUI();
    CTP.render();
  };

  CTP.togglePlay = function () {
    CTP.isPlaying = !CTP.isPlaying;
    const btn = document.getElementById('btnPlayAnim');
    if (btn) btn.textContent = CTP.isPlaying ? 'Stop' : 'Play';

    clearInterval(CTP.playTimer);
    if (CTP.isPlaying) {
      CTP.syncCurrentFrameFromLayers();
      const delay = Math.max(33, Math.round(1000 / Math.max(1, Math.min(30, CTP.fps || 8))));
      CTP.playTimer = setInterval(() => {
        let next = CTP.currentFrameIdx + 1;
        if (next >= CTP.frames.length) {
          if (CTP.loop) {
            next = 0;
          } else {
            CTP.togglePlay();
            return;
          }
        }
        CTP.currentFrameIdx = next;
        CTP.layers = CTP.cloneLayersArray(CTP.frames[next].layers);
        CTP.renderFramesUI();
        CTP.render();
      }, delay);
    }
  };

  CTP.renderFramesUI = function () {
    const strip = document.getElementById('framesStrip');
    if (!strip) return;
    strip.querySelectorAll('.frame-item').forEach(el => el.remove());

    CTP.frames.forEach((f, idx) => {
      const item = document.createElement('div');
      item.className = 'frame-item' + (idx === CTP.currentFrameIdx ? ' active' : '');
      item.addEventListener('click', () => CTP.selectFrame(idx));

      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 40;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      if (f.thumb) ctx.drawImage(f.thumb, 0, 0, 40, 40);

      const badge = document.createElement('span');
      badge.className = 'frame-num';
      badge.textContent = String(idx + 1);

      item.appendChild(c);
      item.appendChild(badge);
      strip.appendChild(item);
    });
  };

  /* Dual Color Wheels & Palette */
  CTP.hsvToRgb = function (h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255)
    };
  };

  CTP.rgbToHsv = function (r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  };

  CTP.drawColorWheels = function () {
    const wheel1 = document.getElementById('wheelHueSat');
    const wheel2 = document.getElementById('wheelValTone');
    const hsv = CTP.rgbToHsv(CTP.color.r, CTP.color.g, CTP.color.b);

    if (wheel1) {
      const ctx = wheel1.getContext('2d');
      const w = wheel1.width;
      const h = wheel1.height;
      const cx = w / 2;
      const cy = h / 2;
      const rad = Math.min(cx, cy) - 2;
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const idx = (y * w + x) * 4;
          if (dist <= rad) {
            let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
            if (ang < 0) ang += 360;
            const sat = dist / rad;
            const rgb = CTP.hsvToRgb(ang, sat, 1);
            img.data[idx] = rgb.r;
            img.data[idx + 1] = rgb.g;
            img.data[idx + 2] = rgb.b;
            img.data[idx + 3] = 255;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    if (wheel2) {
      const ctx = wheel2.getContext('2d');
      const w = wheel2.width;
      const h = wheel2.height;
      const cx = w / 2;
      const cy = h / 2;
      const rad = Math.min(cx, cy) - 2;
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const idx = (y * w + x) * 4;
          if (dist <= rad) {
            let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
            if (ang < 0) ang += 360;
            const val = 1 - (dist / rad) * 0.88;
            const rgb = CTP.hsvToRgb(ang, hsv.s || 0.85, val);
            img.data[idx] = rgb.r;
            img.data[idx + 1] = rgb.g;
            img.data[idx + 2] = rgb.b;
            img.data[idx + 3] = 255;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
    }
  };

  CTP.initColorWheels = function () {
    const wheel1 = document.getElementById('wheelHueSat');
    const wheel2 = document.getElementById('wheelValTone');

    const pickFromWheel = (canvas, e, mode) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const rad = Math.min(cx, cy) - 2;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.min(rad, Math.sqrt(dx * dx + dy * dy));
      let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (ang < 0) ang += 360;
      const curHsv = CTP.rgbToHsv(CTP.color.r, CTP.color.g, CTP.color.b);

      if (mode === 'hs') {
        const rgb = CTP.hsvToRgb(ang, dist / rad, curHsv.v || 1);
        CTP.setColor(rgb.r, rgb.g, rgb.b, 255);
        CTP.drawColorWheels();
      } else {
        const val = 1 - (dist / rad) * 0.88;
        const rgb = CTP.hsvToRgb(ang, curHsv.s || 0.85, val);
        CTP.setColor(rgb.r, rgb.g, rgb.b, 255);
      }
    };

    [
      { el: wheel1, mode: 'hs' },
      { el: wheel2, mode: 'vt' }
    ].forEach(({ el, mode }) => {
      if (!el) return;
      let dragging = false;
      el.addEventListener('pointerdown', (e) => {
        dragging = true;
        pickFromWheel(el, e, mode);
      });
      el.addEventListener('pointermove', (e) => {
        if (dragging) pickFromWheel(el, e, mode);
      });
      window.addEventListener('pointerup', () => {
        if (dragging) {
          dragging = false;
          CTP.pushRecentColor();
        }
      });
    });

    CTP.drawColorWheels();
    CTP.renderPaletteUI();
  };

  CTP.renderPaletteUI = function () {
    const baseBox = document.getElementById('paletteSwatches');
    const recBox = document.getElementById('recentSwatches');
    const curHex = CTP.rgbaToHex(CTP.color.r, CTP.color.g, CTP.color.b).toLowerCase();

    if (baseBox) {
      baseBox.innerHTML = '';
      BASE_PALETTE.forEach(hex => {
        const sw = document.createElement('div');
        sw.className = 'swatch' + (hex.toLowerCase() === curHex ? ' active' : '');
        sw.style.background = hex;
        sw.addEventListener('click', () => {
          const c = CTP.hexToRgba(hex);
          CTP.setColor(c.r, c.g, c.b, 255);
          CTP.pushRecentColor();
          CTP.drawColorWheels();
        });
        baseBox.appendChild(sw);
      });
    }

    if (recBox) {
      recBox.innerHTML = '';
      CTP.recentColors.forEach(hex => {
        const sw = document.createElement('div');
        sw.className = 'swatch' + (hex.toLowerCase() === curHex ? ' active' : '');
        sw.style.background = hex;
        sw.addEventListener('click', () => {
          const c = CTP.hexToRgba(hex);
          CTP.setColor(c.r, c.g, c.b, 255);
          CTP.drawColorWheels();
          CTP.renderPaletteUI();
        });
        recBox.appendChild(sw);
      });
    }
  };

  /* Interactive 3D Block Preview */
  CTP.cubeRotX = -0.45;
  CTP.cubeRotY = 0.65;
  CTP.cubeFaces = {
    front: null,
    back: null,
    left: null,
    right: null,
    top: null,
    bottom: null
  };

  CTP.assignCurrentToCubeFace = function (faceKey) {
    if (!CTP.compCanvas) CTP.render();
    const c = document.createElement('canvas');
    c.width = CTP.w;
    c.height = CTP.h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(CTP.compCanvas, 0, 0);
    CTP.cubeFaces[faceKey] = c;
    CTP.render3DCube();
    CTP.toast('Texture applied to face: ' + faceKey.toUpperCase());
  };

  CTP.assignCurrentToAllCubeFaces = function () {
    ['front', 'back', 'left', 'right', 'top', 'bottom'].forEach(k => {
      CTP.assignCurrentToCubeFace(k);
    });
    CTP.toast('Texture applied to all 6 faces');
  };

  CTP.rotateCubeBy = function (dy, dx) {
    CTP.cubeRotY += dy;
    CTP.cubeRotX += dx;
    CTP.render3DCube();
  };

  CTP.render3DCube = function () {
    const canvas = document.getElementById('cubeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const size = 66;

    const verts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
    ];

    const cosY = Math.cos(CTP.cubeRotY);
    const sinY = Math.sin(CTP.cubeRotY);
    const cosX = Math.cos(CTP.cubeRotX);
    const sinX = Math.sin(CTP.cubeRotX);

    const proj = verts.map(([x, y, z]) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const scale = 320 / (320 + z2 * 70);
      return {
        sx: cx + x1 * size * scale,
        sy: cy + y2 * size * scale,
        z: z2
      };
    });

    const faces = [
      { key: 'front',  idx: [4, 5, 6, 7], shade: 1.00 },
      { key: 'back',   idx: [1, 0, 3, 2], shade: 0.72 },
      { key: 'left',   idx: [0, 4, 7, 3], shade: 0.85 },
      { key: 'right',  idx: [5, 1, 2, 6], shade: 0.88 },
      { key: 'top',    idx: [0, 1, 5, 4], shade: 1.05 },
      { key: 'bottom', idx: [7, 6, 2, 3], shade: 0.65 }
    ];

    const visibleFaces = faces
      .map(f => {
        const p0 = proj[f.idx[0]];
        const p1 = proj[f.idx[1]];
        const p2 = proj[f.idx[2]];
        const cross = (p1.sx - p0.sx) * (p2.sy - p0.sy) - (p1.sy - p0.sy) * (p2.sx - p0.sx);
        const avgZ = f.idx.reduce((acc, i) => acc + proj[i].z, 0) / 4;
        return { ...f, cross, avgZ };
      })
      .filter(f => f.cross > 0)
      .sort((a, b) => b.avgZ - a.avgZ);

    visibleFaces.forEach(f => {
      const pts = f.idx.map(i => proj[i]);
      const tex = CTP.cubeFaces[f.key] || CTP.compCanvas;

      if (tex) {
        const sub = 8;
        const tw = tex.width / sub;
        const th = tex.height / sub;
        ctx.imageSmoothingEnabled = false;

        for (let gy = 0; gy < sub; gy++) {
          for (let gx = 0; gx < sub; gx++) {
            const u0 = gx / sub;
            const v0 = gy / sub;
            const u1 = (gx + 1) / sub;
            const v1 = (gy + 1) / sub;

            const lerp = (a, b, t) => ({ sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t });
            const top0 = lerp(pts[0], pts[1], u0);
            const top1 = lerp(pts[0], pts[1], u1);
            const bot0 = lerp(pts[3], pts[2], u0);
            const bot1 = lerp(pts[3], pts[2], u1);

            const q00 = lerp(top0, bot0, v0);
            const q10 = lerp(top1, bot1, v0);
            const q11 = lerp(top1, bot1, v1);
            const q01 = lerp(top0, bot0, v1);

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(q00.sx, q00.sy);
            ctx.lineTo(q10.sx, q10.sy);
            ctx.lineTo(q11.sx, q11.sy);
            ctx.lineTo(q01.sx, q01.sy);
            ctx.closePath();
            ctx.clip();

            const dx1 = q10.sx - q00.sx;
            const dy1 = q10.sy - q00.sy;
            const dx2 = q01.sx - q00.sx;
            const dy2 = q01.sy - q00.sy;
            ctx.setTransform(dx1 / tw, dy1 / tw, dx2 / th, dy2 / th, q00.sx, q00.sy);
            ctx.drawImage(tex, gx * tw, gy * th, tw, th, 0, 0, tw, th);
            ctx.restore();
          }
        }
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pts[0].sx, pts[0].sy);
      pts.slice(1).forEach(p => ctx.lineTo(p.sx, p.sy));
      ctx.closePath();
      ctx.stroke();
    });
  };

  CTP.init3DCube = function () {
    const canvas = document.getElementById('cubeCanvas');
    if (!canvas) return;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      CTP.cubeRotY += dx * 0.015;
      CTP.cubeRotX += dy * 0.015;
      CTP.render3DCube();
    });
    window.addEventListener('pointerup', () => {
      dragging = false;
    });
  };

  /* Daily Bonus & Ad Rewards */
  CTP.claimDailyBonus = function () {
    const today = new Date().toISOString().slice(0, 10);
    if (CTP.lastDailyClaim === today) {
      CTP.toast('Daily bonus already claimed today');
      return;
    }
    CTP.lastDailyClaim = today;
    CTP.addSeeds(50);
    CTP.toast('Daily bonus: +50 Seeds!');
  };

  CTP.claimGeneratorReward = function (type) {
    if (type === 'ad_seeds') {
      CTP.addSeeds(60);
      CTP.toast('Awarded +60 Seeds!');
    } else if (type === 'ad_skip') {
      CTP.adSkips = (CTP.adSkips || 0) + 1;
      CTP.saveEconomy();
      CTP.updateHud();
      CTP.toast('Awarded +1 Ad-Skip ticket!');
    } else if (type === 'golden_tool') {
      CTP.goldenToolUntil = Date.now() + 2 * 60 * 60 * 1000;
      CTP.saveEconomy();
      CTP.toast('Golden Tool activated for 2 hours!');
    }
  };
})();
