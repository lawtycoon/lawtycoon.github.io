// 낱말 사전: 흔한 낱말인지, 사람 이름에 쓰이는 글자인지 가른다 (출처: mecab-ko-dic, Apache-2.0)
import pako from 'pako';
let raw = null, D = null;
export const setWords = bytes => { raw = bytes; D = null; };
export const hasWords = () => !!raw;
function dict() {
  if (!D) { const [N, V, W, E, X, A, G, H, P] = new TextDecoder().decode(pako.ungzip(raw)).split('\n').map(l => new Set(l.split('|'))); D = { N, V, W, E, X, A, G, H, P }; for (const w of MORE) D.N.add(w); raw = true; }
  return D;
}
// 사전에 없는 법률 낱말
const MORE = '기성금 선급금 공사대금 하도급 도급계약 준공 감리 견적담당 대표이사 위수탁 반소원고 반소장 원가족 근로기준법 조세범처벌법 등급제 호증 원고들 피고들 피고인들 원고측 피고측 인스타그램 카카오톡 페이스북 유튜브 네이버 홈택스 위택스 정부24 텔레그램 블로그 블랙박스 기재와 경찰조사 구상금 대여금 약정금 정산금 위자료 부당이득금 변제금 보증금 공소외 공소외인 소외인 사건본인 준비서면 답변서 항소장 피고인 피고인들 피항소인 피상고인 피신청인 피청구인 채무자 채권자 소송대리인 변호인 담당변호사 재판장 판사 원심 당심 환송심 전심 심급 기판력 처분성 재량권 도과 선의 악의 중과실 경과실 상계 추심 전부금 가압류 가처분 가집행 본안 송달 부본 정본 등본 초본 이행지체 이행불능 하자담보 명도 인도 금원 편취 기망 영득 공모 방조 교사 미수 누범 경합범 양형 감경 가중 벌금형 징역형 선고유예 집행유예 노역장 유치 구공판 구약식 고소장 고발장 피고소인 피해학생 가해학생 관련학생 심의위원회 학폭위 생활기록부 특별교육 학급교체 전학 출석정지 서면사과 갑 을'.split(' ');
const ONE = new Set('것 등 돈 원 월 년 명 회 항 호 점 바 수 뿐 곳 법 중 형 장 표 행 초 말 밖 팀 번 함 됨 줌 손 집 몸 차 방 문 길 앞 뒤 위 옆 안 때 데 줄 척 체 채 땅 산 강 물 불 밤 낮 쪽 측 글 말 일 분 시 주 층 동 세 건 개 권 답 죄 벌 상 병 약 술 밥 옷 배 비 눈 입 귀 코 발 목 등 본 각 양 전 후 내 외 간 총 당 해 처 모 부 자 녀 매 타 현 구 신 재 반 귀 심 처 남 여 형 누 달 날 해 땐 것처럼 거 걸 게 건 안 못 잘 더 또 꼭 좀 왜 왔 줬 봤 됐 했 갔'.split(' '));
const OPEN = new Set('하 되 시 었 았 겠 들 인 이 였 했 됐 받 당 시키 적 상 측 당하 받 이었 였었 씨 님 쯤 경 여 간 자 형 별 분'.split(' '));
// 이름 뒤에 붙는 말
export const JOSA = /^(?:은|는|이|가|을|를|의|와|과|도|에|에게|에게서|에게는|에게도|에게만|에게로|한테|한테서|께|께서|께서는|로|으로|로부터|으로부터|로서|으로서|만|만이|만은|만을|까지|까지도|마저|조차|부터|보다|처럼|라고|이라고|라는|이라는|란|이란|라|이라|인|이며|며|이고|고|이나|나|이랑|랑|하고|측|측은|측이|측의|측에|씨|씨는|씨가|씨의|씨를|씨와|씨에게|씨도|님|님은|님이|님의|님께|님과|군|군은|군이|군의|군을|양|양은|양이|양의|양을|이다|다|이었다|였다|입니다|이었습니다|였습니다|임|이자|인바|인데|등|들|명의|와의|과의|와는|과는|와도|에의|이가|이는|이를|이의|이와|이도|이에게|이네|네|아|야)$/;
// 흔한 낱말로 설명되는가
export function known(w) {
  const { N, V, W, E, X, A, P } = dict();
  if (N.has(w) || W.has(w) || P.has(w)) return true;
  if (A.has(w)) return false;
  const n = w.length, seen = new Set();
  const go = (i, st, prev) => { // st: 0 처음, 1 명사 뒤, 2 꼬리 뒤, 3 용언 어간 뒤
    if (i === n) return st !== 3; const k = i * 9 + st + '|' + prev; if (seen.has(k)) return false; seen.add(k);
    for (let j = Math.min(n, i + 7); j > i; j--) {
      const s = w.slice(i, j);
      if (!i && j === 1 && ONE.has(s) && go(1, 1, '')) return true;
      if (st < 2 && j - i > 1 && (N.has(s) || W.has(s) || P.has(s))) if (go(j, 1, '')) return true;
      if ((st === 0 || (st === 1 && i > 1) || (st === 2 && n > 4)) && V.has(s) && j < n) if (go(j, 3, '')) return true;
      if (st === 1 && (X.has(s) || E.has(s)) || st === 3 && E.has(s) || st === 2 && E.has(s) && (prev.length > 1 || OPEN.has(prev))) if (go(j, 2, s)) return true;
    }
    return false;
  };
  return go(0, 0, '');
}
export const given = s => { const d = dict(); return d.G.has(s) ? 2 : d.H.has(s) ? 1 : 0; };
export const nounOrWord = w => { const d = dict(); return d.N.has(w) || d.W.has(w) || d.P.has(w); };
export const proper = w => dict().P.has(w) && !dict().N.has(w);
export const noun = w => dict().N.has(w) || dict().W.has(w);
export const alsoName = w => dict().A.has(w);

/* ---------- 이름 찾기 ---------- */
export const SUR = '김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국봉사라범빈편간견경계궁단당대돈동두뢰묘미상섭순승시아애야어영예온옹요용운은음자종좌준창초태판팽평포피필해형호화환후흥';
const COMMON = new Set('김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국봉');
export const TWO = '남궁 제갈 선우 황보 독고 사공 서문 동방 어금 망절 강전 소봉 장곡'.split(' ');
const END = '하한할함해했의에로은는이가을를지고도상기인일간여자적시성중';
// 낱말이 사람 이름인지: 2 거의 이름, 1 이름일 수도 있음, 0 아님. 돌려주는 값은 [이름, 정도, 뒤에 붙은 말]
export function person(w) {
  const d = dict(), rest = k => w.length === k || JOSA.test(w.slice(k));
  if (d.N.has(w) || d.W.has(w) || d.P.has(w)) return null;
  if (d.A.has(w)) return [w, 1, '', true];
  for (const t of TWO) if (w.startsWith(t)) for (const k of [4, 3]) { const s = w.slice(0, k); if (w.length >= k && rest(k) && !d.N.has(s) && !d.W.has(s) && !d.P.has(s) && (k === 4 ? given(s.slice(2)) : !known(s) || !END.includes(s[2]))) return [s, k === 3 && /서문|동방|강전/.test(t) ? 1 : 2, w.slice(k)]; }
  if (w.length < 3 || !SUR.includes(w[0]) || !rest(3)) return null;
  const s = w.slice(0, 3), g = given(s.slice(1)), r = w.slice(3);
  if (d.N.has(s) || d.W.has(s) || d.P.has(s)) return null;
  if (d.A.has(s)) return [s, 1, r, true];
  const k = known(w), both = (d.N.has(s.slice(0, 2)) || d.P.has(s.slice(0, 2))) && (END + '만야나와').includes(s[2]);
  if (both && /[만야나와]$/.test(s) && !/^[은는이가을를의]$/.test(r)) return [s, 1, r, k];
  if (!COMMON.has(w[0])) return !k && g ? [s, g === 2 && !both ? 2 : 1, r] : g === 2 && !END.includes(s[2]) && !verbal(s) && !both ? [s, 1, r] : g === 2 ? [s, 1, r, true] : null;
  if (g && !k && !both) return [s, 2, r];
  if (g === 2 && k && !END.includes(s[2]) && !verbal(s)) return [s, 2, r];
  // "인정은은", "윤재이가"처럼 조사가 겹치면 이름이다
  if (g && END.includes(s[2]) && r && /^(?:은|는|이|가|을|를|의|과|와|에게)$/.test(r) && /[은는이가의]$/.test(s)) return [s, 2, r];
  return g || !k ? [s, 1, r, k] : null;
}
const verbal = s => { const d = dict(); return [1, 2].some(i => d.V.has(s.slice(0, i)) && d.E.has(s.slice(i))) && !d.G.has(s.slice(1)); };
export const strip = w => { for (let i = 2; i < w.length; i++) if (w.slice(i) !== '들' && JOSA.test(w.slice(i))) return w.slice(0, i); return w; };
export const common = w => dict().N.has(w);
