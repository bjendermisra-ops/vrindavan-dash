import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Run} from '../dist/engine.mjs';
import {opening,startTrail,evade} from '../dist/trail.mjs';
import {flight} from '../dist/flight.mjs';
import {World} from '../dist/world.mjs';
import {loadArt} from '../dist/art.mjs?v=16';
import * as T from '../dist/vendor/three.module.js';
const points=opening(JSON.parse(readFileSync(new URL('../dist/gali.tmj',import.meta.url))));
test('Jolt trajectory is consumed to landing, including repeated jumps',()=>{
 const r=new Run();
 for(let k=0;k<2;k++){
  r.action('jump');
  for(const y of flight.slice(1)){r.advance(1/120);assert.equal(r.jump,y)}
  assert.equal(r.jump,0);
 }
});
test('Tiled opening has a continuous, damage-free scoring path',()=>{
 const r=new Run();startTrail(r,points);
 const path=points.filter(p=>p.type==='coin').sort((a,b)=>b.z-a.z);
 for(let frame=0;frame<1200&&r.distance<150;frame++){
  const next=path.find(p=>-p.z+2>r.distance);
  if(next&&r.lane!==next.lane)r.action(next.lane<r.lane?'left':'right');
  r.advance(1/60);
 }
 assert.equal(r.hearts,3);assert.equal(r.feathers,18);
 assert.ok(r.events.includes('rush'));assert.ok(r.magnet>0);
});
test('rival avoids blocked lanes and bonus expires',()=>{
 const r=new Run();r.add('arch',-1,-24);r.add('cart',1,-22);
 assert.equal(evade(r,-19),0);
 r.objects=[];r.combo=9;r.add('coin',0,1.1);r.advance(.02);
 assert.ok(r.rush>5);
 for(let i=0;i<70;i++)r.advance(.1);
 assert.equal(r.rush,0);
});
test('construct all scene meshes and advance across three stages with a stub GPU',async()=>{
 const original=T.TextureLoader.prototype.loadAsync;
 T.TextureLoader.prototype.loadAsync=async()=>new T.Texture({width:1254,height:1254});
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}})})};
 try{
  await loadArt();
  const canvas={clientWidth:390,clientHeight:844};
  const renderer={domElement:canvas,shadowMap:{},getPixelRatio:()=>1,setSize(){},capabilities:{maxTextureSize:4096},render(scene){
   scene.updateMatrixWorld();
   scene.traverseVisible(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
  }};
  const world=new World(canvas,'auto',renderer),r=new Run();
  startTrail(r,points);world.clear();world.dress('bansuri');
  world.update(.016,null,true);
  for(const [i,hero] of ['krishna','royal','radha'].entries()){
   world.character(hero);r.distance=450*i;r.advance(.02);
   world.update(.02,r);assert.equal(world.stage,i);
  }
  world.clear();assert.equal(world.objects.size,0);
 }finally{delete globalThis.document;T.TextureLoader.prototype.loadAsync=original}
});
test('Canvas mode projects all three routes and supports pause and resize',async()=>{
 const {CanvasWorld}=await import('../dist/canvas.mjs?v=30');
 const {art}=await import('../dist/art.mjs?v=16');
 for(const name of ['Vistas','Paths','Props','Decor'])art[name]={image:{}};
 let draws=0;
 const ctx={drawImage(img,...coords){assert.ok(img);assert.ok(coords.every(Number.isFinite));draws++},
  createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}}};
 const canvas={clientWidth:390,clientHeight:844,getContext:()=>new Proxy(ctx,{get:(o,k)=>o[k]??(()=>{})})};
 globalThis.devicePixelRatio=3;
 try{
  const w=new CanvasWorld(canvas,'auto'),r=new Run();startTrail(r,points);
  w.character('krishna');w.dress('bansuri');w.update(.02,null,true);
  for(const distance of [0,460,910]){
   r.distance=distance;r.action('jump');r.advance(.1);w.update(.1,r);
  }
  w.update(0,r);const count=draws;w.update(0,r);assert.equal(draws,count);
  canvas.clientWidth=1450;w.resize();w.update(0,r);assert.ok(draws>count);
 }finally{delete globalThis.devicePixelRatio}
});
