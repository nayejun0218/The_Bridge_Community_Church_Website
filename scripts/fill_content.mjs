// content/*.json의 글과 사진을 HTML에 써 넣는다. (npm run fill-content)
// 관리자 화면(Pages CMS)에서 저장하면 .github/workflows/apply-content.yml이 자동으로 실행한다.
//
// HTML에서 쓰는 표시
//   <p data-fill="파일.칸">            안의 글을 바꾼다 (줄바꿈은 <br>)
//   <a data-set="href:파일.칸">        속성값을 바꾼다
//   <!-- fill:이름 인자 --> … <!-- /fill -->   아래 blocks의 함수가 만든 HTML로 바꾼다
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const OFFERING_ICONS = { 주일헌금: 'fa-church', 십일조: 'fa-wheat-alt', 감사헌금: 'fa-heart', 선교헌금: 'fa-globe-asia' };

const escape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attribute = text => escape(text).replace(/"/g, '&quot;');
const lines = text => escape(text.trim()).replace(/\n/g, '<br>');

/* ----- 내용 읽기 ----- */

const content = Object.fromEntries(
  readdirSync(join(ROOT, 'content'))
    .filter(file => file.endsWith('.json'))
    .map(file => [file.replace('.json', ''), JSON.parse(readFileSync(join(ROOT, 'content', file), 'utf8').replace(/\r\n/g, '\n'))])
);

// 기본 정보에서 만들어 쓰는 값
const { church } = content;
const mapQuery = encodeURIComponent(church.street);
Object.assign(church, {
  address: `${church.street} ${church.room ?? ''}`.trim(),
  buildingNote: church.building ? `(${church.building})` : '',
  shortAddress: `${church.street.replace('특별자치시', '')} ${church.room ?? ''} ${church.building ? `(${church.building})` : ''}`.replace(/ +/g, ' ').trim(),
  tel: `tel:${church.phone}`,
  mailto: `mailto:${church.email}`,
  naverMap: `https://map.naver.com/p/search/${mapQuery}`,
  kakaoMap: `https://map.kakao.com/link/search/${mapQuery}`,
  sunday: `일요일 ${church.sundayTime}`,
  homeSunday: `주일예배 ${church.sundayTime}`,
  holderLine: `예금주 ${church.holder}`,
  bankAccount: `${church.bank} ${church.account}`,
  offeringLabel: `헌금 계좌 · ${church.bank}`,
});
church.locationShare = `${church.address} ${church.buildingNote}`.trim() + ' 위치와 교통편, 주차 정보를 확인하실 수 있습니다.';
church.locationDescription = `더브릿지커뮤니티교회 찾아오시는 길 안내입니다. ${church.locationShare}`;

function get(key) {
  const value = key.split('.').reduce((object, name) => object?.[name], content);
  if (value === undefined || value === null) throw new Error(`content에 없는 칸입니다: ${key}`);
  return value;
}

/* ----- 여러 줄을 만드는 함수 ----- */

// 빈 줄마다 문단을 나눈다. "# "으로 시작하는 줄은 소제목
function paragraphs(text, className) {
  return text.trim().split(/\n[ \t]*\n\s*/).flatMap(part => {
    const [first, ...rest] = part.split('\n');
    const heading = first.startsWith('# ');
    const body = heading ? rest.join('\n') : part;
    return [
      ...(heading ? [`<h4>${escape(first.slice(2).trim())}</h4>`] : []),
      ...(body.trim() ? [`<p${className ? ` class="${className}"` : ''}>${lines(body)}</p>`] : []),
    ];
  });
}

// 같은 사진이면 원래 태그(사진 설명 포함)를 그대로 둔다
function photo(src, title, old, lazy = true) {
  if (!/^\/images\/[\w./-]+$/.test(src) || !existsSync(join(ROOT, src))) throw new Error(`사진 파일이 없습니다: ${src}`);
  const same = (old.match(/<img [^>]*>/g) ?? []).find(tag => tag.includes(`src="${src}"`));
  return same ?? `<img class="photo" src="${src}" alt="${attribute(title)} 사진"${lazy ? ' loading="lazy"' : ''}>`;
}

const indent = list => list.map(line => `  ${line}`);

function channel([href, logo, name, key]) {
  return [
    '<li>',
    `  <a href="${href}" target="_blank" rel="noopener" class="channel">`,
    `    <img src="/images/logo/${logo}" alt="" width="44" height="44">`,
    '    <div>',
    `      <h3>${name}<i class="fas fa-arrow-right" aria-hidden="true"></i></h3>`,
    `      <p>${lines(content.online[key])}</p>`,
    '    </div>',
    '  </a>',
    '</li>',
  ];
}

const CHANNELS = [
  ['https://www.youtube.com/@TheBridgeCommunity__Church/videos', 'youtube-logo.png', '유튜브', 'youtube'],
  ['https://www.instagram.com/thebridgecommunity__church/', 'instagram_logo.png', '인스타그램', 'instagram'],
  ['https://blog.naver.com/atomnkt', 'naverblog_logo.png', '네이버 블로그', 'blog'],
];

const blocks = {
  paragraphs: ([key, className]) => paragraphs(get(key), className),

  // 구역의 사진 한두 장
  photos([key, eager], old) {
    const { title, photo1, photo2 } = get(key);
    return [photo1, photo2].filter(Boolean).map(src => photo(src, title, old, !eager));
  },

  photo: ([key, title], old) => [photo(get(key), title, old, false)],

  career: () => content.pastor.career.flatMap(({ when, what, now }) => [
    now ? '<div class="is-now">' : '<div>',
    `  <dt>${escape(when)}</dt>`,
    `  <dd>${lines(what)}</dd>`,
    '</div>',
  ]),

  questions: () => content.faq.groups.flatMap(({ name, questions }) => [
    `<div class="question-group" data-name="${attribute(name)}">`,
    ...questions.flatMap(({ question, answer }) => indent([
      '<details name="faq">',
      `  <summary>${escape(question)}<i class="fas fa-chevron-down" aria-hidden="true"></i></summary>`,
      '  <div class="answer">',
      ...indent(indent(paragraphs(answer))),
      '  </div>',
      '</details>',
    ])),
    '</div>',
  ]),

  'history-bridge': () => content.history.steps.map(({ date, title }, i) =>
    `<li><a href="#step-${i + 1}"><strong>${escape(date)}</strong><span>${escape(title)}</span></a></li>`),

  'history-steps': (_, old) => content.history.steps.flatMap(({ date, title, text, photo1, photo2, extra }, i) => {
    const photos = [photo1, photo2].filter(Boolean).map(src => photo(src, title, old));
    let side = [];
    if (photos.length) side = ['<div class="history-photos">', ...indent(photos), '</div>'];
    else if (extra === 'channels') side = ['<ul class="history-channels">', ...indent(CHANNELS.flatMap(channel)), '</ul>'];
    return [
      `<section class="history-step${side.length ? '' : ' is-text'}" id="step-${i + 1}">`,
      ...indent(side),
      '  <div class="reading">',
      `    <p class="step-date">${escape(date)}</p>`,
      `    <h2>${escape(title)}</h2>`,
      ...indent(indent(paragraphs(text))),
      ...(extra === 'directions' ? ['    <a class="info-button" href="/page/contact/location.html">오시는 길</a>'] : []),
      '  </div>',
      '</section>',
    ];
  }),

  meetings: () => [{ name: '주일 예배', days: ['일'], when: church.sunday }, ...(content.worship.meetings ?? [])].flatMap(({ name, days, when }) => [
    '<li>',
    `  <h3>${escape(name)}</h3>`,
    `  <div class="week-days" aria-hidden="true">${DAYS.map(day => `<span${days?.includes(day) ? ' class="on"' : ''}>${day}</span>`).join('')}</div>`,
    `  <p class="week-time">${escape(when)}</p>`,
    '</li>',
  ]),

  // 교회 이름은 좁은 화면에서 '더브릿지'와 '커뮤니티교회'로 줄이 나뉘게 한다
  missions: () => content.mission.places.flatMap(({ place, people }) => [
    '<li>',
    `  <h3>${escape(place)}</h3>`,
    `  <p>${lines(people).replace('더브릿지커뮤니티', '더브릿지<wbr>커뮤니티')}</p>`,
    '</li>',
  ]),

  senders: () => content.offering.senders.flatMap(({ kind, example }) => [
    '<div>',
    `  <dt><i class="fas ${OFFERING_ICONS[kind] ?? 'fa-hand-holding-heart'}" aria-hidden="true"></i>${escape(kind)}</dt>`,
    `  <dd>${escape(example)}</dd>`,
    '</div>',
  ]),
};

/* ----- HTML에 써 넣기 ----- */

function fill(html) {
  return html
    .replace(/^( *)<!-- fill:(\S+)(.*?) -->\n([\s\S]*?)^ *<!-- \/fill -->/gm, (_, space, name, args, old) => {
      if (!blocks[name]) throw new Error(`모르는 표시입니다: fill:${name}`);
      const made = blocks[name](args.trim().split(' ').filter(Boolean), old);
      return [`<!-- fill:${name}${args} -->`, ...made, '<!-- /fill -->'].map(line => space + line).join('\n');
    })
    .replace(/(<(\w+)\b[^>]*\sdata-fill="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/g, (_, open, tag, key, close) => open + lines(get(key)) + close)
    .replace(/<[^>]*\sdata-set="([^":]+):([^"]+)"[^>]*>/g, (tag, name, key) =>
      tag.replace(new RegExp(`(\\s${name}=")[^"]*"`), (_, start) => `${start}${attribute(get(key))}"`));
}

const pages = readdirSync(join(ROOT, 'page'), { recursive: true }).filter(file => file.endsWith('.html')).map(file => join('page', file));
const results = ['index.html', 'footer.html', ...pages].map(file => {
  const before = readFileSync(join(ROOT, file), 'utf8');
  try {
    return [file, before, fill(before)];
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
});

// 모두 성공했을 때만 저장한다. 하나라도 잘못되면 홈페이지는 이전 내용으로 남는다
for (const [file, before, after] of results) {
  if (before === after) continue;
  writeFileSync(join(ROOT, file), after);
  console.log(`고침: ${file}`);
}
