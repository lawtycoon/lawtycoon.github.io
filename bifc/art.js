// 그림과 이름. 그림은 모두 100x100 칸에 놓는다.
const INK = '#4d3027';
const pic = (k, x, y, w, h) => `<image href="${PX[k]}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const px = k => pic(k, -3, -3, 106, 106); // 펜선이 잘리지 않게 둘레 3칸 여유를 두고 구웠다

const CHARS = {
  dino: { n: '공룡', book: '공룡이 나오는 책', d: px('c_dino') },
  car: { n: '자동차', book: '자동차가 나오는 책', d: px('c_car') },
  cat: { n: '고양이', book: '고양이가 나오는 책', d: px('c_cat') },
  princess: { n: '공주', book: '공주가 나오는 책', d: px('c_princess') },
  rocket: { n: '로켓', book: '우주가 나오는 책', d: px('c_rocket') },
  fish: { n: '물고기', book: '바다가 나오는 책', d: px('c_fish') },
  fly: { n: '나비', book: '곤충이 나오는 책', d: px('c_fly') },
  robot: { n: '로봇', book: '로봇이 나오는 책', d: px('c_robot') },
};
const DECOS = {
  flower: { n: '꽃', d: px('d_flower') },
  star: { n: '별', d: px('d_star') },
  tree: { n: '나무', d: px('d_tree') },
  ship: { n: '배', d: px('d_ship') },
};
// 장소. m 은 아이가 고르는 미션: [짧은 이름, 읽어 줄 문장, 그림]
const PLACES = {
  money: { n: '화폐전시관', d: px('p_money'),
    m: [['구멍 돈', '구멍이 뚫린 옛날 돈을 찾아요', 'hole'], ['동물 돈', '동물이 그려진 돈을 찾아요', 'beast'], ['제일 큰 돈', '제일 큰 돈을 찾아요', 'big'], ['책갈피', '책갈피 만들기를 해 봐요', 'press'], ['부산 돈', '부산 모습이 그려진 돈을 찾아요', 'busan'], ['비밀 그림', '돈 속에 숨은 비밀 그림을 찾아요', 'light']] },
  book: { n: '종로문고', d: px('p_book'),
    m: [['좋아하는 책', null, 'fav'], ['좋아하는 색', '표지가 내가 좋아하는 색인 책을 찾아요', 'color'], ['제일 큰 책', '제일 큰 책을 찾아요', 'giant'], ['제일 작은 책', '제일 작은 책을 찾아요', 'small']] },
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
const BACKS = {
  old: { n: '보물지도' }, sea: { n: '바다 섬' }, town: { n: '산마을' }, space: { n: '달밤' }, candy: { n: '꽃동산' },
};
for (const k in BACKS) BACKS[k].d = pic('b_' + k, 0, 0, 800, 1000);
