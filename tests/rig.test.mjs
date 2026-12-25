import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {actor,dress,turn} from '../dist/rig.mjs?v=30';
import {animateHero} from '../dist/character.mjs?v=30';
import {Raster} from '../dist/soft3d.mjs?v=30';
import {CHARACTERS} from '../dist/roster.mjs';
import {Run} from '../dist/engine.mjs';
import {GLTFLoader} from '../dist/vendor/GLTFLoader.js';
import * as T from '../dist/vendor/three.module.js';

test('all six rigs have real depth, independent limb transforms and no sprites',()=>{
 for(const c of CHARACTERS){
  const g=actor(c.id);
  dress(g,'plume');
  const {limbs,accessories}=g.userData;
  assert.equal(accessories.plume.visible,true);
  assert.equal(accessories.bansuri.visible,false);
  g.traverse(m=>assert.ok(!m.isSprite));
  const bounds=new T.Box3().setFromObject(g).getSize(new T.Vector3());
  assert.ok(bounds.z>.65);
  animateHero(g,.1,{dt:.1,running:true});
  assert.ok(limbs[0].leg.rotation.x*limbs[1].leg.rotation.x<0);
  assert.notEqual(limbs[0].shin.rotation.x,limbs[1].shin.rotation.x);
 }
});
test('software z-buffer renders new silhouettes from 3D orientation',()=>{
 const raster=new Raster(128),g=actor('krishna');
 const snapshots=[0,Math.PI/2,Math.PI].map(angle=>{
  turn(g,0,angle);
  const out=raster.render(g).slice();
  assert.ok(out.filter((v,i)=>i%4===3&&v>0).length>1350);
  return out;
 });
 assert.notDeepEqual(snapshots[0],snapshots[1]);
 assert.notDeepEqual(snapshots[1],snapshots[2]);
});
test('exported GLB opens and all four actions evaluate',async()=>{
 const data=readFileSync(new URL('../models/Vrindavan-Krishna.glb',import.meta.url));
 const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 assert.deepEqual(animations.map(a=>a.name),['Idle','Sprint','Leap','Slide']);
 const mixer=new T.AnimationMixer(scene);
 for(const clip of animations){
  mixer.clipAction(clip).play();mixer.update(clip.duration*.31);scene.updateMatrixWorld(true);
  scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  mixer.stopAllAction();
 }
 assert.ok(scene.getObjectByName('ShinL'));
});
test('three telegraphed attacks can be dodged at both speed extremes',()=>{
 for(const start of [240,2940]){
  const r=new Run();r.distance=start;r.nextRow=Infinity;
  let count=0;
  while(r.distance<start+139){
   r.advance(1/60);
   if(r.events.includes('cast')){
    count++;
    const ball=r.objects.find(o=>o.type==='ember'&&!o.done);
    assert.equal(ball.lane,r.lane);
    r.action(r.lane===1?'left':'right');
    r.events=[];
   }
  }
  assert.equal(count,3);assert.equal(r.hearts,3);
  assert.ok(r.events.includes('perfect-duel'));
  assert.ok(r.score>=589);
 }
});
test('a missed attack costs one heart and cannot slide under a low projectile',()=>{
 const r=new Run();r.distance=246;r.nextRow=Infinity;
 for(let i=0;i<100;i++){r.action('slide');r.advance(1/60)}
 assert.equal(r.hearts,2);assert.equal(r.duel.clean,false);
});
