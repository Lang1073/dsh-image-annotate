    const React = require('react');
    const h = React.createElement;

    function getConversation(ctx) {
      try {
        if (ctx && typeof ctx.get === 'function') return ctx.get('conversation');
        return ctx ? ctx.conversation : undefined;
      } catch (err) {
        return undefined;
      }
    }

    function emptyViewerState() {
      return { open: false, startId: null, source: 'draft', images: [] };
    }

    function collectChatImages(clickedImg) {
      var scopeRoot = clickedImg.closest ? clickedImg.closest('[data-conversation-scroll]') : null;
      if (!scopeRoot && clickedImg.closest) {
        var flow = clickedImg.closest('[data-chat-flow]');
        while (flow) {
          var up = flow.parentElement ? flow.parentElement.closest('[data-chat-flow]') : null;
          if (!up) break;
          flow = up;
        }
        scopeRoot = flow;
      }
      if (!scopeRoot && typeof document !== 'undefined') scopeRoot = document;
      var clickedUrl = clickedImg.currentSrc || clickedImg.src || clickedImg.getAttribute('src') || '';
      var nodes = [];
      try {
        nodes = scopeRoot.querySelectorAll('button[data-variant] img, button img[draggable="true"]');
      } catch (err) {
        nodes = [];
      }
      var list = [];
      var startId = null;
      for (var i = 0; i < nodes.length; i += 1) {
        var im = nodes[i];
        if (!im) continue;
        var url = im.currentSrc || im.src || im.getAttribute('src') || '';
        if (!url) continue;
        var id = 'chat-' + list.length;
        list.push({
          id: id,
          name: im.alt || '图片',
          previewUrl: url,
          source: 'message'
        });
        if (im === clickedImg || (clickedUrl && url === clickedUrl)) {
          if (startId === null) startId = id;
        }
      }
      if (startId === null) {
        var fallbackId = 'chat-' + list.length;
        list.push({
          id: fallbackId,
          name: clickedImg.alt || '图片',
          previewUrl: clickedUrl,
          source: 'message'
        });
        startId = fallbackId;
      }
      return { list: list, startId: startId };
    }

    function ViewerHost(hostProps) {
      const mountRef = React.useRef(null);
      const viewerRef = React.useRef(null);
      const latestRef = React.useRef(hostProps);
      latestRef.current = hostProps;

      React.useEffect(function () {
        if (!mountRef.current || !window.DSHImageAnnotator) return undefined;
        const viewer = window.DSHImageAnnotator.createViewer({
          mount: mountRef.current,
          onRequestClose: function () { latestRef.current.onRequestClose(); },
          onFinish: function (payload) { return latestRef.current.onFinish(payload); }
        });
        viewerRef.current = viewer;
        viewer.open(latestRef.current.images, latestRef.current.startId);
        return function () {
          viewer.destroy();
          viewerRef.current = null;
        };
      }, []);

      React.useEffect(function () {
        if (viewerRef.current && hostProps.images) viewerRef.current.setImages(hostProps.images);
      }, [hostProps.images]);

      React.useEffect(function () {
        if (viewerRef.current) viewerRef.current.setCanEdit(hostProps.canEdit);
      }, [hostProps.canEdit]);

      return h('div', { ref: mountRef });
    }

    function AnnotatorOverlay(props) {
      const sessionId = props.sessionId;
      const inputState = props.useInput(function (s) { return s; });
      const subagent = props.useSession(function (s) { return s.subagent; });
      const PortalComponent = props.useDocumentPortal();
      const inputActions = props.inputActions;
      const ordinary = subagent === null;

      let attachments = [];
      const conversation = getConversation(props.__ctx);
      if (conversation && inputState && inputState.attachmentIds) {
        try { attachments = conversation.resolveDraftAttachments(inputState.attachmentIds); } catch (err) { attachments = []; }
      }
      const images = [];
      for (let i = 0; i < attachments.length; i += 1) {
        const att = attachments[i];
        if (att && att.kind === 'image' && att.previewUrl) {
          images.push({
            id: att.id,
            name: (att.file && att.file.name) || '图片',
            previewUrl: att.previewUrl,
            source: 'draft'
          });
        }
      }

      const stateHolder = React.useState(emptyViewerState);
      const viewerState = stateHolder[0];
      const setViewerState = stateHolder[1];

      const imagesRef = React.useRef(images);
      imagesRef.current = images;
      const liveRef = React.useRef(null);
      liveRef.current = {
        ctx: props.__ctx,
        sessionId: sessionId,
        inputState: inputState,
        inputActions: inputActions,
        ordinary: ordinary
      };
      const canEdit = !!(inputState && inputState.phase === 'plain' && conversation);

      React.useEffect(function () {
        if (typeof document === 'undefined') return undefined;
        function onClickCapture(event) {
          const target = event.target;
          if (!target || target.nodeType !== 1) return;
          const img = target.tagName === 'IMG' ? target : (target.closest ? target.closest('img') : null);
          if (!img) return;
          const srcAttr = img.getAttribute('src') || '';
          const srcProp = img.src || '';

          // 1) Draft image thumbnail in the composer rail.
          const draftButton = img.closest ? img.closest('button') : null;
          if (draftButton) {
            const list = imagesRef.current || [];
            let hit = null;
            for (let i = 0; i < list.length; i += 1) {
              const item = list[i];
              if ((srcAttr && item.previewUrl === srcAttr) || (srcProp && item.previewUrl === srcProp)) {
                hit = item;
                break;
              }
            }
            if (hit) {
              event.preventDefault();
              if (event.stopPropagation) event.stopPropagation();
              if (event.stopImmediatePropagation) event.stopImmediatePropagation();
              setViewerState({ open: true, startId: hit.id, source: 'draft', images: [] });
              return;
            }
          }

          // 2) Image shown inside a conversation message / tool gallery.
          const frame = img.closest ? img.closest('button[data-variant]') : null;
          if (frame) {
            const variant = frame.getAttribute('data-variant');
            if (variant === 'single' || variant === 'tile' || variant === 'thumbnail') {
              const collected = collectChatImages(img);
              if (collected.list.length && collected.startId) {
                event.preventDefault();
                if (event.stopPropagation) event.stopPropagation();
                if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                setViewerState({
                  open: true,
                  startId: collected.startId,
                  source: 'message',
                  images: collected.list
                });
                return;
              }
            }
          }

          // 3) Markdown image in a message (rendered as a button around a draggable image).
          const plainButton = img.closest ? img.closest('button') : null;
          if (plainButton && (img.getAttribute('draggable') === 'true' || img.draggable === true)) {
            const collected = collectChatImages(img);
            if (!collected.list.length || !collected.startId) return;
            event.preventDefault();
            if (event.stopPropagation) event.stopPropagation();
            if (event.stopImmediatePropagation) event.stopImmediatePropagation();
            setViewerState({
              open: true,
              startId: collected.startId,
              source: 'message',
              images: collected.list
            });
            return;
          }
        }
        document.addEventListener('click', onClickCapture, true);
        return function () { document.removeEventListener('click', onClickCapture, true); };
      }, []);

      React.useEffect(function () {
        setViewerState(emptyViewerState());
      }, [sessionId]);

      const handleRequestClose = React.useCallback(function () {
        setViewerState(emptyViewerState());
      }, []);

      const handleFinish = React.useCallback(function (arg) {
        const live = liveRef.current;
        const conv = getConversation(live.ctx);
        if (!conv) return Promise.reject(new Error('会话服务不可用'));
        const ia = live.inputActions;
        if (!ia) return Promise.reject(new Error('输入框不可用'));
        const state = live.inputState;
        if (!state || state.phase !== 'plain') return Promise.reject(new Error('当前输入框不可编辑'));
        const image = arg.image || {};
        const source = image.source || 'draft';

        if (source === 'message') {
          // Chat-history images cannot be rewritten; put the annotated copy into the composer draft.
          let drafts;
          try {
            drafts = conv.createDrafts(live.sessionId, [arg.file], live.ordinary);
          } catch (err) {
            return Promise.reject(err);
          }
          const created = drafts && drafts[0];
          if (!created) return Promise.reject(new Error('创建草稿失败'));
          if (!ia.addAttachments([created.id])) {
            conv.releaseDraftAttachment(created.id);
            return Promise.reject(new Error('输入框正在提交，无法添加图片'));
          }
          return Promise.resolve({
            newId: created.id,
            previewUrl: created.previewUrl,
            name: (created.file && created.file.name) || 'annotated.png'
          });
        }

        const ids = Array.prototype.slice.call(state.attachmentIds || []);
        const idx = ids.indexOf(arg.oldId);
        if (idx < 0) return Promise.reject(new Error('原草稿图片已不存在'));
        let draft;
        try {
          draft = conv.createDrafts(live.sessionId, [arg.file], live.ordinary);
        } catch (err) {
          return Promise.reject(err);
        }
        const created = draft && draft[0];
        if (!created) return Promise.reject(new Error('创建新草稿失败'));
        const newId = created.id;
        try {
          ia.removeAttachment(arg.oldId);
          conv.releaseDraftAttachment(arg.oldId);
          if (!ia.addAttachments([newId])) {
            conv.releaseDraftAttachment(newId);
            throw new Error('输入框正在提交，无法替换');
          }
          const tail = ids.slice(idx + 1);
          if (tail.length) {
            for (let i = 0; i < tail.length; i += 1) ia.removeAttachment(tail[i]);
            if (!ia.addAttachments(tail)) {
              throw new Error('调整图片顺序失败');
            }
          }
        } catch (err) {
          return Promise.reject(err);
        }
        return Promise.resolve({
          newId: newId,
          previewUrl: created.previewUrl,
          name: (created.file && created.file.name) || 'annotated.png'
        });
      }, []);

      const activeImages = viewerState.source === 'message' ? viewerState.images : images;
      if (!viewerState.open || !PortalComponent || !activeImages.length) return null;

      return h(
        PortalComponent,
        null,
        h(ViewerHost, {
          images: activeImages,
          startId: viewerState.startId,
          canEdit: canEdit,
          onRequestClose: handleRequestClose,
          onFinish: handleFinish
        })
      );
    }

    function apply(ctx) {
      ctx.inject(['conversation'], function (conversationCtx) {
        const AnnotatorSlot = function (props) {
          return h(AnnotatorOverlay, Object.assign({}, props, { __ctx: conversationCtx }));
        };
        AnnotatorSlot.displayName = 'ImageAnnotateOverlay';
        ctx.slots.inject('conversation.input.overlay', function () {
          return ctx.slots.register({
            name: 'conversation.input.overlay',
            id: 'image-annotate',
            order: 20,
            label: '图片标注'
          }, AnnotatorSlot);
        });
      });
    }

    return { inject: ['slots'], apply: apply };
