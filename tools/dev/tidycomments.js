// after the formatter: where comments stand. Only comments move; the code's tokens are untouched (astcmp.js proves it).
//  1. a one-line comment with code after it on its line, or one that makes its line longer than 160, goes on lines of its own above that line
//  2. a comment line that stands inside a statement, within 8 lines of its start, goes above the statement's first line
const acorn = require('acorn'),
  fs = require('fs'),
  MAX = 160,
  WRAP = 150;
function wrap(text, indent) {
  const words = text.replace(/\s+/g, ' ').trim().split(' '),
    out = [];
  let cur = '';
  for (const w of words) {
    if (cur && indent.length + 3 + cur.length + 1 + w.length > WRAP) {
      out.push(indent + '// ' + cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) out.push(indent + '// ' + cur);
  return out;
}
function parse(src) {
  const comments = [];
  const ast = acorn.parse(src, {
    ecmaVersion: 'latest',
    sourceType: 'script',
    locations: true,
    onComment: (block, text, start, end, ls, le) => comments.push({ block, text, start, end, l0: ls.line, l1: le.line, c0: ls.column, c1: le.column })
  });
  return { ast, comments };
}
function pass1(src) {
  const { comments } = parse(src),
    lines = src.split('\n'),
    by = {};
  for (const c of comments) if (c.l0 === c.l1) (by[c.l0] = by[c.l0] || []).push(c);
  const out = [];
  let n = 0;
  lines.forEach((line, i) => {
    const cs = by[i + 1];
    if (!cs) {
      out.push(line);
      return;
    }
    const indent = /^\s*/.exec(line)[0],
      alone = line.trim().startsWith('//') && cs.length === 1 && cs[0].c0 === indent.length;
    if (alone) {
      if (line.length <= MAX) out.push(line);
      else {
        out.push(...wrap(cs[0].text, indent));
        n++;
      }
      return;
    }
    const last = cs[cs.length - 1],
      trailing = line.slice(last.c1).trim() === '';
    const mv = cs.filter((c) => !(c === last && trailing && line.length <= MAX)); // a trailing comment on a line that fits stays
    if (!mv.length) {
      out.push(line);
      return;
    }
    let code = line;
    for (const c of mv.slice().reverse()) {
      let left = code.slice(0, c.c0),
        right = code.slice(c.c1);
      if (right.trim() === '') {
        left = left.replace(/[ \t]+$/, '');
        right = '';
      } else if (/[ \t]$/.test(left) && /^[ \t]/.test(right)) right = right.replace(/^[ \t]+/, '');
      code = left + right;
    }
    for (const c of mv) {
      const t = c.text.replace(/^\*+|\*+$/g, '').trim();
      if (t) out.push(...wrap(t, indent));
    }
    if (code.trim()) out.push(code.startsWith(indent) ? code : indent + code.trimStart());
    n += mv.length;
  });
  return { text: out.join('\n'), n };
}
function pass2(src) {
  const { ast, comments } = parse(src),
    lines = src.split('\n');
  const stmts = [];
  (function walk(n) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) {
      n.forEach(walk);
      return;
    }
    if (typeof n.type === 'string' && /Statement$|Declaration$/.test(n.type) && n.type !== 'BlockStatement' && n.loc) stmts.push(n);
    for (const k in n) if (k !== 'loc') walk(n[k]);
  })(ast);
  // comment lines (alone on their line), in runs; a run inside a statement that began on an earlier line moves above that line
  const alone = new Set(
    comments.filter((c) => c.l0 === c.l1 && lines[c.l0 - 1].trim().startsWith('//') && lines[c.l0 - 1].slice(c.c1).trim() === '').map((c) => c.l0)
  );
  const moves = [];
  let i = 1;
  while (i <= lines.length) {
    if (!alone.has(i)) {
      i++;
      continue;
    }
    let j = i;
    while (alone.has(j + 1)) j++;
    const pos = comments.find((c) => c.l0 === i).start;
    let best = null;
    for (const s of stmts)
      if (s.start < pos && pos < s.end && s.loc.start.line < i) {
        const inner =
          s.type === 'FunctionDeclaration' ||
          s.type === 'IfStatement' ||
          /^For|^While|^Try|^Switch|^Do/.test(s.type) ||
          s.type === 'ClassDeclaration' ||
          s.type === 'LabeledStatement';
        if (inner) continue;
        if (!best || s.start > best.start) best = s;
      }
    // not out of a function written inside that statement: there the comment is at home among that function's own statements
    if (best) {
      let insideFn = false;
      (function walk(n) {
        if (!n || typeof n !== 'object' || insideFn) return;
        if (Array.isArray(n)) {
          n.forEach(walk);
          return;
        }
        if (
          (n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') &&
          n.body.type === 'BlockStatement' &&
          n.body.start < pos &&
          pos < n.body.end
        ) {
          insideFn = true;
          return;
        }
        for (const k in n) if (k !== 'loc') walk(n[k]);
      })(best);
      if (!insideFn && i - best.loc.start.line <= 8) moves.push({ from: i, to: j, above: best.loc.start.line });
    } // near its statement's start only: in a long table of entries a comment stays over its own entry
    i = j + 1;
  }
  if (!moves.length) return { text: src, n: 0 };
  const take = new Set(),
    put = {};
  for (const m of moves) {
    const ind = /^\s*/.exec(lines[m.above - 1])[0];
    const block = [];
    for (let k = m.from; k <= m.to; k++) {
      take.add(k);
      block.push(ind + lines[k - 1].trim());
    }
    (put[m.above] = put[m.above] || []).push(...block);
  }
  const out = [];
  lines.forEach((l, k) => {
    if (put[k + 1]) out.push(...put[k + 1]);
    if (!take.has(k + 1)) out.push(l);
  });
  return { text: out.join('\n'), n: moves.length };
}
module.exports = { pass1, pass2 };
if (require.main === module)
  for (const f of process.argv.slice(2)) {
    let t = fs.readFileSync(f, 'utf8');
    const a = pass1(t);
    const b = pass2(a.text);
    fs.writeFileSync(f, b.text);
    console.log(f.split('/').pop() + ': ' + a.n + ' off their code lines, ' + b.n + ' out of statements');
  }
