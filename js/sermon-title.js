// 설교 말씀·온라인 사역 공통: 유튜브 제목을 나눈다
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
