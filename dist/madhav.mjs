import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

export async function loadMadhav(){
 const {scene,animations}=await new GLTFLoader().loadAsync(new URL('./assets/Kanha.glb',import.meta.url).href);
 const g=new T.Group(),body=new T.Group(),head=new T.Group();
 head.position.y=2.04;
 g.add(body);body.add(scene,head);
 scene.rotation.y=Math.PI;scene.scale.setScalar(.799);
 scene.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false;}});
 const mixer=new T.AnimationMixer(scene),run=mixer.clipAction(animations[0]);
 run.play();
 let stride=0,previousHeight=0,landingAge=1;
 const bones={};
 scene.traverse(m=>{if(m.isBone)bones[m.name]={node:m,q:m.quaternion.clone(),p:m.position.clone()}});
 const axis=new T.Vector3(1,0,0),target=new T.Quaternion();
 function bend(name,degrees,weight){
  const {node,q}=bones[name];
  target.setFromAxisAngle(axis,degrees*Math.PI/180).premultiply(q);
  node.quaternion.slerp(target,weight);
 }
 g.userData={body,head,slideBlend:0,rigged:true,animate(t,{jump,slide,glide,glideHeight,running,dt,speed}) {
  const c=g.userData.slideBlend=T.MathUtils.damp(g.userData.slideBlend,slide?1:0,26,dt);
  stride=T.MathUtils.damp(stride,running?1:0,17,dt);
  run.setEffectiveWeight(stride);mixer.update(dt*(1.36+(speed-12)*.055));
  const air=Math.min(1,jump*4+glideHeight*3);
  if(!running){landingAge=1;previousHeight=0;}
  if(previousHeight>0&&jump===0&&!glide)landingAge=0;
  const descending=jump<previousHeight;
  previousHeight=jump;
  const compression=Math.sin(Math.PI*Math.min(1,landingAge/.16))*(1-c)*(1-air);
  landingAge+=dt;
  const root=bones.Root;
  root.node.position.lerp(root.p,Math.max(c,air));
  for(const side of ['L','R']){
   bend('Elbow'+side,-16,1-stride);
   bend('Arm'+side,glide?-76:side==='L'?-41:40,air);
   bend('Thigh'+side,glide?15:side==='L'?-68:12,air);
   bend('Shin'+side,glide?12:descending?39:63,air);
   bend('Shin'+side,48,compression*.39);
   bend('Thigh'+side,-32,compression*.35);
   bend('Thigh'+side,-94,c);bend('Shin'+side,12,c);bend('Foot'+side,12,c);
   bend('Arm'+side,42,c);bend('Elbow'+side,-28,c);
  }
  bend('Spine',26,compression*.65);bend('Spine',-31,c);bend('Head',31,c);
  bend('Head',2*Math.sin(t*2),1-stride);
  body.position.y=jump+glideHeight-.893*c-.044*compression;
 }};
 return g;
}
