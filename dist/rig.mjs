import * as T from './vendor/three.module.js';
import {makeHero,animateHero,oval,curve,pivot,ring} from './character.mjs?v=30';
import {batch} from './batch.mjs';

export function actor(name){
 const hero=makeHero(name);
 const {head,body,spine}=hero.userData;
 const plume=pivot(head,[-.245,.32,.015]);plume.rotation.z=.65;
 for(const [i,c] of ['#077a71','#ffc749','#136186'].entries()){
  oval(plume,c,[0,.17,0],[.109-i*.027,.205-i*.05,.018+i*.008]);
 }
 const bansuri=pivot(body,[0,1.13,-.24]);bansuri.rotation.z=.58;
 curve(bansuri,'#ffcb58',[[-.5,0,0],[0,0,0],[.5,0,0]],.036);
 for(let i=0;i<6;i++)oval(bansuri,'#37223c',[i*.094-.23,0,-.036],[.015,.015,.008]);
 const patka=pivot(spine,[.28,.58,.01]);
 curve(patka,'#ff8624',[[0,0,-.16],[.03,.06,.05],[0,-.08,.22],[-.5,-.55,.18]],.084);
 for(const [id,item] of Object.entries({plume,bansuri,patka})){
  item.name=id;batch(item);item.visible=false;
 }
 hero.userData.accessories={plume,bansuri,patka};
 return hero;
}
export function dress(hero,id){
 for(const [key,item] of Object.entries(hero.userData.accessories))item.visible=key===id;
 hero.userData.worn=id;
}
export function turn(hero,t,angle=0){
 hero.rotation.set(0,Math.PI+angle,0);
 animateHero(hero,t,{running:false,dt:1/30});
}
export function makeMala(){
 const chain=new T.Group();
 for(let i=0;i<22;i++){
  const a=i*Math.PI/11;
  oval(chain,i%2?'#ffe095':'#e48a1b',[.215*Math.cos(a),.29*Math.sin(a),0],[.038,.046,.038]);
 }
 ring(chain,'#ffce62',[0,-.335,0],.068,.022,0);
 oval(chain,'#e61b47',[0,-.342,0],[.048,.066,.046]);
 return batch(chain);
}
