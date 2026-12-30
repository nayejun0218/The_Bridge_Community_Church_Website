import fetch from 'node-fetch';
import { writeFileSync } from 'fs';

// 이 채널의 재생목록을 읽어 설교 시리즈를 자동으로 찾는다
const CHANNEL_HANDLE = '@TheBridgeCommunity__Church';

// 강해가 아니지만 함께 가져올 재생목록: [재생목록 이름]의 대괄호 안 글자 → 홈페이지에 쓰는 이름
const OTHER_SERIES = {
  '주일예배 말씀': '주일예배 말씀', // 홈에만 표시
  '1분 말씀': '1분 말씀',
  '특별 주일 설교': '특별주일 설교',
};

const YT_KEY = process.env.YT_API_KEY;

// YouTube API에서 모든 페이지의 항목을 가져온다. 하나라도 실패하면 오류를 내서 기존 데이터를 지킨다
async function fetchAll(resource, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  url.search = new URLSearchParams({ maxResults: '50', ...params, key: YT_KEY });

  const items = [];
  let pageToken;
  do {
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const res = await fetch(url);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`YouTube API 오류(${resource}): ${data.error?.message || res.status}`);
    }
    items.push(...(data.items || []));
    pageToken = data.nextPageToken;
  } while (pageToken);

  return items;
}

// "[출애굽기 강해 시리즈] | 더브릿지커뮤니티교회" → "출애굽기 강해". 가져오지 않을 재생목록이면 null
function seriesNameOf(playlistTitle) {
  const label = playlistTitle.match(/^\s*\[(.+?)\]/)?.[1].trim();
  if (!label) return null;
  const name = label.replace(/\s*시리즈$/, '');
  return name.endsWith('강해') ? name : OTHER_SERIES[label] ?? null;
}

async function fetchPlaylists() {
  const [channel] = await fetchAll('channels', { part: 'id', forHandle: CHANNEL_HANDLE });
  if (!channel) throw new Error(`채널을 찾을 수 없습니다: ${CHANNEL_HANDLE}`);

  const playlists = await fetchAll('playlists', { part: 'snippet', channelId: channel.id });
  return playlists.flatMap(({ id, snippet }) => {
    const series = seriesNameOf(snippet.title);
    console.log(series ? `📂 ${series}` : `➖ 제외: ${snippet.title}`);
    return series ? [{ id, series }] : [];
  });
}

async function fetchPlaylistItems(playlistId, series) {
  const items = await fetchAll('playlistItems', { part: 'snippet,contentDetails', playlistId });

  return items.map(({ snippet, contentDetails }) => {
    const videoId = contentDetails?.videoId || snippet?.resourceId?.videoId;
    const title = snippet?.title || '';
    // 제목에 날짜가 없을 때 쓰는 날짜. 예배 영상은 재생목록에 늦게 추가해도 순서가 맞도록 영상 공개일을 쓴다
    const addedAt = snippet?.publishedAt || '';
    const published = series === '1분 말씀' ? addedAt : contentDetails?.videoPublishedAt || addedAt;

    // 제목에서 날짜 추출 (2025.06.29 형식)
    const titleDateMatch = title.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    let date = '';
    let sortDate = published; // 정렬용 기본값

    if (titleDateMatch) {
      // 제목에서 날짜를 찾았으면 사용
      const [, year, month, day] = titleDateMatch;
      date = `${year}.${month.padStart(2,'0')}.${day.padStart(2,'0')}`;
      // 정렬용 날짜도 제목 날짜로 설정
      sortDate = `${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}T09:00:00Z`;
    } else {
      // 제목에 날짜가 없으면 위에서 정한 날짜 사용
      const d = new Date(published);
      date = isNaN(d) ? '' :
        `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
      sortDate = published;
    }

    // Private video나 삭제된 영상 필터링
    const invalidTitles = [
      'Private video',
      'Deleted video',
      '[Private video]',
      '[Deleted video]',
      'This video is unavailable',
      'Video unavailable'
    ];

    // 제목이 유효하지 않은 경우 null 반환 (나중에 필터링됨)
    if (!title || title.trim() === '') {
      console.log(`⚠️  빈 제목 영상 필터링: ${videoId}`);
      return null;
    }

    // 금지된 제목들과 일치하는지 확인
    const titleLower = title.toLowerCase();
    if (invalidTitles.some(invalidTitle =>
      titleLower.includes(invalidTitle.toLowerCase())
    )) {
      console.log(`⚠️  유효하지 않은 영상 필터링: ${title} (${videoId})`);
      return null;
    }

    return {
      url: `https://youtu.be/${videoId}`,
      thumb: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      title,
      date,
      // 원본 발행 시각(정렬용) - 제목 날짜 우선
      publishedAt: sortDate,
      series,
    };
  });
}

async function updateSermons() {
  console.log('🚀 YouTube API를 통해 설교 데이터를 업데이트합니다...');

  if (!YT_KEY) {
    console.error('❌ YouTube API 키가 설정되지 않았습니다.');
    process.exit(1);
  }

  try {
    const playlists = await fetchPlaylists();
    if (playlists.length === 0) throw new Error('설교 재생목록을 찾지 못했습니다.');

    const results = await Promise.all(playlists.map(p => fetchPlaylistItems(p.id, p.series)));

    // 하나의 배열로 합치고 null 값 필터링 후 원본 발행 시각 기준 최신순 정렬(안정적)
    const all = results
      .flat()
      .filter(item => item !== null) // null 값 제거
      .sort((a, b) => {
        const ta = Date.parse(a.publishedAt || 0) || 0;
        const tb = Date.parse(b.publishedAt || 0) || 0;
        return tb - ta; // 최신 우선
      });

    // publishedAt 필드 제거 (프론트엔드에서 불필요)
    const cleanedData = all.map(({ publishedAt, ...rest }) => rest);

    writeFileSync('sermons.json', JSON.stringify(cleanedData, null, 2));

    console.log(`✅ 업데이트 완료: ${cleanedData.length}개의 설교 데이터`);
    console.log(`📊 시리즈별 통계:`);

    const stats = cleanedData.reduce((acc, item) => {
      acc[item.series] = (acc[item.series] || 0) + 1;
      return acc;
    }, {});

    Object.entries(stats).forEach(([series, count]) => {
      console.log(`   - ${series}: ${count}개`);
    });

  } catch (error) {
    console.error('❌ 설교 데이터 업데이트 실패:', error.message);
    process.exit(1);
  }
}

// 스크립트 실행
updateSermons();
