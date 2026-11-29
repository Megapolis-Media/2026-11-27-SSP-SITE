import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {api} from '../worker/api.mjs';
const db=new DatabaseSync(':memory:');for(const e of JSON.parse(fs.readFileSync('drizzle/meta/_journal.json')).entries)db.exec(fs.readFileSync('drizzle/'+e.tag+'.sql','utf8'));
const DB={prepare(sql){return {args:[],bind(...a){this.args=a;return this},async first(){return db.prepare(sql).get(...this.args)||null},async all(){return {results:db.prepare(sql).all(...this.args)}},async run(){return db.prepare(sql).run(...this.args)}}}};
const bucket=new Map();const env={DB,BUCKET:{async put(k,b,o){bucket.set(k,{body:b,httpMetadata:o.httpMetadata})},async get(k){return bucket.get(k)},async delete(k){bucket.delete(k)}}};
const req=(path,method='GET',body,headers={})=>new Request('https://example.com'+path,{method,headers,...(body!==undefined?{body}: {})});
const auth={'oai-authenticated-user-email':'megapolismedia@gmail.com','oai-authenticated-user-id':'owner','Content-Type':'application/json'};
let checks=0;const equal=(a,b,label)=>{assert.equal(a,b,label);checks++};
equal((await api(req('/api/admin'),env)).status,403);
equal((await api(req('/api/config','PUT','{}'),env)).status,403);
equal((await api(req('/api/config','PUT','{}',{...auth,origin:'https://evil.example'}),env)).status,403);
for(const streamUrl of ['javascript:alert(1)','http://example.com/live','invalid'])equal((await api(req('/api/config','PUT',JSON.stringify({streamUrl}),auth),env)).status,400);
equal((await api(req('/api/config','PUT',JSON.stringify({title:'Проверка',streamUrl:'https://example.com/live.mp3'}),auth),env)).status,200);
for(const body of ['[]','42','null','{','"text"','{"title":42}']){
 equal((await api(req('/api/config','PUT',body,auth),env)).status,400,'invalid settings must be a client error');
 equal((await (await api(req('/api/config'),env)).json()).title,'Проверка','invalid settings must preserve previous config');
}
equal((await api(req('/api/config','PUT',JSON.stringify({title:'a'.repeat(66000)}),auth),env)).status,413);
const form=(name='Тест',message='Проверка фото',photo,type='image/png')=>{const d=new FormData();d.set('name',name);d.set('message',message);if(photo)d.set('photo',new Blob([photo],{type}),'test.'+type.split('/')[1]);return d};
let author=0;const send=d=>api(req('/api/messages','POST',d,{'oai-authenticated-user-id':'test-'+author++}),env);
for(const format of ['png','jpeg','webp']){
 const bytes=fs.readFileSync('scripts/fixtures/photo.'+format);
 const post=await send(form('Фото '+format,'Тест',bytes,'image/'+format));equal(post.status,201,'valid '+format);
 const item=await post.json();equal(bucket.size,1);const photo=await api(req(item.photo),env);equal(photo.status,200);assert.deepEqual(new Uint8Array(await photo.arrayBuffer()),new Uint8Array(bytes));checks++;
 equal((await api(req('/api/messages/'+item.id,'DELETE'),env)).status,403);
 equal((await api(req('/api/messages/'+item.id,'DELETE',undefined,auth),env)).status,200);equal(bucket.size,0);equal((await api(req(item.photo),env)).status,404);
}
for(const format of ['png','jpeg','webp']){
 const bytes=fs.readFileSync('scripts/fixtures/photo.'+format);
 for(const bad of [bytes.subarray(0,8),bytes.subarray(0,bytes.length-4),Buffer.from('<svg/>')])equal((await send(form('x','x',bad,'image/'+format))).status,400,'truncated/spoofed '+format);
}
const corrupt=fs.readFileSync('scripts/fixtures/photo.png');corrupt[20]^=1;
equal((await send(form('x','x',corrupt))).status,400,'PNG CRC');
for(const [name,message] of [['','x'],['a'.repeat(61),'x'],['x',''],['x','a'.repeat(1501)]])equal((await send(form(name,message))).status,400);
equal((await api(req('/api/messages','POST','not multipart',{'Content-Type':'multipart/form-data; boundary=broken'}),env)).status,400);
equal((await api(req('/api/messages','POST','x'.repeat(5*1024*1024+10001),{'Content-Type':'multipart/form-data; boundary=x'}),env)).status,413,'limit without content-length');
equal((await api(req('/api/messages','POST',form(),{origin:'https://evil.example'}),env)).status,403);
const race=await Promise.all(Array.from({length:4},()=>api(req('/api/messages','POST',form(),{'oai-authenticated-user-id':'racing-user'}),env)));
equal(race.filter(r=>r.status===201).length,1,'only one concurrent post accepted');equal(race.filter(r=>r.status===429).length,3,'other racing posts rate limited');
const successful=await race.find(r=>r.status===201).json();
equal((await (await api(req('/api/messages'),env)).json()).length,1);
equal((await api(req('/api/messages/'+successful.id,'DELETE',undefined,auth),env)).status,200);
const errors=[],oldError=console.error;console.error=(...args)=>errors.push(args);
try{const failing={...env,DB:{prepare(sql){if(sql.startsWith('INSERT INTO messages'))return {bind(){return this},async run(){throw Error('injected write failure')}};return DB.prepare(sql)}}};
 equal((await api(req('/api/messages','POST',form('Тест','Тест',fs.readFileSync('scripts/fixtures/photo.png'))),failing)).status,503);equal(bucket.size,0,'orphan photo removed after DB failure');
}finally{console.error=oldError}
db.close();console.log(`PASS: ${checks} API assertions — authorization, config preservation, JSON/multipart bounds, real PNG/JPEG/WebP, malformed uploads, concurrent rate limiting, photo rollback and deletion`);
