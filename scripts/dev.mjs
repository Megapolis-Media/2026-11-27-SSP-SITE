import {createServer} from 'node:http';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import path from 'node:path';import {api} from '../worker/api.mjs';
import { configureSupport, handleSupportRequest, registerSupport } from '../server/support/support.mjs';
const dataDir = process.env.SSP_DATA_DIR || '.local';
fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(path.join(dataDir, 'ssp.sqlite'));db.exec('CREATE TABLE IF NOT EXISTS local_migrations(name text PRIMARY KEY)');
for(const entry of JSON.parse(fs.readFileSync('drizzle/meta/_journal.json','utf8')).entries){if(db.prepare('SELECT name FROM local_migrations WHERE name=?').get(entry.tag))continue;if(entry.idx===0&&db.prepare("SELECT name FROM sqlite_master WHERE name='settings'").get()){db.prepare('INSERT INTO local_migrations VALUES(?)').run(entry.tag);continue}db.exec('BEGIN');try{db.exec(fs.readFileSync('drizzle/'+entry.tag+'.sql','utf8'));db.prepare('INSERT INTO local_migrations VALUES(?)').run(entry.tag);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}

const DB={prepare(sql){return {args:[],bind(...a){this.args=a;return this},async first(){return db.prepare(sql).get(...this.args)||null},async all(){return {results:db.prepare(sql).all(...this.args)}},async run(){return db.prepare(sql).run(...this.args)}}}};
const files=new Map();const BUCKET={async put(key,bytes,opts){files.set(key,{body:bytes,httpMetadata:opts.httpMetadata})},async get(key){return files.get(key)},async delete(key){files.delete(key)}};
const types={'.woff2':'font/woff2','.ico':'image/x-icon','.webp':'image/webp','.mp4':'video/mp4','.mjs':'application/javascript; charset=utf-8','.mp3':'audio/mpeg','.wav':'audio/wav','.glb':'model/gltf-binary','.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.json':'application/json','.txt':'text/plain'};
const args=process.argv.slice(2);
const arg = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const port = Number(arg('--port') || process.env.PORT || 3000);
const host = arg('--host') || '127.0.0.1';
const origin = new URL(process.env.SSP_PUBLIC_ORIGIN || 'http://' + host + ':' + port).origin;
const support = await configureSupport({ origin, key: process.env.SUPPORT_API_KEY });
const server = createServer(async(req,res)=>{try{const url=new URL(req.url,'http://'+req.headers.host);if (handleSupportRequest({ support, pathname: url.pathname, request: req, response: res })) return;if(url.pathname.startsWith('/api/')){const chunks=[];for await(const c of req)chunks.push(c);const request=new Request(url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});const response=await api(request,{DB,BUCKET,LOCAL_PREVIEW:true});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return}let file=path.resolve('out','.'+decodeURIComponent(url.pathname));if(!file.startsWith(path.resolve('out')+path.sep)&&file!==path.resolve('out'))throw Error('Path');if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file)){res.writeHead(404);res.end('Not found');return}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)}catch(e){res.writeHead(500);res.end(e.message)}});
server.listen(port, host, () => {
  console.log('Local: http://' + host + ':' + port);
  if (support) void registerSupport(support);
});
server.on('close', () => { if (support) void support.close(); });
