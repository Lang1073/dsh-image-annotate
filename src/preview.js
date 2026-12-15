(function () {
  'use strict';
  var railEl = document.getElementById('rail');
  var msgGalleryEl = document.getElementById('msg-gallery');
  var statusEl = document.getElementById('status');
  var resetBtn = document.getElementById('reset');
  var serial = 0;
  var attachments = [];
  var messageImages = [];
  var controller = null;

  function makeSample(index, title, hue) {
    var c = document.createElement('canvas');
    c.width = 1200; c.height = 800;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 1200, 800);
    grad.addColorStop(0, 'hsl(' + hue + ', 70%, 42%)');
    grad.addColorStop(0.55, 'hsl(' + (hue + 30) + ', 62%, 28%)');
    grad.addColorStop(1, 'hsl(' + (hue + 70) + ', 65%, 16%)');
    g.fillStyle = grad; g.fillRect(0, 0, 1200, 800);
    g.globalAlpha = 0.16;
    for (var i = 0; i < 26; i += 1) {
      g.beginPath();
      g.arc((i * 173) % 1200, (i * 97) % 800, 30 + (i % 5) * 22, 0, Math.PI * 2);
      g.fillStyle = '#fff'; g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(10,12,18,0.55)';
    g.beginPath();
    g.roundRect ? g.roundRect(140, 190, 920, 420, 36) : g.rect(140, 190, 920, 420);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '700 68px "Microsoft YaHei", sans-serif';
    g.fillText(title, 220, 320);
    g.font = '400 34px "Microsoft YaHei", sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillText('这是用于预览标注效果的示例图片 ' + index, 220, 400);
    g.fillText('试试在这里画圈、画箭头、加文字', 220, 462);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(920, 300, 62, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'hsl(' + hue + ', 70%, 48%)';
    g.beginPath(); g.arc(920, 300, 40, 0, Math.PI * 2); g.fill();
    return c.toDataURL('image/png');
  }

  function reset() {
    serial = 0;
    attachments = [
      { id: 'mock-' + (++serial), name: '示例图片-1.png', previewUrl: makeSample(1, '示例图片 一', 214), source: 'draft' },
      { id: 'mock-' + (++serial), name: '示例图片-2.png', previewUrl: makeSample(2, '示例图片 二', 330), source: 'draft' },
      { id: 'mock-' + (++serial), name: '示例图片-3.png', previewUrl: makeSample(3, '示例图片 三', 28), source: 'draft' }
    ];
    messageImages = [
      { id: 'msg-0', name: '消息图片-1.png', previewUrl: makeSample(4, '消息图片 一', 150), source: 'message' },
      { id: 'msg-1', name: '消息图片-2.png', previewUrl: makeSample(5, '消息图片 二', 265), source: 'message' }
    ];
    renderRail();
    renderMessageGallery();
    setStatus('已重置示例图片。点任意缩略图打开大图预览。');
  }

  function snapshot() {
    return attachments.map(function (a) { return { id: a.id, name: a.name, previewUrl: a.previewUrl, source: 'draft' }; });
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function renderRail() {
    railEl.innerHTML = '';
    attachments.forEach(function (att, index) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pv-thumb';
      btn.title = '点击预览并标注：' + att.name;
      var img = document.createElement('img');
      img.src = att.previewUrl;
      img.alt = att.name;
      btn.appendChild(img);
      var badge = document.createElement('span');
      badge.className = 'pv-badge';
      badge.textContent = String(index + 1);
      btn.appendChild(badge);
      btn.addEventListener('click', function () {
        if (controller) controller.open(snapshot(), att.id);
      });
      railEl.appendChild(btn);
    });
  }

  function renderMessageGallery() {
    if (!msgGalleryEl) return;
    msgGalleryEl.innerHTML = '';
    messageImages.forEach(function (att) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pv-msg-thumb';
      btn.title = '点击预览并标注：' + att.name;
      var img = document.createElement('img');
      img.src = att.previewUrl;
      img.alt = att.name;
      btn.appendChild(img);
      btn.addEventListener('click', function () {
        if (controller) controller.open(messageImages, att.id);
      });
      msgGalleryEl.appendChild(btn);
    });
  }

  controller = window.DSHImageAnnotator.createViewer({
    mount: document.body,
    onRequestClose: function () { controller.hide(); },
    onFinish: function (payload) {
      var image = payload.image || {};
      if (image.source === 'message') {
        var newId = 'mock-' + (++serial);
        var annotatedUrl = URL.createObjectURL(payload.file);
        attachments.push({ id: newId, name: payload.file.name, previewUrl: annotatedUrl, source: 'draft' });
        renderRail();
        setStatus('已把消息图片的标注结果加入输入框草稿（最后一张），共 ' + attachments.length + ' 张草稿。');
        return Promise.resolve({ newId: newId, previewUrl: annotatedUrl, name: payload.file.name });
      }
      var idx = -1;
      for (var i = 0; i < attachments.length; i += 1) if (attachments[i].id === payload.oldId) idx = i;
      if (idx < 0) return Promise.reject(new Error('原示例图片已不存在'));
      var newId = 'mock-' + (++serial);
      var previewUrl = URL.createObjectURL(payload.file);
      var oldIndex = idx + 1;
      attachments[idx] = { id: newId, name: payload.file.name, previewUrl: previewUrl, source: 'draft' };
      renderRail();
      controller.setImages(snapshot());
      setStatus('已替换第 ' + oldIndex + ' 张草稿图片（顺序保持不变），可以再次打开继续标注。');
      return Promise.resolve({ newId: newId, previewUrl: previewUrl, name: payload.file.name });
    }
  });

  resetBtn.addEventListener('click', function () {
    if (controller.isOpen()) controller.hide();
    reset();
  });

  reset();
  if (/[?&]open=1/.test(location.search) && attachments.length) {
    controller.open(snapshot(), attachments[0].id);
    if (/[?&]edit=1/.test(location.search)) {
      setTimeout(function () {
        var btn = document.querySelector('.dsia-actions [data-act="annotate"]');
        if (btn) btn.click();
      }, 60);
    }
  }
})();
