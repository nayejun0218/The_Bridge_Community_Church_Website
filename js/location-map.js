// 오시는 길 지도
// 네이버 클라우드 콘솔(Maps)에서 발급받은 Client ID를 넣으면 네이버 지도가 나온다.
// 이 값은 등록한 주소(tbcc.or.kr)에서만 동작하는 공개용 값이다. Client Secret은 넣지 않는다.
const NAVER_MAP_CLIENT_ID = '';

const mapBox = document.getElementById('location-map');

// 주소는 관리자 화면의 '교회 기본 정보'에서 온다. 교회를 옮기면 lat, lng도 함께 고친다
const CHURCH = {
  name: '더브릿지커뮤니티교회',
  address: mapBox.dataset.address,
  lat: 36.4773617,
  lng: 127.2889044
};

// 네이버 지도를 쓸 수 없을 때 빈칸 대신 보여 주는 지도
function showGoogleMap() {
  const frame = document.createElement('iframe');
  frame.src = `https://www.google.com/maps?q=${encodeURIComponent(CHURCH.address)}&hl=ko&z=17&output=embed`;
  frame.title = `${CHURCH.name} 위치 지도`;
  frame.allowFullscreen = true;
  mapBox.replaceChildren(frame);
}

function showNaverMap() {
  const position = new naver.maps.LatLng(CHURCH.lat, CHURCH.lng);
  const map = new naver.maps.Map(mapBox, {
    center: position,
    zoom: 17,
    scrollWheel: false, // 페이지를 스크롤할 때 지도가 확대되지 않게 함
    zoomControl: true,
    zoomControlOptions: { position: naver.maps.Position.TOP_RIGHT }
  });

  new naver.maps.Marker({ position, map, title: CHURCH.name });
}

if (NAVER_MAP_CLIENT_ID) {
  // 키가 잘못되었거나 등록하지 않은 주소에서 열면 네이버가 이 함수를 부른다
  window.navermap_authFailure = showGoogleMap;

  const script = document.createElement('script');
  script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${NAVER_MAP_CLIENT_ID}`;
  script.onload = showNaverMap;
  script.onerror = showGoogleMap;
  document.head.appendChild(script);
} else {
  showGoogleMap();
}
