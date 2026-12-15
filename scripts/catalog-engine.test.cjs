'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {generate,metadata,OUTPUTS}=require('./catalog-engine.cjs');
function fixture(fn){const root=fs.mkdtempSync(path.join(os.tmpdir(),'plugin-catalog-'));try{fn(root);}finally{fs.rmSync(root,{recursive:true,force:true});}}
function write(root,file,body){const p=path.join(root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,body);}
const js=(name,version='1')=>`function getManifest(){return JSON.stringify({id:'${name}',name:'${name}',version:'${version}',type:'VIDEO',playerType:'exoplayer'})}`;
const raw=root=>Object.fromEntries(OUTPUTS.map(n=>[n,fs.readFileSync(path.join(root,n),'utf8')]));
const json=(root,n)=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8'));
function base(root){write(root,'plugins/movie/a.js',js('a'));write(root,'plugins/movie/b.js',js('b'));write(root,'plugins/xfile/x.js',js('x'));generate(root);}
test('unchanged repeat is byte-for-byte no-op, no current date added',()=>fixture(root=>{
 base(root);const before=raw(root);const r=generate(root);assert.deepEqual(r.changedFiles,[]);assert.deepEqual(raw(root),before);assert.equal('snapshotDate' in json(root,'INVENTORY.json'),false);
}));
test('one movie version update changes only its row and related files',()=>fixture(root=>{
 base(root);const before=raw(root), old=json(root,'plugins.json').plugins;
 write(root,'plugins/movie/a.js',js('a','2'));const r=generate(root),now=json(root,'plugins.json').plugins;
 assert.deepEqual(r.changedFiles,['plugins.json','plugins.movie.json','INVENTORY.json','SHA256SUMS.txt']);
 assert.equal(r.changedPlugins,1);assert.equal(raw(root)['plugins.xfile.json'],before['plugins.xfile.json']);
 assert.deepEqual(now.filter(p=>p.id!=='a'),old.filter(p=>p.id!=='a'));assert.equal(now.find(p=>p.id==='a').version,'2');
 assert.deepEqual(generate(root).changedFiles,[]);
}));
test('content-only edit leaves all plugin JSON bytes unchanged',()=>fixture(root=>{
 base(root);const before=raw(root);write(root,'plugins/movie/a.js',js('a')+'\nconst changed=1;');
 assert.deepEqual(generate(root).changedFiles,['INVENTORY.json','SHA256SUMS.txt']);
 for(const n of ['plugins.json','plugins.movie.json','plugins.xfile.json'])assert.equal(raw(root)[n],before[n]);
}));
test('tool with remote seeds then action produces no follow-up changes',()=>fixture(root=>{
 base(root);const selected=path.join(root,'tool');
 for(const file of ['plugins/movie/a.js','plugins/movie/b.js','plugins/xfile/x.js'])write(selected,file,fs.readFileSync(path.join(root,file)));
 write(selected,'plugins/movie/a.js',js('a','2'));
 generate(selected,{seedDir:root,fallbacks:{'plugins/xfile/x.js':{name:'DIFFERENT CATALOG LABEL',version:'99'}}});
 const before=raw(selected);assert.deepEqual(generate(selected).changedFiles,[]);assert.deepEqual(raw(selected),before);
 assert.equal(json(selected,'plugins.xfile.json').plugins[0].name,'x');
}));
test('preserve custom metadata of unchanged remote entry',()=>fixture(root=>{
 base(root);const catalog=json(root,'plugins.json');catalog.plugins.find(p=>p.id==='b').customField='manual metadata';
 write(root,'plugins.json',JSON.stringify(catalog,null,2)+'\n');generate(root);
 write(root,'plugins/movie/a.js',js('a','3'));generate(root);
 assert.equal(json(root,'plugins.json').plugins.find(p=>p.id==='b').customField,'manual metadata');
}));
test('add/remove only touched group; sorted stable output',()=>fixture(root=>{
 base(root);const untouched=raw(root)['plugins.xfile.json'];fs.unlinkSync(path.join(root,'plugins/movie/b.js'));
 write(root,'plugins/movie/c.js',js('c'));generate(root);
 assert.deepEqual(json(root,'plugins.movie.json').plugins.map(p=>p.id),['a','c']);assert.equal(raw(root)['plugins.xfile.json'],untouched);
 assert.deepEqual(generate(root).changedFiles,[]);
}));
test('invalid changed JS fails before writing any catalog',()=>fixture(root=>{
 base(root);const before=raw(root);write(root,'plugins/movie/a.js','function {');assert.throws(()=>generate(root));assert.deepEqual(raw(root),before);
}));
test('never execute plugin code or manifest functions',()=>fixture(root=>{
 write(root,'plugins/movie/a.js',`throw Error('DO NOT EXECUTE'); function getManifest(){return {name:'Safe',version:'1'}}`);
 generate(root);assert.equal(json(root,'plugins.json').plugins[0].name,'Safe');
}));
test('static local variables and helper-return manifests, ignore catch fallback',()=>{
 assert.equal(metadata(`function helper(){return {name:'Primary',version:'2'}}function getManifest(){try{return JSON.stringify(helper())}catch(e){return {name:'Fallback'}}}`).name,'Primary');
 assert.equal(metadata(`const V='2';function getManifest(){const m={version:V};return JSON.stringify(m)}`).version,'2');
});
test('redaction flags are stable between tool and action',()=>fixture(root=>{
 write(root,'plugins/movie/a.js',js('a'));generate(root,{variant:'public',redactions:[{file:'plugins/movie/a.js',changed:true}]});
 assert.equal(json(root,'plugins.json').plugins[0].requiresConfiguration,true);assert.deepEqual(generate(root).changedFiles,[]);
}));
test('legacy snapshot date stays stable across repeated runs',()=>fixture(root=>{
 base(root);const inv=json(root,'INVENTORY.json');inv.snapshotDate='2026-01-01';write(root,'INVENTORY.json',JSON.stringify(inv,null,2)+'\n');
 assert.deepEqual(generate(root).changedFiles,[]);assert.equal(json(root,'INVENTORY.json').snapshotDate,'2026-01-01');
}));
