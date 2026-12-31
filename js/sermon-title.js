// 홈·설교 말씀·온라인 사역 공통: 유튜브 제목을 나누고, 설교 목록의 한 칸을 만든다

const SHORTS = '1분 말씀';

// "[출애굽기 강해 12] 광야의 로스쿨 | 출 20:1-17 | 2026.12.27 주일예배 | 더브릿지커뮤니티교회"
function parseTitle(text) {
  // 자모가 풀린 한글을 합치고 해시태그를 뺀다
  const [title, ...rest] = text.normalize().replace(/#\S+/g, '').split('|').map(part => part.trim());
  return {
    name: title.replace(/^\[.+?\]\s*/, ''),
    series: title.match(/^\[(.+?)\]/)?.[1],
    passage: rest.find(part => /^[가-힣].*\d\s*(:|장|편)/.test(part)) || ''
  };
}

function add(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function sermonItem(card) {
  const { name, series, passage } = parseTitle(card.title);
  const item = document.createElement('li');
  const link = add(item, 'a', '');
  link.href = card.url;
  link.target = '_blank';
  link.rel = 'noopener';

  const image = add(link, 'span', '');
  image.className = 'sermon-image';
  if (card.series === SHORTS) {
    // 쇼츠 썸네일은 대부분 검은 화면이라 재생 표시로 대신한다
    image.classList.add('is-short');
    add(image, 'i', '').className = 'fas fa-play';
  } else {
    const thumb = add(image, 'img', '');
    thumb.loading = 'lazy';
    thumb.alt = '';
    thumb.src = card.thumb;
  }

  const text = add(link, 'div', '');
  add(text, 'small', series || card.series);
  add(text, 'h3', name);
  add(text, 'p', [passage, card.date].filter(Boolean).join(' · '));
  return item;
}
