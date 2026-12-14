// الفترة الحالية للطالبات فقط (المعلمة في #teacher ترى كل شيء). للإلغاء: احذفي سطر period1.js من index.html
window.NO_AUTO_FILM = 1; window.NO_OPENER = 1;   // لا يظهر شيء تلقائيًا عند دخول المحطة (لا فيلم ولا افتتاحية)؛ زر «🎬 الأفلام» يبقى
(function () {
  if (['#teacher', '#students', '#wheel', '#teams', '#board', '#films'].includes(location.hash)) return;
  const SHOW = { a1: 1, af: 1, a2: 1, cy: 1, ae: 1 };              // البطاقات الظاهرة
  const HIDE = {                                        // الأنشطة المخفية (حسب النوع) — لا تُحذف فتبقى إجابات الطالبات محفوظة
    a1: ['match', 'mission', 'traffic', 'trap', 'rush', 'exit'],
    af: ['fhunt', 'ffix', 'book'],
    a2: ['tpr', 'trap', 'rush', 'exit'],
  };
  LESSONS.forEach(L => {
    if (!SHOW[L.id]) { L.hide = 1; return; }
    L.acts.forEach(a => { if ((HIDE[L.id] || []).includes(a.t)) a.hide = 1; });
  });
  const fp = (LESSONS.find(L => L.id === 'af') || { acts: [] }).acts.find(a => a.t === 'fplay');
  if (fp) {                                             // مرحلتان فقط (الأولى والثانية) — الترتيب نفسه فلا تتغير النجوم المحفوظة
    fp.flows = FLOWS.slice(0, 2);
    fp.title = 'مرحلتان: لكل مخطط مهارة'; fp.step = 'المرحلتان';
    fp.goal = 'في كل مرحلة مهمة مختلفة مع برق ⚡. اختاري مرحلة، أتمّي مهمتها واجمعي النجوم ★.';
  }
})();
