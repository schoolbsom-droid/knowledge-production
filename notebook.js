// «مذكرتي الإلكترونية»: صفحات الملزمة كما هي، والطالبة تكتب في خاناتها
const LAB = {1: 'pylab1/', 2: 'pylab2t1/', 3: 'pylab/'}, PROJ = {2: 'video.html', 3: 'store.html'};
const TITLE = 'المذكرة (حل إلكتروني)', PEN = '#1238B4', W = 1400, MAXB = 25 * 1048576;
let ME = null, WHO = {}, VIS = null, D = {}, F = [], CUR = null, SEL = null, BUSY = false;
const phone = () => matchMedia('(pointer:coarse)').matches || innerWidth < 760;

// ---------- الدخول: آخر ٤ أرقام من السجل فقط ----------
const CLS = rpc('api_hw_classes'); CLS.catch(() => {});
let PIN = '', NBUILT = null;
const lock = v => document.querySelectorAll('#login button').forEach(b => b.disabled = v);
async function login() {
  if ($('go').disabled) return;
  const pin = en($('p').value); $('pick').innerHTML = ''; msg('lm');
  if (!/^\d{4}$/.test(pin)) return msg('lm', 'e', 'اكتبي آخر ٤ أرقام من سجلكِ المدني.');
  lock(true);
  try {
    const r = await rpc('api_who', {p_pin: pin});
    if (r.length === 1) await enter(r[0].id, pin);
    else {   // الأرقام نفسها لأكثر من طالبة
      $('pick').innerHTML = '<label>اختاري اسمكِ</label>' + r.map(s => `<button data-s="${s.id}">${esc(s.name)} · ${esc(s.class)}</button>`).join('');
      $('pick').onclick = async e => { const b = e.target.closest('[data-s]'); if (!b) return; lock(true); try { await enter(+b.dataset.s, pin); } catch (x) { msg('lm', 'e', err(x)); } lock(false); };
    }
  } catch (e) { msg('lm', 'e', err(e)); }
  lock(false);
}
$('go').onclick = login; $('p').onkeydown = e => { if (e.key === 'Enter') login(); };
$('p').oninput = () => { if (en($('p').value).length === 4) login(); };
const draft = () => 'nb_draft_' + ME.student;
async function enter(student, pin) {
  await DLP;
  if (typeof NB === 'undefined') throw 'لم يكتمل تحميل الصفحة، حدّثيها وحاولي مرة أخرى.';
  const r = await rpc('api_nb_load', {p_student: student}), cfg = await rpc('api_lab_cfg', {p_lab: 'notebook-g' + r.grade});
  VIS = cfg && Array.isArray(cfg.pages) && cfg.pages.length ? new Set(cfg.pages) : null;   // الصفحات التي اختارتها المعلمة
  ME = {student, pin: 'nb'};   // المذكرة الإلكترونية لا تصل إلا إلى ملفها
  PIN = pin; WHO = r; D = r.data || {}; sessionStorage.me = JSON.stringify({student, pin}); reopen2();
  let old = null; try { old = JSON.parse(localStorage[draft()]); } catch (e) {}
  if (SHUT) {} else if (old && (!r.at || old.at > Date.parse(r.at))) { D = old.d; dirty(); } else localStorage.removeItem(draft());
  $('p').value = ''; $('who').textContent = r.name + ' · ' + r.class; $('hi').textContent = 'أهلًا ' + r.name; $('login').hidden = true; $('app').hidden = false;
  tab(+location.hash.slice(1) || 0); notes();
}
$('out').onclick = async () => {
  if (BUSY) return; close(); await save();
  if (DIRTY && !confirm('آخر إجاباتكِ لم تُحفظ بعد بسبب الاتصال. ستبقى على هذا الجهاز. هل تريدين الخروج؟')) return;
  for (const k of ['me', 'nb', 'code', 'sid', 'nbproj', 'hwin']) sessionStorage.removeItem(k); onbeforeunload = null; history.replaceState(null, '', location.pathname + location.search); location.reload();
};

// ---------- موعد إقفال التسليم: من الخادم (app_settings: submit_deadline)، وتبقى «درجاتي» مفتوحة ----------
let SHUT = false, PSHUT = false, DLINE = null, DL = {}, G2 = false;
const DLP = rpc('api_deadline').then(d => { DL = d; if (!d.at) return; DLINE = d.at; if (d.left <= 0) shut(); else if (d.left < 2e6) setTimeout(shut, d.left * 1000); dlCard(); }, () => {});
async function shut() {
  if (BUSY) return setTimeout(shut, 3000);   // يكتمل الإرسال الجاري أولًا
  if (ME) { close(); await save(); }
  SHUT = PSHUT = true; G2 = false; DIRTY = false; clearTimeout(timer);
  for (const t of [2, 3, 4]) { const b = document.querySelector(`#t0 .tiles [data-t="${t}"]`), m = b.querySelector('small'); m.dataset.o ??= m.textContent; b.disabled = true; m.textContent = 'انتهى وقت التسليم'; }
  document.querySelector('#t0 .tiles [data-t="5"] small').textContent = 'درجتي'; $('t5').innerHTML = '';
  dlCard(); if (ME && +location.hash.slice(1) !== 6) tab(0);
}
// فتح إضافي لثاني متوسط فقط (submit_deadline_g2): المذكرة والصور والمشروع؛ المعمل والاختبار العملي يبقيان مغلقين
function reopen2() {
  if (!SHUT || WHO.grade !== 2 || !(DL.g2_left > 0)) return;
  SHUT = false; G2 = true; DLINE = DL.g2_at;
  for (const t of [2, 3, 4]) { const b = document.querySelector(`#t0 .tiles [data-t="${t}"]`), m = b.querySelector('small'); b.disabled = false; if (m.dataset.o) m.textContent = m.dataset.o; }
  if (DL.g2_left < 2e6) setTimeout(shut, DL.g2_left * 1000); dlCard();
}
function dlCard() {
  const d = new Date(DLINE), o = {timeZone: 'Asia/Riyadh'}, day = d.toLocaleDateString('ar', {...o, weekday: 'long'}), h = +d.toLocaleTimeString('en-GB', {...o, hour: '2-digit'}).slice(0, 2), m = d.toLocaleTimeString('en-GB', {...o, minute: '2-digit'}).padStart(2, '0');
  const at = `${day} ${hijri(d)} الساعة ${ar((h % 12 || 12) + ':' + m)} ${h < 12 ? 'صباحًا' : h < 15 ? 'ظهرًا' : 'مساءً'}`;
  $('dlc').innerHTML = `<div class="tn"><b>${SHUT ? 'انتهى وقت التسليم' : G2 ? 'ملاحظة: يُغلق التسليم اليوم الساعة ٩ مساءً' : 'آخر موعد للتسليم'}</b><p>${SHUT ? 'أُقفل التسليم ' + at + '. يمكنكِ الاطلاع على «درجاتي».' : G2 ? 'فُتح التسليم لطالبات ثاني متوسط حتى ' + at + ': المذكرة الإلكترونية، ورفع المذكرة صور، والمشروع. المعمل والاختبار العملي مغلقان.' : at + '، وبعده يُقفل التسليم.'}</p></div>`;
}

// ---------- الأزرار الستة ----------
window.LABOFF = true;   // المعمل الافتراضي مغلق «انتهى»؛ لإعادة فتحه: false
if (LABOFF) { const b = document.querySelector('#t0 [data-t="1"]'); b.disabled = true; b.querySelector('small').textContent = 'انتهى'; }
const TTL = ['', 'المعمل الافتراضي', 'المشروع', 'المذكرة الإلكترونية', 'رفع المذكرة صور', 'الاختبار العملي', 'درجاتي'];
const hwin = () => sessionStorage.hwin = JSON.stringify({student: ME.student, pin: PIN});
function tab(t) {
  if (!(t >= 0 && t <= 6) || (t === 1 && LABOFF) || (SHUT && t > 1 && t < 5)) t = 0; close(); history.replaceState(null, '', '#' + t);
  $('ttl').textContent = TTL[t]; $('hm').classList.toggle('on', !t);
  for (let i = 0; i <= 6; i++) $('t' + i).hidden = i !== t;
  if (!t && PIN && $('hn').firstChild) notes();   // تتحدّث الملاحظة عند الرجوع للرئيسية
  if (t === 1 && !$('t1').firstChild) openLab(1); else if (t === 2 && !$('t2').firstChild) openProj();
  else if (t === 3) NBUILT ||= Promise.all(['ا', 'a'].map(x => document.fonts.load('500 20px Rubik', x))).catch(() => {}).then(build);
  else if (t === 4 && !$('t4').firstChild) { hwin(); $('t4').innerHTML = '<iframe id="up" title="رفع صور المذكرة" src="homework.html?v=7"></iframe>'; }
  else if (t === 5) { if (!$('t5').querySelector('iframe')) practical(5); }   // من اختبرت «تم»، ومن لم تختبر تكتب الكود
  else if (t === 6) grades();
}
// «ملاحظات المذكرة» في الرئيسية: ملاحظة المعلمة إن وُجدت، وإلا حالة المذكرة في الفترة الثانية
async function notes() {
  const id = ME.student, [g, h] = await Promise.all([myGrades(), rpc('api_hw_mine', {p_student: id, p_pin: PIN})]).catch(() => [0]);
  if (!g || ME.student !== id) return;
  const i = g.items.find(i => i.t === 'الواجبات'); if (!i) return;
  const v = i.p2, of = maxOf(i, 'p2'), full = v === of, sent = h.items[0];
  const t = i.n ? i.n : full ? `اكتملت مذكرتكِ ✓ ودرجة الواجبات ${ar(v)} من ${ar(of)}. أحسنتِ!` : typeof v === 'number' ? `درجة الواجبات ${ar(v)} من ${ar(of)}.`
    : sent ? `وصلت مذكرتكِ بتاريخ ${hijri(sent.at)}، وتنتظر مراجعة المعلمة.` : v || (SHUT && 'لم تصل مذكرتكِ قبل انتهاء وقت التسليم.') || 'لم تصل مذكرتكِ بعد. حلّيها هنا في الموقع ثم اضغطي «إرسال للمعلمة»، أو ارفعي صور حلّكِ على الورق.';
  $('hn').innerHTML = `<div class="tn${full && !i.n ? ' ok' : ''}"><b>ملاحظات المذكرة</b><p>${esc(t)}</p>${full || SHUT ? '' : '<button data-t="3">المذكرة الإلكترونية</button><button data-t="4">رفع المذكرة صور</button>'}</div>`; goto();
}
const goto = () => document.querySelectorAll('#t0 [data-t],#t2 [data-t],#t5 [data-t]').forEach(b => b.onclick = () => tab(+b.dataset.t));
$('hm').onclick = () => tab(0); goto();
const myGrades = () => rpc('api_my_grades', {p_student: ME.student, p_pin: PIN});
function grades() { if (!$('gr').firstChild) $('gr').innerHTML = '<small>جارٍ التحميل…</small>'; myGrades().then(g => $('gr').innerHTML = gradesHtml(g, WHO), e => msg('gr', 'e', err(e))); }
async function practical(t) {
  const el = $('t' + t); el.innerHTML = '<div class="none">جارٍ التحميل…</div>';
  try {
    const [g, ph] = await Promise.all([myGrades(), rpc('api_my_practical', {p_student: ME.student, p_pin: PIN}).catch(() => null)]);   // صور عملها هي فقط، وnull = تعذّر التحميل
    const i = g.items.find(i => i.t === 'الاختبار العملي') || {}, v = i.p2;
    if (typeof v !== 'number' && WHO.grade > 1 && !PSHUT) {
      hwin(); return el.innerHTML = '<iframe title="الاختبار العملي" allow="clipboard-write" src="code.html?v=4"></iframe>';
    }
    el.innerHTML = '<div class="pr"><section><h2>الاختبار العملي · الفترة الثانية</h2>' + (typeof v === 'number'
      ? `<div class="big">تم ✓ ${ar(v)} من ${ar(i.of)}</div><p>أنجزتِ الاختبار العملي، ولا يلزمكِ كتابة كود.</p>` : `<p><b>${esc(v || 'لم تُرصد درجتكِ بعد')}</b></p>`)
      + (WHO.grade > 1 ? (LABOFF ? '<button disabled>المعمل الافتراضي: انتهى</button>' : '<button data-t="1">المعمل الافتراضي للتدريب</button>') : '')
      + (!ph ? '<h2 class="ph">تعذّر تحميل الصور</h2><p>تأكدي من الإنترنت ثم حاولي مرة أخرى.</p><button data-re>إعادة المحاولة</button>' : ph.length ? `<h2 class="ph">${ph.length > 1 ? 'صور عملكِ في الاختبار' : 'صورة عملكِ في الاختبار'}</h2>` + ph.map((s, k) => `<img src="${esc(s)}" alt="عملكِ في الاختبار العملي ${ar(k + 1)}">`).join('') : '') + '</section></div>'; goto();
    const re = el.querySelector('[data-re]'); if (re) re.onclick = () => practical(t);
  } catch (e) { el.innerHTML = `<div class="pr"><section id="pe${t}"></section></div>`; msg('pe' + t, 'e', err(e)); }
}

// الطالبة دخلت مرة واحدة: المعمل والمشروع يفتحان على صفحتها
const LABID = {1: 'pylab-g1', 2: 'pylab-g2t1', 3: 'pylab-g3'}, wait = '<div class="none">جارٍ فتح صفحتكِ…</div>';
function frame(el, u, title) {
  el.innerHTML = wait; const f = document.createElement('iframe'); f.title = title; f.allow = 'clipboard-write;fullscreen'; f.hidden = true; f.src = u; el.append(f);
  return new Promise(ok => f.onload = () => ok({w: f.contentWindow, show: () => { el.querySelector('.none')?.remove(); f.hidden = false; }}));
}
async function openLab(t) {
  const box = $('t' + t);
  const sid = ME.student, lab = LABID[WHO.grade], key = lab + '-v1', raw = localStorage[key]; let old = {}; try { old = JSON.parse(raw) || {}; } catch (e) {}
  localStorage[key] = '{"user":null,"p":{}}';   // حتى لا يبدأ المعمل باسم طالبة سابقة على نفس الجهاز
  const {w, show} = await frame(box, LAB[WHO.grade], 'المعمل');
  try {
    if (w.eval('typeof LESSONS + typeof vTeach + typeof go') !== 'objectfunctionfunction') throw 0;   // ملف ناقص بسبب الاتصال
    for (let i = 0; !(w.document.getElementById('lc')?.options.length > 1) && i < 20; i++) await new Promise(r => setTimeout(r, 200));
    const d = (await rpc('api_lab_load', {p_lab: lab, p_student: sid})).data || {}, mine = old.user?.sid === sid ? old : {}, sum = w.eval('sumP');
    const best = sum(d.p) >= sum(mine.p) ? d : mine, c = (await CLS).find(c => c.name === WHO.class) || {};
    w.eval(`Object.assign(S, ${JSON.stringify({user: {cls: WHO.class, cid: c.id, sid, name: WHO.name}, p: best.p || {}, self: best.self || {}, cele: best.cele || {}})}); localStorage.setItem(STORE, JSON.stringify(S)); sync(true); go('map')`);
  } catch (e) {   // لا نفتح المعمل باسم غيرها، ونعيد ما كان محفوظًا على الجهاز
    if (raw == null) localStorage.removeItem(key); else localStorage[key] = raw;
    box.innerHTML = '<div class="none"><h2>تعذّر فتح المعمل</h2><p>تأكدي من الإنترنت ثم حاولي مرة أخرى.</p><button class="p">إعادة المحاولة</button></div>'; return box.querySelector('button').onclick = () => openLab(t);
  }
  show();
}
async function openProj() {
  const el = $('t2'), u = PROJ[WHO.grade], ss = sessionStorage;
  if (!u) { el.innerHTML = '<div class="none"><h2>مشروعكِ هو حلّ واجبات المذكرة</h2><p>درجة المشروع مرتبطة بحلّ واجبات المذكرة كاملة. حلّيها هنا في الموقع، أو صوّريها من الورق وأرفقيها.</p><button class="p" data-t="3">المذكرة الإلكترونية</button> <button data-t="4">رفع المذكرة صور</button></div>'; return goto(); }
  if (ss.nbproj !== String(ME.student)) for (const k of ['code', 'sid', 'nbproj']) ss.removeItem(k);
  const {w, show} = await frame(el, u, 'المشروع'), g = i => w.document.getElementById(i);
  try {
    for (let i = 0; g('boot') && i < 40; i++) await new Promise(r => setTimeout(r, 250));
    const tv = w.tview; w.tview = async code => { await tv(code); if (ss.code) ss.nbproj = ME.student; };   // تبقى داخلة في صفحتها بعد التحديث
    if (ss.code) w.go('team');
    else {
      const c = (await CLS).find(c => c.name === WHO.class); g('lc').value = g('rc').value = c.id;
      await Promise.all([g('lc').onchange(), g('rc').onchange()]); g('ln').value = g('rn').value = ME.student;
      if (g('rn').value) g('rn').onchange(); w.go('team');
      g('tc').value = g('rp').value = PIN; await w.tview();   // لا تُكتب الأرقام مرة ثانية
    }
  } catch (e) {}
  show();
}
document.querySelectorAll('nav [data-t]').forEach(b => b.onclick = () => tab(+b.dataset.t));

const on = i => !VIS || VIS.has(i + 1), shown = () => NB['g' + WHO.grade].map((_, i) => i).filter(on);
// ---------- الحفظ التلقائي ----------
let DIRTY = false, timer = 0, saving = null;
function dirty() {
  DIRTY = true; try { localStorage[draft()] = JSON.stringify({at: Date.now(), d: D}); } catch (e) {}
  $('st').textContent = 'جارٍ الحفظ…'; clearTimeout(timer); timer = setTimeout(save, 1500);
}
async function save() {
  clearTimeout(timer); if (saving) await saving; if (!DIRTY || !ME || SHUT) return;
  DIRTY = false;
  saving = rpc('api_nb_save', {p_student: ME.student, p_data: D}).then(
    () => { if (!DIRTY) { localStorage.removeItem(draft()); count(); } },
    e => { DIRTY = true; $('st').textContent = 'لم يُحفظ بعد: ' + err(e); clearTimeout(timer); timer = setTimeout(save, 10000); });
  await saving; saving = null;
}
onbeforeunload = () => DIRTY || BUSY || undefined;
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
function count() { const n = Object.entries(D).filter(([k]) => on(parseInt(k.replace('c', '')) - 1)).reduce((s, [, v]) => s + (Array.isArray(v) ? v.length : 1), 0); $('st').textContent = n ? `محفوظ ✓ · الإجابات: ${ar(n)}` : 'اضغطي على أي خانة واكتبي'; }

// ---------- قياس النص: نفس الحساب للشاشة وملف PDF ----------
const X = document.createElement('canvas').getContext('2d'), font = s => `500 ${s}px Rubik,Tahoma,sans-serif`;
const rtl = s => { const m = s.match(/[A-Za-z\u0590-\u08FF]/); return !m || m[0] > '\u0590'; };
function fit(text, w, h, max = 30) {   // بمقاس صفحة عرضها ١٤٠٠
  w -= 16; h -= 6;
  for (let s = Math.min(max, Math.floor(h / 1.2)); ; s--) {
    X.font = font(s); const L = [];
    for (const par of text.split('\n')) {
      let l = '';
      for (let word of par.split(' ')) {
        if (l && X.measureText(l + ' ' + word).width > w) { L.push(l); l = word; } else l = l ? l + ' ' + word : word;
        while (s <= 12 && X.measureText(l).width > w && l.length > 1) { let k = l.length - 1; while (k > 1 && X.measureText(l.slice(0, k)).width > w) k--; L.push(l.slice(0, k)); l = l.slice(k); }
      }
      L.push(l);
    }
    if (s <= 7 || (L.length * s * 1.35 <= Math.max(h, s * 1.35) && L.every(l => X.measureText(l).width <= w))) return {s, L};
  }
}

// ---------- بناء المذكرة ----------
const src = i => `nb/g${WHO.grade}/${String(i + 1).padStart(2, '0')}.webp?v=1`;
const val = f => f.t === 'name' ? WHO.name : f.t === 'cls' ? WHO.class : D[f.k];
const TXT = {t: 1, n: 1, h: 1, name: 1, cls: 1}, NAMES = {t: 'خانة إجابة', n: 'خانة رقم', v: 'صح أو خطأ', m: 'اختيار', c: 'نقطة توصيل', h: 'اليوم أو التاريخ'};
function build() {
  const P = NB['g' + WHO.grade]; F = []; $('jump').innerHTML = '';
  $('pages').innerHTML = P.map((p, i) => `<div class="page" ${on(i) ? '' : 'hidden'} data-p="${i}" style="aspect-ratio:1/${p.r}"><img src="${src(i)}" loading="lazy" alt="صفحة ${ar(i + 1)} من المذكرة"><svg viewBox="0 0 ${W} ${W * p.r}"></svg></div>`).join('');
  P.forEach((p, i) => {
    const el = $('pages').children[i], ex = p.f.some(f => !/^(h|name|cls)$/.test(f[0]));
    if (on(i)) $('jump').insertAdjacentHTML('beforeend', `<option value="${i}">${i ? 'صفحة ' + ar(i + 1) : 'الغلاف'}${ex ? ' ✎' : ''}</option>`);
    p.f.forEach(([t, x, y, w, h, bg, o]) => {
      const f = {t, i, x: x * 14, y: y / 100 * W * p.r, w: w * 14, h: h / 100 * W * p.r, bg: '#' + bg, l: o & 1 ? -3 : 3, rr: o & 2 ? -3 : 3, k: `${i + 1}_${Math.round(x * 10)}_${Math.round(y * 10)}`};
      f.el = document.createElement(t === 'name' || t === 'cls' ? 'div' : 'button'); f.el.className = 'fd ' + t + (t === 'c' ? ' pt' : '');
      f.el.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`; if (NAMES[t]) f.el.setAttribute('aria-label', NAMES[t]); f.el._f = f; el.append(f.el); F.push(f); show(f);
    });
    lines(i);
  });
  count();
}
const CK = [[.2, .55], [.42, .78], [.8, .24]], XX = [[[.25, .25], [.75, .75]], [[.75, .25], [.25, .75]]];
function box(f) { const s = Math.min(f.w, f.h, 60); return (p) => [f.x + f.w / 2 + (p[0] - .5) * s, f.y + f.h / 2 + (p[1] - .5) * s]; }
// كل علامات القلم في الصفحة (صح، خطأ، دائرة، خط توصيل) كمسارات: للشاشة وللملف
function marks(i) {
  const out = [];
  for (const f of F) if (f.i === i && D[f.k] != null) {
    const b = box(f);
    if (f.t === 'v') (D[f.k] ? [CK] : XX).forEach(l => out.push({d: l.map(b)}));
    if (f.t === 'm') f.w > 60 ? out.push({r: [f.x - 3, f.y - 3, f.w + 6, f.h + 6]}) : out.push({d: CK.map(b)});
  }
  for (const [a, b] of D['c' + (i + 1)] || []) { const p = F.find(f => f.k === a), q = F.find(f => f.k === b); if (p && q) out.push({d: [p, q].map(f => [f.x + f.w / 2, f.y + f.h / 2]), l: a + '|' + b}); }
  return out;
}
function lines(i) {
  $('pages').children[i].querySelector('svg').innerHTML = marks(i).map(m => m.r ? `<rect x="${m.r[0]}" y="${m.r[1]}" width="${m.r[2]}" height="${m.r[3]}" rx="16" fill="none" stroke="${PEN}" stroke-width="5"/>` : `<polyline points="${m.d.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="${PEN}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
}
function show(f) {
  if (!TXT[f.t]) return; const v = val(f); if (f.el.contains($('ed'))) return;
  if (!v) return f.el.replaceChildren();
  const r = fit(v, f.w, f.h, f.t === 'name' || f.t === 'cls' ? 38 : 30);
  f.el.innerHTML = `<i style="background:${f.bg};left:${f.l / 14}cqw;right:${f.rr / 14}cqw"></i><b dir="${rtl(v) ? 'rtl' : 'ltr'}" class="${r.L.length > 1 ? 'many' : ''}" style="font-size:${r.s / 14}cqw">${r.L.map(l => `<span>${esc(l) || ' '}</span>`).join('')}</b>`;
}
const set = (f, v) => { if (v === '' || v == null) delete D[f.k]; else D[f.k] = v; dirty(); };

// ---------- الكتابة ----------
const ed = document.createElement('textarea'); ed.id = 'ed'; ed.rows = 1; ed.dir = 'auto'; ed.maxLength = 600; ed.setAttribute('aria-label', 'إجابتكِ'); document.body.append(ed); ed.hidden = true;
const tall = f => f.h > 90;
function size() {
  if (!CUR || !CUR.el.contains(ed)) return; const f = CUR, r = fit(ed.value || ' ', f.w, f.h), k = f.el.parentNode.clientWidth / W;
  ed.style.fontSize = r.s * k + 'px'; ed.style.background = f.bg; ed.style.paddingTop = Math.max(0, (f.h - 6 - r.L.length * r.s * 1.35) / 2 * k) + 'px'; ed.style.textAlign = r.L.length > 1 ? 'start' : 'center';
}
function close() {
  const f = CUR; if (!f) return; CUR = null; f.el.classList.remove('cur'); $('edbar').hidden = true; ed.hidden = true; ed.style.cssText = ''; document.body.append(ed); show(f);
}
function open(f) {
  if (BUSY) return; close(); msg('nm'); CUR = f; f.el.classList.add('cur'); const ph = phone(), v = f.t === 'v';
  if (v && !ph) { f.el.focus(); return; }
  $('vb').hidden = !v; if (v) vbar();
  if (ph) { $('edbar').hidden = false; $('next').before(ed); }
  ed.hidden = v;
  if (!v) {
    ed.inputMode = f.t === 'n' ? 'numeric' : 'text'; ed.value = D[f.k] || ''; if (!ph) { f.el.replaceChildren(ed); size(); }
    ed.focus({preventScroll: true}); ed.setSelectionRange(ed.value.length, ed.value.length);
  } else if (document.activeElement) document.activeElement.blur();
  if (ph) setTimeout(see, 250); else f.el.scrollIntoView({block: 'nearest'});
}
function see() {   // إبقاء الخانة ظاهرة فوق شريط الكتابة ولوحة المفاتيح
  if (!CUR || $('edbar').hidden) return; const vv = visualViewport, off = Math.max(0, innerHeight - vv.height - vv.offsetTop); $('edbar').style.bottom = off + 'px';
  const r = CUR.el.getBoundingClientRect(), s = $('scr').getBoundingClientRect(), bot = $('edbar').getBoundingClientRect().top;
  $('scr').scrollBy({top: (r.top + r.bottom) / 2 - (s.top + bot) / 2, left: (r.left + r.right) / 2 - innerWidth / 2});
}
visualViewport.addEventListener('resize', see);
const vbar = () => $('vb').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v !== '' && D[CUR.k] === +b.dataset.v));
$('vb').onclick = e => { const b = e.target.closest('button'); if (!b || !CUR) return; set(CUR, b.dataset.v === '' ? '' : +b.dataset.v); lines(CUR.i); vbar(); };
ed.oninput = () => { const f = CUR; if (!f) return; let v = ed.value; if (f.t === 'n') { v = ar(en(v).replace(/\D/g, '')).slice(0, 2); if (v !== ed.value) ed.value = v; } set(f, v.trim() ? v : ''); f.el.contains(ed) ? size() : show(f); };
function step(d) {
  const L = F.filter(f => /^[tnhv]$/.test(f.t) && on(f.i)), f = L[L.indexOf(CUR) + d]; if (f) open(f); else close();
}
ed.onkeydown = e => {
  if (e.key === 'Tab') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
  else if (e.key === 'Escape') close();
  else if (e.key === 'Enter' && !(tall(CUR) && !e.ctrlKey)) { e.preventDefault(); step(1); }
};
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1); $('okb').onclick = close;
for (const b of ['prev', 'next']) $(b).onmousedown = e => e.preventDefault();

function cycle(f) { const v = D[f.k]; set(f, v == null ? 1 : v === 1 ? 0 : ''); lines(f.i); }
function link(f) {
  const key = 'c' + (f.i + 1), all = F.filter(q => q.i === f.i && q.t === 'c'), mid = (Math.min(...all.map(q => q.x)) + Math.max(...all.map(q => q.x))) / 2, side = q => q.x > mid;
  const mark = () => all.forEach(q => q.el.classList.toggle('sel', q === SEL));
  if (!SEL || SEL.i !== f.i || side(SEL) === side(f)) { const o = SEL; SEL = SEL === f ? null : f; if (o && o.i !== f.i) o.el.classList.remove('sel'); return mark(); }
  const [a, b] = side(SEL) ? [SEL, f] : [f, SEL], n = [all.filter(side).length, all.filter(q => !side(q)).length]; let L = D[key] || [];
  if (L.some(l => l[0] === a.k && l[1] === b.k)) L = L.filter(l => !(l[0] === a.k && l[1] === b.k));   // إعادة نفس التوصيل تحذفه
  else { L = L.filter(l => !(l[0] === a.k && n[0] >= n[1]) && !(l[1] === b.k && n[1] >= n[0])); L.push([a.k, b.k]); }
  if (L.length) D[key] = L; else delete D[key]; SEL = null; mark(); dirty(); lines(f.i);
}
$('pages').onclick = e => {
  if (e.target === ed) return; const pg = e.target.closest('.page'); if (!pg) return;
  let f = e.target.closest('.fd')?._f;
  if (!f && e.detail) {   // أقرب خانة لموضع اللمس
    let best = 14; for (const q of F) if (q.i === +pg.dataset.p && q.t !== 'name' && q.t !== 'cls') { const r = q.el.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < best) { best = d; f = q; } }
  }
  if (!f) return close(); if (BUSY || f === CUR && f.t !== 'v') return;
  if (f.t === 'm') { close(); set(f, D[f.k] ? '' : 1); lines(f.i); }
  else if (f.t === 'c') { close(); link(f); }
  else if (f.t === 'v') { if (phone()) { if (f !== CUR) open(f); } else { close(); cycle(f); } }
  else open(f);
};

// ---------- الأدوات ----------
$('jump').onchange = () => { close(); $('scr').scrollTo({top: $('pages').children[$('jump').value].offsetTop - $('scr').offsetTop - 6}); };
let Z = 1; const zoom = z => { const s = $('scr'), k = s.scrollTop / s.scrollHeight; Z = Math.min(3, Math.max(.5, z)); $('pages').style.setProperty('--z', Z); s.scrollTop = k * s.scrollHeight; size(); };
$('zi').onclick = () => zoom(Z + .25); $('zo').onclick = () => zoom(Z - .25); addEventListener('resize', size);
let raf = 0; $('scr').onscroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; const y = $('scr').getBoundingClientRect().top + 120; const i = [...$('pages').children].findIndex(p => p.getBoundingClientRect().bottom > y); if (i >= 0) $('jump').value = i; }); };

// ---------- ملف PDF ----------
async function draw(i, c) {
  const im = new Image(); im.src = src(i); await im.decode().catch(() => { throw 'تعذّر تحميل صفحة من المذكرة، تأكدي من الإنترنت وحاولي مرة أخرى.'; });
  c.width = W; c.height = Math.round(W * NB['g' + WHO.grade][i].r); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  for (const f of F) if (f.i === i && TXT[f.t]) {
    const v = val(f); if (!v) continue; const r = fit(v, f.w, f.h, f.t === 'name' || f.t === 'cls' ? 38 : 30), R = rtl(v), many = r.L.length > 1;
    x.fillStyle = f.bg; x.beginPath(); x.roundRect(f.x + f.l, f.y + 3, f.w - f.l - f.rr, f.h - 6, Math.min(10, (f.h - 6) / 2)); x.fill();
    x.fillStyle = PEN; x.font = font(r.s); x.direction = R ? 'rtl' : 'ltr'; x.textAlign = many ? (R ? 'right' : 'left') : 'center'; x.textBaseline = 'middle';
    r.L.forEach((l, j) => x.fillText(l, many ? (R ? f.x + f.w - 8 : f.x + 8) : f.x + f.w / 2, f.y + f.h / 2 + (j - (r.L.length - 1) / 2) * r.s * 1.35));
  }
  x.strokeStyle = PEN; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round';
  for (const m of marks(i)) { x.beginPath(); if (m.r) x.roundRect(...m.r, 16); else m.d.forEach((p, j) => j ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); }
  return {blob: await new Promise(r => c.toBlob(r, 'image/jpeg', .8)), w: c.width, h: c.height};
}
async function pdf() {
  const c = document.createElement('canvas'), P = shown(), n = P.length, out = [];
  for (let i = 0; i < n; i++) { msg('nm', 'i', `جارٍ تجهيز المذكرة… صفحة ${ar(i + 1)} من ${ar(n)}`); out.push(await draw(P[i], c)); }
  return toPdf(out);
}
async function job(f) {
  if (BUSY) return; close(); BUSY = true; $('send').disabled = $('dl').disabled = true;
  try { await f(); } catch (e) { msg('nm', 'e', err(e)); }
  BUSY = false; $('send').disabled = $('dl').disabled = false;
}
$('dl').onclick = () => job(async () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(await pdf()); a.download = `مذكرة المهارات الرقمية - ${WHO.name}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  msg('nm', 'o', 'نُزّل الملف، يمكنكِ حفظه أو طباعته.');
});
$('send').onclick = () => job(async () => {
  if (!Object.keys(D).length) throw 'لم تكتبي أي إجابة بعد.';
  await save(); const blob = await pdf(); if (blob.size > MAXB) throw 'حجم المذكرة أكبر من المسموح، أخبري المعلمة.';
  const old = (await rpc('api_hw_mine', {p_student: ME.student, p_pin: ME.pin})).items.filter(i => i.title === TITLE);
  msg('nm', 'i', 'جارٍ الإرسال… لا تغلقي الصفحة.');
  const s = await drive({a: 'start', ...ME, title: TITLE, size: blob.size, origin: location.origin});
  const id = await put(s.url, blob, k => msg('nm', 'i', `جارٍ الإرسال… ${ar(Math.round(k * 100))}٪`));
  await drive({a: 'done', ...ME, title: TITLE, id, pages: shown().length});
  for (const i of old) await drive({a: 'del', ...ME, id: i.id}).catch(() => {});   // تبقى آخر نسخة فقط
  msg('nm', 'o', 'وصلت مذكرتكِ للمعلمة ✓ يمكنكِ إكمال الحل وإرسالها مرة أخرى، وتحلّ النسخة الجديدة محل السابقة.');
});
try {   // قادمة من صفحة المعلمة «الفصول والدرجات»: تُستعمل مرة واحدة وخلال دقيقة
  const g = JSON.parse(localStorage.getItem('goto')); localStorage.removeItem('goto');
  if (g && Date.now() - g.t < 60000) sessionStorage.me = JSON.stringify({student: g.student, pin: g.pin});
} catch (e) {}
try { const m = JSON.parse(sessionStorage.me); enter(m.student, m.pin).catch(() => sessionStorage.removeItem('me')); } catch (e) {}
$('p').focus();
