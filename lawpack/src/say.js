// 파일과 함께 적은 한마디를 알아듣는다. 이 PC 안에서 정해진 규칙으로만 읽고, 어디에도 보내지 않는다
const PAPER = '(?:서면|답변서|소장|의견서|이유서|항고장|고소장|신청서|청구서|변론요지서|보충서)', SP = '[\\s]*';
const FOE = '(?:상대방|상대편|상대\\s?측|저쪽|반대편|상대\\s?대리인)';
const PLAIN = /^(?:이|그|저|새|새로운|다른|같은|이번|그번|해당|내|우리|지난|끝난|진행|진행 중인|민사|형사|가사|행정|행정소송|행정심판|학폭|학폭위|이혼|승소한|패소한|이긴|진)?$/;
// know: { cases: 이미 있는 사건 이름들, people: 이름표들, realNo: 별칭 → 실제 사건번호, isName: 사람 이름인지 }
export function hear(text, know = {}) {
  const { cases = [], people = [], realNo = () => '', isName = n => n.length === 3 } = know, o = { names: {} }; let t = ` ${text.normalize('NFC').replace(/\s+/g, ' ').trim()} `;
  // 사람 이름을 먼저 떼어 낸다: "의뢰인은 홍길동, 상대방은 김철수야"
  const WHO = { client: '(?:우리\\s)?의뢰인(?:\\s이름)?', foe: '상대방(?:\\s이름)?', wit: '증인', family: '가족' };
  for (const k in WHO) t = t.replace(new RegExp(`${WHO[k]}\\s?(?:은|는|이|가|:)\\s?([가-힣]{2,4}?)(?=(?:이?야|이?고|이에요|예요|입니다|이며|이?다)?(?:[\\s,.]|$))`, 'g'), (m, n) => { if (!isName(n)) return m; (o.names[k] ||= []).push(n); return ' , '; });
  const no = t.match(/(?:19|20)\d{2}\s?[가-힣]{1,3}\s?\d{1,7}/); if (no) { o.no = no[0].replace(/\s/g, ''); t = t.replace(no[0], ' , '); }
  // 사건: 이미 있는 이름이 먼저, 없으면 따옴표나 "○○ 사건", "○○ 폴더"
  const flat = s => s.replace(/\s/g, ''), old = [...new Set(cases)].filter(c => flat(c).length > 1 && flat(t).includes(flat(c))).sort((a, b) => b.length - a.length)[0];
  if (old) { o.group = old; o.old = true; t = t.replace(new RegExp([...flat(old)].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s?')), ' , '); }
  else {
    const q = t.match(/["'“‘「]([^"'”’」]{2,40})["'”’」]/), m = q || t.match(/([^,.]{1,60}?)\s?(?:사건|폴더)(?=이|에|의|으|은|야|입|인|로|용|,|\.|\s)/);
    if (m) { const g = m[1].replace(new RegExp(`^.*(?:인데|이고|이며|이야|거야|입니다|니까)\\s`), '').replace(/^\s*(?:(?:이거|이건|이것은|이 파일은?|이 서면은?|이|그|새|새로운)\s)+/, '').replace(new RegExp(`^.*${FOE}[가-힣]*\\s(?:낸\\s)?${PAPER}[가-힣]*\\s`), '').trim(); if (!PLAIN.test(g)) { o.group = g; t = t.replace(g, ' , '); } }
  }
  if (o.group && !o.old) {
    // 실제 이름은 폴더 이름으로 쓰지 않는다. 이미 아는 사람이면 그 사건을 찾는다
    const words = o.group.split(' ').map(w => w.replace(/(?:의|씨|님)$/, '')), real = words.filter(w => isName(w) || people.some(p => w in p.n && w.length > 2));
    if (real.length) { const hit = people.filter(p => real.some(n => n in p.n)); o.real = real; delete o.group; (o.names.etc ||= []).push(...real);
      if (hit.length === 1) { const g = hit[0].keys.find(k => k.startsWith('g:')); if (g) { o.group = g.slice(2); o.old = true; } else if (!o.no) o.no = hit[0].keys.map(realNo).find(Boolean) || ''; } else if (hit.length > 1) o.many = true; }
  }
  const has = re => new RegExp(re).test(t), all = ` ${text} `, hasAll = re => new RegExp(re).test(all);
  // 종류
  const ex = t.match(/(소?[갑을병])\s?제?\s?(\d+(?:-\d+)?)\s?(?:호증|호)?/); if (ex) o.exhibit = `${ex[1]} ${ex[2]}`;
  if (has('블로그|마케팅\\s?글|홍보\\s?글|칼럼')) { o.type = 'brief'; o.blog = true; } else if (has('자료집')) o.type = 'coll'; else if (has('하급심|(?:수집|참고|다른|남의|찾은)[가-힣\\s]{0,8}판결')) o.type = 'other'; else if (has('변시|기출')) o.type = 'exam';
  else if (has('교과서|주석서|단행본|(?<![가-힣])책(?!임)')) o.type = 'book'; else if (has('강의|세미나|(?<![가-힣])메모|배운')) o.type = 'note';
  else if (ex || has('증거|카톡|카카오톡|녹취|계약서|영수증|통장|거래내역|내용증명|진단서|사진|등기부|문자')) { o.type = 'evid'; if (has(FOE)) o.by = '상대방'; else if (has('우리|의뢰인|내가')) o.by = '우리'; }
  else if (has('대표님|대표변호사')) o.type = 'boss'; else if (has('판결|결정문|재결')) o.type = 'mine';
  else if (has(`${FOE}[가-힣\\s]{0,12}?(?:${PAPER}|거|것|꺼)`) || has(`${FOE}\\s*$`)) o.type = 'opp'; else if (has(`${PAPER}|내가\\s?쓴|내\\s?글`)) o.type = 'brief';
  // 분류, 내 쪽, 결과
  for (const [re, k] of [['학폭|학교폭력', '학폭위'], ['행정심판', '행정심판'], ['행정', '행정소송'], ['이혼|가사|상속|양육', '가사'], ['형사|고소장?|피고인|피의자', '형사'], ['민사', '민사']]) if (hasAll(re)) { o.kind = k; break; }
  const side = t.match(/(?:우리(?:가|는|쪽은|\s쪽은)?|내가|의뢰인[은이]?)\s?(원고|피고인|피고|피신청인|신청인|피청구인|청구인|고소인|피의자)|(원고|피고인|피고|피신청인|신청인|피청구인|청구인|고소인|피의자)\s?(?:쪽|측|대리)/); if (side) { const s = side[1] || side[2]; o.side = { 피고인: '피고인·피의자 변호인', 피의자: '피고인·피의자 변호인', 고소인: '고소인·피해자 대리인', 피청구인: '피청구인·처분청' }[s] || s; }
  if (has('일부\\s?(?:승소|이[겼긴])')) o.outcome = '일부 이김'; else if (has('승소|이겼|이긴')) o.outcome = '이김'; else if (has('패소|졌[어던다는]|(?<![가-힣])진\\s(?:사건|거)')) o.outcome = '짐'; else if (has('(?:조정|화해)(?:으로|로)\\s?(?:끝|마)')) o.outcome = '조정·화해';
  return o;
}
