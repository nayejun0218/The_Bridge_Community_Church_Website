// 모든 페이지에서 쓰는 공통 스크립트: 헤더·푸터 로드, 모바일 메뉴, 헤더 그림자

// 공통 HTML 조각을 불러와 지정한 영역에 넣는다
async function loadPartial(id, url) {
  const target = document.getElementById(id);
  if (!target) return;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} 로드 실패: ${res.status}`);
  target.innerHTML = await res.text();
}

// 모바일 메뉴 (768px 이하)
function initMobileMenu() {
  const hamburger = document.querySelector('.hamburger-menu');
  const navLinks = document.querySelector('.nav-links');
  const overlay = document.querySelector('.mobile-menu-overlay');
  const dropdowns = document.querySelectorAll('.dropdown');
  const isMobile = () => window.innerWidth <= 768;

  function setMenuOpen(open) {
    [hamburger, navLinks, overlay].forEach(el => el.classList.toggle('active', open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (!open) dropdowns.forEach(dropdown => dropdown.classList.remove('active'));
  }

  hamburger.addEventListener('click', () => {
    setMenuOpen(!navLinks.classList.contains('active'));
  });

  // 메뉴 바깥(어두운 배경 포함)을 누르면 닫기
  document.addEventListener('click', e => {
    if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) setMenuOpen(false);
  });

  dropdowns.forEach(dropdown => {
    // 상위 메뉴: 누른 것만 펼치고 나머지는 접기
    dropdown.querySelector('a').addEventListener('click', e => {
      if (!isMobile()) return;
      e.preventDefault();
      dropdowns.forEach(other => {
        other.classList.toggle('active', other === dropdown && !dropdown.classList.contains('active'));
      });
    });

    // 하위 메뉴: 페이지로 이동하면서 메뉴 닫기
    dropdown.querySelectorAll('.dropdown-menu a').forEach(link => {
      link.addEventListener('click', () => {
        if (isMobile()) setMenuOpen(false);
      });
    });
  });
}

// 스크롤하면 헤더 그림자를 진하게
window.addEventListener('scroll', () => {
  const header = document.querySelector('header');
  if (header) header.style.boxShadow = window.scrollY > 10 ? '0 2px 8px rgba(44,62,80,0.13)' : '';
});

loadPartial('header', '/header.html').then(initMobileMenu).catch(console.error);
loadPartial('footer', '/footer.html').catch(console.error);
