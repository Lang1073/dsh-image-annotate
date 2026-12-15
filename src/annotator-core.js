/* Image annotator core: framework-free viewer/editor used by both the DSH plugin and the standalone preview. */
(function (global) {
  'use strict';

  var COLORS = [
    { key: 'red', value: '#ff3b30', label: '红' },
    { key: 'yellow', value: '#ffd60a', label: '黄' },
    { key: 'white', value: '#ffffff', label: '白' },
    { key: 'blue', value: '#0a84ff', label: '蓝' },
    { key: 'black', value: '#111111', label: '黑' }
  ];
  var WIDTH_KEYS = [
    { key: 's', label: '细', value: 0.005 },
    { key: 'm', label: '中', value: 0.009 },
    { key: 'l', label: '粗', value: 0.015 }
  ];
  var TEXT_SIZE_KEYS = [
    { key: 's', label: '小', value: 0.024 },
    { key: 'm', label: '中', value: 0.036 },
    { key: 'l', label: '大', value: 0.052 }
  ];
  var TOOLS = [
    { key: 'pen', label: '画笔' },
    { key: 'ellipse', label: '圈' },
    { key: 'rect', label: '矩形' },
    { key: 'arrow', label: '箭头' },
    { key: 'text', label: '文字' }
  ];

  function widthValue(key) {
    for (var i = 0; i < WIDTH_KEYS.length; i += 1) if (WIDTH_KEYS[i].key === key) return WIDTH_KEYS[i].value;
    return WIDTH_KEYS[1].value;
  }
  function textSizeValue(key) {
    for (var i = 0; i < TEXT_SIZE_KEYS.length; i += 1) if (TEXT_SIZE_KEYS[i].key === key) return TEXT_SIZE_KEYS[i].value;
    return TEXT_SIZE_KEYS[1].value;
  }
  function clamp01(n) {
    if (!isFinite(n)) return 0;
    return n < 0 ? 0 : (n > 1 ? 1 : n);
  }

  var CSS = [
    '.dsia-root{position:fixed;inset:0;z-index:100000;color:#eef1f6;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;font-size:13px;line-height:1.4;}',
    '.dsia-root [hidden]{display:none !important;}',
    '.dsia-root *{box-sizing:border-box;}',
    '.dsia-backdrop{position:absolute;inset:0;background:rgba(8,10,14,.82);backdrop-filter:blur(3px);}',
    '.dsia-panel{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:18px 16px 10px;pointer-events:none;}',
    '.dsia-top{pointer-events:auto;display:flex;align-items:center;justify-content:center;gap:10px 14px;flex-wrap:wrap;padding:8px 12px;max-width:min(1100px,100%);background:rgba(22,24,30,.94);border:1px solid rgba(255,255,255,.12);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.4);}',
    '.dsia-info{flex:0 1 auto;min-width:0;display:flex;align-items:center;gap:10px;}',
    '.dsia-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e7ebf3;font-weight:600;max-width:min(260px,40vw);}',
    '.dsia-count{color:rgba(255,255,255,.6);font-size:12px;white-space:nowrap;}',
    '.dsia-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;flex:0 1 auto;}',
    '.dsia-actionsbar{pointer-events:auto;display:flex;justify-content:center;padding-top:10px;}',
    '.dsia-actions{display:flex;align-items:center;gap:18px;justify-content:center;padding:6px 12px;background:rgba(22,24,30,.94);border:1px solid rgba(255,255,255,.12);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.4);}',
    '.dsia-group{display:flex;align-items:center;gap:4px;padding:2px;border-radius:10px;background:rgba(255,255,255,.05);}',
    '.dsia-btn,.dsia-chip{font:inherit;color:#e9edf5;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);cursor:pointer;user-select:none;white-space:nowrap;}',
    '.dsia-btn{padding:8px 18px;border-radius:10px;line-height:1.25;}',
    '.dsia-chip{padding:5px 9px;border-radius:8px;font-size:12px;line-height:1.2;}',
    '.dsia-btn:hover:not(:disabled),.dsia-chip:hover:not(:disabled){background:rgba(255,255,255,.16);}',
    '.dsia-btn:disabled,.dsia-chip:disabled{opacity:.38;cursor:default;}',
    '.dsia-primary{background:#2f7cf6;border-color:#2f7cf6;color:#fff;}',
    '.dsia-primary:hover:not(:disabled){background:#276fe0;}',
    '.dsia-chip.dsia-active{background:#2563eb;border-color:#3b82f6;color:#fff;}',
    '.dsia-swatch{width:22px;height:22px;padding:0;border-radius:50%;border:2px solid rgba(255,255,255,.28);cursor:pointer;}',
    '.dsia-swatch.dsia-active{outline:2px solid #fff;outline-offset:1px;}',
    '.dsia-body{pointer-events:auto;flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:12px;padding:12px 0 4px;}',
    '.dsia-nav{width:42px;height:42px;flex:0 0 auto;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:rgba(20,22,28,.78);color:#fff;font-size:26px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0 0 3px;}',
    '.dsia-nav:hover:not(:disabled){background:rgba(50,55,68,.9);}',
    '.dsia-nav:disabled{opacity:.25;cursor:default;}',
    '.dsia-stage{position:relative;line-height:0;max-width:100%;max-height:100%;border-radius:6px;}',
    '.dsia-canvas{display:block;border-radius:6px;touch-action:none;box-shadow:0 14px 50px rgba(0,0,0,.55);background:#111;cursor:default;}',
    '.dsia-root.dsia-editing .dsia-canvas{cursor:crosshair;}',
    '.dsia-textbox{position:absolute;z-index:5;width:260px;padding:10px;border-radius:12px;background:rgba(24,26,33,.98);border:1px solid rgba(255,255,255,.16);box-shadow:0 10px 30px rgba(0,0,0,.55);line-height:1.4;}',
    '.dsia-textinput{width:100%;padding:7px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:#11141b;color:#fff;font:inherit;outline:none;}',
    '.dsia-textinput:focus{border-color:#3b82f6;}',
    '.dsia-textrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
    '.dsia-sizes{display:flex;gap:4px;}',
    '.dsia-textactions{display:flex;gap:8px;justify-content:flex-end;margin-top:8px;}',
    '.dsia-hint{pointer-events:none;text-align:center;color:rgba(255,255,255,.55);font-size:12px;padding-top:6px;min-height:20px;}',
    '.dsia-error{position:absolute;left:50%;bottom:120px;transform:translateX(-50%);background:#7f1d1d;border:1px solid #ef4444;color:#fff;padding:8px 14px;border-radius:10px;pointer-events:none;z-index:20;white-space:nowrap;}'
  ].join('');

  function createViewer(options) {
    var opts = options || {};
    var mount = opts.mount || document.body;
    var state = {
      open: false,
      images: [],
      selectedId: null,
      pendingSelectId: null,
      mode: 'view',
      tool: 'pen',
      color: COLORS[0].value,
      widthKey: 'm',
      textSizeKey: 'm',
      ops: [],
      drag: null,
      textState: null,
      busy: false,
      canEdit: true,
      keepOpsUntilReplace: false,
      replacing: null,
      selectedTextOp: null
    };
    var rootEl = null;
    var backdropEl = null;
    var panelEl = null;
    var topEl = null;
    var infoEl = null;
    var nameEl = null;
    var countEl = null;
    var toolbarEl = null;
    var actionsEl = null;
    var bodyEl = null;
    var prevEl = null;
    var nextEl = null;
    var stageEl = null;
    var canvasEl = null;
    var textboxEl = null;
    var textInputEl = null;
    var hintEl = null;
    var errorEl = null;
    var errorTimer = null;
    var currentImg = null;
    var currentImgUrl = null;
    var layout = { w: 0, h: 0, dpr: 1 };
    var imgCache = new Map();
    var built = false;

    function getConvImages(images) {
      if (!Array.isArray(images)) return [];
      var out = [];
      for (var i = 0; i < images.length; i += 1) {
        var a = images[i];
        if (a && a.id && a.previewUrl) out.push(a);
      }
      return out;
    }
    function sameImages(a, b) {
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i += 1) {
        if (a[i].id !== b[i].id || a[i].previewUrl !== b[i].previewUrl) return false;
      }
      return true;
    }
    function currentIndex() {
      for (var i = 0; i < state.images.length; i += 1) if (state.images[i].id === state.selectedId) return i;
      return state.images.length ? 0 : -1;
    }
    function getCurrent() {
      var i = currentIndex();
      return i >= 0 ? state.images[i] : null;
    }

    function build() {
      if (built) return;
      built = true;
      rootEl = document.createElement('div');
      rootEl.className = 'dsia-root';
      rootEl.setAttribute('role', 'dialog');
      rootEl.setAttribute('aria-modal', 'true');
      rootEl.setAttribute('aria-label', '图片预览与标注');

      var style = document.createElement('style');
      style.textContent = CSS;
      rootEl.appendChild(style);

      backdropEl = document.createElement('div');
      backdropEl.className = 'dsia-backdrop';
      rootEl.appendChild(backdropEl);

      panelEl = document.createElement('div');
      panelEl.className = 'dsia-panel';
      panelEl.innerHTML =
        '<div class="dsia-top">' +
          '<div class="dsia-info"><span class="dsia-name"></span><span class="dsia-count"></span></div>' +
          '<div class="dsia-toolbar"></div>' +
        '</div>' +
        '<div class="dsia-body">' +
          '<button type="button" class="dsia-nav dsia-prev" data-act="prev" aria-label="上一张">‹</button>' +
          '<div class="dsia-stage">' +
            '<canvas class="dsia-canvas"></canvas>' +
            '<div class="dsia-textbox" hidden>' +
              '<div class="dsia-textrow">' +
                '<input type="text" class="dsia-textinput" placeholder="输入文字，回车确定" maxlength="200">' +
              '</div>' +
              '<div class="dsia-textactions" style="justify-content:space-between;align-items:center;">' +
                '<div class="dsia-sizes">' +
                  '<button type="button" class="dsia-chip" data-act="text-size" data-value="s">小</button>' +
                  '<button type="button" class="dsia-chip" data-act="text-size" data-value="m">中</button>' +
                  '<button type="button" class="dsia-chip" data-act="text-size" data-value="l">大</button>' +
                '</div>' +
                '<div style="display:flex;gap:6px;">' +
                  '<button type="button" class="dsia-btn" data-act="text-cancel">取消</button>' +
                  '<button type="button" class="dsia-btn dsia-primary" data-act="text-ok">确定</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="dsia-nav dsia-next" data-act="next" aria-label="下一张">›</button>' +
        '</div>' +
        '<div class="dsia-actionsbar"><div class="dsia-actions"></div></div>' +
        '<div class="dsia-hint"></div>' +
        '<div class="dsia-error" hidden></div>';
      rootEl.appendChild(panelEl);

      topEl = panelEl.querySelector('.dsia-top');
      infoEl = panelEl.querySelector('.dsia-info');
      nameEl = panelEl.querySelector('.dsia-name');
      countEl = panelEl.querySelector('.dsia-count');
      toolbarEl = panelEl.querySelector('.dsia-toolbar');
      actionsEl = panelEl.querySelector('.dsia-actions');
      bodyEl = panelEl.querySelector('.dsia-body');
      prevEl = panelEl.querySelector('.dsia-prev');
      nextEl = panelEl.querySelector('.dsia-next');
      stageEl = panelEl.querySelector('.dsia-stage');
      canvasEl = panelEl.querySelector('.dsia-canvas');
      textboxEl = panelEl.querySelector('.dsia-textbox');
      textInputEl = panelEl.querySelector('.dsia-textinput');
      hintEl = panelEl.querySelector('.dsia-hint');
      errorEl = panelEl.querySelector('.dsia-error');

      rootEl.addEventListener('click', onRootClick);
      backdropEl.addEventListener('click', function () {
        if (state.mode === 'view') requestClose();
      });
      bodyEl.addEventListener('click', function (e) {
        if (e.target === bodyEl && state.mode === 'view') requestClose();
      });
      canvasEl.addEventListener('pointerdown', onPointerDown);
      canvasEl.addEventListener('pointermove', onPointerMove);
      canvasEl.addEventListener('pointerup', onPointerUp);
      canvasEl.addEventListener('pointercancel', onPointerUp);
      textInputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          commitText();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cancelText();
        } else {
          e.stopPropagation();
        }
      });
      textInputEl.addEventListener('input', function () {
        if (!state.textState) return;
        state.textState.text = textInputEl.value;
        draw();
      });
      window.addEventListener('resize', onResize);
      mount.appendChild(rootEl);
    }

    function requestClose() {
      if (typeof opts.onRequestClose === 'function') opts.onRequestClose();
      else hide();
    }

    function showError(msg) {
      if (!errorEl) return;
      errorEl.textContent = msg;
      errorEl.hidden = false;
      if (errorTimer) clearTimeout(errorTimer);
      errorTimer = setTimeout(function () { errorEl.hidden = true; errorTimer = null; }, 4000);
    }

    function renderToolbar() {
      var html = '';
      if (state.mode === 'edit') {
        html += '<div class="dsia-group" role="group" aria-label="工具">';
        for (var i = 0; i < TOOLS.length; i += 1) {
          var t = TOOLS[i];
          html += '<button type="button" class="dsia-chip' + (state.tool === t.key ? ' dsia-active' : '') +
            '" data-act="tool" data-value="' + t.key + '">' + t.label + '</button>';
        }
        html += '</div><div class="dsia-group" role="group" aria-label="颜色">';
        for (var c = 0; c < COLORS.length; c += 1) {
          var col = COLORS[c];
          html += '<button type="button" class="dsia-swatch' + (state.color === col.value ? ' dsia-active' : '') +
            '" style="background:' + col.value + '" data-act="color" data-value="' + col.value +
            '" title="' + col.label + '" aria-label="' + col.label + '"></button>';
        }
        html += '</div><div class="dsia-group" role="group" aria-label="粗细">';
        for (var w = 0; w < WIDTH_KEYS.length; w += 1) {
          var wk = WIDTH_KEYS[w];
          html += '<button type="button" class="dsia-chip' + (state.widthKey === wk.key ? ' dsia-active' : '') +
            '" data-act="width" data-value="' + wk.key + '">' + wk.label + '</button>';
        }
        html += '</div><div class="dsia-group">' +
          '<button type="button" class="dsia-chip" data-act="undo"' + (state.ops.length && !state.busy ? '' : ' disabled') + '>撤销</button>' +
          '<button type="button" class="dsia-chip" data-act="clear"' + (state.ops.length && !state.busy ? '' : ' disabled') + '>清空</button>' +
          '</div>';
      }
      toolbarEl.innerHTML = html;
    }

    function renderActions() {
      var html = '';
      if (state.mode === 'edit') {
        html += '<button type="button" class="dsia-btn" data-act="cancel"' + (state.busy ? ' disabled' : '') + '>取消</button>' +
          '<button type="button" class="dsia-btn dsia-primary" data-act="done"' + (state.busy ? ' disabled' : '') + '>' +
          (state.busy ? '处理中…' : '完成') + '</button>';
      } else {
        html += '<button type="button" class="dsia-btn dsia-primary" data-act="annotate"' + (state.canEdit ? '' : ' disabled') + '>标注</button>' +
          '<button type="button" class="dsia-btn" data-act="close">关闭</button>';
      }
      actionsEl.innerHTML = html;
    }

    function updateChrome() {
      if (!built) return;
      var cur = getCurrent();
      var idx = currentIndex();
      nameEl.textContent = cur ? (cur.name || '图片') : '';
      countEl.textContent = state.images.length ? (idx + 1) + ' / ' + state.images.length : '';
      rootEl.classList.toggle('dsia-editing', state.mode === 'edit');
      renderToolbar();
      renderActions();
      var navHidden = state.images.length <= 1 || state.mode === 'edit';
      prevEl.hidden = navHidden;
      nextEl.hidden = navHidden;
      prevEl.disabled = navHidden || idx <= 0;
      nextEl.disabled = navHidden || idx >= state.images.length - 1;
      hintEl.textContent = state.mode === 'edit'
        ? (state.textState
          ? (state.textState.editingOp ? '修改文字或字号，回车确定；Esc 取消' : '输入文字，按回车放置；Esc 取消')
          : (state.tool === 'text'
            ? '文字：点空白添加；点已有文字修改内容，按住拖动移动位置'
            : '选颜色和粗细，在图片上按住拖动绘制；Ctrl+Z 撤销'))
        : '← / → 翻页 · Esc 关闭';
      if (textboxEl && !state.textState) textboxEl.hidden = true;
    }

    function onRootClick(e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
      if (!btn || btn.disabled) return;
      var act = btn.getAttribute('data-act');
      var value = btn.getAttribute('data-value');
      if (act === 'tool') {
        if (state.textState) {
          if (String(textInputEl.value || '').trim()) commitText();
          else cancelText();
        }
        state.tool = value;
        if (value !== 'text') state.selectedTextOp = null;
        updateChrome();
        draw();
      }
      else if (act === 'color') { state.color = value; updateChrome(); draw(); }
      else if (act === 'width') { state.widthKey = value; updateChrome(); draw(); }
      else if (act === 'undo') { undo(); }
      else if (act === 'clear') {
        if (state.busy) return;
        if (state.textState) cancelText();
        state.ops = [];
        state.selectedTextOp = null;
        updateChrome();
        draw();
      }
      else if (act === 'annotate') { startEdit(); }
      else if (act === 'close') { if (state.mode === 'edit') cancelEdit(); else requestClose(); }
      else if (act === 'cancel') { cancelEdit(); }
      else if (act === 'done') { complete(); }
      else if (act === 'prev') { gotoIndex(currentIndex() - 1); }
      else if (act === 'next') { gotoIndex(currentIndex() + 1); }
      else if (act === 'text-size') {
        if (state.textState) {
          state.textState.sizeKey = value;
          state.textSizeKey = value;
          syncTextboxSizes();
          positionTextbox(state.textState.x, state.textState.y);
          draw();
        }
      }
      else if (act === 'text-ok') { commitText(); }
      else if (act === 'text-cancel') { cancelText(); }
    }

    function syncTextboxSizes() {
      if (!textboxEl || !state.textState) return;
      var btns = textboxEl.querySelectorAll('[data-act="text-size"]');
      for (var i = 0; i < btns.length; i += 1) {
        btns[i].classList.toggle('dsia-active', btns[i].getAttribute('data-value') === state.textState.sizeKey);
      }
    }

    function loadCurrentImage() {
      var cur = getCurrent();
      if (!cur) {
        currentImg = null; currentImgUrl = null; draw();
        return;
      }
      if (currentImgUrl === cur.previewUrl && currentImg) { layoutAndDraw(); return; }
      currentImgUrl = cur.previewUrl;
      currentImg = null;
      var img = imgCache.get(cur.previewUrl);
      if (!img) {
        img = new Image();
        imgCache.set(cur.previewUrl, img);
      }
      if (img.complete && img.naturalWidth > 0) {
        currentImg = img;
        layoutAndDraw();
        return;
      }
      var url = cur.previewUrl;
      img.onload = function () {
        if (currentImgUrl !== url) return;
        currentImg = img;
        layoutAndDraw();
      };
      img.onerror = function () {
        if (currentImgUrl !== url) return;
        showError('图片加载失败');
        draw();
      };
      if (img.getAttribute('src') !== url) img.src = url;
      else if (!img.complete) {
        // already loading with the right listeners replaced above
      }
      draw();
    }

    function layoutAndDraw() {
      if (!built) return;
      if (!currentImg || !currentImg.naturalWidth) {
        layout = { w: 0, h: 0, dpr: 1 };
        canvasEl.width = 0; canvasEl.height = 0;
        canvasEl.style.width = '0px'; canvasEl.style.height = '0px';
        draw();
        return;
      }
      var natW = currentImg.naturalWidth || 1;
      var natH = currentImg.naturalHeight || 1;
      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 800;
      var maxW = Math.max(200, Math.min(vw - 180, 1300));
      var maxH = Math.max(160, vh - 170);
      var scale = Math.min(maxW / natW, maxH / natH);
      var w = Math.max(60, Math.round(natW * scale));
      var h = Math.max(60, Math.round(natH * scale));
      // keep aspect ratio exactly after rounding
      if (Math.abs(w / h - natW / natH) > 0.02) {
        if (w / natW < h / natH) h = Math.max(1, Math.round(w * natH / natW));
        else w = Math.max(1, Math.round(h * natW / natH));
      }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      layout = { w: w, h: h, dpr: dpr };
      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
      canvasEl.style.width = w + 'px';
      canvasEl.style.height = h + 'px';
      draw();
    }

    function textFontString(size, ref) {
      return '600 ' + Math.max(1, size * ref) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    }

    function textBoxOf(op, w, h) {
      var tw = 0;
      var ref = Math.min(w, h);
      var c = canvasEl && canvasEl.getContext ? canvasEl.getContext('2d') : null;
      if (c) {
        c.save();
        c.font = textFontString(op.size, ref);
        tw = c.measureText(String(op.text || '')).width;
        c.restore();
      }
      var fs = Math.max(1, op.size * ref);
      return { x: op.x * w, y: op.y * h, w: tw, h: fs * 1.25 };
    }

    function hitTextAt(p) {
      var w = layout.w, h = layout.h;
      if (!w || !h) return null;
      var px = p.x * w, py = p.y * h;
      var pad = 7;
      for (var i = state.ops.length - 1; i >= 0; i -= 1) {
        var op = state.ops[i];
        if (!op || op.type !== 'text') continue;
        var b = textBoxOf(op, w, h);
        if (px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad) return op;
      }
      return null;
    }

    function drawTextBoxOutline(c, b, dashed) {
      c.save();
      c.setLineDash(dashed ? [5, 4] : []);
      c.lineWidth = 1.5;
      c.strokeStyle = '#60a5fa';
      c.strokeRect(b.x - 5, b.y - 3, b.w + 10, b.h + 6);
      c.restore();
    }

    function drawTextSelection(c, op, w, h) {
      var b = textBoxOf(op, w, h);
      drawTextBoxOutline(c, b, true);
    }

    function drawTextAnchor(c, px, py, color, ref, sizeKey) {
      var fs = Math.max(10, textSizeValue(sizeKey) * ref);
      var b = { x: px, y: py, w: Math.max(54, fs * 3), h: fs * 1.25 };
      drawTextBoxOutline(c, b, true);
      c.save();
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px, py + fs);
      c.stroke();
      c.restore();
    }

    function drawOp(c, op, w, h, isPreviewDrag) {
      c.save();
      c.strokeStyle = op.color;
      c.fillStyle = op.color;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      var lw = Math.max(1, op.width * h);
      c.lineWidth = lw;
      if (op.type === 'pen') {
        var pts = op.points || [];
        if (pts.length === 0) { c.restore(); return; }
        if (pts.length === 1) {
          c.beginPath();
          c.arc(pts[0].x * w, pts[0].y * h, lw / 2, 0, Math.PI * 2);
          c.fill();
          c.restore();
          return;
        }
        c.beginPath();
        c.moveTo(pts[0].x * w, pts[0].y * h);
        for (var i = 1; i < pts.length; i += 1) c.lineTo(pts[i].x * w, pts[i].y * h);
        c.stroke();
      } else if (op.type === 'ellipse') {
        var cx = (op.x0 + op.x1) / 2 * w;
        var cy = (op.y0 + op.y1) / 2 * h;
        var rx = Math.abs(op.x1 - op.x0) / 2 * w;
        var ry = Math.abs(op.y1 - op.y0) / 2 * h;
        if (rx > 0 || ry > 0) {
          c.beginPath();
          c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          c.stroke();
        }
      } else if (op.type === 'rect') {
        var x = Math.min(op.x0, op.x1) * w;
        var y = Math.min(op.y0, op.y1) * h;
        var rw = Math.abs(op.x1 - op.x0) * w;
        var rh = Math.abs(op.y1 - op.y0) * h;
        if (rw > 0 || rh > 0) c.strokeRect(x, y, rw, rh);
      } else if (op.type === 'arrow') {
        var x0 = op.x0 * w, y0 = op.y0 * h, x1 = op.x1 * w, y1 = op.y1 * h;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
        var ang = Math.atan2(y1 - y0, x1 - x0);
        var head = Math.max(8, lw * 4);
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x1 - head * Math.cos(ang - 0.5), y1 - head * Math.sin(ang - 0.5));
        c.moveTo(x1, y1);
        c.lineTo(x1 - head * Math.cos(ang + 0.5), y1 - head * Math.sin(ang + 0.5));
        c.stroke();
      } else if (op.type === 'text') {
        var textRef = Math.min(w, h);
        c.font = '600 ' + Math.max(1, op.size * textRef) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
        c.textBaseline = 'top';
        c.fillText(op.text, op.x * w, op.y * h);
      }
      c.restore();
    }

    function draw() {
      if (!built) return;
      var c = canvasEl.getContext('2d');
      if (!c) return;
      var w = layout.w, h = layout.h, dpr = layout.dpr;
      if (!w || !h) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvasEl.width || 0, canvasEl.height || 0); return; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      if (currentImg) {
        try { c.drawImage(currentImg, 0, 0, w, h); } catch (e) { /* ignore */ }
      }
      var showOps = state.mode === 'edit' || state.keepOpsUntilReplace;
      if (showOps) {
        for (var i = 0; i < state.ops.length; i += 1) {
          if (state.textState && state.textState.editingOp && state.ops[i] === state.textState.editingOp) continue;
          drawOp(c, state.ops[i], w, h, false);
        }
        if (state.mode === 'edit' && state.textState) {
          var ts = state.textState;
          var liveText = String(textInputEl ? textInputEl.value : (ts.text || ''));
          var liveSizeKey = ts.sizeKey || state.textSizeKey || 'm';
          if (liveText) {
            var liveOp = {
              type: 'text', color: state.color, text: liveText,
              x: ts.x, y: ts.y, size: textSizeValue(liveSizeKey)
            };
            drawOp(c, liveOp, w, h, false);
            drawTextSelection(c, liveOp, w, h);
          } else {
            drawTextAnchor(c, ts.x * w, ts.y * h, state.color, Math.min(w, h), liveSizeKey);
          }
        } else if (state.mode === 'edit' && state.selectedTextOp) {
          var stillThere = false;
          for (var s = 0; s < state.ops.length; s += 1) if (state.ops[s] === state.selectedTextOp) stillThere = true;
          if (!stillThere) state.selectedTextOp = null;
          else drawTextSelection(c, state.selectedTextOp, w, h);
        }
        if (state.drag && state.drag.tool !== 'text-move') {
          var d = state.drag;
          var temp = { type: d.tool, color: d.color, width: d.width, points: d.points, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 };
          drawOp(c, temp, w, h, true);
        }
      }
    }

    function onResize() {
      if (!state.open) return;
      if (state.mode === 'edit' && state.drag) return;
      layoutAndDraw();
      if (state.textState) positionTextbox(state.textState.x, state.textState.y);
    }

    function pointFromEvent(e) {
      var rect = canvasEl.getBoundingClientRect();
      var w = rect.width || 1, h = rect.height || 1;
      return {
        x: clamp01((e.clientX - rect.left) / w),
        y: clamp01((e.clientY - rect.top) / h)
      };
    }

    function onPointerDown(e) {
      if (state.mode !== 'edit' || !currentImg || state.busy) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!canvasEl.setPointerCapture) { /* fine */ }
      var p = pointFromEvent(e);
      if (state.tool === 'text') {
        e.preventDefault();
        if (state.textState) return;
        var hit = hitTextAt(p);
        if (hit) {
          state.selectedTextOp = hit;
          try { canvasEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          state.drag = {
            tool: 'text-move',
            op: hit,
            x0: p.x, y0: p.y,
            origX: hit.x, origY: hit.y,
            moved: false
          };
          updateChrome();
          draw();
          return;
        }
        state.selectedTextOp = null;
        openTextbox(p.x, p.y, null);
        return;
      }
      e.preventDefault();
      try { canvasEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      state.drag = {
        tool: state.tool,
        color: state.color,
        width: widthValue(state.widthKey),
        points: [{ x: p.x, y: p.y }],
        x0: p.x, y0: p.y, x1: p.x, y1: p.y
      };
      draw();
    }

    function onPointerMove(e) {
      if (!state.drag) return;
      e.preventDefault();
      var p = pointFromEvent(e);
      if (state.drag.tool === 'pen') {
        var pts = state.drag.points;
        var last = pts[pts.length - 1];
        if (!last || Math.abs(last.x - p.x) > 0.0005 || Math.abs(last.y - p.y) > 0.0005) pts.push({ x: p.x, y: p.y });
      } else if (state.drag.tool === 'text-move') {
        var dm = state.drag;
        var dx = p.x - dm.x0, dy = p.y - dm.y0;
        if (!dm.moved && (Math.abs(dx) * layout.w + Math.abs(dy) * layout.h > 3)) dm.moved = true;
        if (dm.moved) {
          dm.op.x = clamp01(dm.origX + dx);
          dm.op.y = clamp01(dm.origY + dy);
        }
      } else {
        state.drag.x1 = p.x;
        state.drag.y1 = p.y;
      }
      draw();
    }

    function onPointerUp(e) {
      if (!state.drag) return;
      var d = state.drag;
      state.drag = null;
      try { canvasEl.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (d.tool === 'text-move') {
        updateChrome();
        draw();
        if (!d.moved) openTextbox(d.op.x, d.op.y, d.op);
        return;
      }
      if (d.tool === 'pen') {
        state.ops.push({ type: 'pen', color: d.color, width: d.width, points: d.points });
      } else {
        var dist = Math.abs(d.x1 - d.x0) + Math.abs(d.y1 - d.y0);
        if (dist > 0.003) {
          state.ops.push({ type: d.tool, color: d.color, width: d.width, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 });
        }
      }
      updateChrome();
      draw();
    }

    function positionTextbox(x, y) {
      if (!textboxEl || !layout.w || !layout.h) return;
      var w = layout.w, h = layout.h;
      var boxW = 260, boxH = 112;
      var sizeKey = state.textState ? state.textState.sizeKey : state.textSizeKey;
      var fs = Math.max(14, textSizeValue(sizeKey || 'm') * Math.min(w, h));
      var offsetY = Math.max(20, fs * 1.25 + 14);
      var left = x * w + 16;
      var top = y * h + offsetY;
      if (left + boxW > w - 4) left = Math.max(4, x * w - boxW - 16);
      if (top + boxH > h - 4) top = Math.max(4, y * h - boxH - 14);
      textboxEl.style.left = Math.round(left) + 'px';
      textboxEl.style.top = Math.round(top) + 'px';
    }

    function openTextbox(x, y, editOp) {
      if (state.busy) return;
      var isEdit = editOp || null;
      if (isEdit) {
        state.selectedTextOp = isEdit;
        state.color = isEdit.color || state.color;
        if (isEdit.sizeKey) state.textSizeKey = isEdit.sizeKey;
      }
      var px = isEdit ? isEdit.x : clamp01(x);
      var py = isEdit ? isEdit.y : clamp01(y);
      state.textState = {
        x: px,
        y: py,
        text: isEdit ? String(isEdit.text || '') : '',
        sizeKey: isEdit ? (isEdit.sizeKey || state.textSizeKey || 'm') : (state.textSizeKey || 'm'),
        editingOp: isEdit
      };
      textboxEl.hidden = false;
      textInputEl.value = state.textState.text;
      syncTextboxSizes();
      positionTextbox(px, py);
      updateChrome();
      draw();
      setTimeout(function () {
        if (state.textState) {
          try {
            textInputEl.focus();
            if (state.textState.editingOp) textInputEl.select();
          } catch (err) { /* ignore */ }
        }
      }, 0);
    }

    function cancelText() {
      state.textState = null;
      if (textboxEl) textboxEl.hidden = true;
      updateChrome();
      draw();
    }

    function commitText() {
      if (!state.textState) return;
      var text = String(textInputEl.value || '').trim();
      if (!text) { cancelText(); return; }
      var ts = state.textState;
      var sizeKey = ts.sizeKey || state.textSizeKey || 'm';
      if (ts.editingOp) {
        ts.editingOp.text = text;
        ts.editingOp.x = clamp01(ts.x);
        ts.editingOp.y = clamp01(ts.y);
        ts.editingOp.color = state.color;
        ts.editingOp.size = textSizeValue(sizeKey);
        ts.editingOp.sizeKey = sizeKey;
        state.selectedTextOp = ts.editingOp;
      } else {
        var op = {
          type: 'text',
          color: state.color,
          text: text,
          x: clamp01(ts.x),
          y: clamp01(ts.y),
          size: textSizeValue(sizeKey),
          sizeKey: sizeKey
        };
        state.ops.push(op);
        state.selectedTextOp = op;
      }
      state.textSizeKey = sizeKey;
      state.textState = null;
      textboxEl.hidden = true;
      updateChrome();
      draw();
    }

    function undo() {
      if (state.busy || state.textState || !state.ops.length) return;
      var popped = state.ops.pop();
      if (state.selectedTextOp === popped) state.selectedTextOp = null;
      updateChrome();
      draw();
    }

    function startEdit() {
      if (!state.canEdit || state.busy) return;
      if (!getCurrent()) return;
      state.mode = 'edit';
      state.ops = [];
      state.drag = null;
      state.textState = null;
      state.selectedTextOp = null;
      state.keepOpsUntilReplace = false;
      if (textboxEl) textboxEl.hidden = true;
      if (textInputEl) textInputEl.value = '';
      updateChrome();
      draw();
    }

    function cancelEdit() {
      if (state.busy) return;
      state.mode = 'view';
      state.ops = [];
      state.drag = null;
      state.textState = null;
      state.selectedTextOp = null;
      state.keepOpsUntilReplace = false;
      if (textboxEl) textboxEl.hidden = true;
      if (textInputEl) textInputEl.value = '';
      updateChrome();
      draw();
    }

    function gotoIndex(i) {
      if (state.mode !== 'view' || state.images.length <= 1) return;
      var len = state.images.length;
      var next = ((i % len) + len) % len;
      if (next === currentIndex()) return;
      state.pendingSelectId = null;
      state.keepOpsUntilReplace = false;
      state.ops = [];
      state.selectedId = state.images[next].id;
      updateChrome();
      loadCurrentImage();
      draw();
    }

    function renderExport() {
      var img = currentImg;
      var natW = img.naturalWidth, natH = img.naturalHeight;
      var c = document.createElement('canvas');
      c.width = natW; c.height = natH;
      var g = c.getContext('2d');
      g.drawImage(img, 0, 0, natW, natH);
      for (var i = 0; i < state.ops.length; i += 1) drawOp(g, state.ops[i], natW, natH, false);
      return new Promise(function (resolve, reject) {
        try {
          c.toBlob(function (blob) {
            if (blob) resolve(blob);
            else reject(new Error('导出 PNG 失败'));
          }, 'image/png');
        } catch (err) { reject(err); }
      });
    }

    function complete() {
      if (state.busy) return;
      if (state.mode !== 'edit') return;
      if (state.textState) {
        if (String(textInputEl.value || '').trim()) commitText();
        else cancelText();
      }
      if (!state.ops.length) { cancelEdit(); return; }
      if (!state.canEdit) { showError('当前输入框不可编辑，无法替换图片'); return; }
      var cur = getCurrent();
      if (!cur) { showError('当前图片已不存在'); return; }
      if (typeof opts.onFinish !== 'function' && typeof opts.onReplace !== 'function') {
        showError('没有可用的保存回调');
        return;
      }
      state.busy = true;
      state.replacing = { oldId: cur.id, index: currentIndex() };
      updateChrome();
      renderExport().then(function (blob) {
        var base = String(cur.name || 'image').replace(/\.[^.]+$/, '') || 'image';
        if (base.indexOf('annotated_') === 0) base = base.slice(10) || 'image';
        var file = new File([blob], 'annotated_' + base + '.png', { type: 'image/png' });
        var payload = { oldId: cur.id, file: file, blob: blob, image: cur };
        return typeof opts.onFinish === 'function' ? opts.onFinish(payload) : opts.onReplace(payload);
      }).then(function (res) {
        state.busy = false;
        state.mode = 'view';
        state.textState = null;
        state.selectedTextOp = null;
        state.drag = null;
        if (textboxEl) textboxEl.hidden = true;
        state.replacing = null;
        state.keepOpsUntilReplace = false;
        state.ops = [];
        state.pendingSelectId = null;
        // Done: the annotated image has replaced the draft. Return to the composer right away.
        requestClose();
      }).catch(function (err) {
        state.busy = false;
        state.replacing = null;
        updateChrome();
        showError('替换失败：' + (err && err.message ? err.message : String(err)));
      });
    }

    function onKeyDown(e) {
      if (!state.open) return;
      if (state.textState) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cancelText();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        if (state.mode === 'edit') cancelEdit();
        else requestClose();
        return;
      }
      if (state.mode === 'edit') {
        if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          undo();
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        gotoIndex(currentIndex() + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    }

    function open(images, startId) {
      var list = getConvImages(images);
      if (!list.length) return;
      build();
      state.open = true;
      state.images = list;
      state.selectedId = null;
      for (var i = 0; i < list.length; i += 1) if (list[i].id === startId) state.selectedId = startId;
      if (!state.selectedId) state.selectedId = list[0].id;
      state.pendingSelectId = null;
      state.mode = 'view';
      state.ops = [];
      state.drag = null;
      state.textState = null;
      state.selectedTextOp = null;
      state.busy = false;
      state.keepOpsUntilReplace = false;
      state.replacing = null;
      if (textboxEl) textboxEl.hidden = true;
      if (textInputEl) textInputEl.value = '';
      rootEl.classList.add('dsia-open');
      rootEl.style.display = 'block';
      window.addEventListener('keydown', onKeyDown, true);
      updateChrome();
      loadCurrentImage();
      draw();
    }

    function hide() {
      state.open = false;
      state.drag = null;
      state.textState = null;
      state.selectedTextOp = null;
      state.busy = false;
      state.replacing = null;
      if (textboxEl) textboxEl.hidden = true;
      if (textInputEl) textInputEl.value = '';
      if (errorTimer) { clearTimeout(errorTimer); errorTimer = null; }
      if (errorEl) errorEl.hidden = true;
      if (rootEl) { rootEl.style.display = 'none'; rootEl.classList.remove('dsia-open'); }
      window.removeEventListener('keydown', onKeyDown, true);
    }

    function setImages(images) {
      var list = getConvImages(images);
      if (!state.open) {
        state.images = list;
        return;
      }
      if (sameImages(state.images, list)) {
        // Still reconcile a pending replacement selection if the new id was announced before its list arrived.
        if (state.pendingSelectId) {
          for (var p = 0; p < list.length; p += 1) {
            if (list[p].id === state.pendingSelectId) {
              state.selectedId = state.pendingSelectId;
              state.pendingSelectId = null;
              state.keepOpsUntilReplace = false;
              state.ops = [];
              updateChrome();
              loadCurrentImage();
              return;
            }
          }
        }
        return;
      }
      state.images = list;
      if (!list.length) {
        requestClose();
        return;
      }
      if (state.replacing !== null) {
        var rep = state.replacing;
        var oldStillThere = false;
        for (var r = 0; r < list.length; r += 1) if (list[r].id === rep.oldId) oldStillThere = true;
        if (!oldStillThere) {
          // The replacement entry sits where the old draft was; keep that page selected.
          var target = list[Math.min(rep.index, list.length - 1)];
          state.selectedId = target.id;
          state.replacing = null;
          state.pendingSelectId = null;
          state.keepOpsUntilReplace = false;
          state.ops = [];
          state.mode = 'view';
          state.drag = null;
          state.textState = null;
          state.selectedTextOp = null;
          if (textboxEl) textboxEl.hidden = true;
          if (textInputEl) textInputEl.value = '';
          updateChrome();
          loadCurrentImage();
          return;
        }
      }
      var found = false;
      if (state.pendingSelectId) {
        for (var j = 0; j < list.length; j += 1) {
          if (list[j].id === state.pendingSelectId) {
            state.selectedId = state.pendingSelectId;
            found = true;
            break;
          }
        }
        if (found) {
          state.pendingSelectId = null;
          state.keepOpsUntilReplace = false;
          state.ops = [];
        }
      }
      if (!found) {
        var hasSelected = false;
        for (var k = 0; k < list.length; k += 1) if (list[k].id === state.selectedId) hasSelected = true;
        if (!hasSelected) {
          state.selectedId = list[0].id;
          if (state.mode === 'edit') {
            state.mode = 'view'; state.ops = []; state.drag = null; state.textState = null; state.selectedTextOp = null;
            if (textboxEl) textboxEl.hidden = true;
            if (textInputEl) textInputEl.value = '';
          }
        }
      }
      // If the image behind the current selection changed, reload it.
      var cur = getCurrent();
      if (!cur) { requestClose(); return; }
      if (state.mode === 'view' || state.keepOpsUntilReplace) {
        updateChrome();
        if (currentImgUrl !== cur.previewUrl) loadCurrentImage();
        else draw();
      } else {
        updateChrome();
      }
    }

    function setCanEdit(v) {
      state.canEdit = !!v;
      if (!state.canEdit && state.mode === 'edit') cancelEdit();
      else if (built) updateChrome();
    }

    function destroy() {
      hide();
      window.removeEventListener('resize', onResize);
      if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      imgCache.clear();
      currentImg = null;
      currentImgUrl = null;
      built = false;
      rootEl = null;
    }

    return {
      open: open,
      hide: hide,
      close: hide,
      destroy: destroy,
      setImages: setImages,
      setCanEdit: setCanEdit,
      isOpen: function () { return state.open; }
    };
  }

  global.DSHImageAnnotator = { createViewer: createViewer };
})(typeof window !== 'undefined' ? window : globalThis);
