// ثالث متوسط: الفترة الحالية للطالبات فقط (المعلمة في #teacher ترى كل شيء). للإلغاء: احذفي سطر period3.js من index.html
window.NO_AUTO_FILM = 1; window.NO_OPENER = 1;   // لا يظهر شيء تلقائيًا عند دخول المحطة؛ زر «🎬 الأفلام» يبقى
(function () {
  if (['#teacher', '#students', '#wheel', '#teams', '#board', '#films', '#pick'].includes(location.hash)) return; // #pick: صفحة الاختيار تعرض النسخة الكاملة
  // المحطات المختارة: ١ القوائم وصفوف البيانات · ٤ القواميس · ٥ القوائم المتداخلة · الاختراق السيبراني · اختبري نفسك
  const KEEP = {
    // 12-14: في كل درس برنامج واحد فقط تكتبه الطالبة (الأهم) — كان قبلها: l1 [0,1,4] · l4 [0,1,5] · l5 [0,1,2,3,4]
    l1: [9],                 // 12-15: تحدي الدوال الجاهزة len/sum/max/min (extra3.js) بدل «قائمة المواد» [4]
    l4: [5],                 // تحدي البرمجة: معدلات الطالبات
    l5: [10],                // 12-15: تحدي فهرسة القوائم المتداخلة (extra3.js) بدل «بيانات العائلات» [6]
    cy: 'all', ex: 'all',
  };
  LESSONS.forEach(L => {
    const k = KEEP[L.id];
    if (!k) { L.hide = 1; return; }
    if (k === 'all') return;
    L.acts.forEach((a, i) => { if (a.t !== 'master' && !k.includes(i)) a.hide = 1; });
  });
  // أسئلة الدروس غير المختارة (المكتبات، تكينتر، الملفات) تختفي — بالرقم نفسه فلا تتغير الإجابات المحفوظة
  const act = (id, t) => (LESSONS.find(L => L.id === id) || { acts: [] }).acts.find(a => a.t === t);
  const only = (a, keep) => a && a.items.forEach((it, i) => { if (!keep.includes(i)) it.hide = 1; });
  only(act('cy', 'cyber'), [0, 1, 4, 5, 6, 9]);   // القوائم والصفوف والقواميس والمتداخلة
  only(act('ex', 'quiz'), [0, 5, 6, 7, 8]);       // السؤال السابع والعاشر والحادي عشر
  const m = act('cy', 'mind');                     // الخريطة الذهنية بلا فرع «الملفات»
  if (m) { const f = m.cats.indexOf('الملفات'); if (f >= 0) { m.cats = m.cats.filter((_, j) => j !== f); m.items = m.items.filter(x => x[1] !== f).map(x => [x[0], x[1] > f ? x[1] - 1 : x[1]]); } }
  LESSONS.forEach(L => L.acts.forEach(a => { if (a.t === 'run') a.paged = 1; })); // كل كود في صفحة
})();
