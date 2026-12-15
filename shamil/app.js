// مراجعة الشامل: أسئلة تفاعلية مع الشرح
'use strict';
const $ = s => document.querySelector(s), KEY = 'shamil-v1';
let S = { a: {}, f: 'all', cur: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const good = (q, k) => k === q.a || q.also.includes(k);
const state = q => q.id in S.a ? (good(q, S.a[q.id]) ? 1 : -1) : 0;
const FIL = [['all', 'كل الأسئلة', () => true], ['p1', 'الجزء الأول', q => q.p === 1], ['p2', 'الجزء الثاني', q => q.p === 2],
  ...Object.entries(TOPICS).map(([k, v]) => [k, v, q => q.k === k]), ['bad', 'أخطائي', q => state(q) < 0]];
if (!FIL.some(f => f[0] === S.f)) S.f = 'all';
let list = [], i = 0; const ORD = {};
const order = q => ORD[q.id] ||= q.tf ? [0, 1] : q.o.map((_, k) => k).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const isCode = s => !/[\u0600-\u06FF]/.test(s);
const optHTML = s => /^-?[\d.]+$/.test(s) ? `<bdi dir="ltr">${arn(s)}</bdi>` : isCode(s) ? `<code dir="ltr">${esc(s)}</code>` : esc(arn(s));
// يعزل الكلمات الإنجليزية داخل الجملة العربية
const codeBox = (lang, code, copy) => `<div class="code"><div class="ch"><span>${lang}</span>${copy ? '<button type="button" data-copy>نسخ الكود</button>' : ''}</div><pre dir="ltr">${esc(code).split('\n').map(l => `<span dir="ltr">${l || ' '}</span>`).join('\n')}</pre></div>`;
const LANG = { sql: 'SQL', er: 'SQL', vb: 'VB.NET', tool: 'VB.NET', java: 'Java', web: 'PHP' };

function build(keep) {
  const f = FIL.find(x => x[0] === S.f); list = QS.filter(f[2]);
  if (!keep) { const k = list.findIndex(q => q.id === S.cur[S.f]); i = k >= 0 ? k : Math.max(0, list.findIndex(q => !state(q))); }
  paint();
}
function head() {
  const done = QS.filter(state).length, ok = QS.filter(q => state(q) > 0).length;
  $('#score').innerHTML = `<span class="ok">${arn(ok)} صحيحة</span><span class="no">${arn(done - ok)} خاطئة</span><span>${arn(done)} من ${arn(QS.length)}</span>`;
  $('#pb').style.width = done / QS.length * 100 + '%';
  $('#flt').innerHTML = FIL.map(([k, t, fn]) => `<option value="${k}" ${k === S.f ? 'selected' : ''}>${t} (${arn(QS.filter(fn).length)})</option>`).join('');
  $('#map').innerHTML = [1, 2].map(p => `<h3>${p === 1 ? 'الجزء الأول' : 'الجزء الثاني'}</h3><div class="nums">${QS.filter(q => q.p === p).map(q => `<button data-q="${q.id}" class="${['no', '', 'ok'][state(q) + 1]}${list[i] === q ? ' cur' : ''}" aria-label="السؤال ${q.n}${['، خاطئ', '', '، صحيح'][state(q) + 1]}">${arn(q.n)}</button>`).join('')}</div>`).join('');
}
function explain(q, k) {
  const ok = good(q, k), alt = ok && k !== q.a;
  return `<div class="exp"><p class="res ${ok ? 'ok' : 'no'}">${ok ? (alt ? '✓ إجابة مقبولة' : '✓ إجابة صحيحة') : '✗ إجابة غير صحيحة'}</p>
    ${k !== q.a ? `<p class="ans"><b>الإجابة:</b> ${optHTML(q.o[q.a])}</p>` : ''}
    <h3>الشرح</h3><p class="why">${rich(q.e)}</p>
    ${q.d ? `<div class="draw">${q.d}</div>` : ''}
    ${q.c ? `<h3>الكود</h3>${codeBox(q.c[0], q.c[1], 1)}` : ''}
    ${q.note ? `<p class="note"><b>تنبيه:</b> ${rich(q.note)}</p>` : ''}</div>`;
}
function paint() {
  const C = $('#card'); head();
  if (!list.length) { C.innerHTML = '<div class="q"><p class="qt">لا توجد أخطاء لمراجعتها.</p><p>أي سؤال تخطئين فيه سيظهر هنا حتى تعيدي حله.</p></div>'; return; }
  i = Math.min(i, list.length - 1); const q = list[i], dn = q.id in S.a, k = S.a[q.id];
  S.cur[S.f] = q.id; save();
  const long = !q.tf && q.o.some(o => o.length > 26);
  C.innerHTML = `<article class="q"><div class="meta"><span>السؤال ${arn(q.n)}</span><span>${q.p === 1 ? 'الجزء الأول' : 'الجزء الثاني'}</span><span>${TOPICS[q.k]}</span></div>
    <h2 class="qt">${rich(q.t)}</h2>${q.q ? codeBox(LANG[q.k], q.q) : ''}
    <div class="opts ${long ? 'long' : ''}">${order(q).map(o => `<button type="button" data-o="${o}" ${dn ? 'disabled' : ''} class="${dn ? (o === q.a ? 'ok' : o === k ? (good(q, k) ? 'ok' : 'no') : 'dim') : ''}"><span>${optHTML(q.o[o])}</span>${dn && o === q.a ? '<b>✓</b>' : dn && o === k ? `<b>${good(q, k) ? '✓' : '✗'}</b>` : ''}</button>`).join('')}</div>
    ${dn ? explain(q, k) : ''}
    <nav><button type="button" data-go="-1" ${i ? '' : 'disabled'}>السابق</button>${dn ? '<button type="button" class="lnk" data-again>إعادة السؤال</button>' : `<span>${arn(i + 1)} / ${arn(list.length)}</span>`}<button type="button" class="${dn ? 'main' : ''}" data-go="1" ${i < list.length - 1 ? '' : 'disabled'}>التالي</button></nav></article>`;
  if (dn && i === list.length - 1 && list.every(state) && S.f !== 'bad') { const g = list.filter(x => state(x) > 0).length; C.insertAdjacentHTML('beforeend', `<div class="end"><b>انتهت الأسئلة: ${arn(g)} صحيحة من ${arn(list.length)}</b>${g < list.length ? '<button type="button" data-bad>راجعي أخطاءكِ</button>' : ''}</div>`); }
}
const go = d => { const n = i + d; if (n < 0 || n >= list.length) return; i = n; if (S.f === 'bad') { const id = list[i].id; build(1); i = Math.max(0, list.findIndex(q => q.id === id)); if (!list.length || list[i]?.id !== id) i = 0; } paint(); scrollTo({ top: 0 }); };
$('#card').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const q = list[i];
  if (b.dataset.o) { S.a[q.id] = +b.dataset.o; save(); paint(); $('.exp')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); }
  else if (b.dataset.go) go(+b.dataset.go);
  else if ('again' in b.dataset) { delete S.a[q.id]; delete ORD[q.id]; save(); paint(); }
  else if ('bad' in b.dataset) { S.f = 'bad'; i = 0; save(); build(); }
  else if ('copy' in b.dataset) { navigator.clipboard?.writeText(q.c[1]).then(() => { b.textContent = 'نُسخ'; }, () => {}); }
};
$('#flt').onchange = e => { S.f = e.target.value; save(); build(); };
$('#map').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; if (!list.some(q => q.id === b.dataset.q)) { S.f = 'all'; list = QS; } i = list.findIndex(q => q.id === b.dataset.q); paint(); scrollTo({ top: 0 }); };
$('#reset').onclick = () => { if (confirm('ستُمسح كل إجاباتكِ على هذا الجهاز. هل تريدين البدء من جديد؟')) { S = { a: {}, f: 'all', cur: {} }; save(); i = 0; build(); } };
$('#notes').innerHTML = NOTES.map(n => `<li>${rich(n)}</li>`).join('');
build();
