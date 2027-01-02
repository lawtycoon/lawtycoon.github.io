// 지도 바탕 하나: 낡은 보물지도
const SCENES = {
  // 낡은 보물지도: 첫 화면과 같은 종이 위에 희미한 몰, 나침반, 산과 물결
  old: [800, 1000, `<rect data-raw="1" width="800" height="1000" fill="#f4ecdd"/><image href="${BOK.map}" width="800" height="1000" preserveAspectRatio="none"/><g data-raw="1" fill="none" stroke="#a87b45" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M268 40V960M534 40V960M40 334H760M40 667H760" stroke-width="2" opacity=".28"/><path d="M271 40V960M537 40V960M40 337H760M40 670H760" stroke="#fff6dc" stroke-width="2.5" opacity=".6"/>` +
    [[92, 372, 1], [178, 300, .7], [690, 860, 1], [620, 905, .7], [330, 130, .8]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-34 22Q-12-8 0-26 14-4 36 22M-6-14L2-4 9-12M12 22Q26 2 34-6 46 8 58 22M-22 22h12M18 22h12" stroke="#8a5a2e" stroke-width="4" opacity=".6"/>`).join('') +
    [[380, 900], [470, 850], [90, 560], [150, 610], [700, 330], [650, 290], [400, 250]].map(([x, y]) => `<path d="M${x - 30} ${y}q10-13 20 0t20 0 20 0" stroke="#5f86a8" stroke-width="4.5" opacity=".6"/>`).join('') +
    `<g transform="translate(140 156)" stroke="#8a5a2e" stroke-width="3.5"><circle r="52"/><circle r="43" stroke-width="1.5"/><path d="M0-70L11-11 70 0 11 11 0 70-11 11-70 0-11-11z" fill="#f4dca6"/><path d="M0-70L11-11 0 0zM70 0L11 11 0 0zM0 70L-11 11 0 0zM-70 0L-11-11 0 0z" fill="#c8402f" stroke-width="2"/></g></g>` +
    `<g style="mix-blend-mode:multiply" opacity=".8"><svg x="452" y="352" width="290" height="218" viewBox="170 0 860 660"><image href="${BOK.mall}" width="1146" height="768"/><text data-raw="1" x="600" y="497" text-anchor="middle" font-family="Yeon" font-weight="400" font-size="52" fill="#4d3027">BIFC 몰</text></svg></g>`],
};
