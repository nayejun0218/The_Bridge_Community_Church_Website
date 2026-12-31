# 더브릿지커뮤니티교회 홈페이지

빌드 과정이 없는 정적 사이트(HTML·CSS·순수 JS)입니다. Vercel로 배포하며 주소는 https://www.tbcc.or.kr 입니다.
README.md와 CSS_CLEANUP_GUIDE.md에는 지금과 다른 경로와 설명이 섞여 있으니, 실제 코드를 기준으로 판단합니다.

## 명령어

```bash
npm install      # 최초 1회
npm run dev      # http://localhost:3000
```

자동 테스트와 린트는 없습니다. 변경 사항은 브라우저에서 직접 확인합니다.

## 구조

| 경로 | 내용 |
|---|---|
| `index.html` | 홈 |
| `header.html`, `footer.html` | 모든 페이지가 `fetch`로 불러오는 공통 조각. 메뉴는 `header.html`에서 수정. |
| `main.js` | 공통 JS: 헤더·푸터 로드, 모바일 메뉴, 현재 페이지 표시, 스크롤 그림자 |
| `js/home.js` | 홈 전용: 첫 화면의 이번 주 말씀, 지난 주일예배 말씀 넘기기, 1분 말씀 목록, 지금 하는 강해 이름 |
| `js/location-map.js` | 오시는 길 지도. 네이버 지도 Client ID를 넣는 곳 |
| `js/copy-account.js` | 온라인 헌금·선교지 사역의 계좌번호 복사 버튼 |
| `js/sermon-title.js` | 홈·설교 말씀·온라인 사역 공통. 유튜브 제목을 제목·시리즈·본문으로 나누고, 설교 목록의 한 칸을 만드는 함수 |
| `content/`, `images/upload/` | 관리자 화면(Pages CMS)이 고치는 글과 사진. 고칠 수 있는 칸은 `.pages.yml`에서 정함 |
| `page/church-intro/` | `pastor` 담임목사, `faq` 교회 소개(자주 묻는 질문), `history` 역사, `preview` 미리보기 |
| `page/sermon/` | `sermon` 설교, `bulletin` 주보 |
| `page/ministry/` | `worship` 예배, `online` 온라인 사역, `volunteer` 선교지 사역 |
| `page/contact/` | `contact` 연락처, `location` 오시는 길, `offering` 헌금 |
| `sermons.json`, `bulletins.json` | 자동 생성되는 설교(YouTube)·주보(Google Drive) 데이터 |
| `scripts/` | 데이터 갱신, 사이트맵 생성, `fill_content.mjs`(관리자 화면의 글·사진을 HTML에 써 넣음) |
| `server_simple.js` | 로컬 개발 전용 서버 |

### CSS

- `style/style.css`: 전체 공통, 헤더, 푸터, 하위 페이지 제목·탭(`.page-head`, `.page-tabs`). 모든 페이지에서 사용
- 테마 색은 남색과 주황입니다. `style/style.css` 맨 위의 변수(`--navy`, `--navy-light`, `--orange`, `--orange-light`, `--orange-soft`, `--cream`, `--sky`)를 쓰고, 색상값을 직접 적지 않습니다. 홈에서는 넓은 면을 남색·하늘로 채우고, 주황은 아이콘·버튼 같은 포인트에만 씁니다.
- `style/info.css`: 홈과 모든 하위 페이지 공통. 그 위에 `style/intro.css`는 교회/소개, `style/archive.css`는 말씀/주보와 홈(설교 목록), `style/home.css`는 홈에서만 사용
- `images/upload/`: 교회/소개에 쓰는 화면용 사진과 관리자 화면에서 올린 사진. 원본은 `images/preview/`, `images/history/`, `images/pastor.jpg`. 홈 담임목사 사진만 `images/intro/`에 있음
- 같은 선택자가 여러 파일과 미디어 쿼리에 반복되므로, 수정 전에 `style/` 전체에서 검색합니다.

## 작업 규칙

- 작업은 `With_Claude` 브랜치에서 합니다. `main`에는 직접 커밋하지 않습니다.
- 커밋과 푸시는 요청받았을 때만 하고, 커밋 메시지는 한국어로 짧게 씁니다.
- 요청받은 범위만 수정합니다. 프레임워크나 새 라이브러리는 먼저 상의합니다.
- 교회 정보(주소, 연락처, 계좌, 예배 시간, 성경 구절, 인물 약력)는 추측해서 쓰거나 임의로 바꾸지 않습니다.
- 내부 링크와 파일 경로는 `/`로 시작하는 절대 경로를 씁니다.
- 새 스타일은 인라인 `style` 대신 `style/`의 CSS 파일에 넣습니다.
- 화면을 바꾸면 PC와 모바일(375px) 크기에서 확인합니다. 모바일 메뉴 기준은 768px 이하입니다.
- `.env`의 내용을 출력하거나 커밋하지 않습니다.

## 주의할 점

- **CSS·JS·이미지 캐시:** `vercel.json`이 1년 `immutable` 캐시를 지정합니다. CSS·JS를 수정해 배포할 때는 모든 HTML의 `?v=날짜`를 새 값으로 함께 바꿉니다. 이미지는 버전 표시가 없으므로 바꿀 때 파일 이름을 새로 짓습니다.
- **JSON 직접 수정 금지:** `sermons.json`과 `bulletins.json`은 GitHub Actions가 매일 23:17(KST, 몇 시간 늦을 수 있음)에 다시 생성해, 바뀐 내용이 있으면 `main`에 푸시합니다. 수정이 필요하면 `scripts/`를 고칩니다.
- **데이터 스크립트 로컬 실행:** 스크립트가 `.env`를 읽지 않습니다. 필요하면 `node --env-file=.env scripts/<파일>`로 실행하고 diff를 확인합니다.
- **로컬과 배포의 차이:** 로컬 서버는 없는 경로에도 `index.html`을 200으로 반환해 깨진 링크가 드러나지 않습니다. `/sermon` 같은 짧은 주소는 `vercel.json`에만 있어 로컬에서는 홈이 나옵니다.

## 여러 곳을 함께 고쳐야 하는 작업

- **교회 정보 변경:** 전화번호, 주소, 계좌, 주일예배 시간은 `content/church.json`에서 고치고 `npm run fill-content`를 실행합니다. 교회 역사·오시는 길 알림·자주 묻는 질문의 문장 속 주소와 `js/location-map.js`의 좌표는 따로 고칩니다.
- **페이지 추가·이름 변경:** `header.html` 메뉴, 같은 메뉴에 속한 모든 페이지의 탭(`.page-tabs`), `scripts/generate_sitemap.mjs`의 목록, `sitemap.xml`, 필요하면 `vercel.json`과 다른 페이지의 링크.
  `npm run generate-sitemap`은 `robots.txt`도 덮어쓰며, 사이트맵 주소가 `www` 없는 주소로 바뀌므로 diff를 확인합니다.
- **관리자 화면에서 고치는 글·사진:** 교회/소개, 예배/사역, 안내/문의 페이지와 홈·푸터의 연락처는 HTML이 아니라 `content/*.json`을 고친 뒤 `npm run fill-content`를 실행합니다. HTML에서 `data-fill`, `data-set`, `<!-- fill:… -->` 표시가 있는 곳은 이 명령이 덮어씁니다. 관리자 화면에서 저장하면 `.github/workflows/apply-content.yml`이 같은 명령을 실행하고, 올린 사진을 긴 변 1600px로 줄입니다.
- **관리자 화면에서 고칠 칸 추가:** `content/*.json`, `.pages.yml`, HTML의 표시를 함께 고칩니다. `.pages.yml`에 없는 칸은 저장할 때 JSON에서 지워집니다.
- **설교 시리즈 추가:** 코드를 고치지 않습니다. `scripts/update_sermons.mjs`가 유튜브 채널의 재생목록을 읽어, 제목이 `[○○ 강해 시리즈]` 형식인 것을 자동으로 추가합니다. 홈의 '성경 강해 시리즈' 안내는 가장 최신 강해로 자동으로 바뀝니다. 홈 첫 화면은 `[주일예배 말씀]` 재생목록의 최신 설교이고, '지난 주일예배 말씀'은 그다음 10편입니다.
  강해가 아닌 재생목록을 추가하려면 `scripts/update_sermons.mjs`와 `page/sermon/sermon.html`의 `OTHER_SERIES`를 함께 고칩니다.
- **주보 추가:** 코드를 고치지 않습니다. 구글 드라이브 주보 폴더(하위 폴더 포함)에 `2027-01-03-주보.pdf`처럼 날짜로 시작하는 PDF를 올리면, 주보 페이지에 그 연도 목록이 자동으로 생깁니다.
