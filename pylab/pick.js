/* «ما يظهر للطالبات» — المعلمة تختار بسرعة المحطات والأنشطة والأسئلة الظاهرة (2026-12-15)
   - يُحمَّل بعد ملف الفترة (period*.js) وقبل app.js.
   - الاختيار محفوظ في Supabase (lab_config) ونسخة في الجهاز؛ إذا وُجد يحل محل ملف الفترة بالكامل.
   - الأنشطة لا تُحذف، فقط تُخفى، فتبقى نقاط الطالبات المحفوظة (مرتبطة برقم النشاط) صحيحة.
   - صفحة المعلمة: index.html#pick (برمز الدخول نفسه لصفحة «الطالبات»). */
(function () {
  const LABID = (window.LABCFG && LABCFG.lab) || 'pylab-g3';
  const CK = 'labcfg-' + LABID;
  const ITEMT = ['run', 'quiz', 'cyber', 'book', 'trap', 'rush'];
  // ما بداخل كل نشاط: الأسئلة/الأمثلة/المراحل/المهمات (كل عنصر يُختار وحده)
  const SUBS = a => { const x = a.t === 'ifplay' ? a.stages : a.t === 'fplay' ? a.flows : a.t === 'turtlepad' ? a.subs : ITEMT.includes(a.t) ? a.items : null; return Array.isArray(x) ? x : null; };           // أنشطة يمكن إخفاء أسئلتها واحدًا واحدًا
  const OTHER_T = ['#teacher', '#students', '#wheel', '#teams', '#board', '#films'];
  const PICK = location.hash === '#pick';
  const STUDENT = !OTHER_T.includes(location.hash) && !PICK;
  const TYPES = {
    comic: 'قصة مصورة', story: 'حكاية', tools: 'ورشة الدوال', run: 'جرّبي بنفسك', traffic: 'إشارة المرور', mission: 'مهمة سرية',
    code: 'برنامج تكتبه', trap: 'Mr. Trap', rush: 'تحدي ٣٠ ثانية', exit: 'تذكرة ختامية', match: 'مطابقة', prints: 'لغز البصمات',
    tpr: 'استجيبي', explore: 'مستكشف', quiz: 'أسئلة', cyber: 'الاختراق', mind: 'خريطة ذهنية', book: 'تمارين الكتاب',
    ifplay: 'مراحل if', fplay: 'مراحل المخططات', fshapes: 'بطاقات الأشكال', fhunt: 'صيّاد الأشكال', ffix: 'أصلحي المخطط',
    turtlepad: 'ورشة السلحفاة', robopad: 'ورشة الروبوت',
  };

  function applyCfg(c) {
    if (!c || typeof LESSONS === 'undefined') return;
    const hl = new Set(c.hideL || []), HA = c.hideA || {}, HI = c.hideI || {};
    LESSONS.forEach(L => {
      L.hide = hl.has(L.id) ? 1 : 0;
      const ha = new Set(HA[L.id] || []);
      L.acts.forEach((a, i) => {
        a.hide = a.t !== 'master' && ha.has(i) ? 1 : 0;
        if (SUBS(a)) {
          const hi = new Set(HI[L.id + ':' + i] || []);
          SUBS(a).forEach((it, j) => { if (it && typeof it === 'object') it.hide = hi.has(j) ? 1 : 0; });
        }
      });
    });
  }
  const readCache = () => { try { return JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) { return null; } };
  const writeCache = c => { try { c ? localStorage.setItem(CK, JSON.stringify(c)) : localStorage.removeItem(CK); } catch (e) {} };

  // ١) الطالبة: طبّقي النسخة المحفوظة في الجهاز فورًا، ثم حدّثيها من الخادم
  if (STUDENT || PICK) applyCfg(readCache());
  if (STUDENT) window.addEventListener('load', async () => {
    try {
      const c = await rpc('api_lab_cfg', { p_lab: LABID });
      if (JSON.stringify(c) === JSON.stringify(readCache())) return;
      writeCache(c);
      if (!c) return location.reload();                      // أُلغي الاختيار ← يعود ملف الفترة
      applyCfg(c);
      if (typeof CUR !== 'undefined' && CUR && ['map', 'login'].includes(CUR.view)) go(CUR.view, CUR.L, CUR.ai);
    } catch (e) {}
  });

  // ٢) صفحة المعلمة
  const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const cut = (s, n) => (s = strip(s)).length > n ? s.slice(0, n) + '…' : s;
  const itemText = (a, it) => {
    if (a.t === 'run') return [it.h, it.code && it.code.split('\n')[0]];
    if (a.t === 'quiz') return [it.q, it.code && it.code.split('\n').slice(-1)[0]];
    if (a.t === 'cyber') return [it.s || it.q, it.code && it.code.split('\n')[0]];
    if (a.t === 'book') return [(it.n ? it.n + ': ' : '') + (it.q || ''), null];
    if (a.t === 'ifplay') return ['مرحلة: ' + (it.title || '') + (it.n ? ' — ' + it.n : ''), null];
    if (a.t === 'fplay') return ['مرحلة: ' + (it.title || '') + (it.sk ? ' — ' + it.sk.n : ''), null];
    if (a.t === 'turtlepad') return ['مهمة: ' + it.g, null];
    if (a.t === 'trap') return [it.say, it.code && it.code[0]];
    if (a.t === 'rush') return [it.q, it.code && it.code.split('\n')[0]];
    return [it.q || it.s || it.h || it.title, null];
  };
  let D = null, DIRTY = false;   // D[lessonIndex] = { on, acts: [{ on, items: [bool] | null }] }

  function readState() {
    D = LESSONS.map(L => ({
      on: !L.hide,
      acts: L.acts.map(a => ({ on: !a.hide, items: SUBS(a) ? SUBS(a).map(it => !(it && it.hide)) : null })),
    }));
  }
  function buildCfg() {
    const c = { v: 1, at: new Date().toISOString(), hideL: [], hideA: {}, hideI: {} };
    LESSONS.forEach((L, li) => {
      const d = D[li];
      if (!d.on) c.hideL.push(L.id);
      const ha = []; L.acts.forEach((a, i) => {
        if (a.t !== 'master' && !d.acts[i].on) ha.push(i);
        const its = d.acts[i].items; if (its) { const hi = its.map((v, j) => v ? -1 : j).filter(j => j >= 0); if (hi.length) c.hideI[L.id + ':' + i] = hi; }
      });
      if (ha.length) c.hideA[L.id] = ha;
    });
    return c;
  }
  const visActs = li => LESSONS[li].acts.filter((a, i) => a.t !== 'master' && D[li].acts[i].on).length;

  function css() {
    if (document.getElementById('pk-css')) return;
    const s = document.createElement('style'); s.id = 'pk-css';
    s.textContent = `
.pk-top{position:sticky;top:0;z-index:20;background:var(--bg);padding:10px 0 12px;border-bottom:2px solid var(--line);margin-bottom:14px}
.pk-top .row{gap:8px;flex-wrap:wrap;align-items:center}
.pk-dirty{background:#FFE7A3;color:#5a4300;border-radius:99px;padding:3px 12px;font-size:13px;font-weight:700}
.pk-st{background:var(--card);border:2px solid var(--line);border-radius:18px;margin:0 0 12px;overflow:hidden}
.pk-st.off{opacity:.55}
.pk-sh{display:flex;gap:10px;align-items:center;padding:12px 14px;cursor:pointer;background:var(--lilac3,#F3EAF6)}
.pk-sh b{font-size:17px}
.pk-sh .mute{font-size:13px}
.pk-q{display:flex;gap:6px;flex-wrap:wrap;padding:8px 14px 0}
.pk-q button{border:1.5px solid var(--line);background:var(--card);border-radius:99px;padding:3px 12px;font:inherit;font-size:13px;cursor:pointer}
.pk-q button:hover{border-color:var(--plum,#7A4D8C)}
.pk-acts{padding:6px 14px 12px}
.pk-a{border-top:1px dashed var(--line);padding:9px 0}
.pk-ah{display:flex;gap:10px;align-items:flex-start;cursor:pointer}
.pk-ah .t{font-weight:700}
.pk-ah .g{font-size:13px;color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pk-badge{font-size:12px;border-radius:99px;padding:1px 9px;background:#EDE3F2;color:#53325F;white-space:nowrap;font-weight:700}
.pk-badge.code{background:#D9F2E3;color:#145A32}
.pk-a.off .pk-ah{opacity:.45}
.pk-its{display:grid;gap:5px;margin:7px 30px 0 0}
.pk-it{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;cursor:pointer;padding:5px 8px;border-radius:10px;background:var(--bg)}
.pk-it.off{opacity:.45;text-decoration:line-through}
.pk-it code{direction:ltr;unicode-bidi:isolate;font-size:12.5px;background:#2B2030;color:#F2EAF4;border-radius:6px;padding:0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px;display:inline-block;vertical-align:middle}
.pk-sw{flex:none;width:22px;height:22px;accent-color:#3E8E5E;cursor:pointer;margin-top:2px}
.pk-sub{font-size:13px;font-weight:700;color:var(--plum,#7A4D8C);margin:2px 0 1px}
.pk-warn{color:#A33;font-size:13px;font-weight:700}
.pk-toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#2B2030;color:#fff;padding:10px 20px;border-radius:14px;z-index:90;font-weight:700}`;
    document.head.appendChild(s);
  }
  function toast(m) { const t = document.createElement('div'); t.className = 'pk-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
  const tok = () => { try { return sessionStorage.getItem('ttok'); } catch (e) { return null; } };

  window.vPick = async function () {
    css();
    if (!tok()) {
      main().innerHTML = `<div class="card" style="max-width:420px;margin:40px auto;text-align:center"><h1 class="h1">ما يظهر للطالبات</h1><p class="mute">أدخلي رقمكِ السري (نفس رقم صفحة «الطالبات»)</p><input class="in" id="pkp" type="password" inputmode="numeric" style="text-align:center;font-size:20px"><p class="mute" id="pkm"></p><button class="btn" id="pkg">دخول</button></div>`;
      const goin = async () => { $('#pkm').textContent = '…'; try { const r = await rpc('api_t_login', { p_pin: $('#pkp').value }); if (r.error) return $('#pkm').textContent = r.error; try { sessionStorage.setItem('ttok', r.token); } catch (e) {} vPick(); } catch (e) { $('#pkm').textContent = 'تعذّر الاتصال، حاولي مرة أخرى.'; } };
      $('#pkg').onclick = goin; $('#pkp').onkeydown = e => { if (e.key === 'Enter') goin(); }; $('#pkp').focus(); return;
    }
    if (!D) {
      main().innerHTML = '<p class="mute">جارٍ التحميل…</p>';
      try { const c = await rpc('api_lab_cfg', { p_lab: LABID }); writeCache(c); applyCfg(c); } catch (e) {}
      readState();
    }
    draw();
  };

  function draw() {
    const saved = readCache();
    const nL = D.filter(d => d.on).length, nA = D.reduce((s, d, li) => s + (d.on ? visActs(li) : 0), 0);
    main().innerHTML = `<div class="pk-top"><div class="row"><h1 class="h1" style="margin:0;flex:1">🎛️ ما يظهر للطالبات</h1>
      ${DIRTY ? '<span class="pk-dirty">تغييرات لم تُحفظ</span>' : ''}
      <button class="btn" id="pks">💾 حفظ للطالبات</button>
      <button class="btn ghost" id="pkr" title="يحذف اختياركِ ويعود المعمل كما كان">↺ الوضع الأصلي</button></div>
      <p class="mute" style="margin:6px 0 0">ظاهر الآن: <b>${ar(nL)}</b> محطة · <b>${ar(nA)}</b> نشاط. اضغطي أي سطر لإظهاره أو إخفائه، ثم «حفظ للطالبات». ${saved && saved.at ? '· آخر حفظ: ' + new Date(saved.at).toLocaleString('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit' }) : '· لم تحفظي اختيارًا بعد (يعمل الإعداد الحالي للفترة)'}</p></div>
      <div id="pkl"></div>`;
    const box = $('#pkl');
    LESSONS.forEach((L, li) => {
      const d = D[li], nv = visActs(li);
      const st = h(`<div class="pk-st${d.on ? '' : ' off'}">
        <div class="pk-sh"><input type="checkbox" class="pk-sw" ${d.on ? 'checked' : ''} aria-label="إظهار المحطة"><div style="flex:1"><b>${esc(L.title)}</b><div class="mute">${L.pages ? 'ص' + esc(String(L.pages)) + ' · ' : ''}${d.on ? `ظاهر ${ar(nv)} من ${ar(L.acts.filter(a => a.t !== 'master').length)} نشاط` : 'المحطة مخفية'}${d.on && !nv ? ' · <span class="pk-warn">لا يوجد نشاط ظاهر!</span>' : ''}</div></div><span class="mute">${d.on ? '▾' : '▸'}</span></div>
        ${d.on ? `<div class="pk-q"><button data-q="all">الكل</button><button data-q="none">لا شيء</button>${L.acts.some(a => a.t === 'code') ? '<button data-q="code">البرامج فقط</button><button data-q="code1">برنامج واحد</button>' : ''}</div><div class="pk-acts"></div>` : ''}</div>`);
      $('.pk-sh', st).onclick = e => { d.on = !d.on; DIRTY = true; draw(); };
      $$('.pk-q button', st).forEach(b => b.onclick = () => {
        const q = b.dataset.q; let first = true;
        L.acts.forEach((a, i) => {
          if (a.t === 'master') return;
          const on = q === 'all' ? true : q === 'none' ? false : a.t === 'code' && (q === 'code' || first);
          if (q === 'code1' && a.t === 'code' && first) first = false;
          d.acts[i].on = on; if (d.acts[i].items && on) d.acts[i].items = d.acts[i].items.map(() => true);
        });
        DIRTY = true; draw();
      });
      const acts = $('.pk-acts', st);
      if (acts) L.acts.forEach((a, i) => {
        if (a.t === 'master') return;
        const s = d.acts[i];
        const row = h(`<div class="pk-a${s.on ? '' : ' off'}"><div class="pk-ah"><input type="checkbox" class="pk-sw" ${s.on ? 'checked' : ''}><div style="flex:1"><div><span class="pk-badge${a.t === 'code' ? ' code' : ''}">${esc(TYPES[a.t] || a.t)}</span> <span class="t">${esc(a.title || '')}</span></div><div class="g">${esc(cut(a.task || a.goal || '', 160))}</div></div></div></div>`);
        $('.pk-ah', row).onclick = () => { s.on = !s.on; DIRTY = true; draw(); };
        if (s.on && s.items && s.items.length > 1) {
          const its = h(`<div class="pk-its"></div>`);
          its.appendChild(h(`<div class="pk-sub">اختاري من داخل «${esc(a.title || TYPES[a.t] || '')}»:</div>`));
          SUBS(a).forEach((it, j) => {
            const [t, c] = itemText(a, it || {});
            const r = h(`<div class="pk-it${s.items[j] ? '' : ' off'}"><input type="checkbox" class="pk-sw" style="width:18px;height:18px" ${s.items[j] ? 'checked' : ''}><div>${ar(j + 1)}. ${esc(cut(t, 110))} ${c ? `<code>${esc(c)}</code>` : ''}</div></div>`);
            r.onclick = () => { s.items[j] = !s.items[j]; if (!s.items.some(Boolean)) s.on = false; DIRTY = true; draw(); };
            its.appendChild(r);
          });
          row.appendChild(its);
        }
        acts.appendChild(row);
      });
      box.appendChild(st);
    });
    $('#pks').onclick = async () => {
      const c = buildCfg();
      try { await rpc('api_t_lab_cfg', { p_token: tok(), p_lab: LABID, p_cfg: c }); }
      catch (e) { try { sessionStorage.removeItem('ttok'); } catch (x) {} toast('انتهت الجلسة: أدخلي الرقم السري ثم اضغطي «حفظ» مرة أخرى'); return vPick(); }
      writeCache(c); DIRTY = false; draw(); toast('تم الحفظ ✓ يظهر للطالبات عند فتح المعمل');
    };
    $('#pkr').onclick = async () => {
      if (!confirm('حذف اختياركِ وإرجاع المعمل لإعداده الأصلي؟')) return;
      try { await rpc('api_t_lab_cfg', { p_token: tok(), p_lab: LABID, p_cfg: null }); } catch (e) { return toast('تعذّر الاتصال'); }
      writeCache(null); DIRTY = false; location.reload();
    };
  }
  window.addEventListener('beforeunload', e => { if (PICK && DIRTY) { e.preventDefault(); e.returnValue = ''; } });
})();
