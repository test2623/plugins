'use strict';
// Shared by the Windows tool and GitHub Actions. Plugin code is parsed, never run.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
let acorn;
try { acorn = require('acorn'); } catch { acorn = require('./acorn.cjs'); }
const FIELDS = ['id','name','version','type','description','author','baseUrl','iconUrl','playerType','isVip','isAdult'];
const OUTPUTS = ['plugins.json','plugins.movie.json','plugins.xfile.json','INVENTORY.json','REDACTIONS.json','SHA256SUMS.txt'];
const INFO = 'Bản công khai đã bỏ chuỗi xác thực nhúng sẵn. Một số chức năng có thể cần tự cấu hình thông tin được cấp phép.';
const safe = v => ['string','boolean','number'].includes(typeof v) && (typeof v !== 'number' || Number.isFinite(v));
const hash = body => crypto.createHash('sha256').update(body).digest('hex');
const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;
function read(root, name, fallback) {
  const p=path.join(root,name);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')) : fallback;
}
function metadata(code) {
  const tree=acorn.parse(code.replace(/^\uFEFF/,''),{ecmaVersion:'latest',allowReturnOutsideFunction:true});
  const globals=new Map(), functions=new Map();
  for(const n of tree.body){
    if(n.type==='VariableDeclaration')for(const d of n.declarations)if(d.id.type==='Identifier')globals.set(d.id.name,d.init);
    if(n.type==='FunctionDeclaration')functions.set(n.id.name,n);
  }
  function value(n, env, depth=0) {
    if(!n || depth>16)return undefined;
    if(n.type==='Literal')return n.value;
    if(n.type==='Identifier')return value(env.get(n.name),env,depth+1);
    if(n.type==='TemplateLiteral' && !n.expressions.length)return n.quasis[0].value.cooked;
    if(n.type==='BinaryExpression' && n.operator==='+'){
      const a=value(n.left,env,depth+1), b=value(n.right,env,depth+1);
      if(safe(a)&&safe(b))return a+b;
    }
    if(n.type==='ObjectExpression'){
      const r=Object.create(null);
      for(const p of n.properties)if(p.type==='Property' && !p.computed && p.kind==='init'){
        const k=p.key.name ?? p.key.value, v=value(p.value,env,depth+1);
        if(FIELDS.includes(k)&&safe(v))r[k]=v;
      }
      return r;
    }
    if(n.type==='CallExpression'){
      if(n.callee.type==='MemberExpression' && n.callee.object.name==='JSON' && n.callee.property.name==='stringify')return value(n.arguments[0],env,depth+1);
      if(n.callee.type==='Identifier' && functions.has(n.callee.name))return returned(functions.get(n.callee.name).body,new Map(env),depth+1);
    }
  }
  function returned(block,env,depth=0){
    if(!block || depth>16)return undefined;
    for(const n of block.body||[]){
      if(n.type==='VariableDeclaration')for(const d of n.declarations)if(d.id.type==='Identifier')env.set(d.id.name,d.init);
      if(n.type==='ReturnStatement'){
        let v=value(n.argument,env,depth+1);
        if(typeof v==='string')try{v=JSON.parse(v);}catch{v=undefined;}
        if(v && typeof v==='object')return v;
      }
      // Only the primary try block is inspected; error fallback metadata is ignored.
      if(n.type==='TryStatement'){
        const v=returned(n.block,new Map(env),depth+1);if(v)return v;
      }
    }
  }
  return returned(functions.get('getManifest')?.body,new Map(globals)) || {};
}
function sourceFiles(root){
  const out=[];
  for(const source of ['movie','xfile']){
    const dir=path.join(root,'plugins',source);
    if(!fs.existsSync(dir))continue;
    for(const e of fs.readdirSync(dir,{withFileTypes:true})){
      if(e.isFile() && e.name.endsWith('.js')){
        if(!/^[A-Za-z0-9_.-]+\.js$/.test(e.name))throw Error('Invalid JS filename');
        out.push({source,file:`plugins/${source}/${e.name}`});
      }
    }
  }
  return out.sort((a,b)=>compare(a.file,b.file));
}
function generate(root, options={}){
  root=path.resolve(root);
  const seed=options.seedDir ? path.resolve(options.seedDir) : root;
  const old=read(seed,'plugins.json',{version:1,plugins:[]});
  const inventory=read(seed,'INVENTORY.json',{}), redactions=read(seed,'REDACTIONS.json',{});
  const previous=new Map((inventory.files||[]).map(r=>[r.file,r]));
  const byPath=new Map((old.plugins||[]).map(p=>{
    const m=String(p.scriptUrl||'').match(/\/(plugins\/(?:movie|xfile)\/[A-Za-z0-9_.-]+\.js)$/);
    return [m?.[1],p];
  }));
  const overrides=options.redactions ? new Map(options.redactions.map(r=>[r.file,!!r.changed])) : null;
  const repository=options.repository||'test2623/plugins', branch=options.branch||'main';
  if(!/^[\w.-]+\/[\w.-]+$/.test(repository))throw Error('Invalid repository');
  const base=`https://raw.githubusercontent.com/${repository}/refs/heads/${branch}/`;
  const entries=[],hashes=[],ids=new Set();let changedPlugins=0;
  for(const {source,file} of sourceFiles(root)){
    const body=options.gitBlobs ? execFileSync('git',['show','HEAD:'+file],{cwd:root,maxBuffer:17*1024*1024}) : fs.readFileSync(path.join(root,file));
    const sha256=hash(body), prev=previous.get(file), existing=byPath.get(file);
    const redacted=overrides?.has(file) ? overrides.get(file) : !!prev?.publicCopyChanged;
    const same=existing && prev?.sha256===sha256;
    let item;
    if(same){item={...existing};} // Preserve every existing field on an unchanged plugin.
    else{
      changedPlugins++;
      const fallback=options.fallbacks?.[file]||{}, m=metadata(body.toString('utf8'));
      item={...existing};
      // Source-catalog metadata is used only for a new entry when static JS fields are absent.
      for(const k of FIELDS)if(!existing && safe(fallback[k]))item[k]=fallback[k];
      for(const k of FIELDS)if(safe(m[k]))item[k]=m[k];
      // IDs are keyed by file/source-catalog ID; changing a manifest ID must not duplicate entries.
      item.id=String(existing?.id||fallback.id||path.basename(file,'.js'));
      item.name=String(item.name||item.id);item.version=String(item.version||'1.0.0');
    }
    item.source=source;item.scriptUrl=base+file;
    if(source==='xfile')item.isAdult=true;
    if(redacted){item.requiresConfiguration=true;item.info=INFO;}
    else if(item.requiresConfiguration && item.info===INFO){delete item.requiresConfiguration;delete item.info;}
    if(ids.has(item.id))throw Error('Duplicate plugin ID: '+item.id);
    ids.add(item.id);entries.push(item);
    hashes.push(prev && prev.sha256===sha256 && prev.bytes===body.length && !!prev.publicCopyChanged===redacted
      ? {...prev} : {file,sha256,bytes:body.length,publicCopyChanged:redacted});
  }
  const variant=options.variant||inventory.variant||'public';
  const inv={...inventory,variant,pluginCount:entries.length,files:hashes};
  // Legacy snapshotDate is preserved; no current timestamp is added to managed outputs.
  const red={...redactions};
  if(!red.note || inventory.variant && inventory.variant!==variant)
    red.note=variant==='private'?'Original decoded JavaScript. Embedded values are preserved.':'Credential values are not included. Changed public copies may require configuration.';
  red.plugins=hashes.filter(r=>r.publicCopyChanged).map(r=>({file:r.file,id:entries.find(e=>e.scriptUrl===base+r.file).id}));
  const data={
    'plugins.json':{...old,version:old.version||1,plugins:entries},
    'plugins.movie.json':{version:1,plugins:entries.filter(p=>p.source==='movie')},
    'plugins.xfile.json':{version:1,plugins:entries.filter(p=>p.source==='xfile')},
    'INVENTORY.json':inv,'REDACTIONS.json':red,
    'SHA256SUMS.txt':hashes.map(r=>`${r.sha256}  ${r.file}`).join('\n')+(hashes.length?'\n':'')
  };
  const changedFiles=[];
  // All input validation/parsing finishes before replacing any output.
  for(const name of OUTPUTS){
    const content=typeof data[name]==='string'?data[name]:JSON.stringify(data[name],null,2)+'\n';
    const target=path.join(root,name);
    if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==content){
      const temp=target+'.tmp';fs.writeFileSync(temp,content);fs.renameSync(temp,target);changedFiles.push(name);
    }
  }
  return {count:entries.length,redacted:hashes.filter(r=>r.publicCopyChanged).length,changedPlugins,changedFiles};
}
module.exports={generate,metadata,OUTPUTS};
