// شكل محرر Thonny (الثيم الفاتح الافتراضي) + منع النسخ واللصق للطالبات. يُحمَّل بعد app.js.
(function () {
  const STUDENT = !TEACHER;
  document.body.classList.add('thonny');
  const KW = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
  const BI = new Set('print input int float str len range type abs round min max sum list dict tuple set bool sorted open enumerate zip format chr ord'.split(' '));
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const TOK = /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
  function hl(src) {
    let out = '', last = 0, m, defNext = false;
    TOK.lastIndex = 0;
    while ((m = TOK.exec(src))) {
      out += esc(src.slice(last, m.index)); last = TOK.lastIndex;
      const t = esc(m[0]);
      if (m[1]) out += `<span class="tc">${t}</span>`;
      else if (m[2]) out += `<span class="ts">${t}</span>`;
      else if (m[3]) out += `<span class="tn">${t}</span>`;
      else if (KW.has(m[4])) { out += `<span class="tk">${t}</span>`; defNext = m[4] === 'def' || m[4] === 'class'; continue; }
      else if (defNext) out += `<span class="td">${t}</span>`;
      else if (BI.has(m[4])) out += `<span class="tb2">${t}</span>`;
      else out += t;
      defNext = false;
    }
    return out + esc(src.slice(last)) + '\n';
  }
  const I = {
    nw: '<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15H6z" fill="#fff" stroke="#555"/><path d="M15 2v5h5" fill="none" stroke="#555"/></svg>',
    op: '<svg viewBox="0 0 24 24"><path d="M2 6h7l2 2h11v12H2z" fill="#F5C542" stroke="#9a7a12"/></svg>',
    sv: '<svg viewBox="0 0 24 24"><path d="M3 3h15l3 3v15H3z" fill="#4A7BD0" stroke="#24467f"/><rect x="7" y="3" width="9" height="6" fill="#dfe8f7"/><rect x="6" y="13" width="12" height="7" fill="#fff"/></svg>',
    run: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#3BA33B" stroke="#25752a"/><path d="M9.5 7.5v9l7-4.5z" fill="#fff"/></svg>',
    dbg: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="13" rx="5" ry="7" fill="#5b8f2e"/><path d="M5 9l3 2M19 9l-3 2M4 14h4M20 14h-4M5 19l3-2M19 19l-3-2" stroke="#444" stroke-width="1.6"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill="#D9302C" stroke="#8f1d1a"/><rect x="7" y="10.5" width="10" height="3" fill="#fff"/></svg>',
  };
  const orig = window.ide;
  window.ide = function (host, code, opts) {
    const r = orig(host, code, opts), box = r.el.querySelector('.ide'), ta = r.ta, out = box.querySelector('.out');
    const runB = box.querySelector('.run'), rstB = box.querySelector('.rst');
    box.classList.add('thw');
    const tb = box.querySelector('.tb');
    const head = document.createElement('div'); head.className = 'th-head';
    head.innerHTML = `<div class="th-title"><span class="th-logo"></span>Thonny  -  main.py  @  <b class="th-pos">1 : 1</b></div>
      <div class="th-menu"><span>File</span><span>Edit</span><span>View</span><span>Run</span><span>Tools</span><span>Help</span></div>
      <div class="th-tools"><button class="th-i th-new" title="الأصل (New)">${I.nw}</button><button class="th-i dim" tabindex="-1">${I.op}</button><button class="th-i dim" tabindex="-1">${I.sv}</button><i class="th-sep"></i><button class="th-i th-run" title="تشغيل (F5)">${I.run}</button><button class="th-i dim" tabindex="-1">${I.dbg}</button><i class="th-sep"></i><button class="th-i th-stop dim" tabindex="-1">${I.stop}</button></div>
      <div class="th-tab"><span>main.py</span><i>×</i></div>`;
    tb.replaceWith(head); tb.style.display = 'none'; head.appendChild(tb); // الأزرار الأصلية باقية (مخفية) لأن المحرك يستخدمها
    head.querySelector('.th-run').onclick = () => runB.click();
    head.querySelector('.th-new').onclick = () => rstB.click();
    // تلوين الكود تحت النص
    const wrap = box.querySelector('.edwrap'), pre = document.createElement('pre'); pre.className = 'th-hl'; pre.setAttribute('aria-hidden', 'true');
    const lay = document.createElement('div'); lay.className = 'th-lay'; ta.replaceWith(lay); lay.append(pre, ta);
    const paint = () => { pre.innerHTML = hl(ta.value); pre.style.transform = `translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`; };
    const pos = () => { const v = ta.value.slice(0, ta.selectionStart).split('\n'); head.querySelector('.th-pos').textContent = `${v.length} : ${v[v.length - 1].length + 1}`; };
    ta.addEventListener('input', paint); ta.addEventListener('scroll', paint); ['keyup', 'click', 'input'].forEach(e => ta.addEventListener(e, pos));
    const oset = r.set; r.set = v => { oset(v); paint(); };
    rstB.addEventListener('click', () => setTimeout(paint));
    paint();
    // Shell
    const sh = document.createElement('div'); sh.className = 'th-shtab'; sh.innerHTML = '<span>Shell</span><i>×</i>'; out.before(sh);
    out.innerHTML = '<span class="th-ver">Python 3.12 (Pyodide)\n</span><span class="th-pr">&gt;&gt;&gt; </span>';
    runB.addEventListener('click', () => { out.classList.add('ran'); }, true);
    new MutationObserver(() => { if (!out.classList.contains('ran')) return; const b = out.querySelector(':scope > .th-run1'); if (!b && out.childNodes.length) { const s = document.createElement('span'); s.className = 'th-run1'; s.innerHTML = '<span class="th-pr">&gt;&gt;&gt; </span><span class="th-cmd">%Run main.py</span>\n'; out.prepend(s); } }).observe(out, { childList: true });
    if (STUDENT) ['copy', 'cut', 'paste', 'drop', 'contextmenu'].forEach(e => ta.addEventListener(e, ev => { ev.preventDefault(); if (e === 'paste' || e === 'drop') toastNo(); }));
    return r;
  };
  let tt;
  function toastNo() { let d = document.querySelector('.th-no'); if (!d) { d = document.createElement('div'); d.className = 'th-no'; d.textContent = '✍ اكتبي الكود بنفسكِ، النسخ واللصق غير متاح'; document.body.appendChild(d); } d.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => d.classList.remove('on'), 2200); }
  if (STUDENT) {
    // منع نسخ الأكواد من الصفحة (القصص والأمثلة) — الكتابة داخل المحرر فقط
    document.addEventListener('copy', e => { if (!e.target.closest || !e.target.closest('textarea,input')) { e.preventDefault(); toastNo(); } });
    document.addEventListener('cut', e => e.preventDefault());
    document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('pre,code,.ide,.codeblk')) e.preventDefault(); });
    document.body.classList.add('th-nosel');
  }
})();
