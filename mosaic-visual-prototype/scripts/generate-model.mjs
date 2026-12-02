import { writeFileSync } from 'node:fs';
import { createBustGeometry } from '../src/animation/BustGeometry.ts';
const g=createBustGeometry();
const p=g.getAttribute('position').array,n=g.getAttribute('normal').array,i=g.index.array;
const buffers=[p,n,i].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const views=[];let off=0;
for(const b of buffers){views.push({buffer:0,byteOffset:off,byteLength:b.length});off+=b.length;}
const box=g.boundingBox;
const doc={asset:{version:'2.0',generator:'MOSAIC original anatomical loft; no external mesh'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'MOSAIC faceless bust'}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1},indices:2}]}],buffers:[{byteLength:off}],bufferViews:views,accessors:[{bufferView:0,componentType:5126,count:p.length/3,type:'VEC3',min:box.min.toArray(),max:box.max.toArray()},{bufferView:1,componentType:5126,count:n.length/3,type:'VEC3'},{bufferView:2,componentType:i.BYTES_PER_ELEMENT===2?5123:5125,count:i.length,type:'SCALAR'}]};
const raw=Buffer.from(JSON.stringify(doc));const json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(json);
const bin=Buffer.concat(buffers);const h=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(12+8+json.length+8+bin.length,8);
jh.writeUInt32LE(json.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);
writeFileSync('public/models/mosaic-bust.glb',Buffer.concat([h,jh,json,bh,bin]));
console.log({vertices:p.length/3,triangles:i.length/3,bytes:12+16+json.length+bin.length});
