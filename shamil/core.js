// المشترك بين صفحتي الأسئلة والكود: الحفظ، بطاقة السؤال، تلوين الكود، التشجيع
'use strict';
const $ = s => document.querySelector(s), KEY = 'shamil-v1';
let S = { a: {}, f: 'all', cur: {}, t: {}, mute: false, streak: 0 };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const good = (q, k) => k === q.a || q.also.includes(k);
const state = q => q.id in S.a ? (good(q, S.a[q.id]) ? 1 : -1) : 0;
const ORD = {};
const order = q => ORD[q.id] ||= q.tf ? [0, 1] : q.o.map((_, k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const isCode = s => !/[\u0600-\u06FF]/.test(s);
const optHTML = s => /^-?[\d.]+$/.test(s) ? `<bdi dir="ltr">${arn(s)}</bdi>` : isCode(s) ? `<code dir="ltr">${esc(s)}</code>` : esc(arn(s));
const PNAME = { 1: 'الجزء الأول', 2: 'الجزء الثاني', 3: 'الاختبار الشامل ٢' };
const LANG = { sql: 'SQL', er: 'SQL', vb: 'VB.NET', tool: 'VB.NET', java: 'Java', web: 'PHP' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- تلوين الكود ---------- */
const HLW = {
  sql: [/^(create|table|insert|into|values|select|from|where|between|and|or|not|is|null|distinct|order|group|by|asc|desc|join|on|as|alter|add|drop|column|rename|to|if|exists|unique|primary|foreign|key|references|grant|revoke|delete|update|set|in|like|having|inner|left|user)$/i, /^(number|varchar2?|char|date|long|integer|int)$/i],
  vb: [/^(module|class|sub|function|end|dim|as|const|if|then|else|elseif|for|each|to|step|next|while|do|loop|until|select|case|try|catch|finally|throw|return|public|private|byval|byref|new|and|or|not|xor|mod|true|false|nothing|in|exit|handles|me|mybase|set|imports|andalso|orelse|is)$/i, /^(integer|string|boolean|double|decimal|short|long|single|byte|sbyte|object|exception|eventargs|console|array|color|borderstyle|view|dialogresult|math|response|server|session)$/i],
  java: [/^(public|private|protected|static|void|class|new|int|double|boolean|char|float|long|short|byte|if|else|for|while|do|switch|case|default|break|continue|return|true|false|null|try|catch|finally|throw|import|final|this)$/, /^(String|System|Math|Integer|Double|Arrays)$/],
  php: [/^(echo|print|if|else|elseif|for|foreach|as|while|do|switch|case|default|break|continue|return|function|true|false|null|array|and|or|new)$/i, /^$/],
};
const sp = (c, t) => `<span class="h-${c}">${esc(t)}</span>`;
function hlPart(s, l) {
  const cm = l === 'sql' ? '--[^\\n]*' : l === 'vb' ? "'[^\\n]*" : l === 'php' ? '(?://|#)[^\\n]*|/\\*[\\s\\S]*?\\*/' : '//[^\\n]*|/\\*[\\s\\S]*?\\*/';
  const st = l === 'vb' ? '"(?:""|[^"\\n])*"?' : `"(?:\\\\.|[^"\\\\\\n])*"?|'(?:\\\\.|[^'\\\\\\n])*'?`;
  const re = new RegExp(`(${cm})|(${st})|(\\$\\w+)|([A-Za-z_]\\w*)|(&H[0-9A-Fa-f]+|\\d+(?:\\.\\d+)?D?)|([\\s\\S])`, 'g'); const [K, T] = HLW[l]; let o = '', m;
  while ((m = re.exec(s))) o += m[1] ? sp('c', m[1]) : m[2] ? sp('s', m[2]) : m[3] ? sp('v', m[3]) : m[4] ? (K.test(m[4]) && s[m.index - 1] !== '.' ? sp('k', m[4]) : T.test(m[4]) && s[m.index - 1] !== '.' ? sp('t', m[4]) : /^\s*\(/.test(s.slice(re.lastIndex, re.lastIndex + 3)) ? sp('f', m[4]) : esc(m[4])) : m[5] ? sp('n', m[5]) : esc(m[6]);
  return o;
}
const hlHtml = s => s.replace(/(<!--[\s\S]*?-->)|(<\/?)([A-Za-z][\w]*)([^<>]*)(>?)|([^<]+|<)/g, (_, c, a, t, at, z, x) => c ? sp('c', c) : t ? sp('k', a + t) + at.replace(/("[^"]*")|([^"]+)/g, (_, q, r) => q ? sp('s', q) : sp('v', r)) + (z ? sp('k', z) : '') : esc(x));
function HL(code, lang) {
  const l = { SQL: 'sql', 'VB.NET': 'vb', Java: 'java', PHP: 'php', HTML: 'html', ASP: 'asp' }[lang] || lang;
  if (l === 'html') return hlHtml(code);
  if (l === 'php' || l === 'asp') { const [a, b] = l === 'php' ? ['<\\?php', '\\?>'] : ['<%=?', '%>']; const re = new RegExp(`(${a})([\\s\\S]*?)(${b}|$)`, 'g'); let o = '', i = 0, m; while ((m = re.exec(code))) { o += hlHtml(code.slice(i, m.index)) + sp('p', m[1]) + hlPart(m[2], l === 'php' ? 'php' : 'vb') + (m[3] ? sp('p', m[3]) : ''); i = re.lastIndex; if (!m[3]) break; } const z = code.slice(i); return o + (i || /<\/?[a-z!]/i.test(code) ? hlHtml(z) : hlPart(code, l === 'php' ? 'php' : 'vb')); }
  return hlPart(code, l);
}
const codeBox = (lang, code, copy) => `<div class="code"><div class="ch"><span>${lang}</span>${copy ? '<button type="button" data-copy>نسخ الكود</button>' : ''}</div><pre dir="ltr">${HL(code, lang)}</pre></div>`;

/* ---------- بطاقة السؤال ---------- */
function explain(q, k) {
  const ok = good(q, k), alt = ok && k !== q.a, w = WHY[q.id] || {};
  return `<div class="exp"><p class="res ${ok ? 'ok' : 'no'}">${ok ? (alt ? '✓ إجابة مقبولة' : '✓ إجابة صحيحة') : '✗ إجابة غير صحيحة'}</p>
    ${!ok && w[k] ? `<p class="mine"><b>لماذا اختياركِ غير صحيح؟</b> ${rich(w[k])}</p>` : ''}
    ${k !== q.a ? `<p class="ans"><b>الإجابة:</b> ${optHTML(q.o[q.a])}</p>` : ''}
    <h3>الشرح</h3><p class="why">${rich(q.e)}</p>
    ${q.d ? `<div class="draw">${q.d}</div>` : ''}
    ${q.c ? `<h3>الكود</h3>${codeBox(q.c[0], q.c[1], 1)}` : ''}
    ${q.tf ? '' : `<h3>شرح كل خيار</h3><ul class="each">${order(q).map(o => `<li class="${o === q.a ? 'ok' : ''}"><b>${o === q.a ? '✓' : q.also.includes(o) ? '≈' : '✗'}</b><div>${optHTML(q.o[o])}<p>${o === q.a ? 'الإجابة الصحيحة، وسببها في الشرح أعلاه.' : rich(w[o] || '')}</p></div></li>`).join('')}</ul>`}
    ${q.note ? `<p class="note"><b>تنبيه:</b> ${rich(q.note)}</p>` : ''}</div>`;
}
function cardBody(q) {
  const dn = q.id in S.a, k = S.a[q.id], long = !q.tf && q.o.some(o => o.length > 26);
  return `<div class="meta"><span>السؤال ${arn(q.n)}</span><span>${PNAME[q.p]}</span><span>${TOPICS[q.k]}</span></div>
    <h2 class="qt">${rich(q.t)}</h2>${q.q ? codeBox(LANG[q.k], q.q) : ''}
    <div class="opts ${long ? 'long' : ''}">${order(q).map(o => `<button type="button" data-o="${o}" ${dn ? 'disabled' : ''} class="${dn ? (o === q.a ? 'ok' : o === k ? (good(q, k) ? 'ok' : 'no') : 'dim') : ''}"><span>${optHTML(q.o[o])}</span>${dn && o === q.a ? '<b>✓</b>' : dn && o === k ? `<b>${good(q, k) ? '✓' : '✗'}</b>` : ''}</button>`).join('')}</div>
    ${dn ? explain(q, k) : ''}`;
}
function answer(q, o) { S.a[q.id] = o; const ok = good(q, o); S.streak = ok ? (S.streak || 0) + 1 : 0; save(); ok ? cheer() : oops(); }
const copyCode = (b, q) => navigator.clipboard?.writeText(q.c[1]).then(() => { b.textContent = 'نُسخ'; }, () => {});

/* ---------- التشجيع ---------- */
let AC; const ac = () => { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; };
function clap(big) { // تصفيق: دفعات ضوضاء قصيرة متفرقة كأنها أيدٍ كثيرة
  const c = ac(), t0 = c.currentTime + .02, len = big ? 2.4 : 1.3, n = big ? 110 : 46, b = c.createBuffer(1, c.sampleRate * .05, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * .009));
  for (let i = 0; i < n; i++) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = Math.random() * len; s.buffer = b; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 1500; f.Q.value = .8; g.gain.value = (.1 + Math.random() * .16) * (1 - t / len * .75); s.connect(f).connect(g).connect(c.destination); s.start(t0 + t); }
}
function tones(a, v = .07) { const c = ac(); a.forEach(([f, t, l]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + l); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + l); }); }
const snd = f => { if (!S.mute) try { f(); } catch (e) {} };
function confetti(n) {
  if (calm()) return; const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.append(c); const x = c.getContext('2d'), C = ['#ECD571', '#AC88B7', '#2E9E5B', '#FF8C6B', '#3A86D6', '#534057'];
  const P = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .4, v: 3 + Math.random() * 4, a: Math.random() * 6, w: 6 + Math.random() * 6, c: C[Math.random() * 6 | 0] })); let k = 0;
  (function f() { x.clearRect(0, 0, c.width, c.height); for (const p of P) { p.y += p.v; p.a += .12; x.save(); x.translate(p.x + Math.sin(p.a) * 14, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.w / 2, -3, p.w, 6); x.restore(); } if (k++ < 170) requestAnimationFrame(f); else c.remove(); })();
}
const PRAISE = ['أحسنتِ!', 'ممتازة!', 'إجابة رائعة!', 'أبدعتِ!', 'صحيح، واصلي!', 'تفكير سليم!'];
const MILE = { 3: ['🌟', 'ثلاث إجابات متتالية'], 5: ['🔥', 'خمس إجابات متتالية'], 10: ['🏆', 'عشر إجابات متتالية'], 15: ['👑', 'خمس عشرة إجابة متتالية'], 20: ['🚀', 'عشرون إجابة متتالية'] };
function pop(em, t, sub, cls = '') { document.querySelector('.pop')?.remove(); const d = document.createElement('div'); d.className = 'pop ' + cls; d.setAttribute('role', 'status'); d.innerHTML = `<span class="em">${em}</span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}`; document.body.append(d); setTimeout(() => d.remove(), cls === 'big' ? 2600 : 1700); }
function cheer(title) {
  const n = S.streak, m = MILE[n] || (n > 20 && n % 10 === 0 ? ['🚀', `${arn(n)} إجابة متتالية`] : null), big = !!m || !!title;
  snd(() => { clap(big); tones(big ? [[523, 0, .2], [659, .12, .2], [784, .24, .2], [1047, .36, .5]] : [[659, 0, .18], [880, .1, .3]]); }); confetti(big ? 170 : 70);
  if (title) pop('🎉', title, '', 'big'); else if (m) pop(m[0], PRAISE[Math.random() * 6 | 0], m[1], 'big'); else pop('👏', PRAISE[Math.random() * 6 | 0]);
}
function oops() { snd(() => tones([[300, 0, .18], [240, .14, .25]], .05)); pop('💪', 'اقرئي الشرح وحاولي مرة أخرى', '', 'soft'); }
function muteBtn() { const b = $('#mute'); if (!b) return; const f = () => { b.textContent = S.mute ? '🔇' : '🔊'; b.setAttribute('aria-label', S.mute ? 'تشغيل الصوت' : 'إيقاف الصوت'); b.title = b.getAttribute('aria-label'); }; f(); b.onclick = () => { S.mute = !S.mute; save(); f(); }; }
muteBtn();
