// 모든 페이지에서 쓰는 공통 스크립트: 헤더·푸터 로드, 모바일 메뉴, 헤더 그림자

// 공통 HTML 조각을 불러와 지정한 영역에 넣는다
async function loadPartial(id, url) {
  const target = document.getElementById(id);
  if (!target) return;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} 로드 실패: ${res.status}`);
  target.innerHTML = await res.text();
}

function initHeader() {
  const header = document.querySelector('.site-header');
  const toggle = header.querySelector('.menu-toggle');
  const menu = header.querySelector('.site-menu');

  // 지금 보고 있는 페이지 표시
  for (const link of menu.querySelectorAll('a')) {
    if (link.pathname !== location.pathname) continue;
    link.setAttribute('aria-current', 'page');
    link.closest('.menu-group').classList.add('is-current');
  }

  // 모바일 메뉴 (768px 이하)
  function setMenuOpen(open) {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }

  toggle.addEventListener('click', () => setMenuOpen(!menu.classList.contains('is-open')));
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) setMenuOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    setMenuOpen(false);
    if (menu.contains(document.activeElement)) document.activeElement.blur(); // PC 펼침 메뉴도 닫기
  });
  // 화면을 넓히면 모바일 메뉴 닫기
  window.matchMedia('(min-width: 769px)').addEventListener('change', () => setMenuOpen(false));

  // 스크롤하면 헤더에 그림자
  const updateShadow = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
  window.addEventListener('scroll', updateShadow, { passive: true });
  updateShadow();
}

loadPartial('header', '/header.html').then(initHeader).catch(console.error);
loadPartial('footer', '/footer.html').catch(console.error);
