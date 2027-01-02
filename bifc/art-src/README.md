# 그림 만드는 법

동양화 느낌의 매화, 산, 비단, 한지는 새해 福 앱(`../../bok`)의 그림을 함께 쓴다. 제목 글꼴은 연성체(`YEONSUNG-LICENSE.txt`).

- `shapes.js`: 친구, 장소, 미션의 밑그림 (100x100 칸)
- `scenes.js`: 지도 바탕 하나, 낡은 보물지도 (첫 화면의 BIFC몰은 `canva/b_hero.webp`)
- `paint.mjs`: 밑그림에 물감 번짐, 종이 결, 갈색 펜선을 입혀 `../sprites.js` 로 굽는다

- `canva/`: 캔바 AI로 그려 오린 그림. 여기에 있는 그림이 밑그림보다 먼저 쓰인다 (파일 이름 = 그림 이름)

- `cut.py`: 흰 바탕의 캔바 시트를 한 개씩 오린다

고친 뒤에는 Playwright 가 있는 곳에서 `node art-src/paint.mjs` 를 실행한다.

- `mall.py`: 캔바의 BIFC몰 그림에서 몰만 남긴다. `oldmap.cjs`: 첫 화면의 낡은 지도 종이(`../map.webp`)를 굽는다

## 첫 화면과 BIFC 소개
- 바탕 `b_old`(보물지도)는 `../map.webp`와 `canva/b_hero.webp`를 겹쳐 `scenes.js`에서 그려요.
- 소개 창 내용은 `app.js`의 `TOURS`에 있어요. 둘 다 짧은 설명 한 장과 영상 링크예요. 건물 그림 `../tower.webp`는 캔바 그림에서 `tower.py`로 오려요.
- 펼쳐지는 효과는 `app.js`의 `unroll`이고, 기기에서 "동작 줄이기"를 켜면 나오지 않아요.
- 출발 전 엄마 아빠 체크리스트는 `app.js`의 `CHECKS`예요. 본 것은 지도마다 따로 적어서 다음 아이는 처음부터 세요.
- 저장 창의 A4 PDF는 `app.js`의 `paintA4`(종이 모양)와 `toPdf`(파일)에서 만들어요.
- `money.mjs`: 화폐전시관 소개 그림(옛날 돈과 요즘 돈)을 `../money.webp`로 굽는다
