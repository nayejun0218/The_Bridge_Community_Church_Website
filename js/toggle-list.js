// 설교·주보 페이지 공통: 처음에는 카드 일부만 보이고, 화살표 버튼으로 펼치고 접는 목록

const VISIBLE_CARDS = 4;

// 제목, 화살표 버튼, 카드 영역의 HTML
function toggleListHTML(title, gridClass) {
  return `
    <div class="sermon-section-title-wrap">
      <div class="sermon-section-title">${title}</div>
      <button class="toggle-btn" aria-label="더보기"><span class="toggle-arrow">▼</span></button>
    </div>
    <hr class="section-divider">
    <div class="${gridClass}"></div>
  `;
}

function setupToggleList(grid, button) {
  const cards = grid.children;
  if (cards.length <= VISIBLE_CARDS) {
    button.style.display = 'none';
    grid.style.maxHeight = 'none';
    return;
  }

  let expanded = false;

  // 카드 count개가 보이는 데 필요한 높이
  function heightOf(count) {
    const { gap: gapText, gridTemplateColumns } = getComputedStyle(grid);
    const gap = parseFloat(gapText) || 0;
    const perRow = gridTemplateColumns.split(' ').length;
    const rows = Math.ceil(count / perRow);
    const cardHeight = cards[0].getBoundingClientRect().height || 250; // 줄이 많으면 소수점 차이도 쌓인다
    return rows * cardHeight + (rows - 1) * gap + 20;
  }

  function update() {
    grid.style.maxHeight = `${heightOf(expanded ? cards.length : VISIBLE_CARDS)}px`;
    button.setAttribute('aria-label', expanded ? '접기' : '더보기');
    button.classList.toggle('open', expanded);
  }

  button.addEventListener('click', () => {
    expanded = !expanded;
    update();
  });
  window.addEventListener('resize', update);
  document.fonts.ready.then(update); // 글꼴이 바뀌면 카드 높이도 달라지므로 다시 계산
  update();
}
