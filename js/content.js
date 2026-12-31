// 관리자 화면(Pages CMS)에서 고친 글과 사진을 페이지에 채운다
// <main data-content="/content/파일.json"> 안에서
//   data-title="구역" 제목, data-text="구역" 글, data-photo="구역.사진칸" 사진

// 빈 줄은 문단 나누기, 한 번 줄바꿈은 같은 문단 안의 줄바꿈
function paragraphs(text) {
  return text.trim().split(/\n\s*\n/).map(part => {
    const p = document.createElement('p');
    part.split('\n').forEach((line, i) => p.append(...(i ? [document.createElement('br')] : []), line));
    return p;
  });
}

async function loadContent(main) {
  const res = await fetch(main.dataset.content, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`내용 로드 실패: ${res.status}`);
  const content = await res.json();

  for (const el of main.querySelectorAll('[data-title]')) {
    el.textContent = content[el.dataset.title]?.title ?? '';
  }
  for (const el of main.querySelectorAll('[data-text]')) {
    el.replaceChildren(...paragraphs(content[el.dataset.text]?.text ?? ''));
  }
  for (const img of main.querySelectorAll('[data-photo]')) {
    const [name, key] = img.dataset.photo.split('.');
    const src = content[name]?.[key];
    if (!src) {
      img.remove(); // 비운 사진 칸은 없애고, 남은 한 장을 크게 보여준다
      continue;
    }
    img.alt = `${content[name].title ?? ''} 사진`.trim();
    img.src = src;
  }
}

const contentMain = document.querySelector('[data-content]');
loadContent(contentMain).catch(error => {
  console.error(error);
  const notice = document.createElement('p');
  notice.className = 'content-error';
  notice.textContent = '내용을 불러오지 못했습니다. 새로고침해 주세요.';
  contentMain.querySelector('.page-head').after(notice);
});
