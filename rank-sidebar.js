/** 계급에 앞서 공무원의 법정 신분과 분류 기준을 표시한다. */
function publicClassification(title) {
  if (['경력직공무원', '특수경력직공무원'].includes(title)) return '국가공무원법상 신분 구분';
  if (title === '부처 내부 직제') return '조직 내 직위 · 계급과 구별';
  if (['일반직 공무원', '연구직공무원', '지도직공무원'].includes(title)) return '경력직 · 일반직';
  if (title === '전문경력관') return '경력직 · 일반직(직위군)';
  if (['초·중등 교원', '교육전문직원', '대학 교원'].includes(title)) return '교육공무원 직명 · 법령상 해당자';
  if (title.startsWith('외무공무원')) return '경력직 · 특정직(외무공무원)';
  return '경력직 · 특정직';
}

/** 법정 계급 및 직제별 상세 설명과 체계 내 위치를 반환한다. */
function rankInfo(system, name, duty, index) {
  const key = system.title + ':' + name;
  const details = civilRankDetails[key] || uniformedRankDetails[key] || extraRankDetails[key] || publicRankDetails[key] || educationRankDetails[key] || foreignRankDetails[key] || {};
  let position = '';
  if (['경찰 · 해양경찰', '소방공무원', '군인', '군무원', '중대범죄수사청 수사관'].includes(system.title)) {
    const higher = system.rows[index - 1]?.[0];
    const lower = system.rows[index + 1]?.[0];
    position = [higher ? '상위 계급: ' + higher : '법정 최상위 계급', lower ? '하위 계급: ' + lower : '법정 최하위 계급'].join(' · ');
  }
  return {
    name, type: system.title, duty, position, website: rankWebsites[system.title], websiteLabel: '관련 공식 사이트', classification: publicClassification(system.title),
    description: details.description || system.note + '에 속하는 항목입니다.',
    duties: details.duties,
    examples: details.examples,
    context: details.context,
    sourceLabel: system.source,
    source: details.source || 'https://www.law.go.kr/법령/' + (system.source.split(' ')[0]),
  };
}

const rankSidebar = document.getElementById('rank-sidebar');
const rankToggle = document.getElementById('rank-toggle');
const rankClose = document.getElementById('rank-close');
const rankContent = document.getElementById('rank-content');
const rankSegments = document.getElementById('rank-segments');
const allRankSystems = [...publicRankSystems, ...rankSystems, ...extraRankSystems, ...educationRankSystems, ...foreignRankSystems];
const segmentGroups = [
  ['신분·직제', ['경력직공무원', '특수경력직공무원', '부처 내부 직제']],
  ['일반직', ['일반직 공무원', '연구직공무원', '지도직공무원', '전문경력관']],
  ['특정직', ['경찰 · 해양경찰', '소방공무원', '중대범죄수사청 수사관', '법관', '검사', '초·중등 교원', '교육전문직원', '대학 교원', '외무공무원 직렬', '외무공무원 대외직명', '외무공무원 직무등급']],
  ['국방', ['군인', '군무원']],
];
const rankSubsegments = document.getElementById('rank-subsegments');
const militaryBranches = document.getElementById('military-branches');
const branches = ['육군', '해군', '공군', '해병대'];
const savedSegment = readPreference('segment', '신분·직제');
const previousGroups = { '공무원 구분': '신분·직제', '행정직제': '신분·직제', '치안·재난': '특정직', '사법': '특정직', '교육': '특정직', '외교': '특정직' };
let activeSegment = Math.max(0, segmentGroups.findIndex(([name]) => name === (previousGroups[savedSegment] || savedSegment)));
let activeSystem = readPreference('system', '');
let activeBranch = readPreference('militaryBranch', '육군');
if (!branches.includes(activeBranch)) activeBranch = '육군';

function selectorButton(parent, title, isActive, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = title;
  button.setAttribute('aria-pressed', String(isActive));
  button.addEventListener('click', action);
  parent.append(button);
}

/** 목록의 높이 전환을 유지하며 펼침 상태와 키보드 접근을 갱신한다. */
function setRankDropdownOpen(dropdown, isOpen) {
  dropdown.querySelector('.rank-dropdown-trigger').setAttribute('aria-expanded', String(isOpen));
  dropdown.querySelector('.rank-dropdown-content').inert = !isOpen;
}

/** 하위 체계를 선택할 때 목록을 재생성하지 않고 부드럽게 접는다. */
function renderRankDropdown(systems, index) {
  let dropdown = rankSubsegments.querySelector('.rank-dropdown');
  if (!dropdown) {
    rankSubsegments.replaceChildren();
    dropdown = document.createElement('div');
    dropdown.className = 'rank-dropdown';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'rank-dropdown-trigger';
    trigger.setAttribute('aria-controls', 'rank-dropdown-content');
    trigger.addEventListener('click', () => {
      setRankDropdownOpen(dropdown, trigger.getAttribute('aria-expanded') !== 'true');
    });
    const content = document.createElement('div');
    content.id = 'rank-dropdown-content';
    content.className = 'rank-dropdown-content';
    const clip = document.createElement('div');
    clip.className = 'rank-dropdown-clip';
    const options = document.createElement('div');
    options.className = 'rank-dropdown-options';
    systems.forEach(title => selectorButton(options, title, title === activeSystem, () => {
      selectRankSegment(index, title);
      trigger.focus({ preventScroll: true });
    }));
    clip.append(options);
    content.append(clip);
    dropdown.append(trigger, content);
    rankSubsegments.append(dropdown);
  }
  const trigger = dropdown.querySelector('.rank-dropdown-trigger');
  trigger.textContent = activeSystem;
  trigger.setAttribute('aria-label', '하위 공직 체계 선택: ' + activeSystem);
  dropdown.querySelectorAll('.rank-dropdown-options button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.textContent === activeSystem));
  });
  setRankDropdownOpen(dropdown, false);
}

/** 선택한 대분류 및 하위 체계를 복원하여 한 목록씩 표시한다. */
function selectRankSegment(index, system = null) {
  activeSegment = index;
  const systems = segmentGroups[index][1];
  activeSystem = systems.includes(system) ? system : systems.includes(activeSystem) ? activeSystem : systems[0];
  writePreference('segment', segmentGroups[index][0]);
  writePreference('system', activeSystem);
  rankSegments.querySelectorAll('button').forEach((button, buttonIndex) => {
    button.setAttribute('aria-pressed', String(buttonIndex === index));
  });
  if (systems.length > 5) {
    renderRankDropdown(systems, index);
  } else {
    rankSubsegments.replaceChildren();
    systems.forEach(title => selectorButton(rankSubsegments, title, title === activeSystem, () => selectRankSegment(index, title)));
  }
  militaryBranches.replaceChildren();
  militaryBranches.hidden = activeSystem !== '군인';
  if (activeSystem === '군인') {
    branches.forEach(branch => selectorButton(militaryBranches, branch, branch === activeBranch, () => {
      activeBranch = branch;
      writePreference('militaryBranch', branch);
      selectRankSegment(index, '군인');
      if (selectedNode?.closest('[data-system="군인"]')) {
        detailContent.querySelector('.detail-type').textContent = activeBranch + ' · 공통 법정 계급';
      }
    }));
  }
  rankContent.querySelectorAll('.rank-section').forEach(section => {
    section.hidden = section.dataset.system !== activeSystem;
    if (section.dataset.system === '군인') {
      section.querySelector('h3').textContent = activeBranch + ' 계급 체계';
    }
  });
  rankSidebar.scrollTop = 0;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    rankContent.animate([{ opacity: 0.3, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 180, easing: 'ease-out' });
  }
}

/** 조직도를 이동하지 않고 계급 패널을 위에 표시한다. */
function setRankSidebar(isOpen) {
  if (document.body.classList.contains('has-ranks') === isOpen) return;
  document.body.classList.toggle('has-ranks', isOpen);
  rankSidebar.inert = !isOpen;
  rankToggle.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) {
    rankClose.focus({ preventScroll: true });
  } else if (rankSidebar.contains(document.activeElement)) {
    rankToggle.focus({ preventScroll: true });
  }
}

/** 계급 항목에 SVG 표지와 내용을 렌더링한다. */
function createRankRow(system, name, duty, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'rank-row';
  const badge = rankBadge(system.title, index);
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 48 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.classList.add('rank-row-icon');
  button.append(icon);
  drawBadge(icon, badge, 0, 3, 48, 18);

  const text = document.createElement('span');
  text.className = 'rank-row-text';
  detailText(text, 'strong', name);
  detailText(text, 'small', duty);
  button.append(text);
  bindDetail(button, rankInfo(system, name, duty, index));
  // 좁은 화면에서는 양쪽 설명이 겹치지 않도록 선택 후 왼쪽 패널만 닫는다.
  function closeOnNarrowScreen() {
    if (window.innerWidth < 800) setRankSidebar(false);
  }
  button.addEventListener('click', closeOnNarrowScreen);
  button.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') closeOnNarrowScreen();
  });
  return button;
}

/** 각 계급 체계의 독립된 목록을 생성한다. */
function renderRankSidebar() {
  segmentGroups.forEach(([name], index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.setAttribute('aria-pressed', String(index === activeSegment));
    button.addEventListener('click', () => selectRankSegment(index));
    rankSegments.append(button);
  });
  const orderedSystems = segmentGroups.flatMap(([, titles]) => titles.map(title => allRankSystems.find(system => system.title === title))).filter(Boolean);
  orderedSystems.forEach(system => {
    const section = document.createElement('section');
    section.className = 'rank-section';
    section.dataset.system = system.title;
    detailText(section, 'h3', system.title);
    detailText(section, 'p', publicClassification(system.title), 'rank-classification');
    detailText(section, 'p', system.title === '군인' ? '육군·해군·공군·해병대 공통 법정 계급입니다. 군별 표지와 보직은 다를 수 있습니다.' : system.note, 'rank-note');
    detailText(section, 'p', system.source, 'rank-system-source');
    const list = document.createElement('div');
    list.className = 'rank-list';
    system.rows.forEach(([name, duty], index) => {
      list.append(createRankRow(system, name, duty, index));
    });
    section.append(list);
    rankContent.append(section);
  });
  selectRankSegment(activeSegment);
}

rankToggle.addEventListener('click', () => setRankSidebar(!document.body.classList.contains('has-ranks')));
rankClose.addEventListener('click', () => setRankSidebar(false));
document.addEventListener('click', event => {
  const path = event.composedPath();
  if (!path.includes(rankSidebar) && !path.includes(rankToggle) && !path.includes(detailSidebar)) setRankSidebar(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !document.body.classList.contains('has-ranks')) return;
  event.stopImmediatePropagation();
  setRankSidebar(false);
}, true);

renderRankSidebar();
