import fs from 'node:fs';
import assert from 'node:assert/strict';
import { requiredClips } from '../../app/softik/motion.mjs';

const buf=fs.readFileSync(process.argv[2]);
assert.equal(buf.toString('ascii',0,4),'glTF','Expected binary GLB');
assert.equal(buf.readUInt32LE(4),2,'glTF version');
assert.equal(buf.readUInt32LE(8),buf.length,'GLB length');
assert.equal(buf.readUInt32LE(16),0x4e4f534a,'JSON chunk');
const gltf=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
const names=(gltf.animations??[]).map(a=>a.name);
for (const name of requiredClips) {
  const matches=gltf.animations?.filter(a=>a.name===name)??[];
  assert.equal(matches.length,1,'Expected one clip '+name);
  assert.ok(matches[0].channels?.length,'Empty clip '+name);
}
assert.ok(gltf.nodes?.some(n=>n.mesh!==undefined),'No visible geometry');
assert.equal(gltf.nodes.filter(n=>n.name==='HeadAim').length,1,'Expected one additive HeadAim pivot');
assert.ok(gltf.nodes.some(n=>n.name==='Softik'),'Expected Softik root');
for (const item of [...gltf.buffers,...(gltf.images??[])]) assert.ok(!item.uri||item.uri.startsWith('data:'),'Use a self-contained GLB');
const supported=new Set(['KHR_materials_clearcoat','KHR_materials_emissive_strength','KHR_mesh_quantization','KHR_materials_unlit','KHR_texture_transform','KHR_materials_ior','KHR_materials_specular']);
for(const e of gltf.extensionsRequired??[]) assert.ok(supported.has(e),'Unsupported required extension '+e);
console.log('PASS',buf.length,'bytes;',names.join(', '));
