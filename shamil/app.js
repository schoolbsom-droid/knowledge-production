// صفحة الأسئلة
'use strict';
const FIL = [['all', 'كل الأسئلة', () => true], ['p1', 'الجزء الأول', q => q.p === 1], ['p2', 'الجزء الثاني', q => q.p === 2], ['p3', PNAME[3], q => q.p === 3],
  ...Object.entries(TOPICS).map(([k, v]) => [k, v, q => q.k === k]), ['bad', 'أخطائي', q => state(q) < 0]];
if (!FIL.some(f => f[0] === S.f)) S.f = 'all';
let list = [], i = 0;
const WHERE = {}; PROGS.forEach(p => p.parts.forEach((x, k) => x.q.forEach(id => WHERE[id] = [p.id, k + 1])));

function build(keep) {
  const f = FIL.find(x => x[0] === S.f); list = QS.filter(f[2]);
  if (!keep) { const k = list.findIndex(q => q.id === S.cur[S.f]); i = k >= 0 ? k : Math.max(0, list.findIndex(q => !state(q))); }
  paint();
}
function head() {
  const done = QS.filter(state).length, ok = QS.filter(q => state(q) > 0).length;
  $('#score').innerHTML = `<span class="ok">${arn(ok)} صحيحة</span><span class="no">${arn(done - ok)} خاطئة</span><span>${arn(done)} من ${arn(QS.length)}</span>${S.streak > 1 ? `<span class="fire">🔥 ${arn(S.streak)}</span>` : ''}`;
  $('#pb').style.width = done / QS.length * 100 + '%';
  $('#flt').innerHTML = FIL.map(([k, t, fn]) => `<option value="${k}" ${k === S.f ? 'selected' : ''}>${t} (${arn(QS.filter(fn).length)})</option>`).join('');
  $('#map').innerHTML = [1, 2, 3].map(p => `<h3>${PNAME[p]}</h3><div class="nums">${QS.filter(q => q.p === p).map(q => `<button data-q="${q.id}" class="${['no', '', 'ok'][state(q) + 1]}${list[i] === q ? ' cur' : ''}" aria-label="السؤال ${q.n}${['، خاطئ', '', '، صحيح'][state(q) + 1]}">${arn(q.n)}</button>`).join('')}</div>`).join('');
}
function paint() {
  const C = $('#card'); head();
  if (!list.length) { C.innerHTML = '<div class="q"><p class="qt">لا توجد أخطاء لمراجعتها.</p><p>أي سؤال تخطئين فيه سيظهر هنا حتى تعيدي حله.</p></div>'; return; }
  i = Math.min(i, list.length - 1); const q = list[i], dn = q.id in S.a, w = WHERE[q.id];
  S.cur[S.f] = q.id; save();
  C.innerHTML = `<article class="q">${cardBody(q)}${dn && w ? `<a class="tocode" href="code.html#${w[0]}-${w[1]}">جرّبي هذا على الكود الكامل</a>` : ''}
    <nav><button type="button" data-go="-1" ${i ? '' : 'disabled'}>السابق</button>${dn ? '<button type="button" class="lnk" data-again>إعادة السؤال</button>' : `<span>${arn(i + 1)} / ${arn(list.length)}</span>`}<button type="button" class="${dn ? 'main' : ''}" data-go="1" ${i < list.length - 1 ? '' : 'disabled'}>التالي</button></nav></article>`;
  if (dn && i === list.length - 1 && list.every(state) && S.f !== 'bad') { const g = list.filter(x => state(x) > 0).length; C.insertAdjacentHTML('beforeend', `<div class="end"><b>انتهت الأسئلة: ${arn(g)} صحيحة من ${arn(list.length)}</b>${g < list.length ? '<button type="button" data-bad>راجعي أخطاءكِ</button>' : ''}</div>`); }
}
const go = d => { const n = i + d; if (n < 0 || n >= list.length) return; i = n; if (S.f === 'bad') { const id = list[i].id; build(1); i = Math.max(0, list.findIndex(q => q.id === id)); } paint(); scrollTo({ top: 0 }); };
$('#card').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const q = list[i];
  if (b.dataset.o) { answer(q, +b.dataset.o); paint(); $('.exp')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' }); }
  else if (b.dataset.go) go(+b.dataset.go);
  else if ('again' in b.dataset) { delete S.a[q.id]; delete ORD[q.id]; save(); paint(); }
  else if ('bad' in b.dataset) { S.f = 'bad'; i = 0; save(); build(); }
  else if ('copy' in b.dataset) copyCode(b, q);
};
$('#flt').onchange = e => { S.f = e.target.value; save(); build(); };
$('#map').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; if (!list.some(q => q.id === b.dataset.q)) { S.f = 'all'; list = QS; } i = list.findIndex(q => q.id === b.dataset.q); paint(); scrollTo({ top: 0 }); };
$('#reset').onclick = () => { if (confirm('ستُمسح كل إجاباتكِ على هذا الجهاز. هل تريدين البدء من جديد؟')) { S = { a: {}, f: 'all', cur: {}, t: {}, mute: S.mute, streak: 0 }; save(); i = 0; build(); } };
$('#notes').innerHTML = NOTES.map(n => `<li>${rich(n)}</li>`).join('');
build();
