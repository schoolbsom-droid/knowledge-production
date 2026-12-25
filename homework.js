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
