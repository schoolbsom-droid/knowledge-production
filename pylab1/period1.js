// الفترة الحالية للطالبات فقط (المعلمة في #teacher ترى كل شيء). للإلغاء: احذفي سطر period1.js من index.html
window.NO_AUTO_FILM = 1; window.NO_OPENER = 1;   // لا يظهر شيء تلقائيًا عند دخول المحطة (لا فيلم ولا افتتاحية)؛ زر «🎬 الأفلام» يبقى
(function () {
  if (['#teacher', '#students', '#wheel', '#teams', '#board', '#films', '#pick'].includes(location.hash)) return; // #pick: صفحة الاختيار تعرض النسخة الكاملة
  const SHOW = { a1: 1, af: 1, a2: 1, a5: 1, cy: 1, ae: 1 };              // البطاقات الظاهرة
  const HIDE = {                                        // الأنشطة المخفية (حسب النوع) — لا تُحذف فتبقى إجابات الطالبات محفوظة
    a1: ['match', 'mission', 'traffic', 'trap', 'rush', 'exit'],
    af: ['fhunt', 'ffix', 'book'],
    a2: ['tpr', 'trap', 'rush', 'exit'],
  };
  LESSONS.forEach(L => {
    if (!SHOW[L.id]) { L.hide = 1; return; }
    L.acts.forEach(a => { if ((HIDE[L.id] || []).includes(a.t)) a.hide = 1; });
  });
  // الرسم: المربع والمثلث فقط — قصة · ورشة السلحفاة (مهمتا المربع والمثلث) · جرّبي (المربع والمثلث) · تحدي المربع · تحدي المثلث
  const a5 = LESSONS.find(L => L.id === 'a5');
  if (a5) {
    const keep = a5.acts.map((a, i) => (a.t === 'comic' || a.t === 'turtlepad' || a.t === 'run' || a.t === 'master' || /المربع|المثلث/.test(a.title || '')) ? i : -1);
    a5.acts.forEach((a, i) => { if (!keep.includes(i)) a.hide = 1; });
    const tp = a5.acts.find(a => a.t === 'turtlepad'); if (tp && tp.subs) tp.subs.forEach((m, j) => { if (j !== 1 && j !== 2) m.hide = 1; });
    const rn = a5.acts.find(a => a.t === 'run'); if (rn) rn.items.forEach(it => { if (!/مربع|مثلث/.test(it.h)) it.hide = 1; });
  }
  const fp = (LESSONS.find(L => L.id === 'af') || { acts: [] }).acts.find(a => a.t === 'fplay');
  if (fp) {                                             // مرحلتان فقط (الأولى والثانية) — الترتيب نفسه فلا تتغير النجوم المحفوظة
    fp.flows.forEach((f, j) => { if (j > 1) f.hide = 1; });
    fp.title = 'مرحلتان: لكل مخطط مهارة'; fp.step = 'المرحلتان';
    fp.goal = 'في كل مرحلة مهمة مختلفة مع برق ⚡. اختاري مرحلة، أتمّي مهمتها واجمعي النجوم ★.';
  }
  const ONE = {"a1":1,"a2":3}; // تمارين الكتاب: تمرين واحد سهل لكل درس (رقم التمرين من الصفر)
  LESSONS.forEach(L => { if (ONE[L.id] == null) return; const b = L.acts.find(a => a.t === 'book'); if (b) b.items.forEach((it, i) => { if (i !== ONE[L.id]) it.hide = 1; }); });
  LESSONS.forEach(L => L.acts.forEach(a => { if (a.t === 'run') a.paged = 1; })); // كل كود في صفحة
})();
