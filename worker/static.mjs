const decodedAssets=new Map();
async function assetBytes(asset,path){
 if(decodedAssets.has(path))return decodedAssets.get(path);
 const raw=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));
 const bytes=asset.raw?raw:new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 if(asset.raw)decodedAssets.set(path,bytes);
 return bytes;
}
function acceptsGzip(value){const weights=new Map(value.toLowerCase().split(',').map(part=>{const [name,...params]=part.trim().split(';');const q=params.find(p=>/^\s*q=/.test(p));return [name,q?Number(q.trim().slice(2)):1]}));return (weights.get('gzip')??weights.get('*')??0)>0}
export async function serveStatic(request,assets){
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 let path;try{path=decodeURIComponent(new URL(request.url).pathname)}catch{return new Response('Malformed URL',{status:400})}
 if(path.endsWith('/'))path+='index.html';
 let asset=assets[path];if(!asset){path+='/index.html';asset=assets[path]}
 if(!asset)return new Response('Not found',{status:404});
 const headers={'Content-Type':asset.type,'Cache-Control':path.startsWith('/_next/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
 const head=request.method==='HEAD';
 if(asset.raw){
  const bytes=await assetBytes(asset,path),length=bytes.length;headers['Accept-Ranges']='bytes';headers['Content-Length']=String(length);
  const range=request.headers.get('Range');
  if(range&&!head){const m=/^bytes=(\d*)-(\d*)$/.exec(range);let start=0,end=length-1;
   if(m&&(m[1]||m[2])){if(!m[1]){const suffix=Number(m[2]);start=Math.max(0,length-suffix);if(!suffix)start=length}else {start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}}
   if(!m||!(m[1]||m[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=length||start>end)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${length}`,'Accept-Ranges':'bytes'}});
   headers['Content-Range']=`bytes ${start}-${end}/${length}`;headers['Content-Length']=String(end-start+1);
   return new Response(bytes.subarray(start,end+1),{status:206,headers});
  }
  return new Response(head?null:bytes,{headers});
 }
 headers.Vary='Accept-Encoding';
 if(acceptsGzip(request.headers.get('Accept-Encoding')||'')){headers['Content-Encoding']='gzip';return new Response(head?null:Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),{encodeBody:'manual',headers})}
 return new Response(head?null:await assetBytes(asset,path),{headers});
}
