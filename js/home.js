// 홈 화면 스크립트: 배너, 설교·1분 말씀 슬라이더, 스크롤 효과

const SERMON_PAGE = '/page/sermon/sermon.html';
const MAX_SUNDAY_CARDS = 10;
const MAX_SHORTS_CARDS = 12;

/* ---------- 배너 ---------- */

function initBanner() {
  const slider = document.querySelector('.hero-banner-slider');
  const banners = slider.querySelectorAll('.hero-banner');
  const dots = slider.querySelectorAll('.nav-dot');
  let current = 0;
  let timer = null;

  function show(index) {
    current = index;
    banners.forEach((banner, i) => banner.classList.toggle('active', i === index));
    dots.forEach((dot, i) => dot.classList.toggle('active', i === index));
  }

  function stop() {
    clearInterval(timer);
  }

  function start() {
    stop();
    timer = setInterval(() => show((current + 1) % banners.length), 7000);
  }

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      show(i);
      start();
    });
  });

  // 마우스를 올리면 자동 넘김을 잠시 멈춤
  slider.addEventListener('mouseenter', stop);
  slider.addEventListener('mouseleave', start);
  start();
}

/* ---------- 카드 슬라이더 (버튼, 드래그, 휠) ---------- */

function sermonCardHTML(card, hoverText) {
  return `
    <a href="${card.url}" target="_blank" class="sermon-card-link">
      <div class="sermon-card">
        <div class="sermon-thumb-wrap">
          <img class="sermon-thumb" src="${card.thumb}" alt="썸네일" draggable="false">
          <img class="youtube-logo" src="/images/logo/youtube-logo.png" alt="YouTube Logo" draggable="false">
        </div>
        <div class="sermon-info">
          <div class="sermon-title">${card.title}</div>
          <div class="sermon-date">${card.date}</div>
        </div>
        <span class="hover-text">${hoverText}</span>
      </div>
    </a>
  `;
}

function moreCardHTML({ icon, title, description }) {
  return `
    <a href="${SERMON_PAGE}" class="sermon-card-link more-card-link">
      <div class="sermon-card more-card">
        <div class="more-card-content">
          <div class="more-icon">${icon}</div>
          <div class="more-title">${title}<br>더 보러가기</div>
          <div class="more-description">${description}</div>
        </div>
      </div>
    </a>
  `;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const pointOf = e => e.touches?.[0] ?? e.changedTouches?.[0] ?? e;

function createSlider(containerId, cardsHTML) {
  const DRAG_THRESHOLD = 5; // 5px 이상 움직여야 드래그로 판단
  const container = document.getElementById(containerId);
  const prevButton = container.previousElementSibling;
  const nextButton = container.nextElementSibling;

  container.innerHTML = `<div class="bible-series-slider-track">${cardsHTML}</div>`;
  const track = container.firstElementChild;

  let index = 0;       // 맨 왼쪽에 보이는 카드 번호
  let offset = 0;      // 현재 이동 거리(px)
  let dragStart = null;
  let dragged = false; // 클릭과 드래그 구분
  let snapTimer = null;

  // 카드 하나를 넘길 때 움직이는 거리(카드 사이 간격 포함)
  const cardWidth = () => track.children[1].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
  const cardsPerPage = () => Math.max(1, Math.floor(container.clientWidth / cardWidth() + 0.05));
  const maxIndex = () => Math.max(0, track.children.length - cardsPerPage());

  function render(position, transition) {
    track.style.transition = transition;
    track.style.transform = `translateX(${-position}px)`;
  }

  function setIndex(newIndex) {
    index = clamp(newIndex, 0, maxIndex());
    prevButton.disabled = index === 0;
    nextButton.disabled = index >= maxIndex();
  }

  function goTo(newIndex, transition = 'transform 0.5s ease-in-out') {
    setIndex(newIndex);
    offset = index * cardWidth();
    render(offset, transition);
  }

  prevButton.addEventListener('click', () => goTo(index - 1));
  nextButton.addEventListener('click', () => goTo(index + 1));
  window.addEventListener('resize', () => goTo(index, 'none'));

  // 드래그
  function startDrag(e) {
    const { pageX, pageY } = pointOf(e);
    dragStart = { x: pageX, y: pageY };
    dragged = false;
  }

  function moveDrag(e) {
    if (!dragStart) return;
    if (e.cancelable) e.preventDefault(); // 드래그 중 페이지 스크롤 방지

    const { pageX, pageY } = pointOf(e);
    const deltaX = pageX - dragStart.x;
    if (!dragged && Math.hypot(deltaX, pageY - dragStart.y) <= DRAG_THRESHOLD) return;
    dragged = true;
    container.classList.add('dragging');

    // 양 끝을 넘어가면 덜 움직이게 해서 저항감을 준다
    const target = index - Math.round(deltaX / cardWidth());
    const atEdge = (deltaX > 0 && target <= 0) || (deltaX < 0 && target >= maxIndex());
    render(index * cardWidth() - deltaX * (atEdge ? 0.3 : 1), 'none');
  }

  function endDrag(e) {
    if (!dragStart) return;
    const deltaX = pointOf(e).pageX - dragStart.x;
    dragStart = null;
    container.classList.remove('dragging');
    if (dragged) goTo(index - Math.round(deltaX / cardWidth()));
  }

  container.addEventListener('mousedown', startDrag);
  container.addEventListener('touchstart', startDrag, { passive: true });
  document.addEventListener('mousemove', moveDrag);
  document.addEventListener('touchmove', moveDrag, { passive: false });
  document.addEventListener('mouseup', endDrag);
  document.addEventListener('touchend', endDrag);

  // 링크 자체가 끌려가거나, 드래그를 끝낼 때 링크가 열리는 것을 막는다
  container.addEventListener('dragstart', e => e.preventDefault());
  container.addEventListener('click', e => {
    if (dragged) e.preventDefault();
  });

  // 휠: 바로 움직이고, 멈추면 가장 가까운 카드에 맞춘다
  container.addEventListener('wheel', e => {
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    offset = clamp(offset + delta, 0, maxIndex() * cardWidth());
    render(offset, 'none');
    setIndex(Math.round(offset / cardWidth()));

    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => goTo(index, 'transform 0.3s ease-out'), 150);
  }, { passive: false });

  goTo(0);
}

async function initSermonSliders() {
  const res = await fetch('/sermons.json');
  if (!res.ok) throw new Error(`설교 데이터 로드 실패: ${res.status}`);
  const sermons = await res.json(); // 최신순으로 정렬되어 있음

  // 세 번째 배너: 가장 최신 강해
  const latest = sermons.find(card => card.series.endsWith('강해'));
  if (latest) document.getElementById('current-series').textContent = `${latest.series} 진행중`;

  const cardsOf = (name, count, hoverText) => sermons
    .filter(card => card.series === name)
    .slice(0, count)
    .map(card => sermonCardHTML(card, hoverText))
    .join('');

  createSlider('sermon-cards', cardsOf('주일예배 말씀', MAX_SUNDAY_CARDS, '말씀 바로가기')
    + moreCardHTML({ icon: '📖', title: '주일예배 말씀', description: '전체 설교 보기' }));
  createSlider('shorts-cards', cardsOf('1분 말씀', MAX_SHORTS_CARDS, '쇼츠 바로가기')
    + moreCardHTML({ icon: '🎬', title: '1분 말씀', description: '전체 쇼츠 보기' }));
}

/* ---------- 실행 ---------- */

initBanner();
initSermonSliders().catch(console.error);

['sunday-series-title', 'shorts-series-title'].forEach(id => {
  document.getElementById(id).addEventListener('click', () => {
    window.location.href = SERMON_PAGE;
  });
});

// 화면 맨 위 스크롤 진행 막대
window.addEventListener('scroll', () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  document.getElementById('scroll-progress').style.width = `${(window.scrollY / scrollable) * 100}%`;
});

// 스크롤 애니메이션 라이브러리
if (window.AOS) AOS.init({ duration: 800, once: true });
