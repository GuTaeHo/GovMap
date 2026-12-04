const svg = document.getElementById('chart');
const ns = 'http://www.w3.org/2000/svg';
const posterWidth = 3760;
const treeWidth = 3200;
let width = posterWidth;
const margin = 64;
const columns = 5;
const gap = 28;
const cardWidth = 326;
const cardHeight = 90;
const childGap = 18;
const rowGap = 30;
const left = 112;

const colors = {
  leader: ['#142c4e', '#ffffff', '#dbe7f5'],
  ministry: ['#e8f1ff', '#164c91', '#345d88'],
  office: ['#e4f4e9', '#196342', '#356b52'],
  agency: ['#fff0df', '#94440f', '#85542e'],
  committee: ['#f1eafb', '#653d91', '#755c92'],
  independent: ['#eef1f5', '#35465d', '#526478'],
  institute: ['#e1eff2', '#245968', '#396975'],
  support: ['#e8edf5', '#334b70', '#526987'],
};

/** SVG 요소를 생성하여 지정된 부모에 추가한다. */
function element(tag, attributes, parent = svg, content) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, value);
  }
  if (content !== undefined) node.textContent = content;
  parent.append(node);
  return node;
}

const lines = element('g', { 'aria-hidden': 'true' });
const cards = element('g', {});

/** 포스터에 텍스트를 표시한다. */
function label(x, y, content, className, extra = {}, parent = cards) {
  return element('text', { x, y, class: className, ...extra }, parent, content);
}

/** 직각 연결선을 표시한다. */
function line(path, isAdvisory = false) {
  element('path', { d: path, class: isAdvisory ? 'connector advisory' : 'connector' }, lines);
}

const typeNames = {
  leader: '행정부 수반 · 총리', ministry: '부', office: '처 · 사무처', agency: '청',
  committee: '위원회 · 회의', independent: '독립기관', institute: '원', support: '보좌기관',
};
const legend = Object.entries(typeNames);

/** 기관 데이터와 상세 설명을 연결한다. */
function institutionInfo(data) {
  const [name, type, duty, children] = data;
  const details = typeof institutionDetails === 'undefined' ? {} : institutionDetails[name] || {};
  const parent = parents.get(name);
  let childNames = children?.map(child => child[0]);
  if (name === institutions.president[0]) {
    childNames = [...institutions.presidential, ...institutions.advisory, institutions.primeMinister].map(child => child[0]);
  }
  if (name === institutions.primeMinister[0]) {
    childNames = [...institutions.primeMinisterAgencies, ...institutions.ministries].map(child => child[0]);
  }
  return {
    name, type: typeNames[type], duty, website: institutionWebsites[name],
    head: details.head || (type === 'ministry' ? '장관 · 국무위원' : ''),
    parent,
    description: details.description || duty.replaceAll(' · ', ' 및 ') + ' 업무를 담당합니다.',
    duties: details.duties,
    children: childNames,
    source: details.source || 'https://www.law.go.kr/법령/정부조직법',
  };
}

/** 소속 및 자문 관계를 상세 설명에서 재사용한다. */
const parents = new Map();
function registerParents(data, parent) {
  if (parent) parents.set(data[0], parent);
  (data[3] || []).forEach(child => registerParents(child, data[0]));
}
institutions.constitutional.forEach(data => registerParents(data));
institutions.independent.forEach(data => registerParents(data, '독립기관'));
institutions.presidential.forEach(data => registerParents(data, '대통령 소속 · 보좌'));
institutions.advisory.forEach(data => registerParents(data, '대통령을 보좌하는 자문 · 심의기관'));
registerParents(institutions.primeMinister, '대통령 보좌');
institutions.primeMinisterAgencies.forEach(data => registerParents(data, '국무총리 소속 · 보좌'));
institutions.ministries.forEach(data => registerParents(data, '대통령 및 국무총리 통할'));


/** 지정된 너비 안에서 텍스트 크기를 조정한다. */
function fitText(node, availableWidth, fontSize) {
  const length = node.getComputedTextLength();
  if (length > availableWidth) node.style.fontSize = fontSize * availableWidth / length + 'px';
}

/** 기관 카드와 업무를 표시한다. */
function card(data, x, y, w = cardWidth) {
  const [name, type, duty] = data;
  const info = institutionInfo(data);
  const [background, foreground, secondary] = colors[type];
  const group = element('g', { 'aria-label': name + ': ' + duty }, cards);
  element('rect', { x, y, width: w, height: cardHeight, rx: 8, fill: background, class: 'node-surface' }, group);
  element('rect', { x: x + 8, y: y + 12, width: 4, height: cardHeight - 24, rx: 2, fill: foreground }, group);
  const nameFont = name.length > 13 ? 18 : 21;
  const badge = institutionBadge(data);
  const badgeWidth = badge.text ? 20 : 42;
  const textX = x + 20 + badgeWidth + 6;
  const textWidth = x + w - textX - 12;
  drawBadge(group, badge, x + 20, y + 9, badgeWidth, 18);
  fitText(label(textX, y + 25, name, 'node-name', { fill: foreground, style: 'font-size:' + nameFont + 'px' }, group), textWidth, nameFont);
  fitText(label(textX, y + 50, duty, 'node-duty', { fill: secondary }, group), textWidth, 16);
  if (info.head) {
    const head = label(textX, y + 73, info.head, 'node-head', { fill: foreground }, group);
    fitText(head, textWidth, 15);
  }
  group.dataset.institutionType = type;
  bindDetail(group, info);
}

/** 각 기관의 하위기관을 독립된 열 안에서 연결한다. */
function branch(data, x, y) {
  card(data, x, y);
  const children = data[3] || [];
  if (!children.length) return cardHeight;
  const rail = x + 15;
  const childX = x + 28;
  const firstY = y + cardHeight + 22;
  line('M ' + rail + ' ' + (y + cardHeight) + ' V ' + (firstY + (children.length - 1) * (cardHeight + childGap) + cardHeight / 2));
  children.forEach((child, index) => {
    const childY = firstY + index * (cardHeight + childGap);
    line('M ' + rail + ' ' + (childY + cardHeight / 2) + ' H ' + childX);
    card(child, childX, childY, cardWidth - 28);
  });
  return cardHeight + 22 + (children.length - 1) * (cardHeight + childGap) + cardHeight;
}

/** 행별 가로 연결선과 전용 왼쪽 세로선을 사용해 교차를 방지한다. */
function grid(data, startY, rail, railStart, isAdvisory = false, layoutLeft = left, layoutColumns = columns) {
  let y = startY;
  let lastBusY = startY;
  for (let offset = 0; offset < data.length; offset += layoutColumns) {
    const row = data.slice(offset, offset + layoutColumns);
    const busY = y - 16;
    lastBusY = busY;
    if (rail !== undefined) {
      line('M ' + rail + ' ' + busY + ' H ' + (layoutLeft + (row.length - 1) * (cardWidth + gap) + cardWidth / 2), isAdvisory);
    }
    let height = 0;
    row.forEach((item, index) => {
      const x = layoutLeft + index * (cardWidth + gap);
      if (rail !== undefined) line('M ' + (x + cardWidth / 2) + ' ' + busY + ' V ' + y, isAdvisory);
      height = Math.max(height, branch(item, x, y));
    });
    y += height + rowGap;
  }
  if (railStart !== undefined) line('M ' + rail + ' ' + railStart + ' V ' + lastBusY, isAdvisory);
  return { bottom: y, lastBusY };
}

/** 섹션 제목과 설명을 표시한다. */
function section(y, title, detail, x = left) {
  label(x, y, title, 'section-title');
  label(x, y + 28, detail, 'caption');
}

/** 공통 포스터 제목을 표시한다. */
function drawHeader() {
  label(margin, 62, 'GOVMAP  /  REPUBLIC OF KOREA', 'eyebrow');
  label(margin, 130, '대한민국 정부 조직도', 'heading');
  label(margin, 170, '국가 권력구조와 중앙행정기관의 소속 관계', 'caption');
  element('path', { d: 'M 64 198 H ' + (width - margin), stroke: '#d4dde7', 'stroke-width': 2 }, cards);
}

/** 기존 포스터 형식의 기관 도표를 표시한다. */
function drawPoster() {
  const center = left + 2 * (cardWidth + gap) + 36;
  const right = center + 3 * (cardWidth + gap) + 36;
  const presidentRail = center - 28;
  const primeRail = right - 28;
  const firstY = 300;

  section(245, '01  입법 · 사법 · 독립기관', '독립된 헌법기관 및 중앙기관', left);
  const constitutionalEnd = grid([...institutions.constitutional, ...institutions.independent], firstY, undefined, undefined, false, left, 2).bottom;

  section(245, '02  대통령', '행정부 수반 · 보좌 및 자문', center);
  card(institutions.president, center, firstY);
  const presidentY = firstY + cardHeight / 2;
  line('M ' + center + ' ' + presidentY + ' H ' + presidentRail);
  section(425, '소속 · 보좌기관', '감사원·특별감찰관의 직무 독립성 보장', center);
  const presidential = grid(institutions.presidential, 484, presidentRail, presidentY, false, center, 3);
  section(presidential.bottom + 8, '자문 및 심의기관', '점선은 자문·심의 관계', center);
  const presidentEnd = grid(institutions.advisory, presidential.bottom + 67, presidentRail, presidential.lastBusY, true, center, 3).bottom;

  section(245, '03  국무총리 · 행정각부', '대통령의 명을 받아 행정기관을 통할', right);
  const primeY = 410;
  card(institutions.primeMinister, right, primeY);
  line('M ' + (center + cardWidth) + ' ' + presidentY + ' H ' + (right + cardWidth / 2) + ' V ' + primeY);
  const primeMiddle = primeY + cardHeight / 2;
  line('M ' + right + ' ' + primeMiddle + ' H ' + primeRail);
  section(535, '국무총리 소속 · 보좌기관', '처 및 주요 합의제 중앙행정기관', right);
  const ministryY = grid(institutions.primeMinisterAgencies, 595, primeRail, undefined, false, right, 5).bottom;
  const agencyCount = institutions.ministries.reduce((count, item) => count + (item[3]?.length || 0), 0);
  section(ministryY + 12, '행정각부  ·  ' + institutions.ministries.length + '개 부 / ' + agencyCount + '개 청', '외청 수에 따른 배치 · 각 부 장관 소속 외청', right);
  // 외청 수가 비슷한 부처를 같은 행에 배치해 불필요한 빈 공간을 줄인다.
  const compactMinistries = [...institutions.ministries].sort((a, b) => (b[3]?.length || 0) - (a[3]?.length || 0));
  const ministryEnd = grid(compactMinistries, ministryY + 72, primeRail, primeMiddle, false, right, 5).bottom;

  return Math.max(constitutionalEnd, presidentEnd, ministryEnd) + 12;
}

const treeMetrics = { cardWidth: 224, cardHeight: 66, gap: 16, levelGap: 34, rowGap: 34 };

/** 기관 및 하위기관이 차지할 트리 영역을 재귀적으로 측정한다. */
function measureTree(data) {
  const children = (data[3] || []).map(measureTree);
  const childrenWidth = children.reduce((total, child) => total + child.width, 0) +
    Math.max(0, children.length - 1) * treeMetrics.gap;
  const childrenHeight = children.length ? Math.max(...children.map(child => child.height)) : 0;
  return {
    data, children, childrenWidth,
    width: Math.max(treeMetrics.cardWidth, childrenWidth),
    height: treeMetrics.cardHeight + (children.length ? treeMetrics.levelGap + childrenHeight : 0),
  };
}

/** 작은 트리 기관 카드를 표시한다. */
function treeCard(data, x, y) {
  const [name, type, duty] = data;
  const info = institutionInfo(data);
  const [background, foreground, secondary] = colors[type];
  const { cardWidth: w, cardHeight: h } = treeMetrics;
  const group = element('g', {}, cards);
  element('rect', { x, y, width: w, height: h, rx: 7, fill: background, class: 'node-surface' }, group);
  element('rect', { x: x + 6, y: y + 9, width: 3, height: h - 18, rx: 1.5, fill: foreground }, group);
  const badge = institutionBadge(data);
  const badgeWidth = badge.text ? 16 : 35;
  const textX = x + 16 + badgeWidth + 5;
  const textWidth = x + w - textX - 9;
  drawBadge(group, badge, x + 16, y + 7, badgeWidth, 16);
  fitText(label(textX, y + 21, name, 'node-name', { fill: foreground, style: 'font-size:17px' }, group), textWidth, 17);
  fitText(label(textX, y + 40, duty, 'node-duty', { fill: secondary, style: 'font-size:12px' }, group), textWidth, 12);
  if (info.head) fitText(label(textX, y + 55, info.head, 'node-head', { fill: foreground, style: 'font-size:11px' }, group), textWidth, 11);
  group.dataset.institutionType = type;
  bindDetail(group, info);
}

/** 부모 중심에서 여러 하위 카드로 직각 연결선을 분기한다. */
function drawTreeSubtree(tree, x, y) {
  const center = x + tree.width / 2;
  treeCard(tree.data, center - treeMetrics.cardWidth / 2, y);
  if (!tree.children.length) return;
  const childY = y + treeMetrics.cardHeight + treeMetrics.levelGap;
  const busY = y + treeMetrics.cardHeight + treeMetrics.levelGap / 2;
  let childX = x + (tree.width - tree.childrenWidth) / 2;
  const centers = [];
  tree.children.forEach(child => {
    centers.push(childX + child.width / 2);
    drawTreeSubtree(child, childX, childY);
    childX += child.width + treeMetrics.gap;
  });
  line('M ' + center + ' ' + (y + treeMetrics.cardHeight) + ' V ' + busY);
  line('M ' + centers[0] + ' ' + busY + ' H ' + centers.at(-1));
  centers.forEach(childCenter => line('M ' + childCenter + ' ' + busY + ' V ' + childY));
}

/** 너비를 초과하는 하위 트리는 다음 행으로 분산한다. */
function packTreeRows(data, availableWidth) {
  const rows = [];
  let row = [];
  let rowWidth = 0;
  data.map(measureTree).forEach(tree => {
    const nextWidth = rowWidth + (row.length ? treeMetrics.gap : 0) + tree.width;
    if (row.length && nextWidth > availableWidth) {
      rows.push(row);
      row = [];
      rowWidth = 0;
    }
    rowWidth += (row.length ? treeMetrics.gap : 0) + tree.width;
    row.push(tree);
  });
  if (row.length) rows.push(row);
  return rows;
}

/** 한 행의 부분 트리를 배치하고 연결점의 좌표를 반환한다. */
function treeRowWidth(row) {
  return row.reduce((total, tree) => total + tree.width, 0) + Math.max(0, row.length - 1) * treeMetrics.gap;
}

function drawTreeRow(row, x, y) {
  return row.map(tree => {
    const center = x + tree.width / 2;
    drawTreeSubtree(tree, x, y);
    x += tree.width + treeMetrics.gap;
    return center;
  });
}

/** 중앙 소속선을 기준으로 좌우에 하위 트리를 배치한다. */
function drawTreeForest(data, x, y, availableWidth, spine = null, spineStart = null, advisory = false) {
  const spineGap = 44;
  const halfWidth = spine === null ? availableWidth : Math.min(spine - x, x + availableWidth - spine) - spineGap / 2;
  const rows = packTreeRows(data, halfWidth);
  let lastBus = y - 13;
  for (let index = 0; index < rows.length; index += spine === null ? 1 : 2) {
    const leftRow = rows[index];
    const rightRow = spine === null ? [] : rows[index + 1] || [];
    const leftX = spine === null ? x + (availableWidth - treeRowWidth(leftRow)) / 2 : spine - spineGap / 2 - treeRowWidth(leftRow);
    const centers = drawTreeRow(leftRow, leftX, y);
    if (spine !== null) {
      centers.push(...drawTreeRow(rightRow, spine + spineGap / 2, y));
      lastBus = y - 13;
      line('M ' + Math.min(spine, ...centers) + ' ' + lastBus + ' H ' + Math.max(spine, ...centers), advisory);
      centers.forEach(center => line('M ' + center + ' ' + lastBus + ' V ' + y, advisory));
    }
    y += Math.max(...[...leftRow, ...rightRow].map(tree => tree.height)) + treeMetrics.rowGap;
  }
  if (spineStart !== null) line('M ' + spine + ' ' + spineStart + ' V ' + lastBus, advisory);
  return { bottom: y, lastBus };
}

/** 분류용 제목을 표시한다. 기관 카드와 달리 소속기관을 의미하지 않는다. */
function treeGroupTitle(x, y, w, title, advisory = false) {
  const center = x + w / 2;
  element('rect', { x: center - 112, y, width: 224, height: 38, rx: 7, fill: '#f4f7fa', stroke: '#acbacb', 'stroke-dasharray': advisory ? '5 4' : 'none' }, cards);
  label(center, y + 24, title, 'caption', { 'text-anchor': 'middle', 'font-weight': 700 });
  return center;
}

/** 대통령과 국무총리를 기준으로 하위 기관들이 가로·세로로 분기하는 조직도를 표시한다. */
function drawTree() {
  section(245, '01  입법부 · 사법부 · 독립기관', '독립된 헌법기관 및 중앙기관');
  const constitutional = drawTreeForest([...institutions.constitutional, ...institutions.independent], left, 300, width - left - margin);
  const presidentY = constitutional.bottom + 76;
  section(constitutional.bottom + 25, '02  행정부', '상위 기관에서 하위 기관으로 분기하는 조직 구조');
  const presidentX = width / 2 - treeMetrics.cardWidth / 2;
  treeCard(institutions.president, presidentX, presidentY);

  const middle = width / 2;
  const presidentGroup = { x: left, width: middle - left - 34 };
  const advisoryGroup = { x: middle + 34, width: width - margin - middle - 34 };
  const groupY = presidentY + treeMetrics.cardHeight + 50;
  const presidentCenter = treeGroupTitle(presidentGroup.x, groupY, presidentGroup.width, '대통령 소속 · 보좌기관');
  const advisoryCenter = treeGroupTitle(advisoryGroup.x, groupY, advisoryGroup.width, '자문 · 심의기관', true);
  const busY = groupY - 24;
  line('M ' + middle + ' ' + busY + ' H ' + presidentCenter + ' V ' + groupY);
  line('M ' + middle + ' ' + busY + ' H ' + advisoryCenter + ' V ' + groupY, true);

  const direct = drawTreeColumn(institutions.presidential, presidentGroup, presidentCenter, groupY);
  const advisory = drawTreeColumn(institutions.advisory, advisoryGroup, advisoryCenter, groupY, true);
  const primeY = Math.max(direct, advisory) + 22;
  // 가운데 간격은 국무총리로 이어지는 전용 세로 연결선에 사용한다.
  line('M ' + middle + ' ' + (presidentY + treeMetrics.cardHeight) + ' V ' + primeY);
  treeCard(institutions.primeMinister, middle - treeMetrics.cardWidth / 2, primeY);
  return drawPrimeTree({ x: left, width: width - left - margin }, middle, primeY) + 12;
}

/** 분류 제목 아래에 하위 트리를 배치한다. */
function drawTreeColumn(data, group, center, groupY, advisory = false) {
  return drawTreeForest(data, group.x, groupY + 77, group.width, center, groupY + 38, advisory).bottom;
}

/** 국무총리의 소속기관과 행정각부를 하나의 소속선으로 연결한다. */
function drawPrimeTree(group, center, groupY) {
  const start = groupY + treeMetrics.cardHeight;
  section(start + 42, '국무총리 소속 · 보좌기관', '처 및 합의제 중앙행정기관', group.x);
  const agencies = drawTreeForest(institutions.primeMinisterAgencies, group.x, start + 100, group.width, center, start);
  section(agencies.bottom + 20, '행정각부 · ' + institutions.ministries.length + '개 부', '소속 외청은 각 부처 카드 아래에 분기', group.x);
  return drawTreeForest(institutions.ministries, group.x, agencies.bottom + 78, group.width, center, agencies.lastBus).bottom;
}

/** 조직도 높이에 맞춰 SVG 표시 영역을 확정한다. */
function finishChart(y) {
  svg.setAttribute('viewBox', '0 0 ' + width + ' ' + (y + margin));
}

/** 선택한 레이아웃으로 SVG를 다시 구성한다. */
function renderChart(isTree = false) {
  width = isTree ? treeWidth : posterWidth;
  lines.replaceChildren();
  cards.replaceChildren();
  drawHeader();
  const y = isTree ? drawTree() : drawPoster();
  finishChart(y);
  restoreDetailSelection();
  applyLegendHighlight();
  document.dispatchEvent(new CustomEvent('chart-layout-changed', { detail: { isTree } }));
}

const posterView = document.getElementById('poster-view');
const treeView = document.getElementById('tree-view');
posterView.addEventListener('click', () => {
  if (posterView.getAttribute('aria-pressed') === 'true') return;
  posterView.setAttribute('aria-pressed', 'true');
  treeView.setAttribute('aria-pressed', 'false');
  writePreference('view', 'poster');
  renderChart(false);
});
treeView.addEventListener('click', () => {
  if (treeView.getAttribute('aria-pressed') === 'true') return;
  posterView.setAttribute('aria-pressed', 'false');
  treeView.setAttribute('aria-pressed', 'true');
  writePreference('view', 'tree');
  renderChart(true);
});

const legendDock = document.getElementById('legend-dock');
let activeLegendType = null;
let activeLegendIndex = 0;

/** 현재 선택된 기관 유형의 카드를 강조하고 이동할 노드를 반환한다. */
function applyLegendHighlight() {
  const nodes = [...svg.querySelectorAll('[data-institution-type]')];
  const matching = nodes.filter(node => node.dataset.institutionType === activeLegendType);
  nodes.forEach(node => {
    const matches = node.dataset.institutionType === activeLegendType;
    node.classList.toggle('is-highlighted', matches);
    node.classList.remove('is-highlight-target');
    if (matches) {
      const color = activeLegendType === 'leader' ? '#142c4e' : colors[activeLegendType][1];
      node.style.setProperty('--highlight-color', color);
    }
  });
  if (!matching.length) return null;
  activeLegendIndex %= matching.length;
  const target = matching[activeLegendIndex];
  target.classList.add('is-highlight-target');
  return target;
}

/** 직접 탐색 시 범례의 선택과 기관 배경 강조를 해제한다. */
function clearLegendHighlight() {
  if (activeLegendType === null) return;
  activeLegendType = null;
  activeLegendIndex = 0;
  legendDock.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', 'false'));
  applyLegendHighlight();
}

document.addEventListener('chart-manual-scroll', clearLegendHighlight);

/** 범례를 누르면 같은 유형의 다음 기관을 찾아 부드럽게 이동한다. */
function selectLegend(type) {
  if (activeLegendType === type) {
    activeLegendIndex++;
  } else {
    activeLegendType = type;
    activeLegendIndex = 0;
  }
  legendDock.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.type === type));
  });
  const node = applyLegendHighlight();
  if (node) document.dispatchEvent(new CustomEvent('chart-focus-node', { detail: { node } }));
}

legend.forEach(([type, name]) => {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'legend-item';
  item.dataset.type = type;
  item.setAttribute('aria-pressed', 'false');
  item.title = name + ' 기관으로 이동';
  item.style.setProperty('--legend-accent', type === 'leader' ? '#142c4e' : colors[type][1]);
  item.style.setProperty('--legend-tint', type === 'leader' ? '#dbe7f5' : colors[type][0]);
  const swatch = document.createElement('i');
  swatch.style.background = colors[type][0];
  swatch.style.borderColor = colors[type][1];
  item.append(swatch, name);
  item.addEventListener('click', () => selectLegend(type));
  legendDock.append(item);
});
const savedTreeView = readPreference('view', 'poster') === 'tree';
posterView.setAttribute('aria-pressed', String(!savedTreeView));
treeView.setAttribute('aria-pressed', String(savedTreeView));
renderChart(savedTreeView);
