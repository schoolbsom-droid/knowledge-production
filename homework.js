// مشترك بين homework.html و homework-teacher.html
const SB = 'https://uautjfgslrfhceciqwyn.supabase.co/rest/v1/rpc/';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVhdXRqZmdzbHJmaGNlY2lxd3luIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyNjI3NzMsImV4cCI6MjEwODgzODc3M30.Dj1dYWNMwhp02hJEko8XnDD23Mi-gK-Q82BkICdrj_Q';   // مفتاح عام: الجداول مقفلة، والوصول عبر الدوال فقط
const UP = 'https://script.google.com/macros/s/AKfycbwCS5Bxv2hgOQAMreo78vsNml4HYkaufgUW9Vle9hwl2gUYV8CIMCQoz_9s9t6j8nS7/exec';
const $ = id => document.getElementById(id);
const ar = x => String(x ?? '').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/\./g, '٫');
const en = x => String(x ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s/g, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const msg = (el, k, t) => $(el).innerHTML = t ? `<div class="m ${k}" role="status">${esc(t)}</div>` : '';
function hijri(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Riyadh'}).formatToParts(new Date(d)).map(x => [x.type, x.value]));
  return `${ar(p.day)}\u200f/${ar(p.month)}\u200f/${ar(p.year.replace(/\D/g, ''))}هـ`;
}
const info = i => [i.pages ? (i.pages === 1 ? 'صفحة واحدة' : i.pages === 2 ? 'صفحتان' : ar(i.pages) + (i.pages <= 10 ? ' صفحات' : ' صفحة')) : 'ملف PDF', hijri(i.at)].join(' · ');
async function rpc(fn, args = {}) {
  let r, j;
  try { r = await fetch(SB + fn, {method: 'POST', headers: {apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json'}, body: JSON.stringify(args)}); j = await r.json(); }
  catch (e) { throw 'تعذّر الاتصال، تأكدي من الإنترنت وحاولي مرة أخرى.'; }
  if (!r.ok || (j && j.error)) throw (j && (j.error || j.message)) || 'حدث خطأ، حاولي مرة أخرى.';
  return j;
}
async function drive(o) {   // نص عادي حتى لا يطلب المتصفح إذنًا مسبقًا لا يدعمه Apps Script
  let j;
  try { j = await (await fetch(UP, {method: 'POST', body: JSON.stringify(o)})).json(); }
  catch (e) { throw 'تعذّر الاتصال بخدمة الملفات، حاولي مرة أخرى.'; }
  if (j.error) throw j.error;
  return j;
}
const err = e => typeof e === 'string' ? e : 'حدث خطأ، حاولي مرة أخرى.';
// يجمع الصور في ملف PDF واحد (كل صورة صفحة A4)
async function toPdf(pages) {
  const enc = new TextEncoder(), out = [], off = []; let n = 0;
  const w = d => { const b = typeof d === 'string' ? enc.encode(d) : d; out.push(b); n += b.length; };
  const obj = (i, f) => { off[i] = n; w(i + ' 0 obj\n'); f(); w('\nendobj\n'); };
  w('%PDF-1.4\n');
  obj(1, () => w('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2, () => w(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`));
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], id = 3 + i * 3, L = p.w > p.h, W = L ? 842 : 595, H = L ? 595 : 842, k = Math.min(W / p.w, H / p.h), iw = p.w * k, ih = p.h * k;
    const c = `q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${((W - iw) / 2).toFixed(2)} ${((H - ih) / 2).toFixed(2)} cm /I Do Q`, data = new Uint8Array(await p.blob.arrayBuffer());
    obj(id, () => w(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${id + 2} 0 R>>>>/Contents ${id + 1} 0 R>>`));
    obj(id + 1, () => w(`<</Length ${c.length}>>stream\n${c}\nendstream`));
    obj(id + 2, () => { w(`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${data.length}>>stream\n`); w(data); w('\nendstream'); });
  }
  const x = n; w(`xref\n0 ${off.length}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out, {type: 'application/pdf'});
}
const put = (url, blob, show) => new Promise((ok, no) => {
  const x = new XMLHttpRequest(); x.open('PUT', url); x.upload.onprogress = e => show(e.loaded / blob.size);
  x.onload = () => x.status < 300 ? ok(JSON.parse(x.responseText).id) : no('لم يكتمل الرفع، حاولي مرة أخرى.');
  x.onerror = () => no('انقطع الرفع، تأكدي من الإنترنت وحاولي مرة أخرى.'); x.send(blob);
});
// «درجاتي» من api_my_grades: كل بند {t: العنوان، of: من، p1، p2} والقيمة رقم أو نص أو null
// tests.p1/p2: e إلكتروني، w ورقي، q أسئلة الورقي، b الأفضل، i اختبار التحسين، g المكافأة، h اعتُمدت درجة أعلى من سجل الاختبار فلا يُعرض تفصيله
// of2: الدرجة العظمى في الفترة الثانية إن اختلفت عن الأولى
const maxOf = (i, p) => p === 'p2' && i.of2 || i.of;
const gradesHtml = (r, who) => {
  if (!r.items.length) return '<p>لا توجد درجات مرصودة باسمكِ، أخبري المعلمة.</p>';
  const num = v => typeof v === 'number', r2 = x => Math.round(x * 100) / 100, N = v => v ? ar(r2(v)) : 'صفر', note = t => `<span class="gw">${t}</span>`;
  const sum = p => r2(r.items.reduce((s, i) => s + (num(i[p]) ? i[p] : 0), 0)), miss = p => r.items.filter(i => i[p] == null);
  const temp = (i, p) => who.grade === 2 && p === 'p2' && i.t === 'المشروع' && num(i.p2);   // مشروع ثاني متوسط: درجة مبدئية
  const cell = (i, p) => num(i[p]) ? N(i[p]) + (temp(i, p) ? '<br>' + note('مبدئية') : '') : note(esc(i[p] || 'لم تُرصد'));
  const tbl = (h, rows) => `<div class="gx"><table class="gt"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(y => `<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const period = p => {
    const t = (r.tests || {})[p] || {}, q = t.q || [], both = num(t.e) && num(t.w), rec = (r.items.find(i => i.t === 'الاختبار التحريري') || {})[p];
    const row = (n, v, d) => [n + (both && v === t.b ? '<br>' + note('الأفضل') : ''), ...q.map(x => d ? `${num(x[0]) ? N(x[0]) : '-'} <span class="of">من ${ar(x[1])}</span>` : '-'), N(v)];
    const rows = [...(num(t.e) ? [row('الإلكتروني', t.e)] : []), ...(num(t.w) ? [row('الورقي', t.w, 1)] : [])];
    return `<div class="gp ${p}"><h3>${p === 'p1' ? 'الفترة الأولى' : 'الفترة الثانية'}</h3><h4>الاختبار التحريري</h4>`
      + (rows.length ? tbl(['الاختبار', ...q.map((x, i) => 'س' + ar(i + 1)), 'الدرجة (٣٠)'], rows) : `<p>${t.h ? 'اعتُمدت لكِ الدرجة الأفضل، وهي في جدول درجات الفترة.' : num(t.i) ? 'لم تدخلي الاختبار الأساسي، ودرجتكِ من اختبار التحسين.' : num(rec) ? 'درجتكِ مرصودة في جدول درجات الفترة.' : 'لا يوجد لكِ اختبار في هذه الفترة.'}</p>`)
      + (num(t.i) ? '<h4>التحسين</h4>' + tbl(['قبل', 'اختبار التحسين (٣٠)', 'المكافأة', 'بعد'], [[num(t.b) ? N(t.b) : '-', N(t.i), num(t.g) ? N(t.g) : '-', N(num(t.b) ? Math.min(30, t.b + (t.g || 0)) : t.i)]]) : '')
      + '<h4>درجات الفترة</h4>' + tbl([...r.items.map(i => `${esc(i.t.replace('الاختبار ', ''))} (${ar(maxOf(i, p))})`), `المجموع (${ar(r.items.reduce((s, i) => s + maxOf(i, p), 0))})`], [[...r.items.map(i => cell(i, p)), N(sum(p)) + (miss(p).length ? '<br>' + note('ناقص') : '')]]) + '</div>';
  };
  const wait = [...new Set([...miss('p1'), ...miss('p2')].map(i => i.t))], tmp = r.items.some(i => temp(i, 'p2'));
  const left = [wait.length ? 'رصد ' + wait.join(' و') : '', tmp ? 'اعتماد درجة المشروع' : ''].filter(Boolean).join(' و');
  return `<div class="gn">${esc(who.name)}<small>${esc(who.class)} · المهارات الرقمية</small></div>` + period('p1') + period('p2')
    + `<div class="gp fin"><h3>النهائي</h3>${tbl(['الفترة الأولى', 'الفترة الثانية', 'متوسط الفترتين (١٠٠)'], [[N(sum('p1')), N(sum('p2')), N((sum('p1') + sum('p2')) / 2) + (left ? '<br>' + note('غير مكتمل') : '')]])}${left ? `<p>يكتمل النهائي بعد ${left}.</p>` : ''}</div>`
    + r.items.filter(i => i.n).map(i => `<div class="tn"><b>${esc(i.t)}${num(i.p2) ? ` · الفترة الثانية: ${ar(i.p2)} من ${ar(maxOf(i, 'p2'))}` : ''}</b><span>ملاحظة المعلمة</span><p>${esc(i.n)}</p></div>`).join('') + `<small>آخر تحديث للدرجات: ${hijri(r.at)}</small>`;
};
