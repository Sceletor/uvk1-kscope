// The page's scripts are plain scripts that share the page's top-level names (no build step). A name declared at
// the top of two of them is a fault: two functions - the later one silently replaces the earlier; a const or a let -
// the page stops with a SyntaxError. This lists the names and fails on any declared twice.
//   cd tools/dev && npm install && node names.js          (reads ../../web/index.html for the scripts and their order)
const acorn = require('acorn'),
  fs = require('fs'),
  path = require('path');
const web = path.resolve(__dirname, process.argv[2] || '../../web');
const files = [...fs.readFileSync(path.join(web, 'index.html'), 'utf8').matchAll(/<script src="([\w.-]+\.js)"><\/script>/g)].map((m) => m[1]);
const seen = {};
let twice = 0,
  count = 0;
function note(name, kind, file) {
  count++;
  if (seen[name]) {
    twice++;
    console.log(`TWICE  ${name}: ${seen[name].kind} in ${seen[name].file}, ${kind} in ${file}`);
  } else seen[name] = { kind, file };
}
function pattern(p, kind, file) {
  if (!p) return;
  if (p.type === 'Identifier') note(p.name, kind, file);
  else if (p.type === 'ObjectPattern') p.properties.forEach((q) => pattern(q.value || q.argument, kind, file));
  else if (p.type === 'ArrayPattern') p.elements.forEach((q) => pattern(q, kind, file));
  else if (p.type === 'AssignmentPattern') pattern(p.left, kind, file);
  else if (p.type === 'RestElement') pattern(p.argument, kind, file);
}
for (const file of files) {
  const ast = acorn.parse(fs.readFileSync(path.join(web, file), 'utf8'), { ecmaVersion: 'latest', sourceType: 'script' });
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') note(n.id.name, n.type === 'ClassDeclaration' ? 'class' : 'function', file);
    else if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => pattern(d.id, n.kind, file));
  }
}
console.log(`${files.length} scripts, ${count} top-level names, ${twice} declared twice`);
process.exit(twice ? 1 : 0);
