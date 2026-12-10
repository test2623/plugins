const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const acorn = require('acorn');
const root = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const old = read('plugins.json').plugins;
const inventory = read('INVENTORY.json');
const previous = new Map(inventory.files.map(f => [f.file, f]));
const repository = process.env.GITHUB_REPOSITORY || 'test2623/plugins';
const branch = process.env.CATALOG_BRANCH || 'main';
const base = `https://raw.githubusercontent.com/${repository}/refs/heads/${branch}/`;
function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  if (node.type) visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(v => walk(v, visit));
    else if (value && typeof value === 'object') walk(value, visit);
  }
}
// Parse metadata only. Downloaded plugin code is never executed.
function metadata(code) {
  const tree = acorn.parse(code, {ecmaVersion: 'latest', allowReturnOutsideFunction: true});
  const variables = new Map();
  for (const n of tree.body) if (n.type === 'VariableDeclaration') {
    for (const d of n.declarations) if (d.id.type === 'Identifier') variables.set(d.id.name, d.init);
  }
  function value(n, depth = 0) {
    if (!n || depth > 8) return undefined;
    if (n.type === 'Literal') return n.value;
    if (n.type === 'Identifier') return value(variables.get(n.name), depth + 1);
    if (n.type === 'TemplateLiteral' && !n.expressions.length) return n.quasis[0].value.cooked;
    if (n.type === 'ObjectExpression') {
      const result = {};
      for (const p of n.properties) if (p.type === 'Property' && !p.computed) {
        const v = value(p.value, depth + 1);
        if (['string', 'number', 'boolean'].includes(typeof v)) result[p.key.name || p.key.value] = v;
      }
      return result;
    }
  }
  let result;
  walk(tree, n => {
    if (n.type !== 'FunctionDeclaration' || n.id?.name !== 'getManifest' || result) return;
    function returns(stmt) {
      if (!stmt || result) return;
      if (stmt.type === 'ReturnStatement') {
        let expr = stmt.argument;
        if (expr?.type === 'CallExpression' && expr.callee?.object?.name === 'JSON' && expr.callee?.property?.name === 'stringify') expr = expr.arguments[0];
        let v = value(expr);
        if (typeof v === 'string') { try { v = JSON.parse(v); } catch {} }
        if (v && typeof v === 'object') result = v;
      } else if (stmt.type === 'BlockStatement') stmt.body.forEach(returns);
      else if (stmt.type === 'TryStatement') returns(stmt.block); // Ignore error fallback metadata.
    }
    returns(n.body);
  });
  return result || {};
}
function files(dir) {
  return fs.readdirSync(path.join(root, dir), {withFileTypes: true}).flatMap(e => {
    const p = `${dir}/${e.name}`;
    return e.isDirectory() ? files(p) : e.isFile() && e.name.endsWith('.js') ? [p] : [];
  }).sort();
}
const entries = [], hashes = [], ids = new Set();
for (const source of ['movie', 'xfile']) for (const file of files(`plugins/${source}`)) {
  const body = fs.readFileSync(path.join(root, file));
  const m = metadata(body.toString('utf8'));
  const existing = old.find(p => p.scriptUrl?.endsWith('/' + file));
  const item = {...existing};
  for (const key of ['id', 'name', 'version', 'type', 'description', 'author', 'baseUrl', 'playerType', 'isVip', 'isAdult', 'iconUrl']) {
    if (['string', 'number', 'boolean'].includes(typeof m[key])) item[key] = m[key];
  }
  item.id = String(item.id || path.basename(file, '.js'));
  item.name = String(item.name || item.id);
  item.version = String(item.version || '1.0.0');
  item.scriptUrl = base + file.split('/').map(encodeURIComponent).join('/');
  item.source = source;
  if (source === 'xfile') item.isAdult = true;
  if (ids.has(item.id)) throw new Error(`Duplicate plugin id: ${item.id}`);
  ids.add(item.id);
  entries.push(item);
  hashes.push({file, sha256: crypto.createHash('sha256').update(body).digest('hex'), bytes: body.length, publicCopyChanged: previous.get(file)?.publicCopyChanged || false});
}
// Validate everything before replacing any output.
const write = (name, data) => fs.writeFileSync(path.join(root, name), typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
write('plugins.json', {version: 1, plugins: entries});
for (const source of ['movie', 'xfile']) write(`plugins.${source}.json`, {version: 1, plugins: entries.filter(p => p.source === source)});
write('INVENTORY.json', {...inventory, pluginCount: entries.length, files: hashes});
write('SHA256SUMS.txt', hashes.map(f => `${f.sha256}  ${f.file}`).join('\n') + (hashes.length ? '\n' : ''));
const redactions = read('REDACTIONS.json');
redactions.plugins = redactions.plugins.filter(p => hashes.some(h => h.file === p.file));
write('REDACTIONS.json', redactions);
console.log(`Updated ${entries.length} plugins (${entries.filter(p => p.source === 'movie').length} movie, ${entries.filter(p => p.source === 'xfile').length} xfile).`);
