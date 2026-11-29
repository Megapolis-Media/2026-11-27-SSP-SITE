export class InputError extends Error{constructor(message,status=400){super(message);this.status=status}}
async function boundedBody(request,limit){
 if(Number(request.headers.get('content-length')||0)>limit)throw new InputError('Слишком большой запрос.',413);
 const reader=request.body?.getReader();if(!reader)return new Uint8Array();const chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new InputError('Слишком большой запрос.',413)}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(total);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.length}return bytes;
}
export async function inputJSON(request){const bytes=await boundedBody(request,65536);let value;try{value=JSON.parse(new TextDecoder().decode(bytes))}catch{throw new InputError('Некорректный JSON.')}if(!value||typeof value!=='object'||Array.isArray(value))throw new InputError('Настройки должны быть объектом.');return value}
export async function inputForm(request){const bytes=await boundedBody(request,5*1024*1024+10000);try{return await new Response(bytes,{headers:{'Content-Type':request.headers.get('content-type')||''}}).formData()}catch{throw new InputError('Некорректная форма отправки.')}}
export function imageHeader(bytes,type){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),text=(a,b)=>new TextDecoder().decode(bytes.subarray(a,b));
 if(type==='image/png'){
  if(bytes.length<57||!bytes.subarray(0,8).every((b,i)=>b===[137,80,78,71,13,10,26,10][i])||text(12,16)!=='IHDR'||view.getUint32(8)!==13||!view.getUint32(16)||!view.getUint32(20))return false;
  let at=8,data=false;while(at+12<=bytes.length){const n=view.getUint32(at),end=at+12+n;if(end>bytes.length)return false;const kind=text(at+4,at+8);let crc=0xffffffff;for(let i=at+4;i<at+8+n;i++){crc^=bytes[i];for(let j=0;j<8;j++)crc=(crc>>>1)^(crc&1?0xedb88320:0)}if(((crc^0xffffffff)>>>0)!==view.getUint32(at+8+n))return false;if(kind==='IDAT'&&n)data=true;if(kind==='IEND')return data&&n===0&&end===bytes.length;at=end}return false;
 }
 if(type==='image/jpeg'){
  if(bytes.length<32||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)return false;
  let at=2,frame=false;while(at+4<bytes.length){if(bytes[at++]!==255)return false;while(bytes[at]===255)at++;const marker=bytes[at++];if(marker===218)return frame;const n=view.getUint16(at);if(n<2||at+n>bytes.length)return false;if([192,193,194].includes(marker)){if(n<8||!view.getUint16(at+3)||!view.getUint16(at+5))return false;frame=true}at+=n}return false;
 }
 if(type==='image/webp'){
  if(bytes.length<26||text(0,4)!=='RIFF'||text(8,12)!=='WEBP'||view.getUint32(4,true)+8!==bytes.length)return false;let at=12,image=false;while(at+8<=bytes.length){const tag=text(at,at+4),n=view.getUint32(at+4,true);if(n<1||at+8+n>bytes.length)return false;if(['VP8 ','VP8L','ANMF'].includes(tag)&&n>=5)image=true;at+=8+n+(n%2)}return image&&at===bytes.length;
 }return false;
}
