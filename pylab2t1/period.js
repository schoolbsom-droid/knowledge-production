// الفترة الحالية للطالبات فقط (المعلمة في #teacher ترى كل شيء). للإلغاء: احذفي سطر period.js من index.html
window.NO_AUTO_FILM = 1; window.NO_OPENER = 1;   // لا يظهر شيء تلقائيًا عند دخول المحطة؛ زر «🎬 الأفلام» يبقى
(function () {
  if (['#teacher', '#students', '#wheel', '#teams', '#board', '#films', '#pick'].includes(location.hash)) return; // #pick: صفحة الاختيار تعرض النسخة الكاملة
  // الظاهر: رقم النشاط (من الصفر) الذي يبقى. المستوى مبتدئ: قصة + جرّبي + تحدٍّ سهل + تمارين الكتاب
  const KEEP = {
    t1: [0, 2, 5, 6],        // قصة · جرّبي · الطقس المعتدل · تمارين الكتاب
    t2: [0, 1, 2, 5, 6],     // قصة · المراحل (٣) · جرّبي · رقم موجب · تمارين الكتاب
    t3: [0, 1, 2, 4, 6],     // قصة · المراحل (٣) · جرّبي · زوجي أو فردي · تمارين الكتاب
    t7: [0, 2, 4, 6],        // قصة · جرّبي · مساحة المستطيل · تمارين الكتاب
    tc: 'all', te: 'all',
  };
  LESSONS.forEach(L => {
    const k = KEEP[L.id];
    if (!k) { L.hide = 1; return; }
    if (k === 'all') return;
    L.acts.forEach((a, i) => { if (a.t !== 'master' && !k.includes(i)) a.hide = 1; });
  });
  ['t2', 't3'].forEach(id => {                          // أول ٣ مراحل فقط (الأسهل) — الترتيب نفسه فلا تتغير النجوم المحفوظة
    const a = (LESSONS.find(L => L.id === id) || { acts: [] }).acts.find(x => x.t === 'ifplay');
    if (a) { a.stages.forEach((st, j) => { if (j > 2) st.hide = 1; }); a.title = a.title.replace('عشر مراحل', 'ثلاث مراحل'); a.step = 'ثلاث مراحل'; }
  });
  const r2 = (LESSONS.find(L => L.id === 't2') || { acts: [] }).acts.find(a => a.t === 'run'); // جملة if: مثال ١ و٢ فقط
  if (r2) r2.items.forEach(it => { if (!/^مثال [١٢]:/.test(it.h)) it.hide = 1; });
  const ONE = {"t1":3,"t2":4,"t3":2,"t7":4}; // تمارين الكتاب: تمرين واحد سهل لكل درس (رقم التمرين من الصفر)
  LESSONS.forEach(L => { if (ONE[L.id] == null) return; const b = L.acts.find(a => a.t === 'book'); if (b) b.items.forEach((it, i) => { if (i !== ONE[L.id]) it.hide = 1; }); });
  LESSONS.forEach(L => L.acts.forEach(a => { if (a.t === 'run') a.paged = 1; })); // كل كود في صفحة
})();
