/** 별, 꽃, 마름모 등의 작은 계급 표지를 SVG 도형으로 표시한다. */
function badgeMark(parent, shape, x, y, size, color) {
  const mark = element('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + size / 20 + ')', fill: color }, parent);
  if (shape === 'star') {
    element('path', { d: 'M 0 -10 2.9 -3 9.5 -3.1 4.5 1.5 6 8.5 0 4.5 -6 8.5 -4.5 1.5 -9.5 -3.1 -2.9 -3 Z' }, mark);
  } else if (shape === 'flower' || shape === 'sun') {
    const petals = shape === 'flower' ? 5 : 6;
    for (let index = 0; index < petals; index++) {
      element('ellipse', { cx: 0, cy: -6, rx: 3.5, ry: 5, transform: 'rotate(' + index * 360 / petals + ')' }, mark);
    }
    element('circle', { cx: 0, cy: 0, r: 3.1, fill: '#fff' }, mark);
    element('circle', { cx: 0, cy: 0, r: 1.8 }, mark);
  } else if (shape === 'bud') {
    element('path', { d: 'M 0 -9 Q 8 -3 5 4 L 0 9 -5 4 Q -8 -3 0 -9 Z' }, mark);
    element('path', { d: 'M -7 2 Q -8 9 0 10 Q 8 9 7 2', fill: 'none', stroke: color, 'stroke-width': 2 }, mark);
  } else if (shape === 'water') {
    element('path', { d: 'M 0 -10 7 -6 7 2 0 6 -7 2 -7 -6 Z' }, mark);
    element('path', { d: 'M -7 4 Q -7 10 0 10 Q 7 10 7 4', stroke: color, fill: 'none', 'stroke-width': 2 }, mark);
  } else if (shape === 'diamond') {
    element('path', { d: 'M 0 -9 7 0 0 9 -7 0 Z' }, mark);
  } else if (shape === 'chevron') {
    element('path', { d: 'M -9 3 0 -5 9 3', fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linejoin': 'round' }, mark);
  } else if (shape === 'bar') {
    element('rect', { x: -7, y: -3, width: 14, height: 6, rx: 1.5 }, mark);
  }
}

/** 단순화한 계급 표시를 기관 종류와 법정 계급별로 반환한다. */
function rankBadge(system, index) {
  if (system === '경찰 · 해양경찰' || system === '소방공무원') {
    const police = system === '경찰 · 해양경찰';
    const shape = index < 8 ? (police ? 'flower' : 'sun') : (police ? 'bud' : 'water');
    const count = index < 4 ? 4 - index : index < 8 ? 8 - index : 12 - index;
    return { shape, count, color: police ? '#b18a32' : '#bc6334', ring: index < 4 };
  }
  if (system === '군인') {
    if (index < 5) return { shape: 'star', count: 5 - index, color: '#aa842d' };
    if (index < 8) return { shape: 'flower', count: 8 - index, color: '#a48430' };
    if (index < 12) return { shape: 'diamond', count: index === 11 ? 1 : 11 - index, color: index === 11 ? '#aa842d' : '#6a788b' };
    if (index < 16) return { shape: 'chevron', count: 16 - index, color: '#56754b' };
    return { shape: 'bar', count: 20 - index, color: '#56754b' };
  }
  if (system === '중대범죄수사청 수사관') return { text: index === 0 ? '장' : String(index), color: '#526987' };
  if (system === '전문경력관') return { text: ['가', '나', '다'][index], color: '#526987' };
  if (system.startsWith('외무공무원')) return { text: '외', color: '#526987' };
  if (['연구직공무원', '지도직공무원', '초·중등 교원', '교육전문직원', '경력직공무원', '특수경력직공무원'].includes(system)) {
    return { text: { 연구직공무원: '연', 지도직공무원: '지', '초·중등 교원': '교', 교육전문직원: '교', 경력직공무원: '직', 특수경력직공무원: '직' }[system], color: '#526987' };
  }
  if (system === '법관' || system === '검사' || system === '대학 교원') {
    return { text: { 법관: '법', 검사: '검', '대학 교원': '교' }[system], color: '#526987' };
  }
  return { text: system === '일반직 공무원' ? (index === 0 ? '고위' : String(index)) : String(index + 1), color: '#526987' };
}

/** 기관 유형용 상징 배지를 반환하며, 계급이 있는 기관은 해당 계급 표지를 사용한다. */
function institutionBadge(data) {
  const [name, type] = data;
  if (name === '경찰청' || name === '해양경찰청') return rankBadge('경찰 · 해양경찰', 0);
  if (name === '소방청') return rankBadge('소방공무원', 0);
  const symbols = { leader: '★', ministry: '부', office: '처', agency: '청', committee: '위', independent: '독', institute: '원', support: '실' };
  return { text: symbols[type], color: colors[type][1], light: type === 'leader' };
}

/** 정식 제복 규격이 아닌 식별용 배지를 카드 내부에 그린다. */
function drawBadge(parent, badge, x, y, w, h) {
  const group = element('g', { class: 'rank-badge', 'aria-hidden': 'true', 'pointer-events': 'none' }, parent);
  if (badge.text) {
    const size = Math.min(h, 18);
    const cx = x + w - size / 2;
    const cy = y + h / 2;
    element('path', {
      d: 'M ' + (cx - size / 2) + ' ' + (cy - size / 2) + ' H ' + (cx + size / 2) + ' V ' + (cy + size * 0.12) + ' Q ' + cx + ' ' + (cy + size * 0.8) + ' ' + (cx - size / 2) + ' ' + (cy + size * 0.12) + ' Z',
      fill: badge.color, opacity: badge.light ? 0.95 : 0.94,
    }, group);
    element('text', { x: cx, y: cy + 3, 'text-anchor': 'middle', 'font-size': badge.text.length > 1 ? 7 : 10, 'font-weight': 750, fill: badge.light ? '#142c4e' : '#fff' }, group, badge.text);
    return;
  }
  const markSize = Math.min(h - 4, (w - 2) / badge.count - 2, 12);
  const step = markSize + 2;
  const start = x + w - markSize / 2 - (badge.count - 1) * step;
  for (let index = 0; index < badge.count; index++) {
    const cx = start + index * step;
    const cy = y + h / 2;
    if (badge.ring) element('circle', { cx, cy, r: markSize * 0.59, fill: 'none', stroke: badge.color, 'stroke-width': 0.8 }, group);
    badgeMark(group, badge.shape, cx, cy, markSize * (badge.ring ? 0.76 : 1), badge.color);
  }
}
