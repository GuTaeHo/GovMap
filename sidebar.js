const detailSidebar = document.getElementById('detail-sidebar');
const detailContent = document.getElementById('detail-content');
const detailClose = document.getElementById('detail-close');
const posterStage = document.getElementById('poster-stage');
let selectedNode = null;
let contentAnimation = null;

/** 상세 설명 패널에 텍스트 요소를 추가한다. */
function detailText(parent, tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

/** 설명의 개별 항목을 구분하여 표시한다. */
function detailSection(title, value) {
  if (!value || (Array.isArray(value) && value.length === 0)) return;
  const section = document.createElement('section');
  detailContent.append(section);
  detailText(section, 'h3', title);
  if (Array.isArray(value)) {
    const list = document.createElement('ul');
    section.append(list);
    value.forEach(item => detailText(list, 'li', item));
  } else {
    detailText(section, 'p', value);
  }
}

/** 기관장, 소속 및 계급 위치를 하나의 정보 카드에 표시한다. */
function detailMetadata(info) {
  const entries = [
    ['기관장 · 직급', info.head],
    ['소속 · 관계', info.parent],
    ['신분 · 분류', info.classification],
    ['체계 내 위치', info.position],
  ].filter(([, value]) => value);
  if (!entries.length) return;
  const list = document.createElement('dl');
  list.className = 'detail-meta';
  entries.forEach(([title, value]) => {
    const row = document.createElement('div');
    detailText(row, 'dt', title);
    detailText(row, 'dd', value);
    list.append(row);
  });
  detailContent.append(list);
}

/** 하위기관은 요약하고 필요한 경우 목록을 펼쳐 확인할 수 있게 한다. */
function detailChildren(children) {
  if (!children?.length) return;
  const details = document.createElement('details');
  details.className = 'detail-children';
  detailText(details, 'summary', '하위기관 ' + children.length + '개');
  const list = document.createElement('ul');
  children.forEach(child => detailText(list, 'li', child));
  details.append(list);
  detailContent.append(details);
}

/** 선택 항목의 핵심 정보와 근거 자료를 표시한다. */
function renderDetail(info) {
  detailContent.replaceChildren();
  const isRank = Boolean(info.position || info.examples || info.context);
  detailSidebar.querySelector('.detail-header span').textContent = isRank ? '직제 · 계급 안내' : '기관 안내';
  detailText(detailContent, 'span', info.type === '군인' ? activeBranch + ' · 공통 법정 계급' : info.type, 'detail-type');
  const titleRow = document.createElement('div');
  titleRow.className = 'detail-title-row';
  detailContent.append(titleRow);
  detailText(titleRow, 'h2', info.name).id = 'detail-title';
  if (info.website) {
    const link = document.createElement('a');
    link.className = 'detail-website';
    link.href = info.website;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = info.websiteLabel || '공식 홈페이지 열기';
    link.setAttribute('aria-label', link.title);
    link.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 5h6v6M19 5l-9 9M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';
    titleRow.append(link);
  }
  detailText(detailContent, 'p', info.duty, 'detail-summary');
  detailMetadata(info);
  detailSection(isRank ? '직제 · 계급 소개' : '기관 소개', info.description);
  detailSection('주요 업무', info.duties);
  if (info.examples?.length) detailSection('대표 직위 · 업무 예시', info.examples.join(' · '));
  if (info.context) detailText(detailContent, 'p', info.context, 'detail-note');
  detailChildren(info.children);
  if (info.source) {
    const source = document.createElement('a');
    source.className = 'detail-source';
    source.href = info.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = '근거 · ' + (info.sourceLabel || '공식 법령 및 기관 정보') + ' ↗';
    detailContent.append(source);
  }
}

/** 선택 항목의 정보와 소속기관을 표시하여 오른쪽 패널을 연다. */
function openDetail(node, info) {
  const wasOpen = document.body.classList.contains('has-detail');
  if (wasOpen && selectedNode === node) return;
  selectedNode?.classList.remove('is-selected');
  selectedNode = node;
  node.classList.add('is-selected');
  renderDetail(info);
  detailSidebar.scrollTop = 0;
  detailSidebar.inert = false;
  document.body.classList.add('has-detail');
  contentAnimation?.cancel();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    contentAnimation = detailContent.animate([
      { opacity: 0, transform: 'translateX(' + (wasOpen ? 12 : 22) + 'px) scale(0.986)', filter: 'blur(2px)' },
      { opacity: 1, transform: 'translateX(-2px) scale(1)', filter: 'blur(0)', offset: 0.76 },
      { opacity: 1, transform: 'translateX(0) scale(1)', filter: 'blur(0)' },
    ], {
      duration: wasOpen ? 300 : 380,
      easing: 'cubic-bezier(0.22, 0.82, 0.28, 1)',
    });
  }
  if (!wasOpen) detailClose.focus({ preventScroll: true });
}

/** 사용자가 읽던 위치와 선택한 항목의 초점을 복원한다. */
function closeDetail() {
  if (!document.body.classList.contains('has-detail')) return;
  document.body.classList.remove('has-detail');
  detailSidebar.inert = true;
  contentAnimation?.cancel();
  selectedNode?.classList.remove('is-selected');
  selectedNode?.focus({ preventScroll: true });
  selectedNode = null;
}

/** SVG 항목을 마우스와 키보드로 선택할 수 있도록 연결한다. */
function bindDetail(node, info) {
  node.classList.add('interactive-node');
  node.setAttribute('tabindex', '0');
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', info.name + ' 상세 설명');
  node.dataset.detailKey = info.type + ':' + info.name;
  node.addEventListener('click', () => openDetail(node, info));
  node.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openDetail(node, info);
  });
}

/** 레이아웃이 바뀌어도 사이드바 내용과 선택된 기관을 유지한다. */
function restoreDetailSelection() {
  if (!selectedNode) return;
  const key = selectedNode.dataset.detailKey;
  selectedNode = Array.from(document.querySelectorAll('[data-detail-key]')).find(node => node.dataset.detailKey === key) || null;
  selectedNode?.classList.add('is-selected');
}

detailClose.addEventListener('click', closeDetail);
posterStage.addEventListener('click', event => {
  if (!event.target.closest('.interactive-node, button, .view-controls, .zoom-controls')) closeDetail();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeDetail();
});
