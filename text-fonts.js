/* Chicken Pro Maker — Pixel Text & 30-Font Glyph Studio (text-fonts.js) */
(function () {
  'use strict';

  function initTextStudio() {
    const CTP = window.CTP;
    if (!CTP) return;

    const FONT_NAMES = [
      '01 Classic 8x8', '02 Bold Block', '03 Slim Arcade', '04 Italic Slant', '05 Shadow Drop',
      '06 Outline Box', '07 Double Line', '08 Tiny 5x5', '09 Wide Cyber', '10 Tall Gothic',
      '11 Rounded Soft', '12 Glitch Cut', '13 Retro RPG', '14 Heavy Metal', '15 Stencil Cut',
      '16 Dots Matrix', '17 Wave Top', '18 Striped H', '19 Striped V', '20 Checker Fill',
      '21 Runic Sharp', '22 Bubble Pop', '23 Terminal Mono', '24 Serif Pixel', '25 Bold Italic',
      '26 Mini Caps', '27 Neon Hollow', '28 Brick Wall', '29 Chicken Coop', '30 Custom User'
    ];

    const BASE_GLYPHS = {
      'A': ['00111100','01100110','11000011','11111111','11000011','11000011','11000011','00000000'],
      'B': ['11111100','11000110','11000110','11111100','11000110','11000110','11111100','00000000'],
      'C': ['00111110','01100011','11000000','11000000','11000000','01100011','00111110','00000000'],
      'D': ['11111000','11001100','11000110','11000110','11000110','11001100','11111000','00000000'],
      'E': ['11111110','11000000','11000000','11111100','11000000','11000000','11111110','00000000'],
      'F': ['11111110','11000000','11000000','11111100','11000000','11000000','11000000','00000000'],
      'G': ['00111110','01100011','11000000','11001111','11000011','01100011','00111110','00000000'],
      'H': ['11000011','11000011','11000011','11111111','11000011','11000011','11000011','00000000'],
      'I': ['01111110','00011000','00011000','00011000','00011000','00011000','01111110','00000000'],
      'J': ['00011111','00000110','00000110','00000110','11000110','11000110','01111100','00000000'],
      'K': ['11000110','11001100','11011000','11110000','11011000','11001100','11000110','00000000'],
      'L': ['11000000','11000000','11000000','11000000','11000000','11000000','11111110','00000000'],
      'M': ['11000011','11100111','11111111','11011011','11000011','11000011','11000011','00000000'],
      'N': ['11000011','11100011','11110011','11011011','11001111','11000111','11000011','00000000'],
      'O': ['00111100','01100110','11000011','11000011','11000011','01100110','00111100','00000000'],
      'P': ['11111100','11000110','11000110','11111100','11000000','11000000','11000000','00000000'],
      'Q': ['00111100','01100110','11000011','11000011','11011011','01101110','00110111','00000000'],
      'R': ['11111100','11000110','11000110','11111100','11011000','11001100','11000110','00000000'],
      'S': ['01111100','11000110','11000000','01111100','00000110','11000110','01111100','00000000'],
      'T': ['11111111','00011000','00011000','00011000','00011000','00011000','00011000','00000000'],
      'U': ['11000011','11000011','11000011','11000011','11000011','11000011','01111110','00000000'],
      'V': ['11000011','11000011','11000011','11000011','01100110','00111100','00011000','00000000'],
      'W': ['11000011','11000011','11000011','11011011','11111111','11100111','11000011','00000000'],
      'X': ['11000011','01100110','00111100','00011000','00111100','01100110','11000011','00000000'],
      'Y': ['11000011','01100110','00111100','00011000','00011000','00011000','00011000','00000000'],
      'Z': ['11111111','00000110','00001100','00011000','00110000','01100000','11111111','00000000'],
      '0': ['00111100','01100110','11001111','11011011','11110011','01100110','00111100','00000000'],
      '1': ['00011000','00111000','01111000','00011000','00011000','00011000','01111110','00000000'],
      '2': ['01111100','11000110','00000110','00011100','01100000','11000000','11111110','00000000'],
      '3': ['01111100','11000110','00000110','00111100','00000110','11000110','01111100','00000000'],
      '4': ['00001110','00011110','00110110','01100110','11111111','00000110','00000110','00000000'],
      '5': ['11111110','11000000','11111100','00000110','00000110','11000110','01111100','00000000'],
      '6': ['00111100','01100000','11000000','11111100','11000110','11000110','01111100','00000000'],
      '7': ['11111110','11000110','00001100','00011000','00110000','00110000','00110000','00000000'],
      '8': ['01111100','11000110','11000110','01111100','11000110','11000110','01111100','00000000'],
      '9': ['01111100','11000110','11000110','01111110','00000110','00001100','01111000','00000000'],
      '!': ['00011000','00011000','00011000','00011000','00011000','00000000','00011000','00000000'],
      '?': ['01111100','11000110','00001100','00011000','00011000','00000000','00011000','00000000'],
      '-': ['00000000','00000000','00000000','01111110','00000000','00000000','00000000','00000000'],
      '+': ['00000000','00011000','00011000','01111110','00011000','00011000','00000000','00000000'],
      ':': ['00000000','00011000','00011000','00000000','00011000','00011000','00000000','00000000'],
      '.': ['00000000','00000000','00000000','00000000','00000000','00011000','00011000','00000000'],
      ' ': ['00000000','00000000','00000000','00000000','00000000','00000000','00000000','00000000']
    };

    const CUSTOM_GLYPHS_KEY = 'cpm_custom_glyphs_v1';
    let customGlyphs = {};
    try {
      const saved = localStorage.getItem(CUSTOM_GLYPHS_KEY);
      if (saved) customGlyphs = JSON.parse(saved) || {};
    } catch (e) {}

    let selectedFont = 0;
    let editChar = 'A';
    let textScale = 1;
    let textSpacing = 1;
    let textPosX = 2;
    let textPosY = 2;

    function getStyledMatrix(ch, fontIdx) {
      const up = ch.toUpperCase();
      const raw = (customGlyphs[up] && fontIdx === 29)
        ? customGlyphs[up]
        : (customGlyphs[up] || BASE_GLYPHS[up] || BASE_GLYPHS[' ']);

      const grid = raw.map((row) => row.split('').map((v) => (v === '1' ? 1 : 0)));

      if (fontIdx === 1) {
        // Bold Block
        for (let y = 0; y < 8; y++) {
          for (let x = 6; x >= 0; x--) if (grid[y][x]) grid[y][x + 1] = 1;
        }
      } else if (fontIdx === 2) {
        // Slim Arcade
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 7; x++) if (grid[y][x] && grid[y][x + 1]) grid[y][x + 1] = 0;
        }
      } else if (fontIdx === 3 || fontIdx === 24) {
        // Italic Slant
        for (let y = 0; y < 8; y++) {
          const shift = y < 3 ? 1 : (y > 5 ? -1 : 0);
          if (shift === 1) grid[y] = [0, ...grid[y].slice(0, 7)];
          if (shift === -1) grid[y] = [...grid[y].slice(1), 0];
        }
      } else if (fontIdx === 4) {
        // Shadow Drop
        for (let y = 6; y >= 0; y--) {
          for (let x = 6; x >= 0; x--) if (grid[y][x] && !grid[y + 1][x + 1]) grid[y + 1][x + 1] = 2;
        }
      } else if (fontIdx === 5 || fontIdx === 26) {
        // Outline Box / Neon Hollow
        const copy = grid.map((r) => [...r]);
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            if (!copy[y][x]) {
              const adj = (copy[y - 1]?.[x] || copy[y + 1]?.[x] || copy[y]?.[x - 1] || copy[y]?.[x + 1]);
              if (adj) grid[y][x] = 1;
            } else if (fontIdx === 26) {
              grid[y][x] = 0;
            }
          }
        }
      } else if (fontIdx === 11) {
        // Glitch Cut
        grid[3] = [0, ...grid[3].slice(0, 7)];
        grid[5] = [...grid[5].slice(1), 0];
      } else if (fontIdx === 15) {
        // Dots Matrix
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) if ((x + y) % 2 === 1) grid[y][x] = 0;
        }
      } else if (fontIdx === 17) {
        // Striped H
        for (let y = 1; y < 8; y += 2) grid[y] = grid[y].map(() => 0);
      } else if (fontIdx === 18) {
        // Striped V
        for (let y = 0; y < 8; y++) {
          for (let x = 1; x < 8; x += 2) grid[y][x] = 0;
        }
      } else if (fontIdx === 19) {
        // Checker Fill
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) if (grid[y][x] && (x + y) % 2 === 1) grid[y][x] = 2;
        }
      } else if (fontIdx === 27) {
        // Brick Wall
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) if (grid[y][x] && y % 2 === 0 && x % 3 === 0) grid[y][x] = 0;
        }
      }
      return grid;
    }

    function renderTextToCanvas(targetCanvas, text, fontIdx, scale, spacing, ox, oy) {
      const ctx = targetCanvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const str = String(text || 'CHICKEN');
      let cursorX = ox;
      const sc = Math.max(1, Math.min(8, scale));
      const sp = Math.max(0, Math.min(8, spacing));

      for (let i = 0; i < str.length; i++) {
        const mat = getStyledMatrix(str[i], fontIdx);
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const val = mat[y][x];
            if (!val) continue;
            if (val === 2) {
              ctx.fillStyle = `rgba(${Math.max(0, CTP.color.r - 70)},${Math.max(0, CTP.color.g - 70)},${Math.max(0, CTP.color.b - 70)},${(CTP.color.a / 255).toFixed(3)})`;
            } else {
              ctx.fillStyle = CTP.rgbaStr();
            }
            ctx.fillRect(cursorX + x * sc, oy + y * sc, sc, sc);
          }
        }
        cursorX += (8 + sp) * sc;
      }
    }

    CTP.openTextStudio = function () {
      const body = document.getElementById('textModalBody');
      if (!body) return;

      body.innerHTML = `
        <div class="text-studio-layout">
          <div class="row-gap" style="margin-bottom:8px">
            <input type="text" id="inpPixelText" value="CHICKEN PRO" maxlength="32" style="flex:1;min-width:140px" />
            <select id="selPixelFont" style="min-width:160px">
              ${FONT_NAMES.map((fn, i) => `<option value="${i}" ${i === selectedFont ? 'selected' : ''}>${fn}</option>`).join('')}
            </select>
          </div>
          <div class="row-gap" style="margin-bottom:8px">
            <label>Scale <input type="number" id="inpTextScale" min="1" max="8" value="${textScale}" style="width:52px" /></label>
            <label>Space <input type="number" id="inpTextSpace" min="0" max="8" value="${textSpacing}" style="width:52px" /></label>
            <label>X <input type="number" id="inpTextX" min="0" max="2048" value="${textPosX}" style="width:58px" /></label>
            <label>Y <input type="number" id="inpTextY" min="0" max="2048" value="${textPosY}" style="width:58px" /></label>
          </div>
          <div class="text-preview-box">
            <canvas id="textPreviewCanvas" width="320" height="48"></canvas>
          </div>
          <div class="glyph-editor-panel" style="margin-top:10px">
            <div class="row-gap" style="margin-bottom:6px">
              <span>Glyph 8x8 Builder:</span>
              <input type="text" id="inpGlyphChar" value="${editChar}" maxlength="1" style="width:42px;text-align:center;text-transform:uppercase" />
              <button class="btn btn-sm" id="btnGlyphClear">Clear</button>
              <button class="btn btn-sm" id="btnGlyphReset">Reset Default</button>
            </div>
            <div class="glyph-grid-8x8" id="glyphGrid8x8"></div>
          </div>
          <div class="row-gap" style="margin-top:12px;justify-content:flex-end">
            <button class="btn btn-primary" id="btnStampTextLayer">Apply Text to Canvas</button>
          </div>
        </div>
      `;

      const updatePreview = () => {
        const pv = document.getElementById('textPreviewCanvas');
        if (!pv) return;
        const txt = document.getElementById('inpPixelText')?.value || 'CHICKEN';
        const pctx = pv.getContext('2d');
        pctx.clearRect(0, 0, pv.width, pv.height);
        renderTextToCanvas(pv, txt, selectedFont, 3, textSpacing, 6, 10);
      };

      const renderGlyphGrid = () => {
        const wrap = document.getElementById('glyphGrid8x8');
        if (!wrap) return;
        const up = (editChar || 'A').toUpperCase();
        const rows = customGlyphs[up] || BASE_GLYPHS[up] || BASE_GLYPHS['A'];
        wrap.innerHTML = '';
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const on = rows[y][x] === '1';
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'glyph-cell' + (on ? ' active' : '');
            cell.addEventListener('click', () => {
              const cur = [...(customGlyphs[up] || BASE_GLYPHS[up] || BASE_GLYPHS['A'])];
              const line = cur[y].split('');
              line[x] = line[x] === '1' ? '0' : '1';
              cur[y] = line.join('');
              customGlyphs[up] = cur;
              try { localStorage.setItem(CUSTOM_GLYPHS_KEY, JSON.stringify(customGlyphs)); } catch (e) {}
              renderGlyphGrid();
              updatePreview();
            });
            wrap.appendChild(cell);
          }
        }
      };

      CTP.safeBind('inpPixelText', 'input', updatePreview);
      CTP.safeBind('selPixelFont', 'change', (e) => {
        selectedFont = parseInt(e.target.value, 10) || 0;
        updatePreview();
      });
      CTP.safeBind('inpTextScale', 'input', (e) => {
        textScale = Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 1));
      });
      CTP.safeBind('inpTextSpace', 'input', (e) => {
        textSpacing = Math.max(0, Math.min(8, parseInt(e.target.value, 10) || 1));
        updatePreview();
      });
      CTP.safeBind('inpTextX', 'input', (e) => { textPosX = parseInt(e.target.value, 10) || 0; });
      CTP.safeBind('inpTextY', 'input', (e) => { textPosY = parseInt(e.target.value, 10) || 0; });

      CTP.safeBind('inpGlyphChar', 'input', (e) => {
        const ch = (e.target.value || 'A').toUpperCase().slice(0, 1);
        editChar = ch;
        renderGlyphGrid();
      });

      CTP.safeBind('btnGlyphClear', 'click', () => {
        const up = (editChar || 'A').toUpperCase();
        customGlyphs[up] = Array(8).fill('00000000');
        try { localStorage.setItem(CUSTOM_GLYPHS_KEY, JSON.stringify(customGlyphs)); } catch (e) {}
        renderGlyphGrid();
        updatePreview();
      });

      CTP.safeBind('btnGlyphReset', 'click', () => {
        const up = (editChar || 'A').toUpperCase();
        delete customGlyphs[up];
        try { localStorage.setItem(CUSTOM_GLYPHS_KEY, JSON.stringify(customGlyphs)); } catch (e) {}
        renderGlyphGrid();
        updatePreview();
      });

      CTP.safeBind('btnStampTextLayer', 'click', () => {
        const layer = CTP.getActiveLayer();
        if (!layer) return;
        const txt = document.getElementById('inpPixelText')?.value || 'CHICKEN';
        CTP.pushUndo();
        renderTextToCanvas(layer.canvas, txt, selectedFont, textScale, textSpacing, textPosX, textPosY);
        if (typeof CTP.refreshLayersUI === 'function') CTP.refreshLayersUI();
        if (typeof CTP.refreshFramesUI === 'function') CTP.refreshFramesUI();
        CTP.closeAllModals();
        CTP.toast('Text stamped to layer');
      });

      renderGlyphGrid();
      updatePreview();
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTextStudio);
  } else {
    initTextStudio();
  }
})();
