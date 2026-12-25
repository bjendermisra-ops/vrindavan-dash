import test from 'node:test';
import assert from 'node:assert/strict';
import {CHARACTERS} from '../dist/roster.mjs';
import {loadPlayers,makePlayer,poseIndex,pose,drawPlayer,portrait} from '../dist/players.mjs?v=21';

test('all hero poses and pivots stay inside the source sheets',()=>{
 const bounds={Lila:[1536,1024],Cast:[1536,1024],Moves:[1774,887]};
 for(const {id} of CHARACTERS)for(let i=0;i<6;i++){
  const [sheet,x,y,w,h,px,py]=pose(id,i);
  assert.ok(x>=0&&y>=0&&x+w<=bounds[sheet][0]&&y+h<=bounds[sheet][1]);
  assert.ok(px>=x&&px<=x+w&&py>=y&&py<=y+h);
 }
});
test('run cycle includes distinct strides and prioritizes jump and slide',()=>{
 assert.deepEqual([0,.25,.5,.75].map(p=>poseIndex(p,false,false,false)),[1,2,3,2]);
 assert.equal(poseIndex(.1,true,false,false),0);
 assert.equal(poseIndex(.1,false,false,true),4);
 assert.equal(poseIndex(.1,false,true,false),5);
});
test('lobby, WebGL sprite and Canvas share front art, with optional gear and movement',async()=>{
 const calls=[];
 const ctx={drawImage:(img,...args)=>calls.push([img.src,...args.slice(0,4)])};
 globalThis.Image=class {async decode(){}};
 globalThis.document={createElement:()=>({getContext:()=>ctx,toDataURL:()=>'preview'})};
 try{
  await loadPlayers();
  for(const {id} of CHARACTERS){
   portrait(id,null,'full');
   const front=calls.at(-1);
   drawPlayer(ctx,id,null,100,100,80,0);
   assert.deepEqual(calls.at(-1),front);
   const player=makePlayer(id);
   player.rotation.y=Math.PI;
   const params={running:false,jump:0,glideHeight:0,slide:0,dt:1/60,speed:12};
   player.userData.animate(0,params);
   assert.deepEqual(calls.at(-1),front);
   player.userData.worn='bansuri';
   player.rotation.y=0;
   for(const m of [{},{jump:1},{slide:1}]){
    player.userData.animate(1,{...params,running:true,...m});
    assert.ok(player.children[1].visible);
    assert.ok(player.children[0].scale.toArray().every(Number.isFinite));
   }
  }
 }finally{delete globalThis.document;delete globalThis.Image}
});
