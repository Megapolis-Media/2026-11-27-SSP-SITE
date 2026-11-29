import {defaults} from '../shared/config.mjs';
import {InputError} from './input.mjs';
export const OWNER='megapolismedia@gmail.com';
export const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const changes=r=>Number(r.meta?.changes??r.changes??0);
export const clean=v=>typeof v==='string'?v.trim():'';
export const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(v);
export async function role(req,env){const email=(req.headers.get('oai-authenticated-user-email')||'').trim().toLowerCase();if(email===OWNER||env.LOCAL_PREVIEW===true)return {role:'owner',email:email||OWNER};const staff=email?await env.DB.prepare('SELECT role FROM staff WHERE email=?').bind(email).first():null;return {role:staff?.role||'visitor',email}}
export const can=(r,area)=>r==='owner'||r==='admin'||(area==='chat'&&r==='editor')||(area==='stats'&&r==='analyst');
export function requireRole(user,area){if(!can(user.role,area))throw new InputError('Войдите в аккаунт с доступом к этому разделу.',403)}
export async function config(env){const row=await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind('site').first();const raw=row?JSON.parse(row.value):{};if(!raw._revision&&!raw.streamUrl)raw.streamUrl=defaults.streamUrl;return {...defaults,...raw,_revision:raw._revision||0}}
export async function digest(value){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('')}
export async function identity(req){const user=req.headers.get('oai-authenticated-user-id');if(user)return {id:await digest('ssp-user:'+user)};const old=(req.headers.get('cookie')||'').match(/(?:^|;\s*)ssp_visitor=([a-f0-9-]{36})(?:;|$)/i)?.[1];const id=uuid(old)?old:crypto.randomUUID();return {id:await digest('ssp-browser:'+id),cookie:old?null:`ssp_visitor=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${new URL(req.url).protocol==='https:'?'; Secure':''}`}}
export async function audit(env,user,action,detail){await env.DB.prepare('INSERT INTO audit(id,actor,action,detail,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),user.email,action,JSON.stringify(detail),Date.now()).run()}
export async function touch(env,id){const now=Date.now();await env.DB.prepare('INSERT INTO visitors(id,first_seen,last_seen) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen').bind(id,now,now).run();await env.DB.prepare("INSERT INTO analytics_meta(key,value) VALUES('started',?) ON CONFLICT(key) DO NOTHING").bind(now).run()}
