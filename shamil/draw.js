// رسومات الشرح (SVG وجداول)
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const arn = x => String(x).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// نص عربي، والكود بين علامتي ~ ~
const rich = s => String(s).split('~').map((p, i) => i % 2 ? `<code dir="ltr">${esc(p)}</code>` : esc(arn(p))).join('').replace(/\n/g, '<br>');
// جدول: r = صفوف مظللة، c = أعمدة مظللة، x = صفوف محذوفة، cap = عنوان
const T = (head, rows, o = {}) => `<figure class="tw"><table dir="${o.rtl ? 'rtl' : 'ltr'}"><thead><tr>${head.map((h, j) => `<th class="${(o.c || []).includes(j) ? 'hc' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${(o.r || []).includes(i) ? 'hr' : ''}${(o.x || []).includes(i) ? ' xr' : ''}">${r.map((v, j) => `<td ${/[A-Za-z$]/.test(v) && !/[\u0600-\u06FF]/.test(v) ? 'dir="ltr" ' : ''}class="${(o.c || []).includes(j) ? 'hc' : ''}">${v === null ? '<i>NULL</i>' : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>${o.cap ? `<figcaption>${rich(o.cap)}</figcaption>` : ''}</figure>`;
const ROW = (...a) => `<div class="drow">${a.join('')}</div>`;
const ARROW = t => `<div class="darr"><span>${t ? rich(t) : ''}</span><b>⬇</b></div>`;
const svg = (w, h, b) => `<svg class="dsvg" viewBox="0 0 ${w} ${h}" style="max-width:${w}px" direction="ltr">${b}</svg>`;
const tx = (x, y, s, o = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${/[\u0600-\u06FF]/.test(s) ? 'direction="rtl"' : o.includes('class=') ? '' : 'class="m"'} ${o}>${esc(s)}</text>`;
const box = (x, y, w, h, on, rx = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="s${on ? ' on' : ''}"/>`;
const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="l"/>`;
// رموز المخطط الانسيابي
function FLOW(on) {
  const it = [['start', 'البداية والنهاية', x => `<ellipse cx="${x}" cy="45" rx="62" ry="28" class="s${on === 'start' ? ' on' : ''}"/>`, 'بيضاوي'], ['proc', 'العمليات', x => box(x - 60, 18, 120, 54, on === 'proc', 4), 'مستطيل'],
    ['dec', 'القرار (الشرط)', x => `<path d="M${x} 8 L${x + 66} 45 L${x} 82 L${x - 66} 45Z" class="s${on === 'dec' ? ' on' : ''}"/>`, 'معين'], ['io', 'الإدخال والإخراج', x => `<path d="M${x - 44} 18 H${x + 64} L${x + 44} 72 H${x - 64}Z" class="s${on === 'io' ? ' on' : ''}"/>`, 'متوازي أضلاع']];
  return ROW(...it.map(k => { const x = 70; return svg(140, 118, k[2](x) + tx(x, 50, k[3]) + tx(x, 108, k[1], k[0] === on ? 'class="b"' : '')); }));
}
// مخطط الكيانات والعلاقات
function ERD(on) {
  return svg(560, 190, line(150, 120, 410, 120) + line(90, 98, 60, 45) + line(90, 98, 165, 45) + line(470, 98, 470, 45)
    + box(30, 95, 120, 50, on === 'ent', 4) + tx(90, 125, 'الطالب') + box(410, 95, 120, 50, on === 'ent', 4) + tx(470, 125, 'المادة')
    + `<path d="M280 82 L340 120 L280 158 L220 120Z" class="s${on === 'rel' ? ' on' : ''}"/>` + tx(280, 125, 'يدرس')
    + [[60, 'الاسم'], [170, 'الرقم'], [470, 'العنوان']].map(a => `<ellipse cx="${a[0]}" cy="30" rx="48" ry="20" class="s${on === 'att' ? ' on' : ''}"/>` + tx(a[0], 35, a[1])).join('')
    + tx(90, 172, 'مستطيل = كيان', on === 'ent' ? 'class="b"' : '') + tx(280, 182, 'معين = علاقة', on === 'rel' ? 'class="b"' : '') + tx(330, 35, 'بيضاوي = صفة', on === 'att' ? 'class="b"' : ''));
}
// علاقة واحد إلى متعدد
const ONE2M = (a, bs) => svg(460, 60 * bs.length + 10, bs.map((b, i) => line(310, 30 * bs.length + 5, 150, 35 + i * 60) + box(20, 12 + i * 60, 130, 44) + tx(85, 40 + i * 60, b)).join('') + box(310, 30 * bs.length - 20, 130, 50, 1) + tx(375, 30 * bs.length + 11, a) + tx(296, 30 * bs.length - 12, '1', 'style="font-weight:700"') + tx(166, 18, 'M', 'style="font-weight:700"'));
// جدولان مرتبطان بمفتاح
const FK = () => svg(520, 170, `<path d="M190 68 C260 68 270 118 330 118" class="l on2"/>`
  + tx(110, 18, 'Department') + box(30, 28, 160, 110, 0, 8) + `<rect x="30" y="50" width="160" height="32" class="s on"/>` + tx(110, 71, 'dept_id  (PK)') + tx(110, 108, 'dept_name')
  + tx(410, 18, 'Employee') + box(330, 28, 160, 110, 0, 8) + tx(410, 56, 'emp_id  (PK)') + tx(410, 82, 'name') + `<rect x="330" y="102" width="160" height="32" class="s on"/>` + tx(410, 123, 'dept_id  (FK)') + tx(110, 160, 'مفتاح أساسي') + tx(410, 160, 'مفتاح أجنبي يشير إليه'));
// مصفوفة أحادية
const ARR = (v, on) => svg(v.length * 80 + 90, 92, v.map((a, i) => box(80 + i * 80, 12, 76, 44, i === on, 6) + tx(118 + i * 80, 40, a) + tx(118 + i * 80, 78, String(i), i === on ? 'class="b m"' : '')).join('') + tx(38, 78, 'Index'));
// مصفوفة ثنائية
const GRID = (r, c) => svg((c + 1) * 62 + 70, (r + 1) * 36 + 40, Array.from({ length: r + 1 }, (_, i) => tx(34, 56 + i * 36, String(i), 'class="b m"') + Array.from({ length: c + 1 }, (_, j) => (i ? '' : tx(91 + j * 62, 22, String(j), 'class="b m"')) + box(62 + j * 62, 34 + i * 36, 58, 32, 0, 5) + tx(91 + j * 62, 55 + i * 36, i + ',' + j)).join('')).join(''));
// خطوات حسابية
const STEPS = a => `<ol class="stp" dir="ltr">${a.map((s, i) => `<li class="${i === a.length - 1 ? 'end' : ''}"><code>${esc(s)}</code></li>`).join('')}</ol>`;
// نافذة برنامج
const WIN = (body, t = 'Form1') => `<div class="win" dir="ltr"><div class="wt"><span>${esc(t)}</span><i>—  ▢  ✕</i></div><div class="wb">${body}</div></div>`;
const CAP = (b, t) => `<figure class="tw">${b}<figcaption>${rich(t)}</figcaption></figure>`;
const CHARS = s => svg(s.length * 46 + 10, 76, [...s].map((c, i) => box(6 + i * 46, 8, 42, 38, 0, 6) + tx(27 + i * 46, 33, c === ' ' ? '␣' : c) + tx(27 + i * 46, 66, String(i + 1), i === s.length - 1 ? 'class="b m"' : '')).join(''));
// متصفح وخادم
const NET = (on, a, b) => svg(540, 150, box(20, 30, 170, 76, on === 'c') + tx(105, 62, 'جهاز المستخدم') + tx(105, 88, a || 'Client') + box(350, 30, 170, 76, on === 's') + tx(435, 62, 'الخادم') + tx(435, 88, b || 'Server')
  + `<path d="M196 54 H340 M332 48 L342 54 L332 60" class="l"/><path d="M344 86 H200 M208 80 L198 86 L208 92" class="l"/>` + tx(270, 44, 'طلب الصفحة') + tx(270, 108, 'صفحة HTML جاهزة'));
const TRUTH = (op, f, hi) => T(['A', 'B', op], [[1, 1], [1, 0], [0, 1], [0, 0]].map(([a, b]) => [a ? 'True' : 'False', b ? 'True' : 'False', f(a, b) ? 'True' : 'False']), { r: hi, c: [2] });
