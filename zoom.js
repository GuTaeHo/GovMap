(() => {
  const viewport = document.getElementById('viewport');
  const chart = document.getElementById('chart');
  const controls = document.querySelector('.zoom-controls');
  const zoomOut = document.getElementById('zoom-out');
  const zoomIn = document.getElementById('zoom-in');
  const zoomFit = document.getElementById('zoom-fit');
  const zoomLevel = document.getElementById('zoom-level');
  let { width, height } = chart.viewBox.baseVal;
  const zoomStep = 1.25;
  const pinchSensitivity = 0.01;
  const dragThreshold = 5;
  const minZoom = 1;
  const maxScale = 2.5;
  let zoom = minZoom;
  let fitScale = 1;
  let drag = null;
  let dragged = false;
  let gestureZoom = null;
  let focusFrame = 0;
  let focusScrolling = false;
  let focusReleaseFrame = 0;

  /** 전체 보기 대비 최대 확대 배율을 반환한다. */
  function maxZoom() {
    return Math.max(minZoom, maxScale / fitScale);
  }

  /** 지정된 화면 좌표의 SVG 위치를 유지하면서 확대·축소한다. */
  function setZoom(nextZoom, x = viewport.getBoundingClientRect().left + viewport.clientWidth / 2, y = viewport.getBoundingClientRect().top + viewport.clientHeight / 2) {
    const before = chart.getBoundingClientRect();
    const anchorX = (x - before.left) / before.width;
    const anchorY = (y - before.top) / before.height;
    zoom = Math.max(minZoom, Math.min(nextZoom, maxZoom()));
    chart.style.width = width * fitScale * zoom + 'px';
    chart.style.height = height * fitScale * zoom + 'px';

    const after = chart.getBoundingClientRect();
    viewport.scrollLeft += after.left + anchorX * after.width - x;
    viewport.scrollTop += after.top + anchorY * after.height - y;
    zoomLevel.value = Math.round(zoom * 100) + '%';
    zoomOut.disabled = zoom === minZoom;
    zoomIn.disabled = zoom === maxZoom();
    viewport.classList.toggle('is-zoomable', zoom > minZoom);
  }

  /** 진행 중인 기관 이동 전환을 중단한다. */
  function cancelFocusMotion() {
    if (focusFrame) cancelAnimationFrame(focusFrame);
    if (focusReleaseFrame) cancelAnimationFrame(focusReleaseFrame);
    focusFrame = 0;
    focusReleaseFrame = 0;
    focusScrolling = false;
  }

  /** 기관의 중앙을 향해 확대와 스크롤을 함께 보간한다. */
  function focusNode(node) {
    cancelFocusMotion();
    focusScrolling = true;
    const box = node.querySelector('.node-surface').getBBox();
    const startZoom = zoom;
    const startLeft = viewport.scrollLeft;
    const startTop = viewport.scrollTop;
    const desiredScale = Math.min(1, viewport.clientWidth / (box.width * 2));
    const targetZoom = Math.min(maxZoom(), Math.max(zoom, desiredScale / fitScale));
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420;
    const started = performance.now();
    const render = now => {
      const progress = duration ? Math.min(1, (now - started) / duration) : 1;
      const eased = progress * progress * (3 - 2 * progress);
      setZoom(startZoom + (targetZoom - startZoom) * eased);
      const rect = chart.getBoundingClientRect();
      const viewportRect = viewport.getBoundingClientRect();
      const scale = rect.width / width;
      const targetLeft = viewport.scrollLeft + rect.left + (box.x + box.width / 2) * scale - viewportRect.left - viewport.clientWidth / 2;
      const targetTop = viewport.scrollTop + rect.top + (box.y + box.height / 2) * scale - viewportRect.top - viewport.clientHeight / 2;
      viewport.scrollLeft = startLeft + (targetLeft - startLeft) * eased;
      viewport.scrollTop = startTop + (targetTop - startTop) * eased;
      if (progress < 1) {
        focusFrame = requestAnimationFrame(render);
      } else {
        focusFrame = 0;
        // 마지막 프레임의 스크롤 이벤트까지 자동 이동으로 간주한다.
        focusReleaseFrame = requestAnimationFrame(() => {
          focusScrolling = false;
          focusReleaseFrame = 0;
        });
      }
    };
    focusFrame = requestAnimationFrame(render);
  }

  /** 화면 크기에 맞춰 전체 조직도가 표시되는 배율을 계산한다. */
  function fit() {
    cancelFocusMotion();
    ({ width, height } = chart.viewBox.baseVal);
    const style = getComputedStyle(viewport);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    fitScale = Math.min((viewport.clientWidth - 1) / width, (viewport.clientHeight - padding - 1) / height);
    setZoom(minZoom);
    viewport.scrollTo(0, 0);
  }

  zoomOut.addEventListener('click', () => { cancelFocusMotion(); setZoom(zoom / zoomStep); });
  zoomIn.addEventListener('click', () => { cancelFocusMotion(); setZoom(zoom * zoomStep); });
  zoomFit.addEventListener('click', fit);

  /** 핀치가 조직도 영역에서 시작했는지 확인한다. */
  function isChartGesture(event) {
    if (viewport.contains(event.target)) return true;
    if (event.target !== document.body && event.target !== document.documentElement) return false;
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return false;
    return viewport.contains(document.elementFromPoint(event.clientX, event.clientY));
  }

  // 페이지 전체에서 브라우저 핀치 확대를 차단하고 지도 영역에서만 자체 배율을 변경한다.
  document.addEventListener('wheel', event => {
    cancelFocusMotion();
    if (!event.ctrlKey) return;
    event.preventDefault();
    if (!isChartGesture(event) || event.deltaY === 0 || gestureZoom !== null) return;
    const factor = Math.exp(-event.deltaY * pinchSensitivity);
    setZoom(zoom * factor, event.clientX, event.clientY);
  }, { capture: true, passive: false });

  // Safari는 핀치 배율을 별도의 제스처 이벤트로 전달한다.
  document.addEventListener('gesturestart', event => {
    cancelFocusMotion();
    event.preventDefault();
    gestureZoom = isChartGesture(event) ? zoom : null;
  }, { capture: true, passive: false });

  document.addEventListener('gesturechange', event => {
    event.preventDefault();
    if (gestureZoom === null) return;
    setZoom(gestureZoom * event.scale, event.clientX, event.clientY);
  }, { capture: true, passive: false });

  document.addEventListener('gestureend', event => {
    event.preventDefault();
    gestureZoom = null;
  }, { capture: true, passive: false });

  viewport.addEventListener('pointerdown', event => {
    cancelFocusMotion();
    dragged = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || zoom === minZoom) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: viewport.scrollLeft,
      top: viewport.scrollTop,
      started: false,
    };
  });

  viewport.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.started) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < dragThreshold) return;
      drag.started = true;
      dragged = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('is-dragging');
    }
    event.preventDefault();
    viewport.scrollLeft = drag.left - (event.clientX - drag.x);
    viewport.scrollTop = drag.top - (event.clientY - drag.y);
  });

  function endDrag() {
    drag = null;
    viewport.classList.remove('is-dragging');
  }
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('lostpointercapture', endDrag);
  // 드래그 종료 시 생성되는 클릭은 카드 선택이나 빈 공간 닫기로 전달하지 않는다.
  viewport.addEventListener('click', event => {
    if (!dragged) return;
    dragged = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  viewport.addEventListener('scroll', () => {
    if (!focusScrolling) document.dispatchEvent(new Event('chart-manual-scroll'));
  });
  document.addEventListener('chart-focus-node', event => focusNode(event.detail.node));
  function fitLayout(isTree) {
    fit();
    if (isTree) {
      setZoom(Math.max(minZoom, viewport.clientWidth / width / fitScale));
      viewport.scrollTo(0, 0);
    }
  }
  document.addEventListener('chart-layout-changed', event => fitLayout(event.detail.isTree));
  document.getElementById('poster-stage').addEventListener('transitionend', event => {
    if (event.propertyName === 'right' && zoom === minZoom && !document.body.classList.contains('has-detail')) fit();
  });
  window.addEventListener('resize', fit);
  fitLayout(document.getElementById('tree-view').getAttribute('aria-pressed') === 'true');
  controls.hidden = false;
})();
