// ثالث متوسط — أنشطة أُضيفت بعد استعمال الطالبات للمعمل: تُضاف قبل «بطاقة الإتقان» وبعد أنشطة strat3.js
// فلا تتغير أرقام الأنشطة القديمة (التقدم محفوظ برقم النشاط). يُحمَّل بعد strat3.js وقبل period3.js.
(function () {
  const add = (id, act) => { const L = LESSONS.find(x => x.id === id); if (!L) return; const m = L.acts.findIndex(a => a.t === 'master'); L.acts.splice(m < 0 ? L.acts.length : m, 0, act); };

  // 2026-12-15 طلب المعلمة: في «القوائم المتداخلة» تكتب الطالبة برنامج الفهرسة برقمين (ص١٩٧) بدل «بيانات العائلات»
  add('l5', { t: 'code', title: 'تحدي البرمجة: فهرسة القوائم المتداخلة برقمين', p: '١٩٧',
    task: 'اكتبي برنامجًا ينفذ الآتي:<br>١. أنشئي القائمة <code>list=[[1,2],[\'c\',\'d\'],[15,62,79]]</code><br>٢. اطبعي العنصر الأول <code>list[0]</code> ثم أول رقم فيه <code>list[0][0]</code> ثم ثاني رقم <code>list[0][1]</code><br>٣. اطبعي العنصر الثاني <code>list[1]</code> ثم أول حرف فيه <code>list[1][0]</code><br>٤. اطبعي الرقم 79 باستعمال رقمَي الفهرس <code>list[2][2]</code>',
    starter: '',
    checks: [
      { py: "'list' in globals() and list==[[1,2],['c','d'],[15,62,79]]", msg: 'القائمة list صحيحة' },
      { out: '\\[1, 2\\]', msg: 'طباعة list[0] ← [1, 2]' },
      { out: '\\[1, 2\\]\\s+1\\s+2(\\s|$)', msg: 'طباعة list[0][0] ثم list[0][1] ← 1 ثم 2' },
      { out: "\\['c', 'd'\\]\\s+c(\\s|$)", msg: "طباعة list[1] ثم list[1][0] ← ['c', 'd'] ثم c" },
      { out: '(^|\\n)79\\s*$', msg: 'طباعة list[2][2] ← 79' },
    ],
    hint: 'الرقم الأول بين القوسين = رقم العنصر الكبير، والثاني = مكانه داخله.\nlist[0] هو [1,2]، و list[0][1] هو 2\nlist[2] هو [15,62,79]، فأين 79؟',
    sol: "list=[[1,2],['c','d'],[15,62,79]]\nprint(list[0])\nprint(list[0][0])\nprint(list[0][1])\nprint(list[1])\nprint(list[1][0])\nprint(list[2][2])" });

  // 2026-12-15 طلب المعلمة: في «القوائم وصفوف البيانات» تكتب الطالبة برنامج الدوال الجاهزة (ص١٣٧–١٣٨) بدل «صف معلوماتي»
  add('l1', { t: 'code', title: 'تحدي البرمجة: الدوال الجاهزة len و sum و max و min', p: '١٣٧–١٣٨',
    task: 'اكتبي برنامجًا ينفذ الآتي:<br>١. أنشئي القائمة <code>grades=[89,88,98,95]</code><br>٢. اطبعي عدد العناصر باستعمال <code>len</code>: <code>The number of elements: 4</code><br>٣. اطبعي مجموع الدرجات باستعمال <code>sum</code>: <code>The sum of the grades is: 370</code><br>٤. اطبعي أعلى درجة باستعمال <code>max</code>: <code>The maximum grade is: 98</code><br>٥. اطبعي أقل درجة باستعمال <code>min</code>: <code>The minimum grade is: 88</code>',
    starter: '',
    checks: [
      { py: "'grades' in globals() and grades==[89,88,98,95]", msg: 'القائمة grades صحيحة' },
      { out: '(^|\\n)[^\\n]*\\b4[ \\t]*(\\n|$)', msg: 'عدد العناصر len ← 4' },
      { out: '(^|\\n)[^\\n]*\\b370[ \\t]*(\\n|$)', msg: 'مجموع الدرجات sum ← 370' },
      { out: '(^|\\n)[^\\n]*\\b98[ \\t]*(\\n|$)', msg: 'أعلى درجة max ← 98' },
      { out: '(^|\\n)[^\\n]*\\b88[ \\t]*(\\n|$)', msg: 'أقل درجة min ← 88' },
    ],
    hint: 'كل دالة تأخذ اسم القائمة بين قوسين:\nprint("The number of elements:", len(grades))\nوبالطريقة نفسها sum و max و min',
    sol: 'grades=[89,88,98,95]\nprint("The number of elements:", len(grades))\nprint("The sum of the grades is:", sum(grades))\nprint("The maximum grade is:", max(grades))\nprint("The minimum grade is:", min(grades))' });
})();
