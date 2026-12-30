import fetch from 'node-fetch';
import { writeFileSync } from 'fs';

const DRIVE_FOLDER_ID = process.env.DRIVE_FOLDER_ID; // 주보 폴더 ID
const DRIVE_API_KEY = process.env.DRIVE_API_KEY; // Google Drive API 키

const FOLDER_TYPE = 'application/vnd.google-apps.folder';

// 폴더 안의 PDF를 모두 가져온다. "2027" 같은 하위 폴더가 있으면 그 안의 PDF도 포함한다
async function fetchPdfs(folderId) {
  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.search = new URLSearchParams({
    q: `'${folderId}' in parents and trashed=false and (mimeType='application/pdf' or mimeType='${FOLDER_TYPE}')`,
    fields: 'nextPageToken,files(id,name,mimeType,createdTime,webViewLink,webContentLink)',
    pageSize: '1000',
    key: DRIVE_API_KEY,
  });

  const files = [];
  let pageToken;
  do {
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const res = await fetch(url);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Google Drive API 오류: ${data.error?.message || res.status}`);
    }
    files.push(...(data.files || []));
    pageToken = data.nextPageToken;
  } while (pageToken);

  const pdfs = files.filter(file => file.mimeType !== FOLDER_TYPE);
  const folders = files.filter(file => file.mimeType === FOLDER_TYPE);
  const inFolders = await Promise.all(folders.map(folder => fetchPdfs(folder.id)));
  return [...pdfs, ...inFolders.flat()];
}

// 파일 이름의 날짜(예: 2027-01-03-주보.pdf)를 쓰고, 없으면 올린 날짜(한국시간)를 쓴다.
// 홈페이지의 연도별 목록은 이 날짜의 연도로 자동으로 나뉜다
function dateOf(file) {
  const match = file.name.match(/(\d{4})[-._](\d{1,2})[-._](\d{1,2})/);
  if (match) {
    const [, year, month, day] = match;
    return `${year}.${month.padStart(2, '0')}.${day.padStart(2, '0')}`;
  }
  const koreanTime = new Date(Date.parse(file.createdTime) + 9 * 60 * 60 * 1000);
  return koreanTime.toISOString().slice(0, 10).replaceAll('-', '.');
}

async function updateBulletins() {
  console.log('📋 Google Drive에서 주보 데이터를 업데이트합니다...');

  // 문제가 있으면 오류로 끝내서 기존 bulletins.json을 지킨다
  if (!DRIVE_FOLDER_ID || !DRIVE_API_KEY) {
    throw new Error('Google Drive API 키 또는 폴더 ID가 없습니다.');
  }
  const files = await fetchPdfs(DRIVE_FOLDER_ID);
  if (files.length === 0) {
    throw new Error('주보를 찾지 못했습니다. 폴더 공유 설정을 확인해주세요.');
  }

  const bulletins = files
    .map(file => ({
      id: file.id,
      name: file.name,
      date: dateOf(file),
      viewLink: file.webViewLink, // Google Drive에서 보기
      downloadLink: file.webContentLink, // 다운로드 링크
      createdTime: file.createdTime,
    }))
    // 최신순. 날짜가 같으면 나중에 올린 파일이 먼저
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdTime.localeCompare(a.createdTime));

  writeFileSync('bulletins.json', JSON.stringify(bulletins, null, 2));

  console.log(`✅ 업데이트 완료: ${bulletins.length}개의 주보 데이터`);
  console.log(`📊 최신 주보: ${bulletins[0].name} (${bulletins[0].date})`);
}

updateBulletins().catch(error => {
  console.error('❌ 주보 데이터 업데이트 실패:', error.message);
  process.exit(1);
});
