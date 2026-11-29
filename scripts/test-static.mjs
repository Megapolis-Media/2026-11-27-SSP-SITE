import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {serveStatic} from '../worker/static.mjs';
const html=Buffer.from('<!doctype html><html lang="ru">Чит-код</html>'),movie=Buffer.from(Array.from({length:256},(_,i)=>i));
const assets={'/index.html':{type:'text/html',data:gzipSync(html).toString('base64')},'/movie.mp4':{type:'video/mp4',raw:true,data:movie.toString('base64')}};
const get=(path='/',headers={},method='GET')=>serveStatic(new Request('https://example.com'+path,{method,headers}),assets);
let checks=0;const equal=(a,b)=>{assert.equal(a,b);checks++},bytes=async(r,b)=>{assert.deepEqual(Buffer.from(await r.arrayBuffer()),b);checks++};
for(const encoding of ['identity','','gzip;q=0','gzip;q=0, *;q=1']){const r=await get('/',{'Accept-Encoding':encoding});equal(r.status,200);equal(r.headers.get('Content-Encoding'),null);await bytes(r,html)}
for(const encoding of ['gzip','br, gzip;q=0.5','*']){const r=await get('/',{'Accept-Encoding':encoding});equal(r.headers.get('Content-Encoding'),'gzip');assert.deepEqual(gunzipSync(Buffer.from(await r.arrayBuffer())),html);checks++}
equal((await get('/%')).status,400);equal((await get('/missing')).status,404);equal((await get('/',{},'POST')).status,405);
await bytes(await get('/',{},'HEAD'),Buffer.alloc(0));
for(const [range,start,end] of [['bytes=0-1',0,1],['bytes=120-',120,255],['bytes=-4',252,255],['bytes=254-999',254,255]]){const r=await get('/movie.mp4',{Range:range});equal(r.status,206);equal(r.headers.get('Content-Range'),`bytes ${start}-${end}/256`);equal(r.headers.get('Content-Length'),String(end-start+1));await bytes(r,movie.subarray(start,end+1))}
for(const range of ['bytes=256-','bytes=12-2','bytes=-0','bytes=-','bytes=1-2,4-6','bad']){const r=await get('/movie.mp4',{Range:range});equal(r.status,416);equal(r.headers.get('Content-Range'),'bytes */256')}
const head=await get('/movie.mp4',{Range:'bytes=0-1'},'HEAD');equal(head.status,200);equal(head.headers.get('Content-Length'),'256');await bytes(head,Buffer.alloc(0));
await bytes(await get('/movie.mp4',{'Accept-Encoding':'gzip'}),movie);
console.log(`PASS: ${checks} delivery assertions — gzip negotiation, exact decoded bytes, audio/video ranges, HEAD, malformed URL and method handling`);
