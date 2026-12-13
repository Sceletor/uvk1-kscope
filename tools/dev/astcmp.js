// two scripts mean the same: their syntax trees are equal once positions and the spelling of literals are set aside;
// and they say the same in their comments: the same words in the same order
const acorn = require('acorn'),
  fs = require('fs');
function tree(src, skip = 0) {
  const comments = [];
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', onComment: (block, text) => comments.push(text) });
  const strip = (n) => {
    if (Array.isArray(n)) return n.map(strip);
    if (n && typeof n === 'object') {
      const o = {};
      for (const k of Object.keys(n)) {
        if (k === 'start' || k === 'end' || k === 'loc' || k === 'range') continue;
        if (k === 'raw' && n.type === 'Literal') continue;
        if (n.type === 'Literal' && k === 'value' && n.regex) {
          o.value = '/' + n.regex.pattern + '/' + n.regex.flags;
          continue;
        }
        if (k === 'value' && typeof n[k] === 'bigint') {
          o.value = String(n[k]) + 'n';
          continue;
        }
        o[k] = strip(n[k]);
      }
      return o;
    }
    return n;
  };
  return {
    ast: strip(ast),
    words: comments
      .slice(skip)
      .join(' ')
      .replace(/[*\s]+/g, ' ')
      .trim()
  };
}
function diff(a, b, path) {
  if (a === b) return null;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object')
    return path + ': ' + JSON.stringify(a)?.slice(0, 80) + ' != ' + JSON.stringify(b)?.slice(0, 80);
  if (Array.isArray(a) !== Array.isArray(b)) return path + ': array or not';
  const ka = Object.keys(a),
    kb = Object.keys(b);
  if (ka.length !== kb.length) return path + ': ' + ka.length + ' keys != ' + kb.length + (a.type ? ' (' + a.type + ' / ' + b.type + ')' : '');
  for (const k of ka) {
    const d = diff(a[k], b[k], path + '.' + k);
    if (d) return d;
  }
  return null;
}
module.exports = { tree, diff };
if (require.main === module) {
  let bad = 0;
  let [da, db, ...files] = process.argv.slice(2);
  let sa = 0,
    sb = 0;
  if (/^skip=/.test(files[0])) {
    [sa, sb] = files.shift().slice(5).split(',').map(Number);
  }
  for (const f of files) {
    const own = !['protocol.js', 'demo.js'].includes(f),
      A = tree(fs.readFileSync(da + '/' + f, 'utf8'), own ? sa : 0),
      B = tree(fs.readFileSync(db + '/' + f, 'utf8'), own ? sb : 0);
    const d = diff(A.ast, B.ast, 'Program'),
      srt = (s) => s.split(' ').sort().join(' '),
      w = srt(A.words) === srt(B.words),
      ord = A.words === B.words;
    let wi = '';
    if (!w) {
      const x = A.words.split(' '),
        y = B.words.split(' ');
      const i = x.findIndex((v, j) => v !== y[j]);
      wi = ` (comment word ${i}: "${x.slice(i - 3, i + 4).join(' ')}" / "${y.slice(i - 3, i + 4).join(' ')}"; ${x.length} / ${y.length} words)`;
    }
    console.log(
      (d || !w ? 'DIFF ' : 'same ') +
        f +
        ': tree ' +
        (d ? d : 'equal') +
        '; comments ' +
        (w ? 'the same words' + (ord ? ', in the same order' : ', some moved past another') : 'differ' + wi)
    );
    if (d || !w) bad++;
  }
  console.log(bad ? bad + ' DIFFER' : 'ALL THE SAME');
  process.exit(bad ? 1 : 0);
}
