// تحديات أُضيفت 2026-12-14 في آخر محطة الرسم (قبل بطاقة الإتقان فقط) حتى لا تتغير أرقام الأنشطة المحفوظة
(function () {
  const L = LESSONS.find(x => x.id === 'a5'); if (!L) return;
  const at = L.acts.findIndex(x => x.t === 'master');
  L.acts.splice(at < 0 ? L.acts.length : at, 0,
  { t: 'code', title: 'تحدي الرسم: المربع', p: '١٥٥',
    task: 'اكتبي الكود بنفسكِ لتجعلي السلحفاة ترسم <b>مربعًا</b> طول ضلعه 100.',
    starter: 'from turtle import*\nminiTurtle=Turtle()\nminiTurtle.shape("turtle")\n',
    checks: [ { py: 'sum(1 for e in __import__("turtle")._log if e[0]=="line")>=4', msg: 'أربعة أضلاع' }, { py: 'len(set(round(((e[3]-e[1])**2+(e[4]-e[2])**2)**.5) for e in __import__("turtle")._log if e[0]=="line"))==1', msg: 'الأضلاع كلها متساوية' }, { py: 'any(e[0]=="turn" and abs(e[1])==90 for e in __import__("turtle")._log)', msg: 'استدارة 90 درجة' } ],
    hint: 'كرري أربع مرات:\nminiTurtle.forward(100)\nminiTurtle.left(90)', sol: 'from turtle import*\nminiTurtle=Turtle()\nminiTurtle.shape("turtle")\nminiTurtle.forward(100)\nminiTurtle.left(90)\nminiTurtle.forward(100)\nminiTurtle.left(90)\nminiTurtle.forward(100)\nminiTurtle.left(90)\nminiTurtle.forward(100)\nminiTurtle.left(90)' },
  { t: 'code', title: 'تحدي الرسم: المثلث', p: '١٥٦',
    task: 'اكتبي الكود بنفسكِ لتجعلي السلحفاة ترسم <b>مثلثًا متساوي الأضلاع</b> طول ضلعه 100.',
    starter: 'from turtle import*\nminiTurtle=Turtle()\nminiTurtle.shape("turtle")\n',
    checks: [ { py: 'sum(1 for e in __import__("turtle")._log if e[0]=="line")>=3', msg: 'ثلاثة أضلاع' }, { py: 'len(set(round(((e[3]-e[1])**2+(e[4]-e[2])**2)**.5) for e in __import__("turtle")._log if e[0]=="line"))==1', msg: 'الأضلاع كلها متساوية' }, { py: 'any(e[0]=="turn" and abs(e[1])==120 for e in __import__("turtle")._log)', msg: 'استدارة 120 درجة' } ],
    hint: 'كرري ثلاث مرات:\nminiTurtle.forward(100)\nminiTurtle.left(120)', sol: 'from turtle import*\nminiTurtle=Turtle()\nminiTurtle.shape("turtle")\nminiTurtle.forward(100)\nminiTurtle.left(120)\nminiTurtle.forward(100)\nminiTurtle.left(120)\nminiTurtle.forward(100)\nminiTurtle.left(120)' },
  );
})();
