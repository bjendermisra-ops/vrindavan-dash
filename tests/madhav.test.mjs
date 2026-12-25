import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../dist/vendor/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../dist/vendor/three.module.js';
test('Kanha has a looping stride and finite skinning at all 21 authored frames',async()=>{
 const file=await readFile(new URL('../dist/assets/Kanha.glb',import.meta.url));
 const {scene,animations}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 assert.equal(animations.length,1);
 const mix=new AnimationMixer(scene);
 mix.clipAction(animations[0]).play();
 const meshes=[];
 scene.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m);});
 assert.ok(meshes.length>0);
 assert.equal(meshes[0].skeleton.bones.length,14);
 const foot=scene.getObjectByName('FootL'),pt=new Vector3(),samples=[];
 for(let i=0;i<=20;i++){
  mix.setTime(i*animations[0].duration/20);
  scene.updateMatrixWorld(true);
  samples.push(foot.getWorldPosition(new Vector3()));
  for(const m of meshes){
   for(let j=0;j<m.geometry.attributes.position.count;j+=17){
    m.getVertexPosition(j,pt);assert.ok(Number.isFinite(pt.lengthSq()));
   }
  }
 }
 assert.ok(samples[0].distanceTo(samples[10])>.4);
 assert.ok(samples[0].distanceTo(samples[20])<.001);
 for(const track of animations[0].tracks){
  const n=track.getValueSize();
  for(let i=0;i<n;i++)assert.ok(Math.abs(track.values[i]-track.values[track.values.length-n+i])<.0001,track.name);
 }
});
