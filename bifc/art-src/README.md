# 그림 만드는 법

동양화 느낌의 매화, 산, 비단, 한지는 새해 福 앱(`../../bok`)의 그림을 함께 쓴다. 제목 글꼴은 송명체(`SONGMYUNG-LICENSE.txt`).

- `shapes.js`: 친구, 장소, 미션의 밑그림 (100x100 칸)
- `scenes.js`: 지도 바탕 (첫 화면의 BIFC 몰은 `canva/b_hero.webp`)
- `paint.mjs`: 밑그림에 물감 번짐, 종이 결, 갈색 펜선을 입혀 `../sprites.js` 로 굽는다

- `canva/`: 캔바 AI로 그려 오린 그림. 여기에 있는 그림이 밑그림보다 먼저 쓰인다 (파일 이름 = 그림 이름)

- `cut.py`: 흰 바탕의 캔바 시트를 한 개씩 오린다

고친 뒤에는 Playwright 가 있는 곳에서 `node art-src/paint.mjs` 를 실행한다.

- `mall.py`: 캔바의 BIFC 몰 그림에서 몰만 남긴다. `oldmap.cjs`: 첫 화면의 낡은 지도 종이(`../map.webp`)를 굽는다
