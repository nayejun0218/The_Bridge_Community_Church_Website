// 홈: 이번 주 말씀, 지난 주일예배 말씀, 1분 말씀, 지금 하는 강해 이름

const SUNDAY = '주일예배 말씀';
const SUNDAY_COUNT = 10;
const SHORTS_COUNT = 6;

// 화살표를 누르면 한 칸씩 넘긴다. 손가락·트랙패드로는 그냥 밀면 된다
function initSlideButtons(list, box) {
  const [prev, next] = box.children;
  const step = () => list.children[1].offsetLeft - list.children[0].offsetLeft;

  function update() {
    prev.disabled = list.scrollLeft < 5;
    next.disabled = list.scrollLeft > list.scrollWidth - list.clientWidth - 5;
  }

  prev.addEventListener('click', () => list.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => list.scrollBy({ left: step(), behavior: 'smooth' }));
  list.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  box.hidden = false;
  update();
}

// 첫 화면. 제목이 긴 주에는 글자를 줄인다
function showLatest(card) {
  const { name, series, passage } = parseTitle(card.title);
  const title = document.getElementById('latest-title');
  title.textContent = name;
  title.classList.toggle('is-long', name.length > 9);
  title.classList.toggle('is-longer', name.length > 18);
  document.getElementById('latest-info').textContent = [series, passage, card.date].filter(Boolean).join(' · ');
  document.getElementById('latest-link').href = card.url;
}

async function loadSermons() {
  const res = await fetch('/sermons.json');
  if (!res.ok) throw new Error(`설교 데이터 로드 실패: ${res.status}`);
  const sermons = await res.json(); // 최신순으로 정렬되어 있음

  const expository = sermons.find(card => card.series.endsWith('강해'));
  if (expository) document.getElementById('current-series').textContent = expository.series;

  const [latest, ...past] = sermons.filter(card => card.series === SUNDAY);
  if (latest) showLatest(latest);
  if (past.length > 1) {
    const list = document.getElementById('sunday-list');
    list.replaceChildren(...past.slice(0, SUNDAY_COUNT).map(sermonItem));
    initSlideButtons(list, document.getElementById('sunday-buttons'));
  }

  const shorts = sermons.filter(card => card.series === SHORTS).slice(0, SHORTS_COUNT).map(sermonItem);
  document.getElementById('shorts-list').append(...shorts);
  document.getElementById('shorts-section').hidden = shorts.length === 0;
}

// 불러오는 동안 기본 문구가 잠깐 보였다 바뀌지 않게 가려 둔다
const latestBox = document.getElementById('latest');
latestBox.classList.add('is-loading');
loadSermons().catch(console.error).finally(() => latestBox.classList.remove('is-loading'));
