// مشغّل تعليمي للأكواد داخل المتصفح: VB.NET وASP وJava وPHP (الأوامر المستخدمة في المراجعة وما يقاربها)
'use strict';
class D { constructor(v) { this.v = v; } }                       // عدد عشري
class C { constructor(v) { this.v = v; } }                       // حرف Java
class A { constructor(v, t, dims) { this.v = v; this.t = t; this.dims = dims || [v.length]; } } // مصفوفة
class O { constructor(c) { this.c = c; this.f = {}; } }          // كائن من فئة
class ST { constructor(s) { this.s = s; } }                      // اسم ثابت مثل System.out
class LErr extends Error { constructor(m, line, rt) { super(m); this.line = line; this.rt = rt; } }
class Suspend { constructor(w) { this.w = w; } }
const VBT = ['integer', 'long', 'short', 'sbyte', 'byte', 'decimal', 'double', 'single', 'boolean', 'string', 'object', 'char', 'date'];
const RANGE = { integer: [-2147483648, 2147483647], short: [-32768, 32767], sbyte: [-128, 127], byte: [0, 255], long: [-9007199254740991, 9007199254740991] };

/* ================= محلل Java وPHP ================= */
function cTokens(src, php) {
  const T = []; let i = 0, line = 1, inP = !php;
  const push = (t, v, x) => T.push({ t, v, line, ...x });
  const adv = s => { for (const c of s) if (c === '\n') line++; i += s.length; };
  while (i < src.length) {
    if (!inP) { const k = src.indexOf('<?php', i), e = k < 0 ? src.length : k; if (e > i) { push('html', src.slice(i, e)); adv(src.slice(i, e)); } if (k >= 0) { i += 5; inP = true; } continue; }
    const r = src.slice(i); let m;
    if (php && r.startsWith('?>')) { push('op', ';', { auto: 1 }); i += 2; if (src[i] === '\n') adv('\n'); inP = false; continue; }
    if ((m = /^\s+/.exec(r))) { adv(m[0]); continue; }
    if ((m = php ? /^(\/\/|#)(?:(?!\?>)[^\n])*/.exec(r) : /^\/\/[^\n]*/.exec(r)) || (m = /^\/\*[\s\S]*?\*\//.exec(r))) { adv(m[0]); continue; }
    if ((m = /^"(?:\\[\s\S]|[^"\\\n])*"/.exec(r)) || (php && (m = /^"(?:\\[\s\S]|[^"\\])*"/.exec(r)))) { push('str', m[0].slice(1, -1), { dq: 1 }); adv(m[0]); continue; }
    if ((m = /^'(?:\\[\s\S]|[^'\\])*'/.exec(r))) {
      const b = m[0].slice(1, -1);
      if (!php) { const u = unesc(b); if (u.length !== 1) throw new LErr(`العلامة المفردة ~' '~ لحرف واحد فقط. اكتبي النص بين علامتين مزدوجتين ~"${b}"~.`, line); push('chr', u); } else push('str', b.replace(/\\(['\\])/g, '$1'));
      adv(m[0]); continue;
    }
    if (r[0] === '"' || r[0] === "'") throw new LErr('علامة التنصيص مفتوحة ولم تُغلق.', line);
    if ((m = /^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[fFdDlL]?/.exec(r))) { const s = m[0]; push('num', /[.eE]|[fFdD]$/.test(s) ? new D(parseFloat(s)) : parseInt(s)); adv(s); continue; }
    if ((m = /^\$?[A-Za-z_\u0600-\u06FF][\w\u0600-\u06FF]*/.exec(r))) { push(m[0][0] === '$' ? 'var' : 'id', m[0]); adv(m[0]); continue; }
    if ((m = /^(===|!==|<=>|\*\*|\+\+|--|&&|\|\||==|!=|<>|<=|>=|\+=|-=|\*=|\/=|%=|\.=|\?\?|=>|->|::|[-+*\/%=<>!?:;,.(){}\[\]&|^@])/.exec(r))) { push('op', m[0] === '<>' ? '!=' : m[0]); adv(m[0]); continue; }
    throw new LErr(`الرمز ~${r[0]}~ غير مفهوم هنا.`, line);
  }
  T.push({ t: 'eof', v: '', line }); return T;
}
const unesc = s => s.replace(/\\(.)/g, (_, c) => ({ n: '\n', t: '\t', r: '', 0: '\0' })[c] ?? c);
const JT = ['int', 'long', 'short', 'byte', 'double', 'float', 'boolean', 'char', 'String', 'var'];

function cParse(src, php) {
  const T = cTokens(src, php); let p = 0;
  const cur = () => T[p], is = (v, k = 0) => T[p + k] && T[p + k].t !== 'str' && T[p + k].t !== 'html' && T[p + k].v === v;
  const prevLine = () => (T[p - 1] || T[p]).line;
  const eat = v => is(v) ? T[p++] : null;
  const need = (v, msg) => { if (is(v)) return T[p++]; throw new LErr(msg || (v === ';' ? 'تنقص الفاصلة المنقوطة ~;~ في نهاية السطر.' : `ينقص الرمز ~${v}~ هنا.`), v === ';' || v === ')' ? prevLine() : cur().line); };
  const id = () => { if (cur().t === 'id' || cur().t === 'var') return T[p++].v; throw new LErr('ينقص اسم هنا.', cur().line); };
  const N = (k, o, line) => ({ k, line: line ?? cur().line, ...o });
  const BP = { '??': 1, '||': 2, or: 2, '&&': 3, and: 3, '==': 6, '!=': 6, '===': 6, '!==': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '.': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  function expr() {
    const line = cur().line, l = tern();
    for (const op of ['=', '+=', '-=', '*=', '/=', '%=', '.=']) if (is(op)) { p++; return { k: 'asg', op: op.slice(0, -1), l, r: expr(), line }; }
    return l;
  }
  function tern() { const line = cur().line, c = bin(0); if (eat('?')) { const a = expr(); need(':'); return { k: 'cond', c, a, b: tern(), line }; } return c; }
  function bin(min) {
    let a = un();
    for (;;) { const t = cur(), bp = (t.t === 'op' || (php && (t.v === 'and' || t.v === 'or'))) && BP[t.v]; if (!bp || bp <= min || (t.v === '.' && !php)) return a; p++; a = { k: 'bin', op: { or: '||', and: '&&' }[t.v] || t.v, a, b: bin(bp), line: t.line }; }
  }
  function un() {
    const t = cur();
    if (t.t === 'op' && (t.v === '!' || t.v === '-' || t.v === '+')) { p++; return { k: 'un', op: t.v, a: un(), line: t.line }; }
    if (t.t === 'op' && (t.v === '++' || t.v === '--')) { p++; return { k: 'inc', l: un(), d: t.v === '++' ? 1 : -1, line: t.line }; }
    if (is('(') && T[p + 1].t === 'id' && is(')', 2) && [...JT, 'string', 'bool', 'integer'].includes(T[p + 1].v)) { p++; const ty = T[p].v; p += 2; return { k: 'cast', ty, a: un(), line: t.line }; }
    if (t.t === 'id' && t.v === 'new') return post(newE());
    if (php && t.t === 'id' && t.v === 'print') { p++; return { k: 'print', a: expr(), line: t.line }; }
    return post(prim());
  }
  function newE() {
    const line = cur().line; p++; const c = id();
    if (is('[')) { const dims = []; let d = 0; while (eat('[')) { d++; if (!is(']')) dims.push(expr()); need(']'); } if (is('{')) return arrLit(c); return { k: 'newarr', ty: c, dims, line }; }
    return { k: 'new', c, args: args(), line };
  }
  function args() { need('('); const a = []; while (!is(')')) { a.push(expr()); if (!eat(',')) break; } need(')'); return a; }
  function arrLit(ty, close = '}') { const line = cur().line; p++; const items = []; while (!is(close)) { if (is('{')) items.push({ v: arrLit(ty) }); else { const a = expr(); items.push(eat('=>') ? { key: a, v: expr() } : { v: a }); } if (!eat(',')) break; } need(close); return { k: 'arr', items, ty, line }; }
  function prim() {
    const t = cur();
    if (t.t === 'num' || t.t === 'str' || t.t === 'chr') { p++; return t.t === 'str' && t.dq && php ? interp(t) : { k: 'lit', v: t.t === 'chr' ? new C(t.v) : t.t === 'str' ? (t.dq ? unesc(t.v) : t.v) : t.v, line: t.line }; }
    if (eat('(')) { const e = expr(); need(')'); return e; }
    if (php && is('[')) return arrLit('', ']');
    if (t.t === 'var') { p++; return { k: 'var', n: t.v, line: t.line }; }
    if (t.t === 'id') {
      const lw = php ? t.v.toLowerCase() : t.v;
      if (['true', 'false', 'null'].includes(lw)) { p++; return { k: 'lit', v: { true: true, false: false, null: null }[lw], line: t.line }; }
      if (php && lw === 'array' && is('(', 1)) { p++; return arrLit('', ')'); }
      p++; return { k: 'var', n: t.v, line: t.line };
    }
    throw new LErr(t.t === 'eof' ? 'انتهى الكود قبل أن تكتمل الجملة.' : `الرمز ~${t.v}~ ليس في مكانه.`, t.v === ';' || t.v === '}' ? prevLine() : t.line);
  }
  function interp(t) {
    const parts = []; let s = t.v, m; const re = /\\([\s\S])|\{(\$\w+)(?:\[["']?([^\]"']+)["']?\])?\}|(\$[A-Za-z_]\w*)(?:\[["']?([^\]"']+)["']?\])?/g; let last = 0, buf = '';
    while ((m = re.exec(s))) { buf += s.slice(last, m.index); last = re.lastIndex; if (m[1]) { buf += m[1] === '$' || m[1] === '"' ? m[1] : unesc('\\' + m[1]); continue; } if (buf) parts.push({ k: 'lit', v: buf }); buf = ''; const v = { k: 'var', n: m[2] || m[4], line: t.line }, ix = m[3] ?? m[5]; parts.push(ix == null ? v : { k: 'idx', o: v, i: [ix[0] === '$' ? { k: 'var', n: ix, line: t.line } : { k: 'lit', v: /^\d+$/.test(ix) ? +ix : ix }], line: t.line }); }
    buf += s.slice(last); if (buf || !parts.length) parts.push({ k: 'lit', v: buf });
    return parts.length === 1 && parts[0].k === 'lit' ? parts[0] : { k: 'interp', parts, line: t.line };
  }
  function post(e) {
    for (;;) {
      const line = cur().line;
      if (is('(')) e = { k: 'call', f: e, args: args(), line };
      else if (is('[')) { p++; if (eat(']')) { e = { k: 'idx', o: e, i: [], line }; continue; } const i = expr(); need(']'); e = { k: 'idx', o: e, i: [i], line }; }
      else if ((!php && is('.')) || (php && is('->'))) { p++; e = { k: 'mem', o: e, n: id(), line }; }
      else if (is('++') || is('--')) e = { k: 'inc', l: e, d: T[p++].v === '++' ? 1 : -1, post: 1, line };
      else return e;
    }
  }
  function body() { return is('{') ? block() : [stmt()]; }
  function block() { const o = need('{'); const b = []; while (!is('}')) { if (cur().t === 'eof') throw new LErr('ينقص القوس ~}~ لإغلاق هذا الجزء.', o.line); b.push(stmt()); } p++; return b; }
  const isDecl = () => { if (php || cur().t !== 'id') return 0; let k = p; if (T[k].v === 'final') k++; if (T[k].t !== 'id' || ['return', 'new', 'else', 'throw'].includes(T[k].v)) return 0; k++; while (T[k].v === '[' && T[k + 1].v === ']') k += 2; return T[k].t === 'id'; };
  function decl() {
    const line = cur().line; const fin = !!eat('final'); let ty = id(); while (is('[') && is(']', 1)) { p += 2; ty += '[]'; }
    const list = []; do { const n = id(); let t2 = ty; while (is('[') && is(']', 1)) { p += 2; t2 += '[]'; } list.push({ n, ty: t2, init: eat('=') ? (is('{') ? arrLit(t2.slice(0, -2)) : expr()) : null }); } while (eat(','));
    return { k: 'decl', list, con: fin, line };
  }
  function stmt() {
    const t = cur(), line = t.line;
    if (t.t === 'html') { p++; return { k: 'html', v: t.v, line }; }
    if (is('{')) return { k: 'block', b: block(), line };
    if (eat(';')) return { k: 'nop', line };
    const w = t.t === 'id' ? t.v : '';
    if (w === 'if') { p++; need('('); const c = expr(); need(')'); const a = body(); let b = null; if (is('elseif')) b = [stmtElseIf()]; else if (eat('else')) b = is('if') ? [stmt()] : body(); return { k: 'if', c, a, b, line }; }
    if (w === 'while') { p++; need('('); const c = expr(); need(')'); return { k: 'while', c, b: body(), line }; }
    if (w === 'do') { p++; const b = body(); if (!eat('while')) throw new LErr('ينقص ~while~ بعد ~do~.', cur().line); need('('); const c = expr(); need(')'); need(';'); return { k: 'dowhile', c, b, line }; }
    if (w === 'foreach') { p++; need('('); const o = expr(); if (id() !== 'as') throw new LErr('ينقص ~as~ في ~foreach~.', line); let v = id(), key = null; if (eat('=>')) { key = v; v = id(); } need(')'); return { k: 'each', o, v, key, b: body(), line }; }
    if (w === 'for') {
      p++; need('(');
      if (isDecl()) { const s = p, d = decl(); if (eat(':')) { const o = expr(); need(')'); return { k: 'each', o, v: d.list[0].n, ty: d.list[0].ty, b: body(), line }; } need(';'); return forRest(d, line); }
      const i = is(';') ? null : { k: 'expr', e: expr(), line }; need(';'); return forRest(i, line);
    }
    if (w === 'switch') {
      p++; need('('); const e = expr(); need(')'); need('{'); const cs = [];
      while (!is('}')) { if (cur().t === 'eof') throw new LErr('ينقص القوس ~}~ لإغلاق ~switch~.', line); let v = null; if (eat('case')) v = expr(); else if (!eat('default')) throw new LErr('داخل ~switch~ نكتب ~case~ أو ~default~.', cur().line); if (!eat(':')) need(';', 'تنقص النقطتان ~:~ بعد ~case~.'); const b = []; while (!is('case') && !is('default') && !is('}') && cur().t !== 'eof') b.push(stmt()); cs.push({ v, b }); }
      p++; return { k: 'switch', e, cs, line };
    }
    if (w === 'break' || w === 'continue') { p++; need(';'); return { k: w, line }; }
    if (w === 'return') { p++; const e = is(';') ? null : expr(); need(';'); return { k: 'return', e, line }; }
    if (w === 'throw') { p++; const e = expr(); need(';'); return { k: 'throw', e, line }; }
    if (w === 'try') { p++; const b = block(), cat = []; let fin = null; while (eat('catch')) { need('('); id(); while (eat('|')) id(); const n = cur().t === 'id' || cur().t === 'var' ? id() : null; need(')'); cat.push({ n, b: block() }); } if (eat('finally')) fin = block(); return { k: 'try', b, cat, fin, line }; }
    if (php && w === 'echo') { p++; const a = [expr()]; while (eat(',')) a.push(expr()); need(';'); return { k: 'echo', a, line }; }
    if (php && w === 'function') { p++; const f = fn(id()); return { k: 'fdef', f, line }; }
    if (w === 'case' || w === 'default' || w === 'else' || w === 'elseif') throw new LErr(`الكلمة ~${w}~ ليست في مكانها.`, line);
    if (isDecl()) { const d = decl(); need(';'); return d; }
    const e = expr(); if (!php && !['asg', 'inc', 'call', 'new'].includes(e.k)) throw new LErr('هذه ليست جملة مكتملة في ~Java~.', line); need(';'); return { k: 'expr', e, line };
  }
  function stmtElseIf() { const line = cur().line; p++; need('('); const c = expr(); need(')'); const a = body(); let b = null; if (is('elseif')) b = [stmtElseIf()]; else if (eat('else')) b = is('if') ? [stmt()] : body(); return { k: 'if', c, a, b, line }; }
  function forRest(i, line) { const c = is(';') ? null : expr(); need(';'); const u = []; while (!is(')')) { u.push(expr()); if (!eat(',')) break; } need(')'); return { k: 'for', i, c, u, b: body(), line }; }
  function fn(n) { need('('); const ps = []; while (!is(')')) { eat('final'); let ty = ''; if (!php || cur().t === 'id') { ty = id(); while (is('[') && is(']', 1)) { p += 2; ty += '[]'; } } const n = id(); while (is('[') && is(']', 1)) { p += 2; ty += '[]'; } ps.push({ n, ty, def: eat('=') ? expr() : null }); if (!eat(',')) break; } need(')'); if (php && eat(':')) id(); while (eat('throws')) id(); return { n, ps, b: block() }; }
  const prog = { classes: {}, funcs: {}, body: [] };
  if (php) { while (cur().t !== 'eof') { const s = stmt(); if (s.k === 'fdef') prog.funcs[s.f.n.toLowerCase()] = s.f; else prog.body.push(s); } return prog; }
  const MOD = ['public', 'private', 'protected', 'static', 'final', 'abstract'];
  while (cur().t !== 'eof') {
    if (eat('import')) { while (!is(';') && cur().t !== 'eof') p++; need(';'); continue; }
    while (MOD.includes(cur().v)) p++;
    if (!eat('class')) throw new LErr('كود ~Java~ يُكتب داخل ~class~. تأكدي من الأقواس ~{ }~.', cur().line);
    const c = { n: id(), fields: [], funcs: {} }; const o = need('{');
    while (!is('}')) {
      if (cur().t === 'eof') throw new LErr(`ينقص القوس ~}~ لإغلاق الفئة ~${c.n}~.`, o.line);
      let st = false; while (MOD.includes(cur().v)) { if (cur().v === 'static') st = true; p++; }
      if (cur().v === c.n && is('(', 1)) { p++; c.ctor = fn(c.n); continue; }
      const s = p, line = cur().line; let ty = id(); while (is('[') && is(']', 1)) { p += 2; ty += '[]'; } const n = id();
      if (is('(')) { c.funcs[n] = { ...fn(n), ty, st }; } else { p = s; const d = decl(); need(';'); c.fields.push({ ...d, st }); }
    }
    p++; prog.classes[c.n] = c;
  }
  return prog;
}

/* ================= محلل VB.NET وASP ================= */
function vbTokens(s, line) {
  const T = []; let i = 0;
  while (i < s.length) {
    const r = s.slice(i); let m;
    if ((m = /^\s+/.exec(r))) { i += m[0].length; continue; }
    if (r[0] === "'" || /^rem\b/i.test(r)) break;
    if ((m = /^"((?:""|[^"])*)"c?/i.exec(r))) { T.push({ t: 'str', v: m[1].replace(/""/g, '"'), line }); i += m[0].length; continue; }
    if (r[0] === '"') throw new LErr('علامة التنصيص مفتوحة ولم تُغلق.', line);
    if ((m = /^&H([0-9A-F]+)/i.exec(r))) { T.push({ t: 'num', v: parseInt(m[1], 16), line }); i += m[0].length; continue; }
    if ((m = /^(\d+\.\d+|\.\d+|\d+)([DFRLSI](?![\w]))?/i.exec(r))) { if (/^[\w\u0600-\u06FF]/.test(r.slice(m[0].length))) throw new LErr(`الاسم ~${/^[\w\u0600-\u06FF]+/.exec(r)[0]}~ لا يصح لأنه يبدأ برقم.`, line); T.push({ t: 'num', v: m[1].includes('.') || /[DFR]/i.test(m[2] || '') ? new D(parseFloat(m[1])) : parseInt(m[1]), line }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_\u0600-\u06FF][\w\u0600-\u06FF]*/.exec(r))) { T.push({ t: 'id', v: m[0], l: m[0].toLowerCase(), line }); i += m[0].length; continue; }
    if ((m = /^(<>|<=|>=|\+=|-=|\*=|\/=|\\=|&=|\^=|[-+*\/\\^&=<>(){},.:])/.exec(r))) { T.push({ t: 'op', v: m[0], line }); i += m[0].length; continue; }
    throw new LErr(`الرمز ~${r[0]}~ غير مفهوم هنا.`, line);
  }
  return T;
}
function vbParse(src, asp) {
  const L = []; // أسطر منطقية
  const feed = (code, start) => {
    let buf = null; code.split('\n').forEach((s, k) => {
      const line = start + k; let t = vbTokens(s, line); if (buf) { t = buf.concat(t); buf = null; } if (!t.length) return;
      const z = t[t.length - 1];
      if (z.t === 'id' && z.v === '_') { t.pop(); buf = t; return; }
      if (z.t === 'op' && [',', '(', '{', '&', '+'].includes(z.v)) { buf = t; return; }
      let d = 0, st = 0; t.forEach((x, j) => { if (x.t !== 'op') return; if ('({'.includes(x.v)) d++; if (')}'.includes(x.v)) d--; if (x.v === ':' && !d) { if (j > st) L.push({ line: t[st].line, t: t.slice(st, j) }); st = j + 1; } });
      if (st < t.length) L.push({ line: t[st].line, t: t.slice(st) });
    }); if (buf && buf.length) L.push({ line: buf[0].line, t: buf });
  };
  if (asp) {
    let i = 0, line = 1; const cnt = s => s.split('\n').length - 1;
    while (i < src.length) {
      const k = src.indexOf('<%', i), e = k < 0 ? src.length : k, h = src.slice(i, e);
      if (h) { L.push({ line, html: h }); line += cnt(h); } if (k < 0) break;
      const z = src.indexOf('%>', k); if (z < 0) throw new LErr('ينقص ~%>~ لإغلاق كود ~ASP~.', line);
      let c = src.slice(k + 2, z);
      if (c[0] === '=') L.push({ line, t: [...vbTokens('Response.Write(', line), ...vbTokens(c.slice(1), line), ...vbTokens(')', line)] }); else feed(c, line);
      line += cnt(c); i = z + 2;
    }
  } else feed(src, 1);
  let p = 0, X, q; // X = رموز السطر الحالي
  const last = () => (L[L.length - 1] || { line: 1 }).line;
  const w = (k = 0) => (X[q + k] && X[q + k].t === 'id' ? X[q + k].l : '');
  const op = v => X[q] && X[q].t === 'op' && X[q].v === v;
  const ln = () => (X[q] || X[X.length - 1] || { line: 1 }).line;
  const eatW = v => w() === v ? (q++, true) : false, eatO = v => op(v) ? (q++, true) : false;
  const needO = v => { if (!eatO(v)) throw new LErr(`ينقص الرمز ~${v}~ هنا.`, ln()); };
  const id = () => { if (X[q] && X[q].t === 'id') return X[q++].v; throw new LErr('ينقص اسم هنا.', ln()); };
  const open = k => { X = L[k].t || []; q = 0; };
  const RES = ['dim', 'if', 'then', 'else', 'for', 'next', 'while', 'do', 'loop', 'end', 'sub', 'function', 'class', 'module', 'as', 'integer', 'string', 'const', 'and', 'or', 'not', 'select', 'case', 'try', 'catch', 'return', 'public', 'private'];
  const nameOf = () => { const l = ln(), n = id(); if (RES.includes(n.toLowerCase())) throw new LErr(`~${n}~ كلمة محجوزة، فلا تصلح اسمًا لمتغير.`, l); return n; };
  /* التعابير */
  const expr = () => orE();
  const lev = (next, map) => () => { let a = next(); for (;;) { const t = X[q]; const o = t && (t.t === 'id' ? map[t.l] : t.t === 'op' ? map[t.v] : 0); if (!o || t.t === 'str') return a; q++; a = { k: 'bin', op: o, a, b: next(), line: t.line }; } };
  const primE = () => {
    const t = X[q]; if (!t) throw new LErr('الجملة ناقصة: تنقص قيمة في نهاية السطر.', last2()); q++;
    if (t.t === 'num' || t.t === 'str') return { k: 'lit', v: t.v, line: t.line };
    if (t.v === '(') { const e = expr(); needO(')'); return e; }
    if (t.v === '{') { const items = []; while (!op('}')) { items.push({ v: expr() }); if (!eatO(',')) break; } needO('}'); return { k: 'arr', items, line: t.line }; }
    if (t.v === '-' || t.v === '+') return { k: 'un', op: t.v, a: powE(), line: t.line };
    if (t.t === 'id') {
      if (t.l === 'true' || t.l === 'false') return { k: 'lit', v: t.l === 'true', line: t.line };
      if (['nothing', 'null', 'empty'].includes(t.l)) return { k: 'lit', v: null, line: t.line };
      if (t.l === 'new') { const c = id(); return { k: 'new', c, args: op('(') ? args() : [], line: t.line }; }
      if (t.l === 'me' || t.l === 'mybase') return { k: 'this', line: t.line };
      return { k: 'var', n: t.v, line: t.line };
    }
    throw new LErr(`الرمز ~${t.v}~ ليس في مكانه.`, t.line);
  };
  const last2 = () => (X[X.length - 1] || { line: last() }).line;
  const args = () => { needO('('); const a = []; while (!op(')')) { a.push(expr()); if (!eatO(',')) break; } needO(')'); return a; };
  const postE = () => { let e = primE(); for (;;) { const line = X[q] ? X[q].line : 0; if (op('(')) e = { k: 'call', f: e, args: args(), line }; else if (op('.')) { q++; e = { k: 'mem', o: e, n: id(), line }; } else return e; } };
  const powE = () => { let a = postE(); while (op('^')) { const line = ln(); q++; const b = op('-') ? primE() : postE(); a = { k: 'bin', op: '^', a, b, line }; } return a; };
  const unE = () => op('-') || op('+') ? primE() : powE();
  const mulE = lev(unE, { '*': '*', '/': '/' }), idivE = lev(mulE, { '\\': '\\' }), modE = lev(idivE, { mod: '%' }), addE = lev(modE, { '+': '+', '-': '-' }), catE = lev(addE, { '&': '&' });
  const cmpE = lev(catE, { '=': '==', '<>': '!=', '<': '<', '>': '>', '<=': '<=', '>=': '>=', is: '==', isnot: '!=' });
  const notE = () => { if (w() === 'not') { const line = ln(); q++; return { k: 'un', op: '!', a: notE(), line }; } return cmpE(); };
  const andE = lev(notE, { and: 'and', andalso: '&&' }), orE = lev(andE, { or: 'or', orelse: '||', xor: 'xor' });
  const done = () => { if (X[q]) throw new LErr(`الجزء ~${X.slice(q, q + 3).map(t => t.v instanceof D ? t.v.v : t.v).join(' ')}~ زائد أو ليس في مكانه.`, ln()); };
  const type = () => { let t = id(); while (eatO('.')) t = id(); if (op('(')) { q++; while (eatO(',')); needO(')'); t += '()'; } return t; };
  function decl(con, line) {
    const list = [];
    do {
      const names = [];
      for (;;) { const n = nameOf(); let dims = null, ar = false; if (op('(')) { q++; ar = true; if (!op(')')) { dims = []; do dims.push(expr()); while (eatO(',')); } needO(')'); } names.push({ n, dims, ar }); if (w() === 'as' || !op(',') || asp) break; const s = q; q++; let k = q, found = 0; for (; X[k]; k++) if (X[k].l === 'as') { found = 1; break; } else if (X[k].v === '=') break; if (!found) { q = s; break; } }
      let ty = '', init = null;
      if (eatW('as')) { if (w() === 'new') init = expr(), ty = init.c; else { ty = type(); if (ty.endsWith('()')) { ty = ty.slice(0, -2); names.forEach(x => x.ar = true); } if (!VBT.includes(ty.toLowerCase())) list.user = 1; } }
      if (X[q] && X[q].t === 'op' && /^[-+*\/&]=$/.test(X[q].v)) throw new LErr(`لا يصح استخدام ~${X[q].v}~ في سطر التعريف. استخدمي ~=~ أو زيدي المتغير في سطر مستقل.`, ln());
      if (eatO('=')) init = expr();
      names.forEach(x => list.push({ ...x, ty, init }));
    } while (eatO(','));
    done(); return { k: 'decl', list, con, vb: 1, line };
  }
  const END = { if: 'End If', while: 'End While', sub: 'End Sub', function: 'End Function', class: 'End Class', module: 'End Module', select: 'End Select', try: 'End Try' };
  const heads = () => { const t = L[p].t; if (!t) return ''; const a = t[0] && t[0].t === 'id' ? t[0].l : '', b = t[1] && t[1].t === 'id' ? t[1].l : ''; return a === 'end' && b ? 'end ' + b : a === 'wend' ? 'end while' : a; };
  function block(stops, from, what) {
    const b = [];
    for (;;) {
      if (p >= L.length) throw new LErr(`ينقص ~${what}~ لإغلاق هذا الجزء.`, from);
      const h = heads(); if (stops.includes(h)) return b;
      if (/^end \w/.test(h) || ['next', 'loop', 'else', 'elseif', 'case', 'catch', 'finally'].includes(h)) throw new LErr(`وجدتُ ~${L[p].t.map(t => t.v).slice(0, 2).join(' ')}~ قبل ~${what}~. أضيفي ~${what}~ قبله.`, L[p].line);
      b.push(stmt());
    }
  }
  function stmt() {
    if (L[p].html) return { k: 'html', v: L[p].html, line: L[p++].line };
    open(p); const line = L[p].line, a = w(), b = w(1);
    if (a === 'dim' || a === 'static') { q++; p++; return decl(false, line); }
    if (a === 'const') { q++; p++; return decl(true, line); }
    if (a === 'if') {
      q++; const c = expr(); if (!eatW('then') && !asp && X[q]) throw new LErr('ينقص ~Then~ بعد الشرط.', line);
      if (X[q]) { const s = []; const one = () => { const t = X.slice(q); let k = t.findIndex(x => x.l === 'else'); const part = k < 0 ? t : t.slice(0, k); const sp = p, sl = L[p]; L[p] = { line, t: part }; const r = stmt(); L[sp] = sl; p = sp; return [r, k < 0 ? null : t.slice(k + 1)]; }; const [r, els] = one(); let e = null; if (els && els.length) { X = els; q = 0; e = [one()[0]]; } p++; return { k: 'if', c, a: [r], b: e, line }; }
      p++; const x = block(['else', 'elseif', 'end if'], line, 'End If'); const node = { k: 'if', c, a: x, b: null, line }; let cur = node;
      for (;;) { const h = heads(), l2 = L[p].line; open(p); q++; if (h === 'elseif') { const c2 = expr(); eatW('then'); p++; const n2 = { k: 'if', c: c2, a: block(['else', 'elseif', 'end if'], line, 'End If'), b: null, line: l2 }; cur.b = [n2]; cur = n2; } else if (h === 'else') { if (w() === 'if') throw new LErr('اكتبي ~ElseIf~ كلمة واحدة.', l2); if (X[q]) { X = X.slice(1); L[p] = { line: l2, t: X }; } else p++; cur.b = block(['end if'], line, 'End If'); } else { p++; return node; } }
    }
    if (a === 'for') {
      q++; const each = eatW('each'), n = nameOf(); let ty = ''; if (eatW('as')) ty = type();
      if (each) { if (!eatW('in')) throw new LErr('ينقص ~In~ في ~For Each~.', line); const o = expr(); done(); p++; const bd = block(['next'], line, 'Next'); p++; return { k: 'each', o, v: n, ty, b: bd, line }; }
      needO('='); const f = expr(); if (!eatW('to')) throw new LErr('ينقص ~To~ في ~For~.', line); const t = expr(); const s = eatW('step') ? expr() : null; done(); p++; const bd = block(['next'], line, 'Next'); p++; return { k: 'forto', n, ty, f, t, s, b: bd, line };
    }
    if (a === 'while') { q++; const c = expr(); done(); p++; const bd = block(['end while'], line, 'End While'); p++; return { k: 'while', c, b: bd, line }; }
    if (a === 'do') { q++; let pre = null; if (w() === 'while' || w() === 'until') { const u = w() === 'until'; q++; pre = expr(); if (u) pre = { k: 'un', op: '!', a: pre, line }; } p++; const bd = block(['loop'], line, 'Loop'); open(p); q++; let c = null; if (w() === 'while' || w() === 'until') { const u = w() === 'until'; q++; c = expr(); if (u) c = { k: 'un', op: '!', a: c, line }; } p++; return pre ? { k: 'while', c: pre, b: bd, line, d: 1 } : { k: 'dowhile', c: c || { k: 'lit', v: true }, b: bd, line, d: 1 }; }
    if (a === 'select') { q++; eatW('case'); const e = expr(); p++; const cs = []; while (heads() === 'case') { open(p); q++; const vs = []; let el = false; if (eatW('else')) el = true; else do { if (eatW('is')) { const o = X[q++].v; vs.push({ o: { '=': '==', '<>': '!=' }[o] || o, v: expr() }); } else { const v = expr(); vs.push(eatW('to') ? { v, t: expr() } : { v }); } } while (eatO(',')); p++; cs.push({ vs, el, b: block(['case', 'end select'], line, 'End Select') }); if (p >= L.length) break; } if (p >= L.length || heads() !== 'end select') throw new LErr('ينقص ~End Select~.', line); p++; return { k: 'select', e, cs, line }; }
    if (a === 'try') { p++; const bd = block(['catch', 'finally', 'end try'], line, 'End Try'), cat = []; let fin = null; while (heads() === 'catch') { open(p); q++; const n = X[q] ? id() : null; p++; cat.push({ n, b: block(['catch', 'finally', 'end try'], line, 'End Try') }); } if (heads() === 'finally') { p++; fin = block(['end try'], line, 'End Try'); } p++; return { k: 'try', b: bd, cat, fin, line }; }
    if (a === 'return') { q++; const e = X[q] ? expr() : null; done(); p++; return { k: 'return', e, line }; }
    if (a === 'throw') { q++; const e = expr(); p++; return { k: 'throw', e, line }; }
    if (a === 'exit') { p++; return b === 'sub' || b === 'function' ? { k: 'return', e: null, line } : { k: 'break', of: b, line }; }
    if (a === 'continue') { p++; return { k: 'continue', of: b, line }; }
    if (asp && a === 'set') q++; if (a === 'call') q++;
    const e = postE(), t = X[q];
    if (t && t.t === 'op' && /^([-+*\/\\&^]?)=$/.test(t.v)) { q++; const r = expr(); done(); p++; return { k: 'expr', e: { k: 'asg', op: t.v.slice(0, -1), l: e, r, line }, line }; }
    if (t && (e.k === 'mem' || e.k === 'var')) { if (!asp) throw new LErr(e.k === 'var' && !X.some(z => z.v === '=') ? `الأمر ~${e.n}~ غير معروف، أو تنقصه الأقواس ~( )~.` : 'ضعي القيم بين قوسين ~( )~.', line); const ar = []; do ar.push(expr()); while (eatO(',')); done(); p++; return { k: 'expr', e: { k: 'call', f: e, args: ar, line }, line }; }
    done(); p++; if (e.k !== 'call' && e.k !== 'mem') { if (e.k === 'var') return { k: 'expr', e: { k: 'call', f: e, args: [], line }, line }; throw new LErr('هذه ليست جملة مكتملة.', line); } return { k: 'expr', e, line };
  }
  const prog = { classes: {}, funcs: {}, body: [] }, MOD = ['public', 'private', 'protected', 'friend', 'shared', 'overrides', 'partial'];
  const member = (cls) => { // يعيد true إذا كان السطر تعريف إجراء
    open(p); const line = L[p].line; let m = 0; while (MOD.includes(w())) { q++; m = 1; }
    const kind = w(); if (kind === 'sub' || kind === 'function') {
      q++; const n = id(), ps = []; if (eatO('(')) { while (!op(')')) { while (['byval', 'byref', 'optional'].includes(w())) q++; const pn = id(); if (op('(')) { q++; needO(')'); } ps.push({ n: pn, ty: eatW('as') ? type() : '' }); if (eatO('=')) ps[ps.length - 1].def = expr(); if (!eatO(',')) break; } needO(')'); }
      let ty = ''; if (eatW('as')) ty = type(); const hs = []; if (eatW('handles')) do { const a = id(); needO('.'); hs.push((a + '.' + id()).toLowerCase()); } while (eatO(','));
      done(); p++; const b = block(['end ' + kind], line, END[kind]); p++; cls.funcs[n.toLowerCase()] = { n, ps, ty, hs, b, fnc: kind === 'function' }; return true;
    }
    if (m && cls.fields) { if (w() === 'const' || w() === 'dim') q++; p++; cls.fields.push(decl(false, line)); return true; }
    return false;
  };
  while (p < L.length) {
    if (L[p].html) { prog.body.push(stmt()); continue; }
    const t = L[p].t.map(x => x.l || ''), line = L[p].line; if (t[0] === 'imports' || t[0] === 'option') { p++; continue; }
    let k = 0; while (MOD.includes(t[k])) k++;
    if (t[k] === 'class' || t[k] === 'module') {
      const c = { n: L[p].t[k + 1] ? L[p].t[k + 1].v : '', fields: [], funcs: {}, mod: t[k] === 'module' }, kind = t[k]; if (!c.n) throw new LErr(`ينقص اسم بعد ~${L[p].t[k].v}~.`, line); p++;
      for (;;) { if (p >= L.length) throw new LErr(`ينقص ~${END[kind]}~ في النهاية.`, line); const h = heads(); if (h === 'end ' + kind) { open(p); if (X[2]) throw new LErr(`نكتب ~${END[kind]}~ فقط دون اسم الفئة.`, L[p].line); p++; break; } if (h === 'end') throw new LErr(`~End~ وحدها لا تكفي. اكتبي ~${END[kind]}~.`, L[p].line); if (h === 'dim' || h === 'const') { open(p); q++; const l = L[p].line; p++; c.fields.push(decl(h === 'const', l)); continue; } if (!member(c)) throw new LErr(/^end /.test(h) ? `~${L[p].t.map(x => x.v).join(' ')}~ ليست في مكانها.` : 'الأوامر تُكتب داخل ~Sub~ أو ~Function~.', L[p].line); }
      prog.classes[c.n.toLowerCase()] = c; continue;
    }
    if (member(prog)) continue; prog.body.push(stmt());
  }
  return prog;
}

/* ================= التنفيذ ================= */
class Interp {
  constructor(lang, src, host = {}) {
    this.lang = lang; this.vb = lang === 'vb' || lang === 'asp'; this.php = lang === 'php'; this.java = lang === 'java'; this.asp = lang === 'asp';
    this.host = host; this.out = ''; this.n = 0; this.trace = null; this.depth = 0; this.session = new Map(); this.cookies = new Map(); this.consts = new Map([['FILTER_VALIDATE_EMAIL', 274], ['FILTER_VALIDATE_INT', 257]]);
    this.prog = this.vb ? vbParse(src, this.asp) : cParse(src, this.php); this.stat = {}; this.line = 1;
  }
  key(n) { return this.vb ? n.toLowerCase() : n; }
  err(m, line, rt) { return new LErr(m, line ?? this.line, rt); }
  print(s) { this.out += s; if (this.out.length > 60000) throw this.err('النتيجة طويلة جدًّا. تأكدي أن الحلقة تتوقف.'); }
  env(p, fn) { return { v: new Map(), p, fn: fn || (p && p.fn) }; }
  find(n, e) { const k = this.key(n); for (; e; e = e.p) if (e.v.has(k)) return e.v.get(k); return null; }
  /* التشغيل */
  run(trace) {
    if (trace) this.trace = [];
    const top = this.top = this.env(null); top.fn = top;
    for (const c of Object.values(this.prog.classes)) { c.st = this.env(top); for (const d of c.fields) if (c.mod || d.st) this.exec(d, c.st); }
    if (this.prog.body.length) { this.main = top; const s = this.block(this.prog.body, top); this.snapEnd(top); return; }
    const cs = Object.values(this.prog.classes), c = cs.find(c => c.funcs.main);
    if (!c) throw this.err(this.vb ? 'البرنامج يحتاج ~Sub Main()~ ليبدأ منه.' : 'البرنامج يحتاج الدالة ~main~ ليبدأ منها.', 1);
    const f = c.funcs.main, e = this.env(c.st); e.fn = e; e.cls = c; this.main = e; f.ps.forEach(x => e.v.set(this.key(x.n), { v: new A([]), n: x.n, hide: 1 }));
    this.block(f.b, e); this.snapEnd(e);
  }
  snapEnd(e) { this.final = this.snap(e); if (this.trace) this.trace.push({ line: 0, vars: this.final, out: this.out.length }); }
  snap(e) { const o = {}; const ch = []; for (; e; e = e.p) ch.unshift(e); ch.forEach(x => x.v.forEach(c => { if (!c.hide && !c.un) o[c.n] = this.show(c.v); })); return o; }
  show(v) {
    if (typeof v === 'string') return '"' + v + '"'; if (v instanceof C) return "'" + v.v + "'"; if (v === null) return this.vb ? 'Nothing' : 'null'; if (typeof v === 'boolean') return this.vb ? (v ? 'True' : 'False') : String(v);
    if (v instanceof A) { const f = a => Array.isArray(a) ? '{' + a.slice(0, 12).map(f).join(', ') + (a.length > 12 ? ', …' : '') + '}' : this.show(a); return f(v.v); }
    if (v instanceof Map) return '[' + [...v].map(([k, x]) => (typeof k === 'number' ? '' : k + ' => ') + this.show(x)).join(', ') + ']';
    if (v instanceof O) return v.c.n + ' {' + Object.values(v.f).map(c => c.n + ': ' + this.show(c.v)).join(', ') + '}'; if (v && v.h) return v.h; return this.str(v);
  }
  block(b, e) { for (const s of b) { const r = this.exec(s, e); if (r) return r; } }
  sub(b, e) { return this.block(b, this.php ? e : this.env(e)); }
  tick(s, e) {
    if (s.line) this.line = s.line; if (++this.n > 60000) throw this.err('التكرار لا يتوقف. تأكدي أن الشرط يصبح غير متحقق في النهاية.', s.line);
    if (this.trace && s.k !== 'html' && s.k !== 'nop') { if (this.trace.length < 400) this.trace.push({ line: s.line, vars: this.snap(e), out: this.out.length }); }
  }
  exec(s, e) {
    if (!['block', 'if', 'for', 'while', 'dowhile', 'forto', 'each', 'try'].includes(s.k)) this.tick(s, e); else this.line = s.line || this.line;
    const loop = (r, kinds) => { if (!r) return 0; if (r.b === 'return') return r; if (r.of && !kinds.includes(r.of)) return r; return r.b === 'break' ? { stop: 1 } : 0; };
    switch (s.k) {
      case 'nop': case 'fdef': return;
      case 'html': this.print(s.v); return;
      case 'block': return this.sub(s.b, e);
      case 'expr': this.ev(s.e, e, 1); return;
      case 'echo': s.a.forEach(a => this.print(this.str(this.ev(a, e)))); return;
      case 'decl': for (const d of s.list) this.declare(d, e, s); return;
      case 'if': this.tick(s, e); return this.truth(this.ev(s.c, e), s) ? this.sub(s.a, e) : s.b ? this.sub(s.b, e) : undefined;
      case 'while': for (; ;) { this.tick(s, e); if (!this.truth(this.ev(s.c, e), s)) return; const r = loop(this.sub(s.b, e), s.d ? ['do'] : ['while']); if (r) return r.stop ? undefined : r; }
      case 'dowhile': for (; ;) { const r = loop(this.sub(s.b, e), ['do']); if (r) return r.stop ? undefined : r; this.tick(s, e); if (!this.truth(this.ev(s.c, e), s)) return; }
      case 'for': { const x = this.php ? e : this.env(e); if (s.i) this.exec(s.i, x); for (; ;) { this.tick(s, x); if (s.c && !this.truth(this.ev(s.c, x), s)) return; const r = loop(this.sub(s.b, x), []); if (r) return r.stop ? undefined : r; this.line = s.line; s.u.forEach(u => this.ev(u, x, 1)); } }
      case 'forto': {
        let c = !s.ty && this.find(s.n, e), x = e; if (!c) { x = this.env(e); c = { n: s.n, ty: s.ty, v: 0 }; x.v.set(this.key(s.n), c); }
        const st = s.s ? this.ev(s.s, e) : 1, to = this.num(this.ev(s.t, e)); if (!this.num(st)) throw this.err('قيمة ~Step~ لا تكون صفرًا.', s.line); c.v = this.ev(s.f, e);
        for (; ;) { this.tick(s, x); if (this.num(st) > 0 ? this.num(c.v) > to : this.num(c.v) < to) return; const r = loop(this.sub(s.b, x), ['for']); if (r) return r.stop ? undefined : r; c.v = this.bin('+', c.v, st, s); }
      }
      case 'each': {
        const o = this.ev(s.o, e); let it; if (o instanceof A) it = o.v.flat(9).map((v, i) => [i, v]); else if (o instanceof Map) it = [...o]; else if (typeof o === 'string' && this.vb) it = [...o].map((v, i) => [i, v]); else if (o && o.items) it = o.items.map((v, i) => [i, v]); else throw this.err('التكرار هنا يحتاج مصفوفة.', s.line);
        for (const [k, v] of it) { const x = this.php ? e : this.env(e); if (s.key) x.v.set(s.key, { n: s.key, v: k }); x.v.set(this.key(s.v), { n: s.v, v, ty: s.ty }); this.tick(s, x); const r = loop(this.sub(s.b, x), ['for']); if (r) return r.stop ? undefined : r; } return;
      }
      case 'switch': { const v = this.ev(s.e, e); let i = s.cs.findIndex(c => c.v && this.bin('==', v, this.ev(c.v, e), s)); if (i < 0) i = s.cs.findIndex(c => !c.v); if (i < 0) return; const x = this.php ? e : this.env(e); for (; i < s.cs.length; i++) { const r = this.block(s.cs[i].b, x); if (r) return r.b === 'break' ? undefined : r; } return; }
      case 'select': { const v = this.ev(s.e, e); const c = s.cs.find(c => c.el || c.vs.some(z => z.t ? this.bin('>=', v, this.ev(z.v, e), s) && this.bin('<=', v, this.ev(z.t, e), s) : this.bin(z.o || '==', v, this.ev(z.v, e), s))); if (!c) return; const r = this.sub(c.b, e); return r && r.b === 'break' && r.of === 'select' ? undefined : r; }
      case 'break': case 'continue': return { b: s.k, of: s.of };
      case 'return': return { b: 'return', v: s.e ? this.ev(s.e, e) : undefined };
      case 'throw': { const x = this.ev(s.e, e); throw this.err(x && x.msg != null ? x.msg : 'Error', s.line, 1); }
      case 'try': {
        let r; try { r = this.sub(s.b, e); } catch (x) {
          if (!(x instanceof LErr) || !x.rt || !s.cat.length) { if (s.fin && x instanceof LErr) this.sub(s.fin, e); throw x; }
          const y = this.env(this.php ? e.p : e); const c = s.cat[0], cell = { n: c.n, v: { h: 'Exception', msg: x.message.replace(/~/g, '') }, hide: 1 }; if (this.php) { if (c.n) e.v.set(c.n, cell); r = this.block(c.b, e); } else { if (c.n) y.v.set(this.key(c.n), cell); r = this.block(c.b, y); }
        } if (s.fin) { const f = this.sub(s.fin, e); if (f) return f; } return r;
      }
    }
    throw this.err('هذا الأمر غير مدعوم في هذه الصفحة.', s.line);
  }
  def(ty) { const t = (ty || '').toLowerCase(); return t === 'boolean' ? false : ['double', 'single', 'decimal', 'float'].includes(t) ? new D(0) : ['integer', 'long', 'short', 'sbyte', 'byte', 'int'].includes(t) ? 0 : null; }
  mk(dims, ty, i = 0) { return Array.from({ length: dims[i] }, () => i + 1 < dims.length ? this.mk(dims, ty, i + 1) : this.def(ty)); }
  declare(d, e, s) {
    const k = this.key(d.n);
    if (e.v.has(k) && !this.php && !e.v.get(k).hide) throw this.err(`المتغير ~${d.n}~ معرّف من قبل. اختاري اسمًا آخر.`, s.line);
    let v, un = false;
    if (s.vb) {
      if (d.ar) { if (d.dims) { const dm = d.dims.map(x => this.num(this.ev(x, e)) + 1); if (dm.reduce((a, b) => a * b, 1) > 20000) throw this.err('المصفوفة كبيرة جدًّا لهذه الصفحة.', s.line); v = new A(this.mk(dm, d.ty), d.ty, dm); } else v = d.init ? this.ev(d.init, e) : null; if (v instanceof A) { v.t = d.ty; if (d.init) v.v = v.v.map(x => this.coerce(x, d.ty, s.line)); } else if (d.init) throw this.err(`~${d.n}~ مصفوفة، فقيمها تُكتب بين ~{ }~.`, s.line); }
      else { if (d.ty && !VBT.includes(d.ty.toLowerCase()) && !this.prog.classes[d.ty.toLowerCase()] && !['exception', 'color', 'random', 'eventargs'].includes(d.ty.toLowerCase())) throw this.err(`النوع ~${d.ty}~ غير معروف. تأكدي من كتابته.`, s.line); v = d.init ? this.coerce(this.ev(d.init, e), d.ty, s.line) : this.def(d.ty); if (s.con && !d.init) throw this.err('الثابت ~Const~ يحتاج قيمة عند تعريفه.', s.line); }
    } else { const base = d.ty.replace(/\[\]/g, ''); if (!JT.includes(base) && !this.prog.classes[base] && !['Integer', 'Double', 'Object', 'Exception'].includes(base)) throw this.err(`النوع ~${d.ty}~ غير معروف في ~Java~. انتبهي لحالة الأحرف.`, s.line); if (d.init) v = this.coerce(this.ev(d.init, e), d.ty, s.line); else { un = true; v = null; if (s.inst || e.cls === undefined && !e.p?.cls) { un = false; v = this.def(d.ty); } } }
    e.v.set(k, { n: d.n, ty: d.ty, v, con: s.con, un });
  }
  coerce(v, ty, line) {
    if (!ty) return v; const t = ty.toLowerCase();
    if (this.java) {
      if (ty.endsWith('[]')) { if (v instanceof A || v === null) { if (v && ty.slice(0, -2) === 'double') v.v = v.v.map(x => typeof x === 'number' ? new D(x) : x); return v; } throw this.err(`المتغير من نوع ~${ty}~ يحتاج مصفوفة.`, line); }
      const bad = (w) => this.err(`لا يمكن وضع ${w} في متغير من نوع ~${ty}~.`, line);
      const w = typeof v === 'string' ? 'نص' : v instanceof C ? 'حرف' : typeof v === 'boolean' ? 'قيمة منطقية' : v instanceof D ? 'عدد عشري' : typeof v === 'number' ? 'عدد' : 'هذه القيمة';
      if (['int', 'long', 'short', 'byte'].includes(ty)) { if (typeof v === 'number') { if (ty === 'short' && (v < -32768 || v > 32767) || ty === 'byte' && (v < -128 || v > 127)) throw this.err(`العدد ~${v}~ أكبر من سعة النوع ~${ty}~.`, line); return ty === 'int' ? v | 0 : v; } if (v instanceof C) return v.v.charCodeAt(0); throw bad(w); }
      if (ty === 'double' || ty === 'float') { if (typeof v === 'number') return new D(v); if (v instanceof D) return v; throw bad(w); }
      if (ty === 'boolean') { if (typeof v === 'boolean') return v; throw bad(w); }
      if (ty === 'char') { if (v instanceof C) return v; if (typeof v === 'number') return new C(String.fromCharCode(v)); throw bad(w); }
      if (ty === 'String') { if (typeof v === 'string' || v === null) return v; throw bad(w); }
      return v;
    }
    if (this.vb) {
      if (RANGE[t]) {
        let n; if (typeof v === 'string') { n = this.parseNum(v, ty, line); } else if (typeof v === 'boolean') n = v ? -1 : 0; else if (v === null) n = 0; else n = this.num(v);
        const f = Math.floor(n), d = n - f; n = d === .5 ? (f % 2 ? f + 1 : f) : Math.round(n); if (n < RANGE[t][0] || n > RANGE[t][1]) throw this.err(`العدد ~${n}~ خارج مدى النوع ~${ty}~، ومداه من ~${RANGE[t][0]}~ إلى ~${RANGE[t][1]}~.`, line, 1); return n;
      }
      if (['double', 'single', 'decimal'].includes(t)) return new D(typeof v === 'string' ? this.parseNum(v, ty, line) : typeof v === 'boolean' ? (v ? -1 : 0) : v === null ? 0 : this.num(v));
      if (t === 'string') return v === null ? null : this.str(v); if (t === 'boolean') { if (typeof v === 'boolean') return v; if (typeof v === 'string') { if (/^(true|false)$/i.test(v)) return /^true$/i.test(v); throw this.err(`Conversion from string "${v}" to type 'Boolean' is not valid.`, line, 1); } return v !== null && this.num(v) !== 0; }
      if (t === 'char') return this.str(v).slice(0, 1); return v;
    } return v;
  }
  parseNum(s, ty, line) { const n = Number(s.trim()); if (!s.trim() || isNaN(n)) throw this.err(`Conversion from string "${s}" to type '${ty}' is not valid.`, line, 1); return n; }
  num(v) { if (typeof v === 'number') return v; if (v instanceof D) return v.v; if (v instanceof C) return v.v.charCodeAt(0); if (typeof v === 'boolean') return this.vb ? (v ? -1 : 0) : +v; if (v === null) return 0; if (typeof v === 'string') { if (this.java) throw this.err('لا يمكن الحساب على نص.'); if (this.vb) return this.parseNum(v, 'Double'); const m = /^\s*-?\d+(\.\d+)?/.exec(v); if (!m) throw this.err(`لا يمكن الحساب على النص ~"${v}"~.`, undefined, 1); return +m[0]; } throw this.err('لا يمكن الحساب على هذه القيمة.'); }
  str(v) {
    if (typeof v === 'string') return v; if (v === null || v === undefined) return this.java ? 'null' : ''; if (typeof v === 'boolean') return this.vb ? (v ? 'True' : 'False') : this.php ? (v ? '1' : '') : String(v);
    if (v instanceof D) { const n = this.java ? v.v : parseFloat(v.v.toPrecision(this.php ? 14 : 15)); if (!isFinite(n)) return n > 0 ? 'Infinity' : isNaN(n) ? 'NaN' : '-Infinity'; return this.java && Number.isInteger(n) ? n.toFixed(1) : String(n); }
    if (v instanceof C) return v.v; if (v instanceof A) return this.vb ? `System.${v.t || 'Object'}[]` : '[' + (v.t || 'I')[0].toUpperCase() + '@1b6d35'; if (v instanceof Map) return 'Array'; if (v instanceof O) return v.c.n + (this.java ? '@5ca881' : ''); if (v && v.msg != null) return v.msg; if (v && v.color) return `Color [${v.name}]`; if (v && v.h) return v.h; if (v instanceof ST) throw this.err(`~${v.s}~ اسم وليس قيمة.`); return String(v);
  }
  truth(v, s) { if (typeof v === 'boolean') return v; if (this.java) throw this.err('الشرط في ~Java~ يجب أن يكون ~true~ أو ~false~. للمقارنة استخدمي ~==~.', s.line); if (this.vb) return this.coerce(v, 'Boolean', s.line); if (v instanceof Map) return v.size > 0; return !(v === null || v === '' || v === '0' || (typeof v !== 'string' && this.num(v) === 0)); }
  bin(op, a, b, n) {
    const L = n.line, S = x => typeof x === 'string', isN = x => typeof x === 'number' || x instanceof D || x instanceof C, J = this.java;
    if (a instanceof ST || b instanceof ST) throw this.err('هذه القيمة لا تصلح هنا.', L);
    switch (op) {
      case '.': case '&': return this.str(a) + this.str(b);
      case '&&': case '||': throw 0;
      case 'and': case 'or': case 'xor': if (typeof a === 'boolean' && typeof b === 'boolean') return op === 'and' ? a && b : op === 'or' ? a || b : a !== b; if (S(a) || S(b)) { a = this.coerce(a, 'Boolean', L); b = this.coerce(b, 'Boolean', L); return this.bin(op, a, b, n); } a = this.num(a); b = this.num(b); return op === 'and' ? a & b : op === 'or' ? a | b : a ^ b;
      case '===': return typeof a === typeof b && (a instanceof D) === (b instanceof D) && this.bin('==', a, b, n);
      case '!==': return !this.bin('===', a, b, n); case '!=': return !this.bin('==', a, b, n);
      case '==': if (a === null || b === null) { if (this.vb && (a === '' || b === '')) return true; return a === b; } if (S(a) && S(b)) return a === b; if (a && a.dr || b && b.dr) return a.dr === b.dr; if (a && a.color && b && b.color) return a.color === b.color; if (typeof a === 'boolean' || typeof b === 'boolean') { if (J && typeof a !== typeof b) throw this.err('لا يمكن المقارنة بين نوعين مختلفين.', L); return this.php ? this.truth(a, n) === this.truth(b, n) : this.num(a) === this.num(b); } if (isN(a) && isN(b)) return this.num(a) === this.num(b); if (S(a) || S(b)) { if (J) throw this.err('لا يمكن المقارنة بين نص وعدد.', L); if (this.php && isNaN(Number(S(a) ? a : b))) return this.str(a) === this.str(b); return this.num(a) === this.num(b); } return a === b;
      case '<': case '>': case '<=': case '>=': { if (S(a) && S(b) && !J && !(this.php && a !== '' && b !== '' && !isNaN(a) && !isNaN(b))) { } else { if (J && (!isN(a) || !isN(b))) throw this.err(`العلامة ~${op}~ للمقارنة بين الأعداد فقط.`, L); a = this.num(a); b = this.num(b); } return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b; }
      case '+': if (J && (S(a) || S(b))) return this.str(a) + this.str(b); if (this.vb && S(a) && S(b)) return a + b;
    }
    if (J && (!isN(a) || !isN(b))) throw this.err(`لا يمكن استخدام ~${op}~ مع هذه القيم.`, L); this.line = L || this.line;
    const isD = a instanceof D || b instanceof D || S(a) && /\./.test(a) || S(b) && /\./.test(b) || (this.vb && (S(a) || S(b))), x = this.num(a), y = this.num(b), R = v => { if (!isD && this.vb && (v > 2147483647 || v < -2147483648)) throw this.err('الناتج أكبر من سعة النوع ~Integer~.', L, 1); return isD ? new D(v) : J && Math.abs(v) > 2147483647 ? v | 0 : v; };
    switch (op) {
      case '+': return R(x + y); case '-': return R(x - y); case '*': return R(x * y);
      case '/': if (!y && (this.php || (J && !isD))) throw this.err(this.php ? 'Division by zero' : '/ by zero', L, 1); if (J) return isD ? new D(x / y) : Math.trunc(x / y); if (this.php) return !isD && x % y === 0 ? x / y : new D(x / y); return new D(x / y);
      case '\\': if (!y) throw this.err('Attempted to divide by zero.', L, 1); return Math.trunc(Math.round(x) / Math.round(y));
      case '%': if (!y && !isD) throw this.err(this.vb ? 'Attempted to divide by zero.' : this.php ? 'Modulo by zero' : '/ by zero', L, 1); if (this.php) return Math.trunc(x) % Math.trunc(y); return R(x % y);
      case '^': return new D(Math.pow(x, y));
    } throw this.err(`العلامة ~${op}~ غير مدعومة.`, L);
  }
  ev(n, e, st) {
    if (n.line) this.line = n.line;
    switch (n.k) {
      case 'lit': return n.v;
      case 'interp': return n.parts.map(p => this.str(this.ev(p, e))).join('');
      case 'this': { const t = e.fn.self; if (!t) throw this.err('~Me~ تُستخدم داخل الفئة فقط.', n.line); return t; }
      case 'var': return this.getVar(n, e);
      case 'un': { const v = this.ev(n.a, e); if (n.op === '!') { if (this.vb && typeof v === 'number') return ~v; return !this.truth(v, n); } const x = this.num(v); return v instanceof D ? new D(n.op === '-' ? -x : x) : n.op === '-' ? -x : x; }
      case 'bin': { if (n.op === '&&') return this.truth(this.ev(n.a, e), n) && this.truth(this.ev(n.b, e), n); if (n.op === '||') return this.truth(this.ev(n.a, e), n) || this.truth(this.ev(n.b, e), n); if (n.op === '??') { const c = n.a.k === 'var' ? this.find(n.a.n, e) : { v: this.soft(n.a, e) }; return c && c.v != null ? c.v : this.ev(n.b, e); } const a = this.ev(n.a, e), b = this.ev(n.b, e); return this.bin(n.op, a, b, n); }
      case 'cond': return this.truth(this.ev(n.c, e), n) ? this.ev(n.a, e) : this.ev(n.b, e);
      case 'cast': { const v = this.ev(n.a, e); if (this.php) return /^int/.test(n.ty) ? Math.trunc(this.num(v)) : /^(double|float)/.test(n.ty) ? new D(this.num(v)) : n.ty === 'string' ? this.str(v) : this.truth(v, n); if (['int', 'long', 'short', 'byte'].includes(n.ty)) { if (typeof v === 'string') throw this.err('لتحويل النص إلى عدد استخدمي ~Integer.parseInt()~.', n.line); return Math.trunc(this.num(v)); } if (n.ty === 'char') return new C(String.fromCharCode(this.num(v))); if (n.ty === 'double' || n.ty === 'float') return new D(this.num(v)); return this.coerce(v, n.ty, n.line); }
      case 'asg': { let v; if (n.op) v = this.bin(n.op, this.ev(n.l, e), this.ev(n.r, e), n); else v = this.ev(n.r, e); if (v instanceof ST) throw this.err('هذه القيمة لا تصلح هنا.', n.line); if (v instanceof Map) v = new Map(v); if (n.op && this.java) { const c = n.l.k === 'var' && this.find(n.l.n, e); if (c && ['int', 'long', 'short', 'byte'].includes(c.ty) && v instanceof D) v = Math.trunc(v.v); } this.set(n.l, v, e, n.line); return v; }
      case 'inc': { const o = this.ev(n.l, e), v = this.bin('+', o, n.d, n); this.set(n.l, v, e, n.line); return n.post ? o : v; }
      case 'print': this.print(this.str(this.ev(n.a, e))); return 1;
      case 'arr': { if (this.php) { const m = new Map(); let i = 0; n.items.forEach(x => { if (x.key) { let k = this.ev(x.key, e); if (typeof k === 'string' && /^\d+$/.test(k)) k = +k; m.set(k, this.ev(x.v, e)); if (typeof k === 'number') i = Math.max(i, k + 1); } else m.set(i++, this.ev(x.v, e)); }); return m; } const v = n.items.map(x => { const a = this.ev(x.v, e); return a instanceof A && x.v.k === 'arr' ? a.v : a; }); return new A(n.ty ? v.map(x => Array.isArray(x) ? x : this.coerce(x, n.ty.replace(/\[\]$/, ''), n.line)) : v, n.ty || (v.length ? (typeof v[0] === 'string' ? 'String' : 'Int32') : ''), Array.isArray(v[0]) ? [v.length, v[0].length] : [v.length]); }
      case 'newarr': { const dm = n.dims.map(x => this.num(this.ev(x, e))); if (dm.some(x => x < 0) || dm.reduce((a, b) => a * b, 1) > 20000) throw this.err('حجم المصفوفة غير مناسب.', n.line); return new A(this.mk(dm, n.ty), n.ty, dm); }
      case 'new': return this.make(n, e);
      case 'idx': { const o = this.ev(n.o, e); return this.index(o, n.i.map(i => this.ev(i, e)), n); }
      case 'mem': { const o = this.ev(n.o, e); return this.member(o, n.n, null, n, e); }
      case 'call': return this.call(n, e, st);
    } throw this.err('هذا التعبير غير مدعوم في هذه الصفحة.', n.line);
  }
  soft(n, e) { try { return this.ev(n, e); } catch (x) { if (x instanceof LErr) return null; throw x; } }
  getVar(n, e, quiet) {
    const c = this.find(n.n, e); if (c) { if (c.un) throw this.err(`المتغير ~${c.n}~ ليس له قيمة بعد.`, n.line); return c.v; }
    const t = e.fn.self; if (t instanceof O) { const f = t.f[this.key(n.n)]; if (f) return f.v; }
    if (this.php) { if (n.n === '$_SESSION') return this.session; if (n.n === '$_COOKIE') return this.cookies; if (n.n === 'PHP_EOL') return '\n'; if (this.consts.has(n.n)) return this.consts.get(n.n); if (/^(die|exit)$/i.test(n.n)) throw { stop: 1 }; if (n.n[0] === '$') { if (quiet) return null; throw this.err(`المتغير ~${n.n}~ ليس له قيمة بعد. انتبهي لكتابة اسمه.`, n.line); } return new ST(n.n); }
    if (this.vb) {
      const k = n.n.toLowerCase(); if (this.host.objs && this.host.objs[k]) return this.host.objs[k];
      const K = { vbcrlf: '\n', vbnewline: '\n', vbtab: '\t' }; if (k in K) return K[k];
      if (['console', 'math', 'array', 'string', 'integer', 'double', 'decimal', 'color', 'borderstyle', 'view', 'dialogresult', 'convert', 'response', 'server', 'session', 'environment', 'char', 'short', 'msgboxstyle'].includes(k)) return new ST(k);
      if (this.prog.classes[k]) return new ST('cls:' + k); const f = this.fnOf(n.n, e); if (f) return new ST('fn'); if (this.vbFn(k, null) || ['datetime'].includes(k)) return new ST('fn');
      if (this.asp) return null; throw this.err(`المتغير ~${n.n}~ غير معرّف. عرّفيه أولًا بالأمر ~Dim~.`, n.line);
    }
    if (['System', 'Math', 'String', 'Integer', 'Double', 'Arrays', 'Character', 'Boolean'].includes(n.n)) return new ST(n.n); if (this.prog.classes[n.n]) return new ST('cls:' + n.n);
    let near = ''; for (let x = e; x; x = x.p) x.v.forEach((c, k) => { if (k.toLowerCase() === n.n.toLowerCase()) near = k; }); throw this.err(near ? `لا يوجد متغير باسم ~${n.n}~. هل تقصدين ~${near}~؟ لغة ~Java~ تفرق بين الحرف الكبير والصغير.` : `لا يوجد متغير باسم ~${n.n}~. عرّفيه أولًا بكتابة نوعه قبله.`, n.line);
  }
  set(l, v, e, line) {
    if (l.k === 'var') {
      const c = this.find(l.n, e); if (c) { if (c.con) throw this.err(`~${c.n}~ ثابت، فلا تتغير قيمته أثناء تنفيذ البرنامج.`, line); c.v = this.coerce(v, c.ty, line); c.un = false; return; }
      const t = e.fn.self; if (t instanceof O && t.f[this.key(l.n)]) { const f = t.f[this.key(l.n)]; f.v = this.coerce(v, f.ty, line); return; }
      if (this.php || this.asp) { if (this.php && this.consts.has(l.n)) throw this.err(`~${l.n}~ ثابت، فلا تتغير قيمته أثناء تنفيذ البرنامج.`, line); if (this.php && l.n[0] !== '$') throw this.err(`اسم المتغير في ~PHP~ يبدأ بالرمز ~$~.`, line); (this.php ? e : e.fn).v.set(this.key(l.n), { n: l.n, v }); return; }
      if (this.vb && this.host.objs && this.host.objs[this.key(l.n)]) throw this.err(`حددي الخاصية أولًا، مثل ~${l.n}.Text~.`, line);
      this.getVar(l, e); throw this.err(`لا يمكن وضع قيمة في ~${l.n}~.`, line);
    }
    if (l.k === 'idx' || (l.k === 'call' && this.vb)) {
      const on = l.k === 'idx' ? l.o : l.f, ix = (l.k === 'idx' ? l.i : l.args).map(i => this.ev(i, e)); let o = on.k === 'var' && this.php ? this.getVar(on, e, 1) : this.ev(on, e);
      if (this.php) { if (o === null) { o = new Map(); this.set(on, o, e, line); o = this.ev(on, e); } if (!(o instanceof Map)) throw this.err('هذه ليست مصفوفة.', line); let k = ix.length ? ix[0] : Math.max(-1, ...[...o.keys()].filter(x => typeof x === 'number')) + 1; if (typeof k === 'string' && /^\d+$/.test(k)) k = +k; o.set(k, v); return; }
      if (o instanceof ST && o.s === 'session') { this.session.set(this.str(ix[0]), v); return; }
      if (!(o instanceof A)) throw this.err('هذه ليست مصفوفة.', line); let a = o.v; ix.forEach((i, k) => { i = this.num(i); if (!Array.isArray(a)) throw this.err('عدد الفهارس أكثر من أبعاد المصفوفة.', line); if (i < 0 || i >= a.length) throw this.oob(i, a.length, line); if (k === ix.length - 1) a[i] = this.coerce(v, this.java ? (o.t || '').replace(/\[\]$/, '') : o.t === 'Int32' ? '' : o.t, line); else a = a[i]; }); return;
    }
    if (l.k === 'mem') { const o = this.ev(l.o, e); if (o && o.set) { o.set(l.n, v, line, this); return; } if (o instanceof O) { const f = o.f[this.key(l.n)]; if (!f) throw this.err(`لا يوجد ~${l.n}~ في الفئة ~${o.c.n}~.`, line); f.v = this.coerce(v, f.ty, line); return; } throw this.err(`لا يمكن تغيير ~${l.n}~ هنا.`, line); }
    throw this.err('لا يمكن وضع قيمة في هذا الطرف.', line);
  }
  oob(i, len, line) { return this.err(this.vb ? `Index was outside the bounds of the array. (الفهرس ${i}، والمسموح من 0 إلى ${len - 1})` : `Index ${i} out of bounds for length ${len}. (المسموح من 0 إلى ${len - 1})`, line, 1); }
  index(o, ix, n) {
    if (o instanceof A) { let a = o.v; for (let i of ix) { i = this.num(i); if (!Array.isArray(a)) throw this.err('عدد الفهارس أكثر من أبعاد المصفوفة.', n.line); if (i < 0 || i >= a.length) throw this.oob(i, a.length, n.line); a = a[i]; } return Array.isArray(a) ? new A(a, o.t) : a; }
    if (o instanceof Map) { let k = ix[0]; if (typeof k === 'string' && /^\d+$/.test(k)) k = +k; if (!o.has(k)) throw this.err(`لا يوجد عنصر بالفهرس ~${k}~ في المصفوفة.`, n.line); return o.get(k); }
    if (typeof o === 'string' && !this.java) { const c = o[this.num(ix[0])]; if (c == null) throw this.oob(ix[0], o.length, n.line); return c; } throw this.err('هذه ليست مصفوفة.', n.line);
  }
  fnOf(name, e) { const c = e.fn.cls; const k = this.key(name); if (c && c.funcs[k]) return [c, c.funcs[k], e.fn.self]; const g = this.prog.funcs[this.vb || this.php ? name.toLowerCase() : name]; if (g) return [null, g, null]; if (this.vb) for (const m of Object.values(this.prog.classes)) if (m.mod && m.funcs[k]) return [m, m.funcs[k], null]; return null; }
  callFn(cls, f, self, args, line) {
    if (++this.depth > 200) throw this.err('الدالة تستدعي نفسها بلا توقف.', line); const e = this.env(cls && cls.st ? cls.st : this.top); e.fn = e; e.cls = cls; e.self = self;
    if (args.length > f.ps.length || args.length < f.ps.filter(p => !p.def).length) throw this.err(`~${f.n}~ تحتاج ${f.ps.length} من القيم بين القوسين.`, line);
    f.ps.forEach((p, i) => { const t = p.ty && p.ty.endsWith('()') ? '' : p.ty; e.v.set(this.key(p.n), { n: p.n, ty: this.php ? '' : t, v: args[i] !== undefined ? this.coerce(args[i], t, line) : this.ev(p.def, e) }); });
    if (f.fnc) e.v.set(this.key(f.n), { n: f.n, ty: f.ty, v: this.def(f.ty), hide: 1 }); const r = this.block(f.b, e); this.depth--; this.line = line || this.line;
    let v = r && r.b === 'return' && r.v !== undefined ? r.v : f.fnc ? e.v.get(this.key(f.n)).v : null; return f.ty && f.ty !== 'void' && !this.php ? this.coerce(v, f.ty.endsWith('()') ? '' : f.ty, line) : v;
  }
  make(n, e) {
    const a = n.args.map(x => this.ev(x, e)), c = this.prog.classes[this.key(n.c)];
    if (c) { const o = new O(c); const x = this.env(this.top); x.fn = x; x.cls = undefined; c.fields.filter(d => !d.st).forEach(d => this.exec({ ...d, inst: 1 }, x)); x.v.forEach((v, k) => o.f[k] = v); const ct = this.vb ? c.funcs.new : c.ctor; if (ct) this.callFn(c, ct, o, a, n.line); return o; }
    if (/exception$/i.test(n.c)) return { h: 'Exception', msg: a[0] != null ? this.str(a[0]) : 'Error' }; if (n.c === 'String' && this.java) return a.length ? this.str(a[0]) : ''; if (this.vb && n.c.toLowerCase() === 'random') return new ST('random');
    throw this.err(`الفئة ~${n.c}~ غير معرّفة في هذا الكود.`, n.line);
  }
  call(n, e) {
    const f = n.f, av = () => n.args.map(a => { const v = this.ev(a, e); if (v instanceof ST) throw this.err(`~${a.n || ''}~ ليست قيمة.`, n.line); return v; });
    if (f.k === 'mem') { const o = this.ev(f.o, e); return this.member(o, f.n, av(), n, e); }
    if (f.k === 'var') {
      const c = this.find(f.n, e); if (c && this.vb && !c.hide) { if (c.v instanceof A || typeof c.v === 'string') return this.index(c.v, av(), n); if (!n.args.length) return c.v; throw this.err(`~${f.n}~ متغير وليس مصفوفة أو دالة.`, n.line); }
      const u = this.fnOf(f.n, e); if (u) return this.callFn(u[0], u[1], u[2], av(), n.line);
      if (this.php) { if (f.n.toLowerCase() === 'isset') return n.args.every(a => (a.k === 'var' ? this.getVar(a, e, 1) : this.soft(a, e)) != null); return this.phpFn(f.n.toLowerCase(), n, e, av); }
      if (this.vb) { const k = f.n.toLowerCase(); if (k === 'session') { const a = av(); return this.session.get(this.str(a[0])) ?? ''; } const g = this.vbFn(k, av, n, e); if (g) return g(); if (this.host.objs && this.host.objs[k]) throw this.err(`~${f.n}~ أداة وليست دالة.`, n.line); throw this.err(`لا توجد دالة باسم ~${f.n}~.`, n.line); }
      throw this.err(`لا توجد دالة باسم ~${f.n}~ في هذا الكود.`, n.line);
    }
    if (this.vb) return this.index(this.ev(f, e), av(), n); throw this.err('لا يمكن استدعاء هذه القيمة.', n.line);
  }
  vbFn(k, av, n) {
    const i = x => this.num(x), F = {
      len: a => this.str(a[0]).length, ucase: a => this.str(a[0]).toUpperCase(), lcase: a => this.str(a[0]).toLowerCase(), trim: a => this.str(a[0]).trim(), left: a => this.str(a[0]).slice(0, i(a[1])), right: a => i(a[1]) ? this.str(a[0]).slice(-i(a[1])) : '', mid: a => this.str(a[0]).substr(i(a[1]) - 1, a[2] == null ? undefined : i(a[2])), replace: a => this.str(a[0]).split(this.str(a[1])).join(this.str(a[2])),
      cint: a => this.coerce(a[0], 'Integer', n.line), clng: a => this.coerce(a[0], 'Long', n.line), cshort: a => this.coerce(a[0], 'Short', n.line), cdbl: a => this.coerce(a[0], 'Double', n.line), cdec: a => this.coerce(a[0], 'Decimal', n.line), cstr: a => this.str(a[0]), cbool: a => this.coerce(a[0], 'Boolean', n.line), val: a => new D(parseFloat(this.str(a[0])) || 0), hex: a => i(a[0]).toString(16).toUpperCase(), asc: a => this.str(a[0]).charCodeAt(0), chr: a => String.fromCharCode(i(a[0])),
      ubound: a => a[0].dims ? (a[1] == null ? a[0].v.length : a[0].dims[i(a[1]) - 1]) - 1 : -1, lbound: () => 0, int: a => Math.floor(i(a[0])), abs: a => new D(Math.abs(i(a[0]))), sqr: a => new D(Math.sqrt(i(a[0]))), strreverse: a => [...this.str(a[0])].reverse().join(''), isnumeric: a => a[0] !== null && this.str(a[0]).trim() !== '' && !isNaN(this.str(a[0])), split: a => new A(this.str(a[0]).split(a[1] == null ? ' ' : this.str(a[1])), 'String'), now: () => new Date().toLocaleString('en-GB'), date: () => new Date().toLocaleDateString('en-GB'),
      msgbox: a => { if (this.asp) throw this.err('~MsgBox~ تعمل على جهاز المستخدم، وكود ~ASP~ يعمل على الخادم. استخدمي ~Response.Write~.', n.line); const s = this.str(a[0]); if (this.host.msg) this.host.msg(s, a[2] == null ? '' : this.str(a[2])); else this.print('[MsgBox] ' + s + '\n'); return 1; },
      inputbox: a => { if (this.asp) throw this.err('~InputBox~ لا تعمل على الخادم.', n.line); const r = this.host.input ? this.host.input(this.str(a[0]), a[2] == null ? '' : this.str(a[2])) : ''; return r == null ? '' : r; },
    }; if (!F[k]) return null; if (!av) return true; return () => { const a = av(); if (!a.length && !['now', 'date'].includes(k)) throw this.err(`~${n.f.n}~ تحتاج قيمة بين القوسين.`, n.line); return F[k](a); };
  }
  sortA(a, L) { const v = a.v; if (Array.isArray(v[0])) throw this.err('الترتيب لمصفوفة ذات بعد واحد فقط.', L); if (typeof v[0] === 'string') v.sort((x, y) => this.vb ? x.localeCompare(y) : x < y ? -1 : x > y ? 1 : 0); else v.sort((x, y) => this.num(x) - this.num(y)); }
  member(o, name, args, n, e) {
    const L = n.line, k = this.key(name), a = args || [], s0 = () => this.str(a[0]), i = j => this.num(a[j]);
    const no = w => this.err(`لا يوجد ~${name}~ ${w}. تأكدي من الكتابة${this.java ? ' ومن حالة الأحرف' : ''}.`, L);
    if (o && o.get) { const r = o.get(name, args, L, this); return r; }
    if (o === null) throw this.err(this.vb ? 'Object reference not set to an instance of an object.' : 'NullPointerException', L, 1);
    if (o instanceof O) { const f = o.c.funcs[k]; if (f && (args || this.vb)) return this.callFn(o.c, f, o, a, L); if (o.f[k] && !(args && this.java)) return args && args.length ? this.index(o.f[k].v, args, n) : o.f[k].v; throw no(`في الفئة ~${o.c.n}~`); }
    if (o && o.h === 'Exception') { if (/^(message|getmessage)$/i.test(name)) return o.msg; if (/^tostring$/i.test(name)) return o.msg; throw no('في الخطأ'); }
    if (this.vb && k === 'tostring') return this.str(o);
    if (typeof o === 'string') {
      const K = k.toLowerCase();
      if (this.java && !args) throw this.err(`~${name}~ دالة في النصوص، فتحتاج قوسين: ~${name}()~.`, L);
      const F = { length: () => o.length, toupper: () => o.toUpperCase(), tolower: () => o.toLowerCase(), touppercase: () => o.toUpperCase(), tolowercase: () => o.toLowerCase(), trim: () => o.trim(), contains: () => o.includes(s0()), startswith: () => o.startsWith(s0()), endswith: () => o.endsWith(s0()), indexof: () => o.indexOf(s0()), replace: () => o.split(s0()).join(this.str(a[1])), equals: () => a[0] === o, equalsignorecase: () => o.toLowerCase() === s0().toLowerCase(), isempty: () => o === '', concat: () => o + s0(), compareto: () => o < a[0] ? -1 : o > a[0] ? 1 : 0, chars: () => o[i(0)],
        charat: () => { if (i(0) < 0 || i(0) >= o.length) throw this.oob(i(0), o.length, L); return new C(o[i(0)]); }, substring: () => { const st = i(0), en = a[1] == null ? o.length : this.vb ? st + i(1) : i(1); if (st < 0 || en > o.length || st > en) throw this.err(this.vb ? 'Index and length must refer to a location within the string.' : `begin ${st}, end ${en}, length ${o.length}`, L, 1); return o.slice(st, en); }, split: () => new A(o.split(a.length ? s0() : ' '), 'String') };
      const ok = this.vb ? ['length', 'toupper', 'tolower', 'trim', 'contains', 'startswith', 'endswith', 'indexof', 'replace', 'equals', 'chars', 'substring', 'split'] : ['length', 'toUpperCase', 'toLowerCase', 'trim', 'contains', 'startsWith', 'endsWith', 'indexOf', 'replace', 'equals', 'equalsIgnoreCase', 'isEmpty', 'concat', 'compareTo', 'charAt', 'substring', 'split'];
      if (!ok.includes(this.vb ? k : name)) throw no('في النصوص'); return F[K]();
    }
    if (o instanceof A) {
      if (this.java) { if (name === 'length') { if (args) throw this.err('طول المصفوفة ~length~ يُكتب بلا قوسين.', L); return o.v.length; } throw no('في المصفوفات'); }
      const F = { length: () => o.v.flat(9).length, count: () => o.v.length, getlength: () => o.dims[i(0)], getupperbound: () => o.dims[i(0)] - 1, sum: () => o.v.reduce((x, y) => this.bin('+', x, y, n), 0), max: () => o.v.reduce((x, y) => this.num(y) > this.num(x) ? y : x), min: () => o.v.reduce((x, y) => this.num(y) < this.num(x) ? y : x), average: () => new D(o.v.reduce((x, y) => x + this.num(y), 0) / o.v.length) }; if (F[k]) return F[k](); throw no('في المصفوفات');
    }
    if (o instanceof ST) return this.stat_(o.s, name, k, a, args, n, no, e);
    throw no('هنا');
  }
  stat_(s, name, k, a, args, n, no, e) {
    const L = n.line, i = j => { if (a[j] === undefined) throw this.err(`~${name}~ تحتاج قيمة بين القوسين.`, L); return this.num(a[j]); };
    if (s.startsWith('cls:')) { const c = this.prog.classes[s.slice(4)], f = c.funcs[k]; if (f) return this.callFn(c, f, null, a, L); const v = c.st.v.get(k); if (v) return v.v; throw no(`في ~${c.n}~`); }
    const M = { max: () => this.keep(a, Math.max(i(0), i(1))), min: () => this.keep(a, Math.min(i(0), i(1))), abs: () => this.keep(a, Math.abs(i(0))), pow: () => new D(Math.pow(i(0), i(1))), sqrt: () => new D(Math.sqrt(i(0))), round: () => this.java ? Math.floor(i(0) + .5) : new D(+(Math.round(i(0) + 'e' + (a[1] == null ? 0 : i(1))) + 'e-' + (a[1] == null ? 0 : i(1)))), floor: () => new D(Math.floor(i(0))), ceil: () => new D(Math.ceil(i(0))), ceiling: () => new D(Math.ceil(i(0))), random: () => new D(Math.random()) };
    if (s === 'Math' || s === 'math') { if (/^pi$/i.test(name)) return new D(Math.PI); if (M[k]) return M[k](); throw no('في ~Math~'); }
    if (this.java) {
      if (s === 'System' && name === 'out' && !args) return new ST('System.out');
      if (s === 'System.out' && args) { if (name === 'println') { this.print((a.length ? this.str(a[0]) : '') + '\n'); return null; } if (name === 'print') { if (!a.length) throw this.err('~print~ تحتاج قيمة بين القوسين.', L); this.print(this.str(a[0])); return null; } if (name === 'printf') { let j = 1; this.print(this.str(a[0]).replace(/%(\.\d+)?([dsfn%b])/g, (_, p, t) => t === 'n' ? '\n' : t === '%' ? '%' : t === 'f' ? this.num(a[j++]).toFixed(p ? +p.slice(1) : 6) : this.str(a[j++]))); return null; } }
      if ((s === 'Integer' && name === 'parseInt') || (s === 'Double' && name === 'parseDouble')) { const v = Number(a[0]); if (a[0] === '' || isNaN(v) || (s === 'Integer' && !Number.isInteger(v))) throw this.err(`For input string: "${a[0]}"`, L, 1); return s === 'Integer' ? v : new D(v); } if (s === 'Integer' && name === 'MAX_VALUE') return 2147483647; if (name === 'valueOf' && s === 'String' || name === 'toString' && s === 'Integer') return this.str(a[0]);
      if (s === 'Arrays' && a[0] instanceof A) { if (name === 'sort') { this.sortA(a[0], L); return null; } if (name === 'toString') return '[' + a[0].v.map(x => this.str(x)).join(', ') + ']'; } throw no(`في ~${s}~`);
    }
    if (this.php) throw no('هنا');
    switch (s) {
      case 'console': if (k === 'writeline') { this.print((a.length ? this.str(a[0]) : '') + '\n'); return null; } if (k === 'write') { this.print(this.str(a[0])); return null; } if (k === 'readline' || k === 'readkey') { const r = k === 'readkey' || !this.host.input ? '' : this.host.input('Console.ReadLine', '') ?? ''; if (r) this.print(r + '\n'); return r; } break;
      case 'array': if (!(a[0] instanceof A)) throw this.err(`~Array.${name}~ تحتاج مصفوفة.`, L); if (k === 'sort') { this.sortA(a[0], L); return null; } if (k === 'reverse') { a[0].v.reverse(); return null; } if (k === 'indexof') return a[0].v.findIndex(x => this.bin('==', x, a[1], n)); break;
      case 'string': if (k === 'concat') return a.map(x => this.str(x)).join(''); if (k === 'join') return a[1].v.map(x => this.str(x)).join(this.str(a[0])); if (k === 'isnullorempty') return a[0] === null || a[0] === ''; if (k === 'empty') return ''; break;
      case 'integer': case 'double': case 'decimal': case 'short': if (k === 'parse') return this.coerce(this.str(a[0]), s[0].toUpperCase() + s.slice(1), L); if (k === 'maxvalue' && RANGE[s]) return RANGE[s][1]; if (k === 'minvalue' && RANGE[s]) return RANGE[s][0]; break;
      case 'convert': if (k === 'toint32') return this.coerce(a[0], 'Integer', L); if (k === 'todouble') return this.coerce(a[0], 'Double', L); if (k === 'tostring') return this.str(a[0]); break;
      case 'color': { if (typeof CSS !== 'undefined' && !CSS.supports('color', k)) throw this.err(`لا يوجد لون باسم ~${name}~.`, L); return { color: k, name }; }
      case 'dialogresult': return { dr: k, h: name }; case 'borderstyle': if (!['none', 'fixedsingle', 'fixed3d'].includes(k)) throw no('في ~BorderStyle~'); return { h: name, bs: k }; case 'view': if (!['largeicon', 'smallicon', 'list', 'details', 'tile'].includes(k)) throw no('في ~View~'); return { h: name, view: k }; case 'environment': if (k === 'newline') return '\n'; break;
      case 'random': return k === 'next' ? a.length > 1 ? i(0) + Math.floor(Math.random() * (i(1) - i(0))) : Math.floor(Math.random() * (a.length ? i(0) : 1e9)) : new D(Math.random());
      case 'response': if (k === 'write') { this.print(this.str(a[0])); return null; } if (k === 'end') throw { stop: 1 }; if (k === 'redirect') { this.redirect = this.str(a[0]); throw { stop: 1 }; } throw this.err(`الكائن ~Response~ ليس فيه دالة باسم ~${name}~.`, L);
      case 'server': if (k === 'createobject') { if (!/^adodb\.connection$/i.test(a[0])) throw this.err(`الكائن ~${this.str(a[0])}~ غير متاح في هذه الصفحة.`, L); const st = { o: false, p: '' }; return { h: 'Connection', get: (nm, ar) => { const z = nm.toLowerCase(); if (z === 'open') { const cs = this.str(ar && ar[0]); if (!/(sql ?server|sqloledb|mysql|oracle|sqlite|access|ace\.oledb)/i.test(cs)) throw this.err('لم أتعرف على نوع قاعدة البيانات في نص الاتصال.', L, 1); st.o = true; st.p = /mysql/i.test(cs) ? 'MySQL' : /oracle/i.test(cs) ? 'Oracle' : /sqlite/i.test(cs) ? 'SQLite' : /access|ace/i.test(cs) ? 'Access' : 'SQL Server'; return null; } if (z === 'provider') return st.p; if (z === 'state') return st.o ? 1 : 0; if (z === 'close') { st.o = false; return null; } throw this.err(`لا يوجد ~${nm}~ في الاتصال.`, L); } }; } if (k === 'htmlencode') return this.str(a[0]).replace(/&/g, '&amp;').replace(/</g, '&lt;'); break;
    } throw no('هنا');
  }
  keep(a, v) { return a.some(x => x instanceof D) ? new D(v) : v; }
  phpFn(k, n, e, av) {
    const a = av(), s = j => this.str(a[j]), i = j => this.num(a[j]), L = n.line; const m = a[0] instanceof Map ? a[0] : null, reset = v => { m.clear(); v.forEach((x, j) => m.set(j, x)); return true; };
    const cmp = (x, y) => this.bin('<', x, y, n) ? -1 : this.bin('>', x, y, n) ? 1 : 0, ty = v => v === null ? 'NULL' : typeof v === 'string' ? 'string' : typeof v === 'boolean' ? 'boolean' : v instanceof D ? 'double' : v instanceof Map ? 'array' : 'integer';
    const F = { strlen: () => new TextEncoder().encode(s(0)).length, mb_strlen: () => [...s(0)].length, gettype: () => ty(a[0]), strtoupper: () => s(0).toUpperCase(), strtolower: () => s(0).toLowerCase(), strrev: () => [...s(0)].reverse().join(''), ucfirst: () => s(0).charAt(0).toUpperCase() + s(0).slice(1), ucwords: () => s(0).replace(/\b\w/g, c => c.toUpperCase()), trim: () => s(0).trim(), str_repeat: () => s(0).repeat(Math.min(i(1), 5000)), str_replace: () => s(2).split(s(0)).join(s(1)), substr: () => { const t = s(0); let b = i(1); if (b < 0) b = Math.max(0, t.length + b); return a[2] == null ? t.slice(b) : i(2) < 0 ? t.slice(b, i(2)) : t.substr(b, i(2)); }, strpos: () => { const r = s(0).indexOf(s(1)); return r < 0 ? false : r; }, str_word_count: () => (s(0).match(/[A-Za-z'-]+/g) || []).length, htmlspecialchars: () => s(0).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), nl2br: () => s(0).replace(/\n/g, '<br>\n'),
      count: () => { if (!m) throw this.err('~count~ تحتاج مصفوفة.', L); return m.size; }, sort: () => reset([...m.values()].sort(cmp)), rsort: () => reset([...m.values()].sort((x, y) => cmp(y, x))), array_sum: () => [...m.values()].reduce((x, y) => this.bin('+', x, y, n), 0), array_reverse: () => new Map([...m.values()].reverse().map((x, j) => [j, x])), in_array: () => [...a[1].values()].some(x => this.bin('==', x, a[0], n)), implode: () => [...a[1].values()].map(x => this.str(x)).join(s(0)), explode: () => new Map(s(1).split(s(0)).map((x, j) => [j, x])), print_r: () => { this.print(m ? 'Array ( ' + [...m].map(([q, v]) => `[${q}] => ${this.str(v)} `).join('') + ')' : s(0)); return true; }, var_dump: () => { const t = ty(a[0]); this.print(t === 'string' ? `string(${s(0).length}) "${s(0)}"` : t === 'integer' ? `int(${s(0)})` : t === 'double' ? `float(${s(0)})` : t === 'boolean' ? `bool(${a[0]})` : t === 'NULL' ? 'NULL' : `array(${m.size})`); return null; },
      max: () => (m ? [...m.values()] : a).reduce((x, y) => cmp(x, y) < 0 ? y : x), min: () => (m ? [...m.values()] : a).reduce((x, y) => cmp(x, y) > 0 ? y : x), round: () => new D(+i(0).toFixed(a[1] == null ? 0 : i(1))), floor: () => new D(Math.floor(i(0))), ceil: () => new D(Math.ceil(i(0))), sqrt: () => new D(Math.sqrt(i(0))), pow: () => this.keep(a, Math.pow(i(0), i(1))), abs: () => this.keep(a, Math.abs(i(0))), intdiv: () => Math.trunc(i(0) / i(1)), rand: () => a.length ? i(0) + Math.floor(Math.random() * (i(1) - i(0) + 1)) : Math.floor(Math.random() * 1e6), time: () => Math.floor(Date.now() / 1000), date: () => new Date().toISOString().slice(0, 10), intval: () => Math.trunc(parseFloat(s(0)) || 0), floatval: () => new D(parseFloat(s(0)) || 0), strval: () => s(0), is_int: () => ty(a[0]) === 'integer', is_string: () => ty(a[0]) === 'string', is_numeric: () => a[0] !== '' && !isNaN(s(0)), is_bool: () => ty(a[0]) === 'boolean', is_array: () => !!m, empty: () => !this.truth(a[0], n),
      define: () => { if (a.length < 2) throw this.err('~define~ تحتاج اسم الثابت وقيمته.', L); if (this.consts.has(s(0))) throw this.err(`الثابت ~${s(0)}~ معرّف من قبل، فلا تتغير قيمته.`, L); this.consts.set(s(0), a[1]); return true; }, die: () => { if (typeof a[0] === 'string') this.print(a[0]); throw { stop: 1 }; }, exit: () => F.die(),
      filter_var: () => a[1] === 274 ? (/^[\w.+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(s(0)) ? a[0] : false) : a[1] === 257 ? (/^\s*[+-]?\d+\s*$/.test(s(0)) ? +s(0) : false) : s(0),
      session_start: () => { this.sess = true; return true; }, session_destroy: () => { this.session.clear(); return true; }, setcookie: () => { if (this.out.trim()) throw this.err('~setcookie()~ تُكتب قبل أي محتوى في الصفحة.', L); if (a[2] != null && i(2) && i(2) < Date.now() / 1000) this.cookies.delete(s(0)); else this.cookies.set(s(0), a[1] ?? ''); return true; } };
    if (!F[k]) throw this.err(`الدالة ~${n.f.n}~ غير معروفة. تأكدي من كتابتها.`, L); if (!a.length && !['session_start', 'session_destroy', 'time', 'rand', 'die', 'exit'].includes(k)) throw this.err(`~${n.f.n}~ تحتاج قيمة بين القوسين.`, L); if (['sort', 'rsort', 'array_sum', 'array_reverse'].includes(k) && !m) throw this.err(`~${n.f.n}~ تحتاج مصفوفة.`, L); return F[k]();
  }
}
// تشغيل كامل يعيد النتيجة والخطأ
function runCode(lang, src, host, trace) {
  let I; try { I = new Interp(lang, src, host); } catch (x) { if (x instanceof LErr) return { out: '', vars: {}, err: x, trace: [] }; throw x; }
  let err = null; try { I.run(trace); } catch (x) { if (x instanceof LErr) err = x; else if (x && x.stop) { } else if (x instanceof RangeError) err = new LErr('البرنامج لا يتوقف. راجعي التكرار والاستدعاء.', I.line); else throw x; }
  return { out: I.out, vars: I.final || (I.main ? I.snap(I.main) : {}), err, trace: I.trace || [], session: I.session, cookies: I.cookies, redirect: I.redirect, I };
}
if (typeof module !== 'undefined') module.exports = { runCode, Interp, LErr };
