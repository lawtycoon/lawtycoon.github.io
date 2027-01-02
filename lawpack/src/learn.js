// 내 서면의 이름: 날짜 뒤에 "형사_변호인의견서_무죄주장"처럼 적는다. AI가 이름만 보고도 어떤 글인지 알고 배운다
// 칸마다 [저절로 고른 말, 고를 수 있는 말들]. 짐작할 수 없으면 비워 두고 사람이 고르게 한다
const PUBLIC = /(?:시청|구청|군청|도청|교육청|공단|진흥원|재단|공공기관|지방자치단체|(?:특별|광역|자치)시|공사(?=\s*(?:귀중|귀하|사장|측))|[가-힣]+부\s*장관|위원회\s*(?:귀중|위원장))/;
const PROOF = /증거\s*(?:신청|조사)|사실\s*조회|문서\s*제출\s*명령|(?:문서|기록)\s*송부\s*촉탁|증인\s*신청|감정\s*신청|검증\s*신청|금융\s*거래\s*정보/, ADVICE = /자문|법률\s*검토|검토\s*(?:의견|보고)|질의\s*회신/;
const tell = (t, a, b) => { const n = re => (t.match(re) || []).length, x = n(a), y = n(b); return x === y ? -1 : x > y ? 0 : 1; };
export function slots(kind, what, side, text, file = '') {
  if (what === '블로그 글') return [['블로그'], [(file.replace(/^(?:내\s*)?(?:블로그|칼럼|홍보\s?글|마케팅\s?글)(?:\s*글)?[\s_.-]*/, '') || (text || '').split('\n').map(x => x.trim()).find(Boolean) || '글').slice(0, 30).trim()]];
  what = (what || '').replace(/\s/g, '').replace(/[(（<\[].*$/, '').slice(0, 20); const t = text || '', head = t.slice(0, 600), one = (l, i) => [i < 0 ? '' : l[i], l];
  if (PROOF.test(what) || /신청서?$/.test(what) && PROOF.test(file)) return [['증거신청'], [what && !/^증거신청서?$/.test(what) ? what : file]];
  const school = kind === '학폭위' || /^행정/.test(kind || '') && /학교\s*폭력/.test(t);
  if (!school && (ADVICE.test(what) || !what && ADVICE.test(head) || /의견서$/.test(what) && !/변호인|고소/.test(what) && ADVICE.test(head) && !/사\s*건/.test(head.slice(0, 200)))) return [['자문'], one(['공공기관', '사기업'], PUBLIC.test(head) ? 0 : /주식회사|㈜|\(주\)|유한회사/.test(head) ? 1 : -1)];
  if (school) return [['학폭'], one(['가해', '피해'], /피해/.test(side) ? 1 : /가해|관련/.test(side) ? 0 : tell(t, /(?:가해|관련)\s*학생(?:인|의)?\s*(?:보호자|대리인|측|쪽)|깊이\s*반성|처분\s*(?:을|의)\s*취소/g, /피해\s*학생(?:인|의)?\s*(?:보호자|대리인|측|쪽)|엄중/g)), one(['학폭위', '심판', '소송'], kind === '행정심판' ? 1 : kind === '행정소송' ? 2 : 0)];
  if (kind === '형사') {
    if (/고소/.test(side || '') || /^고[소발]/.test(what)) return [['형사'], ['고소인'], [what || '서면']];
    return [['형사'], [what === '의견서' || !what ? '변호인의견서' : what], one(['양형참작', '무죄주장'], tell(t, /양형|선처|반성|정상\s*(?:을\s*)?참작|자백|공소사실을\s*(?:모두\s*)?인정|집행유예|합의하/g, /무죄|부인합니다|부인하|혐의\s*없음|혐의가\s*없|불송치|공소사실은\s*사실과\s*다|고의가\s*없|증명이?\s*없/g))];
  }
  const k = kind && kind !== '그 밖' ? kind : '', s = (side || '').split(/[·\s]/)[0], two = /^(?:원고|피고)$/.test(s) || !s ? ['원고', '피고'] : [s];
  return [...(k ? [[k]] : []), one(two, s ? two.indexOf(s) : /답변서/.test(what) ? 1 : /^소장/.test(what) ? 0 : -1), [what || '서면']];
}
// pick: 사람이 고른 것 { 칸 번호: 말 }, own: 직접 적은 이름
export const nameOf = (l, pick = {}, own = '') => own.trim() || l.map(([v], i) => pick[i] || v).filter(Boolean).join('_');
export const missing = (l, pick = {}) => l.some(([v, c], i) => c && !v && !pick[i]);
