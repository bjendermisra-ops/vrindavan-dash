// Export the exact game mesh hierarchy as GLB with rigid-joint animation.
import fs from 'node:fs';
import {actor} from '../dist/rig.mjs';
import {animateHero} from '../dist/character.mjs?v=30';
const hero=actor('krishna');
const gltf={
 asset:{version:'2.0',generator:'Vrindavan Dash • joint exporter'},
 scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],animations:[],
 accessors:[],bufferViews:[],buffers:[],
 materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.66}}]
};
const bytes=[],items=[],seen=new Map();
let offset=0;
function add(data,type,bounds=false){
 const size={VEC3:3,VEC4:4,SCALAR:1}[type],bufferView=gltf.bufferViews.length;
 const raw=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
 gltf.bufferViews.push({buffer:0,byteOffset:offset,byteLength:raw.length});
 const pad=(4-raw.length%4)%4;
 bytes.push(raw,Buffer.alloc(pad));offset+=raw.length+pad;
 const acc={bufferView,componentType:data instanceof Float32Array?5126:data instanceof Uint8Array?5121:5123,type,count:data.length/size};
 if(acc.componentType===5121)acc.normalized=true;
 if(bounds){
  acc.min=Array(size).fill(Infinity);acc.max=Array(size).fill(-Infinity);
  data.forEach((v,i)=>{const j=i%size;acc.min[j]=Math.min(acc.min[j],v);acc.max[j]=Math.max(acc.max[j],v)});
 }
 return gltf.accessors.push(acc)-1;
}
function mesh(m){
 const key=m.geometry.uuid+m.material.uuid;
 if(seen.has(key))return seen.get(key);
 const {position,normal,color}=m.geometry.attributes;
 const paint=m.material.color.toArray(),rgb=new Uint8Array(position.count*4);
 for(let i=0;i<position.count;i++){
  for(let j=0;j<3;j++)rgb[i*4+j]=Math.round(255*(color?color.array[3*i+j]:paint[j]));
  rgb[i*4+3]=255;
 }
 const p={material:0,attributes:{POSITION:add(position.array,'VEC3',true),NORMAL:add(normal.array,'VEC3'),COLOR_0:add(rgb,'VEC4')}};
 if(m.geometry.index)p.indices=add(new Uint16Array(m.geometry.index.array),'SCALAR');
 const index=gltf.meshes.push({primitives:[p]})-1;
 seen.set(key,index);return index;
}
function visit(o){
 const index=items.push(o)-1;
 const node={name:o.name||'Part_'+index,translation:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray()};
 gltf.nodes.push(node);
 if(o.isMesh)node.mesh=mesh(o);
 const children=o.children.filter(c=>c.visible);
 if(children.length)node.children=children.map(visit);
 return index;
}
visit(hero);
for(const [name,duration] of [['Idle',3.6],['Sprint',Math.PI*2/13.2],['Leap',.84],['Slide',1.05]]){
 const frames=36,anim={name,samplers:[],channels:[]};
 const times=Float32Array.from({length:frames+1},(_,i)=>duration*i/frames);
 const input=add(times,'SCALAR',true),tracks=items.map(()=>({rotation:[],translation:[],scale:[]}));
 Object.assign(hero.userData,{phase:0,slideBlend:0,land:1,air:0});
 for(let f=0;f<=frames;f++){
  const u=f/frames;
  hero.userData.phase=u*2*Math.PI;
  hero.userData.slideBlend=name==='Slide'?Math.min(1,u*6,(1-u)*6):0;
  animateHero(hero,times[f],{dt:0,running:name!=='Idle',jump:name==='Leap'?8.64*u*(1-u):0,slide:name==='Slide'?1:0});
  items.forEach((o,i)=>{
   const track=tracks[i];
   track.rotation.push(...o.quaternion.toArray());track.translation.push(...o.position.toArray());track.scale.push(...o.scale.toArray());
  });
 }
 tracks.forEach((track,node)=>{
  for(const [path,values] of Object.entries(track)){
   const n=path==='rotation'?4:3;
   if(!values.some((v,i)=>Math.abs(v-gltf.nodes[node][path][i%n])>1e-6))continue;
   if(name==='Sprint'||name==='Idle')for(let i=0;i<n;i++)values[values.length-n+i]=values[i];
   const output=add(Float32Array.from(values),'VEC'+n);
   anim.channels.push({sampler:anim.samplers.length,target:{node,path}});
   anim.samplers.push({input,output,interpolation:'LINEAR'});
  }
 });
 gltf.animations.push(anim);
}
gltf.buffers.push({byteLength:offset});
const json=Buffer.from(JSON.stringify(gltf)),body=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const u32=n=>{const buf=Buffer.alloc(4);buf.writeUInt32LE(n);return buf};
const glb=Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+body.length+offset),u32(body.length),Buffer.from('JSON'),body,u32(offset),Buffer.from('BIN\0'),...bytes]);
fs.writeFileSync(new URL('../models/Vrindavan-Krishna.glb',import.meta.url),glb);
console.log(glb.length,gltf.nodes.length,gltf.animations.map(a=>a.name));
