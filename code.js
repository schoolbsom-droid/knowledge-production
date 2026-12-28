// «المعمل» في صفحة واحدة: الطالبة تقرأ المطلوب وتكتب الكود وتشغّله. بايثون حقيقي من pylab/py.js
const bars = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
const NEST = "any(isinstance(m, __import__('ast').For) for n in __import__('ast').walk(__import__('ast').parse(_lab_code)) if isinstance(n, __import__('ast').For) for b in n.body for m in __import__('ast').walk(b))";
const SHAPES = "len(__import__('tkinter')._shapes) > 0", DICT = "[v for k, v in list(globals().items()) if type(v) is dict and not k.startswith('_')]";
const T = {
  stars: {g: 2, t: 'النجوم بالحلقات المتداخلة',
    goal: `<div><ol><li>اكتبي حلقتين متداخلتين <code>for</code> تطبعان المثلث المتزايد من ١ إلى ٥ نجوم.</li><li>اكتبي بعدهما حلقتين متداخلتين تطبعان المثلث المتناقص من ٦ نجوم إلى ١.</li><li>استخدمي <code>print("*", end=" ")</code> للنجوم، و <code>print()</code> للانتقال إلى سطر جديد.</li></ol></div><figure><figcaption>الناتج المطلوب</figcaption><pre>${bars.map(n => Array(n).fill('*').join(' ')).join('\n')}</pre></figure>`,
    ok: r => {
      const L = r.out.split('\n').map(l => l.trim()).filter(l => l.includes('*')), n = L.filter(l => /^[*\s]+$/.test(l)).map(l => l.replace(/\s/g, '').length);
      if (n.join() === bars.join()) return PY.check(NEST) ? '' : 'الشكل صحيح، لكن المطلوب كتابته بحلقتين متداخلتين: for داخل for.';
      if (!L.length) return 'لم تظهر نجوم. اطبعيها بالأمر print("*", end=" ") داخل الحلقة الداخلية.';
      if (n.length > 11 && n.every(x => x === 1)) return 'كل نجمة في سطر. تأكدي من end=" "، وأن print() خارج الحلقة الداخلية.';
      if (n.join() === '1,2,3,4,5') return 'المثلث الأول صحيح ✓ بقي المثلث المتناقص: range(6, 0, -1).';
      if (L.length < 11) return 'بعض الأسطر ناقصة أو ملتصقة. تأكدي من print() بعد الحلقة الداخلية في المثلثين، ومن أرقام range.';
      return 'الشكل قريب، لكن عدد النجوم لا يطابق المطلوب. راجعي أرقام range.';
    }},
  dict: {g: 3, t: 'القواميس',
    goal: `<div><ol><li>أنشئي قاموسًا باسم <code>arabgulf</code> فيه ثلاث دول وعواصمها: السعودية والرياض، عُمان ومسقط، البحرين والمنامة.</li><li>خزّني عاصمة السعودية في المتغير <code>capital1</code> من القاموس بمفتاحها.</li><li>اطبعي <code>capital1</code>.</li></ol><p style="margin:6px 0 0"><small>المفاتيح: <code>saudiarabia</code> <code>oman</code> <code>bahrain</code> والقيم: <code>riyadh</code> <code>muscat</code> <code>manama</code></small></p></div><figure><figcaption>الناتج المطلوب</figcaption><pre>riyadh</pre></figure>`,
    ok: (r, code) => {
      if (!PY.check(`len(${DICT}) > 0`)) return 'لم أجد قاموسًا. القاموس يُكتب بين قوسين { } وكل عنصر "المفتاح": "القيمة".';
      if (!PY.check(`max(len(v) for v in ${DICT}) >= 3`)) return 'القاموس فيه أقل من ثلاث دول. أضيفي الدول الثلاث وبينها فاصلة.';
      if (!PY.check(`any({'riyadh', 'muscat', 'manama'} <= {str(x).strip().lower() for x in v.values()} for v in ${DICT})`)) return 'راجعي كتابة العواصم: riyadh و muscat و manama.';
      if (!/\w\s*\[|\.get\s*\(/.test(code)) return 'خذي العاصمة من القاموس بمفتاحها، مثل: arabgulf["المفتاح"].';
      return /riyadh/i.test(r.out) ? '' : 'لم تظهر عاصمة السعودية في الناتج. اطبعيها بالأمر print.';
    }},
  draw: {g: 3, t: 'الرسم بمكتبة tkinter',
    goal: `<div><ol><li>استوردي المكتبة: <code>from tkinter import *</code></li><li>أنشئي نافذة <code>window</code> ولوحة رسم <code>Canvas</code> ملوّنة، عرضها 600 وارتفاعها 400، ثم أظهريها بالأمر <code>pack()</code>.</li><li>ارسمي مثلثًا بالأمر <code>create_line</code>، أو مستطيلًا بالأمر <code>create_rectangle</code>، أو دائرة بالأمر <code>create_oval</code>.</li><li>اختمي بالأمر <code>window.mainloop()</code>.</li></ol></div><figure><figcaption>مثال للناتج</figcaption><svg viewBox="0 0 600 400" role="img" aria-label="مثلث على لوحة ملونة"><rect width="600" height="400" fill="teal"/><path d="M240 20L160 100L320 100Z" fill="none" stroke="#000" stroke-width="4"/></svg></figure>`,
    ok: (r, code) => {
      if (!$('tk').querySelector('canvas')) return 'لم تظهر لوحة الرسم. أنشئيها بالأمر Canvas ثم أظهريها بالأمر pack().';
      if (!PY.check(SHAPES)) return 'اللوحة ظهرت ✓ بقي الرسم عليها: create_line أو create_rectangle أو create_oval.';
      return /\.\s*mainloop\s*\(\s*\)/.test(code) ? '' : 'الرسم صحيح ✓ أضيفي في النهاية window.mainloop().';
    }},
};
let ME, CUR, W = {}, BUSY = false;
const ed = $('ed'), key = () => `code_${ME.student}_${CUR}`;
const lines = () => { const n = Math.max(9, ed.value.split('\n').length); ed.rows = n + 1; $('ln').textContent = Array.from({length: n}, (_, i) => i + 1).join('\n'); };
const store = () => { try { localStorage[key()] = ed.value; } catch (e) {} };
// لوحات مفاتيح الجوال تكتب تنصيصًا وفواصل عربية: تُحوَّل للرموز التي تفهمها بايثون
const clean = s => s.replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'").replace(/،/g, ',').replace(/؛/g, ';').replace(/\u00A0/g, ' ').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');
function ins(t, back = 0) { ed.focus(); const a = ed.selectionStart; ed.setRangeText(t, a, ed.selectionEnd, 'end'); if (back) ed.selectionStart = ed.selectionEnd = a + t.length - back; lines(); store(); }
ed.oninput = () => { const a = ed.selectionStart, v = clean(ed.value); if (v !== ed.value) { const k = clean(ed.value.slice(0, a)).length; ed.value = v; ed.selectionStart = ed.selectionEnd = k; } lines(); store(); };
ed.onkeydown = e => {
  if (e.isComposing) return;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return run(); }
  if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ins('    '); }
  if (e.key === 'Enter') { e.preventDefault(); const l = ed.value.slice(0, ed.selectionStart).split('\n').pop(); ins('\n' + l.match(/^ */)[0] + (/:\s*$/.test(l) ? '    ' : '')); }
  if (e.key === 'Backspace' && ed.selectionStart === ed.selectionEnd) { const a = ed.selectionStart, l = ed.value.slice(0, a).split('\n').pop(); if (l && /^ +$/.test(l) && l.length % 4 === 0) { e.preventDefault(); ed.setRangeText('', a - 4, a, 'end'); lines(); store(); } }
};
$('keys').innerHTML = [['مسافة ٤', '    '], [':', ':'], ['( )', '()', 1], ['" "', '""', 1], ['[ ]', '[]', 1], ['{ }', '{}', 1], ['*', '*'], ['=', '='], [',', ','], ['.', '.'], ['_', '_'], ['-', '-']].map(([l, t, b]) => `<button type="button" data-k="${esc(t)}" data-b="${b || 0}">${esc(l)}</button>`).join('');
$('keys').onmousedown = e => e.preventDefault();
$('keys').onclick = e => { const b = e.target.closest('[data-k]'); if (b) ins(b.dataset.k, +b.dataset.b); };
const tasks = () => Object.keys(T).filter(k => T[k].g === ME.grade);
function tabs() { const L = tasks(); $('tb').hidden = $('one').hidden = L.length < 2; $('tb').innerHTML = L.map((k, i) => `<button data-t="${k}" class="${k === CUR ? 'on' : ''}">${ar(i + 1)}. ${T[k].t}${W[k]?.ok ? ' ✓' : ''}</button>`).join(''); }
function open(k) {
  CUR = k; tabs(); $('tt').textContent = 'المطلوب: ' + T[k].t; $('goal').innerHTML = T[k].goal; $('res').hidden = true; $('out').innerHTML = $('tk').innerHTML = '';
  let d; try { d = localStorage[key()]; } catch (e) {} ed.value = d || W[k]?.code || ''; lines();
  msg('msg', 'o', W[k]?.ok ? 'أنجزتِ هذا الكود ووصل للمعلمة ✓' : '');
}
$('tb').onclick = e => { const b = e.target.closest('[data-t]'); if (b && !BUSY) open(b.dataset.t); };
$('clr').onclick = () => { if (!BUSY && ed.value && confirm('مسح الكود كله؟')) { ed.value = ''; lines(); store(); ed.focus(); } };
async function run() {
  if (BUSY) return; const code = clean(ed.value), k = CUR; if (!code.trim()) return msg('msg', 'e', 'اكتبي الكود أولًا.');
  BUSY = true; $('run').disabled = true; msg('msg'); $('res').hidden = false;
  try {
    const r = await PY.run(code, $('out'), $('tk'), s => { if (s) $('out').innerHTML = `<span class="sys" dir="rtl">${esc(s)}</span>`; });
    if (r.err) throw r.err;   // تعذّر تحميل بايثون
    const no = r.ok ? T[k].ok(r, code) : (r.line && r.line !== '?' ? `السطر ${ar(r.line)}: ` : '') + (r.hint || 'يوجد خطأ في الكود، راجعي الرسالة في الناتج.');
    if (no) msg('msg', 'e', no); else msg('msg', 'i', 'الكود صحيح ✓ جارٍ إرساله للمعلمة…');
    try {
      const s = await rpc('api_code_save', {p_student: ME.student, p_pin: ME.pin, p_task: k, p_code: code, p_ok: !no});
      if (!no && !s.pass) throw 'لم يُقبل الكود، راجعي المطلوب ثم حاولي مرة أخرى.';
      if (!no) { W[k] = {ok: true, code}; tabs(); msg('msg', 'o', 'أحسنتِ! الكود صحيح ووصل للمعلمة ✓' + (s.graded ? ' رُصدت لكِ ٣٠ من ٣٠ في الاختبار العملي.' : '')); }
    } catch (e) { if (!no) msg('msg', 'e', 'لم يصل الكود للمعلمة: ' + err(e) + ' اضغطي «تشغيل» مرة أخرى.'); }
  } catch (e) { msg('msg', 'e', err(e)); }
  BUSY = false; $('run').disabled = false;
}
$('run').onclick = run;
$('full').onclick = () => parent.tab(1);
if (parent.LABOFF) { $('full').disabled = true; $('full').textContent = 'المعمل الافتراضي: انتهى'; }
(async () => {
  if (parent === window) return location.replace('notebook.html#5');   // الدخول بالأرقام من الصفحة الرئيسية
  try {
    ME = JSON.parse(sessionStorage.hwin); const r = await rpc('api_code_load', {p_student: ME.student, p_pin: ME.pin});
    ME.grade = r.grade; r.items.forEach(i => W[i.task] = i); $('lm').innerHTML = ''; $('app').hidden = false; open(tasks().find(k => W[k]?.ok) || tasks()[0]); PY.load().catch(() => {});
  } catch (e) { msg('lm', 'e', err(e)); }
})();
