import test from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../dist/engine.mjs';
import {gate,mastery,skills} from '../dist/shakti.mjs';
import {CHARACTERS} from '../dist/roster.mjs';
test('each hero has a distinct power, locked during intro, active and end',()=>{
 assert.deepEqual(Object.keys(skills),CHARACTERS.map(c=>c.id));
 for(const hero of Object.keys(skills)){
  const r=new Run({hero});r.intro=2;assert.equal(r.unleash(),false);
  r.skipIntro();assert.ok(r.unleash());assert.equal(r.unleash(),false);
  assert.equal(r.casts,1);assert.equal(r.energy,0);
  r.active=0;r.energy=22;r.state='over';assert.equal(r.unleash(),false);
 }
});
test('Chakra shatters an incoming volley and preserves tokens',()=>{
 const r=new Run();r.unleash();
 for(const kind of ['cart','arch','ember','coin'])r.add(kind,0,1.8);
 r.step(.01);assert.equal(r.hearts,3);assert.equal(r.feathers,1);assert.equal(r.objects.length,1);assert.ok(r.score>=225);
});
test('skills change earnings, armour, healing, movement and score',()=>{
 const go=hero=>{const r=new Run({hero});r.hearts=2;r.unleash();r.add('coin',1,1.7);r.add('cart',0,1.7);r.step(.01);return r};
 assert.equal(go('festival').feathers,3);assert.ok(go('peacock').glide>9);
 assert.equal(go('cowherd').shield,1);assert.equal(go('cowherd').hearts,2);
 const radha=new Run({hero:'radha'});radha.hearts=2;radha.unleash();assert.equal(radha.hearts,3);
 assert.ok(go('royal').score>.59);assert.equal(go('royal').hearts,2);
});
test('mastery reduces recharge cost and a new cast needs energy',()=>{
 assert.deepEqual([0,500,1500,3500,7000].map(n=>mastery(n).cost),[22,20,18,16,14]);
 const r=new Run({xp:7000});r.unleash();r.active=0;
 for(let i=0;i<13;i++)r.add('coin',0,1.8);
 r.step(.01);assert.equal(r.unleash(),false);r.add('coin',0,1.8);r.step(.01);assert.ok(r.unleash());
});
test('each gate credits once, refills power and records a clean zone separately',()=>{
 const r=new Run();r.energy=0;r.distance=449.95;r.cleanStart=53;r.step(.01);
 assert.equal(r.gateBonus,5);assert.equal(r.energy,22);r.step(.01);assert.equal(r.gateBonus,5);
 r.distance=899.96;r.step(.01);assert.equal(r.gateBonus,20);assert.equal(r.cleanGates,1);
 assert.equal(gate(0),null);assert.equal(gate(450).veil,1);assert.equal(gate(900).stage,2);assert.equal(gate(1350).stage,0);
});
test('generated obstacles leave a clear path during each portal',()=>{
 const r=new Run({random:()=>.25});r.invincible=1000;
 while(r.distance<3000){
  r.advance(.1);
  if(gate(r.distance))assert.ok(!r.objects.some(o=>['cart','arch','ember'].includes(o.type)&&o.z>=1.1&&o.z<=3.5));
 }
});
