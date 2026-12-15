// صفحة الكود التفاعلي: محرر ملوّن + تشغيل + نتائج + أجزاء وأسئلة
'use strict';
const CK = 'shamil-code-v1'; let W = {}; try { W = JSON.parse(localStorage.getItem(CK) || '{}'); } catch (e) {}
if (W.v !== 2) { delete W.sql; delete W.java; delete W.php; W.v = 2; }
const saveW = () => { try { localStorage.setItem(CK, JSON.stringify(W)); } catch (e) {} };
const LH = 24, ta = $('#ta'); let P = PROGS[0], part = 0, qi = 0, R = null, step = -1, errLine = 0, dirty = false, runId = 0, timer = 0;
const lang = () => P.lang || P.id, tkey = (p = P, k = part) => p.id + '-' + (k + 1);
const partDone = (p, k) => p.parts[k].q.every(id => state(QS.find(q => q.id === id))) && !!(S.t || {})[tkey(p, k)];

/* ---------- المحرر ---------- */
function ranges() { const L = ta.value.split('\n'), m = {}; let last = 0; L.forEach((s, i) => { const x = /(?:--|'|\/\/|<!--)\s*\[(\d+)\]/.exec(s); if (x) { if (last) m[last][1] = i; last = +x[1]; m[last] = [i, L.length]; } }); if (last) { let e = L.length; while (e > m[last][0] + 1 && !L[e - 1].trim()) e--; m[last][1] = e; } return m; }
function paintEd() {
  const v = ta.value, n = v.split('\n').length, m = ranges(), at = {}; for (const k in m) at[m[k][0]] = k;
  $('#hl').innerHTML = HL(v, lang()) + '\n'; $('#in').style.height = n * LH + 'px';
  $('#gut').innerHTML = Array.from({ length: n }, (_, i) => at[i] ? `<button type="button" data-p="${at[i]}" class="${+at[i] === part + 1 ? 'on' : ''}" aria-label="الجزء ${at[i]}">${arn(at[i])}</button>` : `<i>${i + 1}</i>`).join('');
  const b = [], r = m[part + 1]; if (r) b.push(`<u class="bp" style="top:${r[0] * LH}px;height:${(r[1] - r[0]) * LH}px"></u>`); if (errLine) b.push(`<u class="be" style="top:${(errLine - 1) * LH}px;height:${LH}px"></u>`);
  const t = step >= 0 && R && R.trace[step]; if (t && t.line) b.push(`<u class="bs" style="top:${(t.line - 1) * LH}px;height:${LH}px"></u>`); $('#bands').innerHTML = b.join('');
}
const toLine = l => { const e = $('#ed'); e.scrollTo({ top: Math.max(0, l * LH - 40), behavior: calm() ? 'auto' : 'smooth' }); };
ta.oninput = () => { W[P.id] = ta.value; saveW(); errLine = 0; step = -1; dirty = true; $('#dirty').hidden = false; $('#steps').hidden = true; paintEd(); };
ta.onkeydown = e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
  else if (e.key === 'Tab' && !e.shiftKey && !ta.dataset.esc) { e.preventDefault(); document.execCommand('insertText', false, '    '); }
  else if (e.key === 'Enter') { const s = ta.value.slice(0, ta.selectionStart), ind = /[^\n]*$/.exec(s)[0].match(/^\s*/)[0]; if (ind) { e.preventDefault(); document.execCommand('insertText', false, '\n' + ind); } }
  ta.dataset.esc = e.key === 'Escape' ? '1' : '';
};

/* ---------- SQL ---------- */
let SQLP; const loadSQL = () => SQLP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'sql-wasm.js'; s.onload = () => initSqlJs({ locateFile: f => f }).then(ok, no); s.onerror = () => { SQLP = null; no(new Error()); }; document.head.append(s); });
function splitSQL(src) { const o = []; let b = '', i = 0, line = 1, st = 0; while (i < src.length) { const c = src[i]; if (c === '-' && src[i + 1] === '-') { while (i < src.length && src[i] !== '\n') i++; continue; } if (c === "'") { let j = i + 1; while (j < src.length && src[j] !== "'") j++; const t = src.slice(i, j + 1); st ||= line; b += t; line += t.split('\n').length - 1; i = j + 1; continue; } if (c === ';') { if (b.trim()) o.push({ sql: b.trim(), line: st }); b = ''; st = 0; i++; continue; } if (c === '\n') line++; else if (!st && c.trim()) st = line; b += c; i++; } if (b.trim()) o.push({ sql: b.trim(), line: st, open: 1 }); return o; }
function arErr(m) { let x; return (x = /UNIQUE constraint failed: (.+)/.exec(m)) ? `القيمة موجودة من قبل في ~${x[1]}~، وهو لا يقبل التكرار، فرُفض السجل.` : (x = /NOT NULL constraint failed: (.+)/.exec(m)) ? `الحقل ~${x[1]}~ مفتاح أساسي ولا يقبل ~NULL~.` : /FOREIGN KEY constraint/.test(m) ? 'المفتاح الأجنبي يشير إلى سجل غير موجود في الجدول الآخر، أو يوجد جدول آخر مرتبط بهذا السجل.' : (x = /no such table: (\S+)/.exec(m)) ? `لا يوجد جدول باسم ~${x[1]}~.` : (x = /no such column: "?([^\s"]+)/.exec(m)) ? `لا يوجد عمود باسم ~${x[1]}~. النصوص تُكتب بين علامتي ~' '~.` : (x = /no such function: (\S+)/.exec(m)) ? `لا توجد دالة باسم ~${x[1]}~.` : (x = /table (\S+) already exists/.exec(m)) ? `الجدول ~${x[1]}~ موجود من قبل.` : (x = /has (\d+) columns but (\d+) values/.exec(m)) ? `الجدول فيه ${x[1]} أعمدة، وكتبتِ ${x[2]} من القيم.` : (x = /near "([^"]*)"/.exec(m)) ? `خطأ في كتابة الأمر عند ~${x[1]}~. راجعي ما قبلها أيضًا.` : /incomplete input/.test(m) ? 'الأمر ناقص. راجعي الأقواس ونهاية السطر.' : 'تعذر تنفيذ الأمر.'; }
async function runSQL(src) {
  const Q = await loadSQL(), db = new Q.Database(); db.run('PRAGMA foreign_keys=ON'); const res = [];
  for (const s of splitSQL(src)) {
    const r = { ...s }; res.push(r); const name = re => (re.exec(s.sql) || [])[1]; let x;
    try {
      if ((x = /^create\s+table\s+if\s+not\s+exists\s+(\w+)/i.exec(s.sql)) && db.exec(`SELECT 1 FROM sqlite_master WHERE lower(name)='${x[1].toLowerCase()}'`).length) { r.msg = `الجدول ~${x[1]}~ موجود من قبل، فلم يُنشأ مرة أخرى`; continue; }
      if ((x = /^(grant|revoke)\s+([\w\s,]+?)\s+on\s+(\w+)\s+(to|from)\s+(\w+)$/i.exec(s.sql))) { const g = /grant/i.test(x[1]); if (g !== /to/i.test(x[4])) throw new Error(`near "${x[4]}"`); db.exec('SELECT 1 FROM ' + x[3] + ' LIMIT 1'); r.msg = g ? `مُنحت ~${x[5]}~ صلاحية ~${x[2].toUpperCase()}~ على ~${x[3]}~` : `سُحبت صلاحية ~${x[2].toUpperCase()}~ من ~${x[5]}~`; continue; }
      if ((x = /^create\s+table\s+([_\d]\S*)/i.exec(s.sql))) { r.err = 'name'; r.ar = `الاسم ~${x[1].replace(/\(.*/, '')}~ لا يصح، لأن اسم الجدول يبدأ بحرف.`; continue; }
      if (/^select\b/i.test(s.sql) || /^with\b/i.test(s.sql)) { const st = db.prepare(s.sql); r.cols = st.getColumnNames(); r.rows = []; while (st.step() && r.rows.length < 200) r.rows.push(st.get().map(v => v === null ? null : String(v))); st.free(); continue; }
      db.run(s.sql.replace(/primary\s+key(?!\s*\()/gi, 'PRIMARY KEY NOT NULL')); const n = db.getRowsModified(); let t;
      r.msg = (t = name(/^create\s+table\s+(?:if\s+not\s+exists\s+)?(\w+)/i)) ? `أُنشئ الجدول ~${t}~` : (t = name(/^insert\s+into\s+(\w+)/i)) ? `أُضيف سجل إلى ~${t}~` : (t = name(/^drop\s+table\s+(\w+)/i)) ? `حُذف الجدول ~${t}~ كله` : (t = name(/^alter\s+table\s+(\w+)/i)) ? `عُدّل تصميم الجدول ~${t}~` : /^delete/i.test(s.sql) ? `حُذفت ${n} من السجلات` : /^update/i.test(s.sql) ? `عُدّلت ${n} من السجلات` : 'تم التنفيذ';
    } catch (e) { r.err = e.message || String(e); r.ar = arErr(r.err); }
  } db.close(); return res;
}

/* ---------- نموذج VB ---------- */
const SAMPLE = [['id', 'name', 'city'], ['1', 'Sara', 'Abha'], ['2', 'Huda', 'Riyadh'], ['3', 'Noura', 'Jeddah']];
function mkForm() {
  const F = {}, host = { objs: {}, msgs: [], ev: new Set() }, base = { text: 's', width: 'n', height: 'n', visible: 'b', enabled: 'b', backcolor: 'c', forecolor: 'c' };
  const add = (n, x, p, ext) => {
    const T = { ...base, ...x }, k = n.toLowerCase(), o = F[k] = { text: '', width: 0, height: 0, visible: true, enabled: true, backcolor: null, forecolor: null, ...p };
    host.objs[k] = { h: n, get(nm, args, L, I) { const q = nm.toLowerCase(); if (ext && ext[q]) return ext[q](args || [], L, I, o); if (!(q in T)) throw new LErr(`الأداة ~${n}~ ليس لها خاصية باسم ~${nm}~.`, L); const v = o[q]; return T[q] === 'i' ? items(o, n) : v; },
      set(nm, v, L, I) { let q = nm.toLowerCase(); if (q === 'selectioncolor' && T[q]) q = 'forecolor'; if (!(q in T)) throw new LErr(`الأداة ~${n}~ ليس لها خاصية باسم ~${nm}~.`, L); const t = T[q]; if (t === 'c') { if (!v || !v.color) throw new LErr(`اللون يُكتب هكذا: ~Color.Red~.`, L); } else if (t === 's') v = I.str(v); else if (t === 'n') v = I.coerce(v, 'Integer', L); else if (t === 'b') v = I.coerce(v, 'Boolean', L); else if (t === 'bs') { if (!v || !v.bs) throw new LErr('الإطار يُكتب هكذا: ~BorderStyle.FixedSingle~.', L); } else if (t === 'vw') { if (!v || !v.view) throw new LErr('طريقة العرض تُكتب هكذا: ~View.LargeIcon~.', L); } else if (t === 'ds') { if (v !== null && (!v || !v.tbl)) throw new LErr('مصدر البيانات هنا هو الجدول ~Employees~.', L); } else if (t === 'i') throw new LErr('أضيفي العناصر بالأمر ~Items.Add~.', L);
        if (q === 'selectedindex' && (v < -1 || v >= o.items.length)) throw new LErr(`القائمة فيها ${o.items.length} عناصر، فأرقامها من 0 إلى ${o.items.length - 1}.`, L); o[q] = v; if (q === 'checked' && v && /^radio/.test(k)) for (const z in F) if (/^radio/.test(z) && z !== k) F[z].checked = false; } };
  };
  const items = (o, n) => ({ h: 'Items', items: o.items, get(nm, a, L, I) { const q = nm.toLowerCase(); a = a || []; if (q === 'add') { o.items.push(I.str(a[0])); return null; } if (q === 'clear') { o.items.length = 0; o.selectedindex = -1; return null; } if (q === 'count') return o.items.length; if (q === 'removeat') { o.items.splice(I.num(a[0]), 1); return null; } if (q === 'item') return o.items[I.num(a[0])] ?? null; throw new LErr(`لا يوجد ~${nm}~ في ~Items~.`, L); } });
  add('Form1', {}, { text: 'Form1' }); add('Label1', { borderstyle: 'bs' }, { text: 'Label1', borderstyle: null }); const tb = { clear: (a, L, I, o) => { o.text = ''; return null; } }; add('TextBox1', { borderstyle: 'bs' }, { borderstyle: null }, tb); add('RichTextBox1', { selectioncolor: 'c' }, {}, tb);
  add('Button1', {}, { text: 'Enter name' }); add('Button2', {}, { text: 'Clear' }); add('Button3', {}, { text: 'Color' });
  add('ListBox1', { items: 'i', selectedindex: 'n' }, { items: [], selectedindex: -1 }, { selecteditem: (a, L, I, o) => o.items[o.selectedindex] ?? null });
  add('RadioButton1', { checked: 'b' }, { text: 'Girl', checked: false }); add('RadioButton2', { checked: 'b' }, { text: 'Boy', checked: false }); add('CheckBox1', { checked: 'b' }, { text: 'SQL', checked: false }); add('CheckBox2', { checked: 'b' }, { text: 'Java', checked: false });
  add('DataGrid1', { datasource: 'ds' }, { datasource: null }); add('ListView1', { view: 'vw' }, { view: null }); host.objs.employees = { h: 'Employees', tbl: 1, get() { throw new LErr('استخدمي ~Employees~ مصدرًا للبيانات فقط.'); } };
  host.objs.colordialog1 = { h: 'ColorDialog1', get(nm, a, L) { const q = nm.toLowerCase(); if (q === 'showdialog') { if (host.pick === undefined) throw new Suspend('color'); return { dr: host.pick ? 'ok' : 'cancel', h: 'DialogResult' }; } if (q === 'color') return host.pick || host.last || { color: 'black', name: 'Black' }; throw new LErr(`الأداة ~ColorDialog1~ ليس لها ~${nm}~.`, L); }, set(nm, v) { host.last = v; } };
  host.msg = (t, c) => host.msgs.push([t, c || 'Form1']); host.input = (t, c) => prompt(t) ?? ''; host.F = F; return host;
}
let FM = null; const snapF = F => Object.fromEntries(Object.entries(F).map(([k, o]) => [k, { ...o, ...(o.items ? { items: [...o.items] } : {}) }]));
function fire(ev, pick) {
  const { I, host } = FM; errLine = 0; if (pick === undefined) FM.back = snapF(host.F); else for (const k in FM.back) { const b = FM.back[k], o = host.F[k]; Object.assign(o, b); if (b.items) o.items = [...b.items]; }
  host.pick = pick; host.ask = null; host.msgs = []; I.n = 0; I.depth = 0;
  try { for (const f of Object.values(FM.c.funcs)) if (f.hs.includes(ev)) I.callFn(FM.c, f, host.objs.form1, [null, null].slice(0, f.ps.length)); if (pick) { host.ev.add('color'); host.last = pick; } if (ev.endsWith('.click')) host.ev.add(ev.split('.')[0]); R.err = null; }
  catch (x) { if (x instanceof Suspend) host.ask = ev; else if (x instanceof LErr) { R.err = x; errLine = x.line || 0; } else if (x instanceof RangeError) R.err = new LErr('الإجراء يستدعي نفسه بلا توقف.'); else throw x; }
}
function runForm(code) {
  R = { out: '', err: null, trace: [], code }; const host = mkForm(); let I; try { I = new Interp('vb', code, host); } catch (x) { if (!(x instanceof LErr)) throw x; R.err = x; FM = null; R.form = host.F; R.ev = host.ev; return; }
  const c = Object.values(I.prog.classes)[0]; FM = { I, host, c }; R.form = host.F; R.ev = host.ev; if (!c) { R.err = new LErr('ينقص ~Public Class Form1~.', 1); FM = null; return; } I.top = I.env(null); I.top.fn = I.top; c.mod = true; c.st = I.env(I.top);
  try { for (const d of c.fields) I.exec(d, c.st); } catch (x) { if (x instanceof LErr) { R.err = x; return; } throw x; }
  if (!Object.values(c.funcs).some(f => f.hs.includes('mybase.load') || f.hs.includes('me.load'))) { R.err = new LErr('إجراء ~Form1_Load~ غير مربوط بـ ~Handles MyBase.Load~.', 1); return; } fire('mybase.load'); host.ev.clear();
}
function formHTML() {
  const F = R.form, h = FM && FM.host, st = (o, x = '') => `style="${o.visible ? '' : 'display:none;'}${o.backcolor ? `background:${o.backcolor.color};` : ''}${o.forecolor ? `color:${o.forecolor.color};` : ''}${o.width > 0 ? `width:${Math.min(o.width, 400)}px;` : ''}${o.height > 0 ? `height:${Math.min(o.height, 200)}px;` : ''}${x}"`, dis = o => o.enabled ? '' : 'disabled';
  const B = { none: 'border-color:transparent;', fixedsingle: 'border:1px solid #222;', fixed3d: 'border:2px inset #999;' }, f1 = F.form1, g = F.datagrid1.datasource, lv = F.listview1.view;
  return `<div class="win fw" dir="ltr"><div class="wt"><span>${esc(f1.text)}</span><i>—  ▢  ✕</i></div><div class="wb" ${f1.backcolor ? `style="background:${f1.backcolor.color}"` : ''}>
    <div class="fr"><span class="lbl" ${st(F.label1, F.label1.borderstyle ? B[F.label1.borderstyle.bs] : '')}>${esc(F.label1.text) || '&nbsp;'}</span><input data-f="textbox1" aria-label="TextBox1" value="${esc(F.textbox1.text)}" ${st(F.textbox1, F.textbox1.borderstyle ? B[F.textbox1.borderstyle.bs] : '')} ${dis(F.textbox1)}></div>
    <div class="fr">${[1, 2, 3].map(n => { const o = F['button' + n]; return `<button type="button" data-fb="button${n}" ${st(o)} ${dis(o)}>${esc(o.text)}</button>`; }).join('')}</div>
    <div class="fr top"><ul class="lb" role="listbox" aria-label="ListBox1" ${st(F.listbox1)}>${F.listbox1.items.map((t, k) => `<li role="option" data-li="${k}" class="${k === F.listbox1.selectedindex ? 'on' : ''}">${esc(t)}</li>`).join('') || '<li>&nbsp;</li>'}</ul>
      <div>${['radiobutton1', 'radiobutton2', 'checkbox1', 'checkbox2'].map(k => `<label ${st(F[k])}><input type="${k[0] === 'r' ? 'radio' : 'checkbox'}" name="${k[0]}b" data-ck="${k}" ${F[k].checked ? 'checked' : ''}> ${esc(F[k].text)}</label>`).join('')}</div>
      <div ${st(F.listview1)} class="lv ${lv ? lv.view : ''}">${['📁 Docs', '🖼️ Photo', '📄 File'].map(t => `<span>${t.replace(' ', lv && lv.view === 'largeicon' ? '<br>' : ' ')}</span>`).join('')}</div></div>
    <div class="fr top"><div ${st(F.datagrid1)}>${g ? T(SAMPLE[0], SAMPLE.slice(1)) : '<div class="nog">DataGrid1</div>'}</div><div class="inp rt" ${st(F.richtextbox1)}>${esc(F.richtextbox1.text)}</div></div></div>
    ${h && h.ask ? `<div class="dlg"><div class="win"><div class="wt"><span>Color</span><i>✕</i></div><div class="wb">${['Red', 'Orange', 'Gold', 'Green', 'Teal', 'Blue', 'Purple', 'HotPink', 'Brown', 'Gray', 'Black', 'LightGreen'].map(c => `<button type="button" class="sw" data-col="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<div><button type="button" data-col="">Cancel</button></div></div></div></div>` : h && h.msgs.length ? `<div class="dlg"><div class="win"><div class="wt"><span>${esc(h.msgs[0][1])}</span><i>✕</i></div><div class="wb"><p>${esc(h.msgs[0][0])}</p><button type="button" data-mok>OK</button></div></div></div>` : ''}</div>`;
}

/* ---------- التشغيل والنتائج ---------- */
async function run(opt = {}) {
  const id = ++runId, code = ta.value; stop(); step = -1; errLine = 0; dirty = false; $('#dirty').hidden = true; $('#steps').hidden = true;
  if (P.id === 'sql') { if (!SQLP) $('#out').innerHTML = '<p class="wait">جارٍ تجهيز قاعدة البيانات…</p>'; try { const res = await runSQL(code); if (id !== runId) return; R = { res, out: '', code, trace: [] }; } catch (e) { if (id === runId) $('#out').innerHTML = '<p class="bad">تعذر تحميل قاعدة البيانات. تأكدي من الاتصال ثم اضغطي «تشغيل».</p>'; return; } }
  else if (P.id === 'form') runForm(code);
  else { R = runCode(lang(), code, { input: t => prompt(t) }, true); R.code = code; }
  if (R.err) errLine = R.err.line || 0; paintEd(); show(); if (errLine) toLine(errLine - 1); if (!opt.quiet) check();
}
function check() {
  const x = P.parts[part]; let ok = false; try { ok = !!x.ok(R); } catch (e) {} const k = tkey(); S.t ||= {};
  if (ok && !S.t[k]) { S.t[k] = 1; save(); cheer('نجحت تجربتكِ!'); guide(); tabs(); }
}
const errBox = e => `<p class="bad"><b>${e.line ? `خطأ في السطر ${arn(e.line)}` : 'خطأ'}</b><br>${/^[\x00-\x7F]+$/.test(e.message.replace(/\([^)]*\)/g, '').trim()) ? `<code dir="ltr">${esc(e.message)}</code>` : rich(e.message)}</p>`;
const varsHTML = (v, old) => { const k = Object.keys(v); return k.length ? `<table class="vars" dir="ltr"><thead><tr><th>المتغير</th><th>القيمة</th></tr></thead><tbody>${k.map(n => `<tr class="${old && old[n] !== v[n] ? 'hr' : ''}"><td>${esc(n)}</td><td>${esc(v[n])}</td></tr>`).join('')}</tbody></table>` : '<p class="wait">لا توجد متغيرات بعد.</p>'; };
function page(html) { const t = (/<title>([\s\S]*?)<\/title>/i.exec(html) || [, ''])[1].trim(); return `<div class="brow"><div class="bt"><span dir="auto">${esc(t || P.file)}</span></div><iframe sandbox="" title="صفحة الويب الناتجة" srcdoc="${esc('<style>body{font:16px Tahoma;margin:10px}</style>' + html)}"></iframe></div>`; }
function show() {
  const o = $('#out'); if (!R) return; const t = step >= 0 ? R.trace[step] : null, out = t ? R.out.slice(0, t.out) : R.out, vars = t ? t.vars : R.vars, err = (!t || step === R.trace.length - 1) && R.err ? errBox(R.err) : '';
  if (P.id === 'sql') {
    const m = ranges(), pOf = l => { let k = 0; for (const z in m) if (l - 1 >= m[z][0] && l - 1 < m[z][1]) k = +z; return k; }; let last = -1; const H = [];
    R.res.forEach((r, i) => { const k = pOf(r.line); if (k !== last) { H.push(`<h4 data-rp="${k}" class="${k === part + 1 ? 'on' : ''}">${k ? `الجزء ${arn(k)}` : 'خارج الأجزاء'}</h4>`); last = k; } const p = R.res[i - 1], n = R.res[i + 1]; if (r.msg && n && n.msg === r.msg && pOf(n.line) === k) { n.c = (r.c || 1) + 1; return; } H.push(r.err ? errBox({ line: r.line, message: r.ar }) : r.cols ? T(r.cols, r.rows) + (r.rows.length ? '' : '<p class="wait">لا توجد سجلات تحقق الشرط.</p>') : `<p class="fine">✓ ${rich(r.msg)}${r.c ? ` (${arn(r.c)} مرات)` : ''}</p>`); });
    R.res.forEach(r => delete r.c); o.innerHTML = H.join('') || '<p class="wait">لا توجد أوامر للتنفيذ.</p>'; const h = o.querySelector('h4.on'); o.scrollTop = h ? h.offsetTop - o.offsetTop - 4 : 0;
  } else if (P.id === 'form') o.innerHTML = (R.err ? errBox(R.err) : '') + formHTML();
  else if (P.id === 'php' || P.id === 'asp') o.innerHTML = err + (R.redirect && !t ? `<p class="fine">انتقل المتصفح إلى ~${esc(R.redirect)}~</p>`.replace(/~/g, '') : page(out)) + (P.id === 'php' ? `<div class="two"><div><h5>على الخادم: Session</h5>${kv(R.session)}</div><div><h5>على جهاز المستخدم: Cookie</h5>${kv(R.cookies)}</div></div>${varsHTML(vars, t && step ? R.trace[step - 1].vars : null)}` : '') + `<details class="srcv" ${showSrc ? 'open' : ''}><summary>مصدر الصفحة كما يصل إلى المتصفح</summary><pre dir="ltr">${HL(out, 'html')}</pre></details>`;
  else o.innerHTML = `${err}<div class="cv"><pre class="con" dir="ltr">${esc(out) || ' '}</pre><div>${varsHTML(vars, t && step ? R.trace[step - 1].vars : null)}</div></div>`;
}
let showSrc = false; document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('srcv')) showSrc = e.target.open; }, true);
const kv = m => m && m.size ? `<p dir="ltr"><code>${[...m].map(([k, v]) => esc(k + ' = ' + R.I.str(v))).join('<br>')}</code></p>` : '<p class="wait">فارغ</p>';

/* ---------- خطوة بخطوة ---------- */
function setStep(n) { const L = R.trace.length; step = Math.max(0, Math.min(L - 1, n)); const t = R.trace[step]; $('#sr').max = L - 1; $('#sr').value = step; $('#st').textContent = t.line ? `الخطوة ${arn(step + 1)} من ${arn(L)}: السطر ${arn(t.line)}` : 'انتهى البرنامج'; paintEd(); show(); if (t.line) { const e = $('#ed'), y = (t.line - 1) * LH; if (y < e.scrollTop + 30 || y > e.scrollTop + e.clientHeight - 60) toLine(t.line - 3); } if (step === L - 1) stop(); }
function stop() { clearInterval(timer); timer = 0; $('#sp').textContent = 'تشغيل تلقائي'; }
async function steps() { await run({ quiet: 1 }); if (!R.trace || !R.trace.length) return; $('#steps').hidden = false; const r = ranges()[part + 1]; const k = r ? R.trace.findIndex(t => t.line > r[0] && t.line <= r[1]) : 0; setStep(Math.max(0, k)); }
$('#sb').onclick = () => { stop(); setStep(step - 1); }; $('#sn').onclick = () => { stop(); setStep(step + 1); }; $('#sr').oninput = e => { stop(); setStep(+e.target.value); };
$('#sp').onclick = () => { if (timer) return stop(); if (step >= R.trace.length - 1) setStep(0); $('#sp').textContent = 'إيقاف'; timer = setInterval(() => setStep(step + 1), 900); };
$('#sx').onclick = () => { stop(); step = -1; $('#steps').hidden = true; paintEd(); show(); };

/* ---------- الأجزاء والأسئلة ---------- */
function tabs() {
  $('#progs').innerHTML = PROGS.map(p => { const n = p.parts.filter((_, k) => partDone(p, k)).length; return `<button type="button" data-prog="${p.id}" class="${p === P ? 'on' : ''}" aria-pressed="${p === P}"><b>${p.name}</b><small>${n === p.parts.length ? 'مكتمل ✓' : `${arn(n)} من ${arn(p.parts.length)} ${p.parts.length > 10 ? 'جزءًا' : 'أجزاء'}`}</small></button>`; }).join('');
  const ok = QS.filter(q => state(q) > 0).length, dn = QS.filter(state).length; $('#score').innerHTML = `<span class="ok">${arn(ok)} صحيحة</span><span class="no">${arn(dn - ok)} خاطئة</span>${S.streak > 1 ? `<span class="fire">🔥 ${arn(S.streak)}</span>` : ''}`; $('#pb').style.width = dn / QS.length * 100 + '%';
}
function guide() {
  const x = P.parts[part], done = (S.t || {})[tkey()];
  $('#parts').innerHTML = P.parts.map((y, k) => `<button type="button" data-p="${k + 1}" class="${k === part ? 'on' : ''}${partDone(P, k) ? ' ok' : ''}" title="${y.t}" aria-label="الجزء ${k + 1}: ${y.t}">${arn(k + 1)}</button>`).join('');
  $('#guide').innerHTML = `<p class="gm">الجزء ${arn(part + 1)} من ${arn(P.parts.length)}</p><h2>${x.t}</h2><p>${rich(x.s)}</p><div class="task ${done ? 'ok' : ''}"><h3>${done ? '✓ جرّبتِها على الكود' : 'جرّبي على الكود'}</h3><p>${rich(x.k)}</p>${done ? `<p class="got"><b>ماذا تعلمتِ؟</b> ${rich(x.y)}</p>` : `<details><summary>تلميح</summary><p>${rich(x.h)}</p></details>`}</div>`;
}
function quest() {
  const ids = P.parts[part].q, q = QS.find(z => z.id === ids[qi]), dn = q.id in S.a, last = qi === ids.length - 1, lp = part === P.parts.length - 1, pi = PROGS.indexOf(P);
  $('#qs').innerHTML = `<div class="qh"><h3>أسئلة هذا الجزء</h3><div class="dots">${ids.map((id, k) => { const z = state(QS.find(a => a.id === id)); return `<button type="button" data-qi="${k}" class="${['no', '', 'ok'][z + 1]}${k === qi ? ' cur' : ''}" aria-label="السؤال ${k + 1}">${arn(k + 1)}</button>`; }).join('')}</div></div>${cardBody(q)}
    <nav>${qi ? '<button type="button" data-qi="' + (qi - 1) + '">السابق</button>' : '<span></span>'}${dn ? '<button type="button" class="lnk" data-again>إعادة السؤال</button>' : '<span></span>'}${!last ? `<button type="button" class="${dn ? 'main' : ''}" data-qi="${qi + 1}">التالي</button>` : !lp ? `<button type="button" class="main" data-p="${part + 2}">الجزء ${arn(part + 2)}</button>` : pi < PROGS.length - 1 ? `<button type="button" class="main" data-prog="${PROGS[pi + 1].id}">برنامج ${PROGS[pi + 1].name}</button>` : '<span></span>'}</nav>`;
}
function setPart(n, scroll) { part = Math.max(0, Math.min(P.parts.length - 1, n)); const ids = P.parts[part].q; qi = Math.max(0, ids.findIndex(id => !(id in S.a))); history.replaceState(null, '', '#' + tkey()); guide(); quest(); paintEd(); const r = ranges()[part + 1]; if (r) toLine(r[0]); if (P.id === 'sql' && R && R.res) show(); if (scroll && innerWidth < 980) $('#guide').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); }
function setProg(id, k = 0) { stop(); P = PROGS.find(p => p.id === id) || PROGS[0]; R = null; FM = null; step = -1; errLine = 0; ta.value = W[P.id] ?? P.code; $('#file').textContent = P.file; $('#app').textContent = P.app; $('#ptitle').textContent = P.title; $('#pabout').textContent = P.about; $('#bstep').hidden = P.id === 'sql' || P.id === 'form'; $('#out').innerHTML = ''; $('#ed').scrollLeft = 0; tabs(); setPart(k); run({ quiet: 1 }); }
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-li]'); if (!b) return; const d = b.dataset;
  if (d.prog) { setProg(d.prog); scrollTo({ top: 0 }); } else if (d.p) setPart(+d.p - 1, 1);
  else if (d.o && b.closest('#qs')) { answer(QS.find(z => z.id === P.parts[part].q[qi]), +d.o); quest(); tabs(); guide(); $('#qs .exp')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' }); }
  else if (d.qi) { qi = +d.qi; quest(); } else if ('again' in d) { const id = P.parts[part].q[qi]; delete S.a[id]; delete ORD[id]; save(); quest(); tabs(); } else if ('copy' in d) copyCode(b, QS.find(z => z.id === P.parts[part].q[qi]));
  else if (FM && d.fb) { fire(d.fb + '.click'); paintEd(); show(); check(); } else if (FM && 'col' in d) { const ev = FM.host.ask; fire(ev, d.col ? { color: d.col.toLowerCase(), name: d.col } : null); paintEd(); show(); check(); } else if (FM && 'mok' in d) { FM.host.msgs.shift(); show(); } else if (FM && d.li) { R.form.listbox1.selectedindex = +d.li; fire('listbox1.selectedindexchanged'); show(); }
});
$('#out').addEventListener('input', e => { if (e.target.dataset.f && R.form) R.form[e.target.dataset.f].text = e.target.value; });
$('#out').addEventListener('change', e => { const k = e.target.dataset.ck; if (k && R.form) { if (k[0] === 'r') R.form.radiobutton1.checked = R.form.radiobutton2.checked = false; R.form[k].checked = e.target.checked; if (FM) { fire(k + '.checkedchanged'); show(); } } });
$('#brun').onclick = () => run(); $('#bstep').onclick = steps;
$('#brst').onclick = () => { if (ta.value === P.code || confirm('سيعود كود هذا البرنامج كما كان، وتُحذف تعديلاتكِ عليه. هل تريدين المتابعة؟')) { ta.value = P.code; delete W[P.id]; saveW(); run({ quiet: 1 }); setPart(part); } };
const goHash = () => { const m = /^#(\w+)-(\d+)$/.exec(location.hash); setProg(m ? m[1] : 'sql', m ? +m[2] - 1 : 0); }; addEventListener('hashchange', goHash); goHash();
