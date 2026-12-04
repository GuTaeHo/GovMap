/** 세그먼트의 선택 표시를 클릭 및 드래그에 연동한다. */
function setupSegment(segment) {
  const buttons = Array.from(segment.querySelectorAll('button[aria-pressed]'));
  const indicator = document.createElement('span');
  indicator.className = 'segment-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  segment.append(indicator);
  let gesture = null;
  let suppressClick = false;

  segment.addEventListener('click', event => {
    if (suppressClick && event.isTrusted) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  segment.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !buttons.includes(event.target.closest('button'))) return;
    const first = buttons[0].getBoundingClientRect();
    const last = buttons.at(-1).getBoundingClientRect();
    const vertical = Math.abs(last.top - first.top) > Math.abs(last.left - first.left);
    const center = rect => vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
    gesture = {
      id: event.pointerId,
      start: vertical ? event.clientY : event.clientX,
      first: center(first),
      distance: center(last) - center(first),
      vertical,
      current: buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true'),
      dragging: false,
    };
  });

  window.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const position = gesture.vertical ? event.clientY : event.clientX;
    if (!gesture.dragging) {
      if (Math.abs(position - gesture.start) < 5) return;
      gesture.dragging = true;
      segment.classList.add('is-segment-dragging');
      if (event.isTrusted) segment.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    const index = Math.max(0, Math.min(buttons.length - 1, (position - gesture.first) / gesture.distance * (buttons.length - 1)));
    gesture.current = index;
    segment.style.setProperty('--selection-index', index);
  }, { passive: false });

  function finishGesture(event, canceled = false) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const { dragging, current } = gesture;
    gesture = null;
    if (!dragging) return;
    if (segment.hasPointerCapture(event.pointerId)) segment.releasePointerCapture(event.pointerId);
    segment.classList.remove('is-segment-dragging');
    if (!canceled) {
      // 드래그 종료 직후 브라우저가 생성하는 클릭은 중복 선택으로 처리하지 않는다.
      suppressClick = true;
      buttons[Math.round(current)].click();
      setTimeout(() => { suppressClick = false; }, 0);
    }
    segment.style.removeProperty('--selection-index');
  }

  window.addEventListener('pointerup', event => finishGesture(event));
  window.addEventListener('pointercancel', event => finishGesture(event, true));
}

document.querySelectorAll('.view-controls, .rank-segments').forEach(setupSegment);
