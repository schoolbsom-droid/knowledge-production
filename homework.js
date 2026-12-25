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
// جدول «درجاتي» من api_my_grades: كل بند {t: العنوان، of: من، p1، p2} والقيمة رقم أو نص أو null
const gradesHtml = r => {
  if (!r.items.length) return '<p>لا توجد درجات مرصودة باسمكِ، أخبري المعلمة.</p>';
  const cell = v => typeof v === 'number' ? `<b>${v ? ar(v) : 'صفر'}</b>` : `<span class="gw">${esc(v || 'لم تُرصد بعد')}</span>`;
  const sum = k => { const n = Math.round(r.items.reduce((s, i) => s + (typeof i[k] === 'number' ? i[k] : 0), 0) * 100) / 100; return cell(n) + (r.items.some(i => i[k] == null) ? '<br><span class="gw">لم يكتمل</span>' : ''); };
  return `<table class="gt"><thead><tr><th>البند</th><th>الدرجة<br>من</th><th>الفترة<br>الأولى</th><th>الفترة<br>الثانية</th></tr></thead><tbody>${r.items.map(i => `<tr><td>${esc(i.t)}</td><td>${ar(i.of)}</td><td>${cell(i.p1)}</td><td>${cell(i.p2)}</td></tr>`).join('')}</tbody><tfoot><tr><td>المجموع</td><td>${ar(r.items.reduce((s, i) => s + i.of, 0))}</td><td>${sum('p1')}</td><td>${sum('p2')}</td></tr></tfoot></table>${r.items.filter(i => i.n).map(i => `<div class="tn"><b>${esc(i.t)}${typeof i.p2 === 'number' ? ` · الفترة الثانية: ${ar(i.p2)} من ${ar(i.of)}` : ''}</b><span>ملاحظة المعلمة</span><p>${esc(i.n)}</p></div>`).join('')}<small>آخر تحديث للدرجات: ${hijri(r.at)}</small>`;
};
