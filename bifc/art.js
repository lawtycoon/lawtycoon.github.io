// 그림과 이름. 그림은 모두 100x100 칸에 놓는다.
const INK = '#4d3027';
const pic = (k, x, y, w, h) => `<image href="${PX[k]}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const px = k => pic(k, -3, -3, 106, 106); // 펜선이 잘리지 않게 둘레 3칸 여유를 두고 구웠다

const CHARS = {
  dino: { n: '공룡', book: ['공룡 책', '공룡 책에서 제일 큰 공룡을 찾아요'], d: px('c_dino') },
  car: { n: '자동차', book: ['자동차 책', '자동차 책에서 제일 큰 차를 찾아요'], d: px('c_car') },
  cat: { n: '고양이', book: ['동물 책', '동물 책에서 고양이를 찾아요'], d: px('c_cat') },
  princess: { n: '공주', book: ['옛이야기 책', '옛이야기 책에서 공주를 찾아요'], d: px('c_princess') },
  rocket: { n: '로켓', book: ['우주 책', '우주 책에서 로켓을 찾아요'], d: px('c_rocket') },
  fish: { n: '물고기', book: ['바다 책', '바다 책에서 제일 큰 물고기를 찾아요'], d: px('c_fish') },
  fly: { n: '나비', book: ['곤충 책', '곤충 책에서 나비를 찾아요'], d: px('c_fly') },
  robot: { n: '로봇', book: ['로봇 책', '로봇 책에서 제일 멋진 로봇을 찾아요'], d: px('c_robot') },
};
const DECOS = {
  flower: { n: '꽃', d: px('d_flower') },
  star: { n: '별', d: px('d_star') },
  tree: { n: '나무', d: px('d_tree') },
  ship: { n: '배', d: px('d_ship') },
  // 보물지도 스티커
  island: { n: '보물섬', d: px('d_island') },
  spot: { n: '여기!', d: px('d_spot') },
  key: { n: '열쇠', d: px('d_key') },
  gem: { n: '보석', d: px('d_gem') },
  crown: { n: '왕관', d: px('d_crown') },
  coins: { n: '금화', d: px('d_coins') },
  glass: { n: '돋보기', d: px('d_glass') },
  whale: { n: '고래', d: px('d_whale') },
  octopus: { n: '문어', d: px('d_octopus') },
  gull: { n: '갈매기', d: px('d_gull') },
};
// 장소. m 은 아이가 고르는 미션: [짧은 이름, 읽어 줄 문장, 그림]. 종로문고의 첫 칸(null)은 아이가 고른 친구의 책
const PLACES = {
  money: { n: '화폐전시관', d: px('p_money'),
    m: [['네모 구멍 돈', '네모 구멍이 뚫린 상평통보를 찾아요', 'hole'], ['학 동전', '학이 날아가는 500원 동전을 찾아요', 'beast'], ['0이 많은 돈', '0이 제일 많이 적힌 돈을 찾아요', 'big'], ['책갈피', '꾹 눌러 찍는 기계로 책갈피를 만들어요', 'press'], ['부산 그림', '‘화폐와 부산’ 코너의 부산 그림을 찾아요', 'busan'], ['숨은 세종대왕', '만 원을 빛에 비춰 숨은 세종대왕을 찾아요', 'light']] },
  book: { n: '종로문고', d: px('p_book'),
    m: [null, ['돈 이야기 책', '돈 이야기 책에서 동전을 찾아요', 'world'], ...['dino', 'cat', 'rocket', 'fish', 'fly', 'car', 'robot', 'princess'].map(k => [...CHARS[k].book, k])] },
  tower: { n: 'BIFC 빌딩', d: px('p_tower'),
    m: [['꼭대기 보기', '고개를 들고 빌딩 꼭대기를 봐요', 'up'], ['네모 창문', '네모난 창문을 열 개 세어 봐요', 'win'], ['찰칵', '친구들과 사진을 찍어요', 'photo']] },
  snack: { n: '간식 쉼터', d: px('p_snack'),
    m: [['냠냠', '간식을 꼭꼭 씹어 먹어요', 'yum'], ['동그란 간식', '동그란 간식을 찾아요', 'round'], ['손 씻기', '손을 뽀득뽀득 씻어요', 'wash']] },
  metro: { n: '지하철역', d: px('p_metro'),
    m: [['초록 2호선', '초록색 2호선 표시를 찾아요', 'two'], ['숫자 찾기', '내 나이와 같은 숫자를 찾아요', 'num'], ['손잡고 걷기', '어른 손을 꼭 잡고 걸어요', 'help']] },
  secret: { n: '비밀 장소', d: px('p_secret'),
    m: [['내 마음대로', '내 마음에 쏙 드는 것을 찾아요', 'ask'], ['반짝이는 것', '반짝반짝 빛나는 것을 찾아요', 'shine'], ['동그라미', '동그란 모양을 세 개 찾아요', 'round3']] },
};
const MI = Object.fromEntries(Object.keys(PX).filter(k => k.startsWith('m_')).map(k => [k.slice(2), px(k)]));
const chest = open => px(open ? 'x_open' : 'x_shut');

// 지도 바탕 (800x1000)
const GROUND = pic('b_old', 0, 0, 800, 1000);
