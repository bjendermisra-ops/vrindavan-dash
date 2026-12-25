import * as T from './vendor/three.module.js';

const ids=['festival','peacock','cowherd','radha','royal'];
const images={}, portraits=new Map();
export async function loadPlayers(){
 await Promise.all(['Lila','Cast','Moves','Icons'].map(async id=>{
  const image=new Image();
  image.src=new URL('./assets/'+id+'.webp',import.meta.url).href;
  await image.decode();
  images[id]=image;
 }));
}
export function playersReady(){return !!images.Lila}

// Rectangle, foot anchor and height relative to a standing character.
// Every screen uses the same pose library, including the Canvas renderer.
const lila=[
 [52,4,380,504,264,503,1],[590,0,390,509,756,503,1],
 [1134,0,370,505,1260,499,.98],[89,516,395,508,243,1018,1],
 [550,513,449,416,756,916,.82],[1083,567,448,456,1260,1016,.59]
];
export function pose(id,frame){
 if(id==='krishna')return ['Lila',...lila[frame]];
 const i=ids.indexOf(id);
 if(i<0)throw Error('Unknown hero');
 if(frame===0||frame<=3){
  const x=[216,498,762,1026,1309][i];
  const [y,h]=frame===0?[0,349]:frame===2?[350,325]:[677,347];
  return ['Cast',x-119,y,238,h,x,y+h-4,frame===2?.97:1];
 }
 const x=[196,552,885,1225,1581][i];
 return frame===4?['Moves',x-168,12,341,445,x,449,.85]:['Moves',x-175,492,348,391,x,871,.6];
}
export function poseIndex(phase,front,slide,air){
 if(front)return 0;
 if(slide)return 5;
 if(air)return 4;
 return [1,2,3,2][Math.floor(phase*4)%4];
}
const gearIndex={bansuri:0,patka:1,plume:2};
function placement(id){
 return id==='plume'?[.095,.86,.22]:id==='patka'?[-.03,.42,.38]:[.01,.4,.34];
}
export function drawPlayer(ctx,id,gear,x,y,size,index){
 const [key,sx,sy,w,h,px,py,ratio]=pose(id,index),k=size*ratio/h;
 ctx.drawImage(images[key],sx,sy,w,h,x-(px-sx)*k,y-(py-sy)*k,w*k,h*k);
 if(gear in gearIndex){
  const [dx,dy,s]=placement(gear);
  ctx.drawImage(images.Icons,gearIndex[gear]*418+4,840,410,410,x+(dx-s/2)*size,y-(dy+s/2)*size*ratio,size*s,size*s*ratio);
 }
}
export function portrait(id,gear,kind='head'){
 const key=[id,gear,kind].join('/');
 if(!portraits.has(key)){
  const full=kind==='full'||!!gear;
  const canvas=document.createElement('canvas');
  const w=canvas.width=kind==='full'?540:200;
  canvas.height=w;
  const c=canvas.getContext('2d');
  drawPlayer(c,id,gear,w*.5,full?w*.98:w*1.87,full?w*.96:w*1.8,0);
  portraits.set(key,canvas.toDataURL('image/webp',.94));
 }
 return portraits.get(key);
}

const materials=new Map();
function frameMaterial(key,x,y,w,h){
 const stamp=[key,x,y,w,h].join('/');
 if(!materials.has(stamp)){
  const tile=document.createElement('canvas');
  tile.width=w;tile.height=h;
  tile.getContext('2d').drawImage(images[key],x,y,w,h,0,0,w,h);
  const map=new T.CanvasTexture(tile);
  map.colorSpace=T.SRGBColorSpace;

  map.needsUpdate=true;
  materials.set(stamp,new T.SpriteMaterial({map,alphaTest:.13,transparent:true,toneMapped:false,depthWrite:false}));
 }
 return materials.get(stamp);
}
export function makePlayer(id){
 const hero=new T.Group(),sprite=new T.Sprite(),gear=new T.Sprite();
 gear.visible=false;gear.renderOrder=4;sprite.renderOrder=3;
 hero.add(sprite,gear);
 let phase=0;
 hero.userData={spriteHero:true,worn:null,animate(t,{dt,speed,jump,glideHeight,slide,running}){
  const front=Math.cos(hero.rotation.y)<0;
  const air=jump>.01||glideHeight>.04;
  if(running&&!slide&&!air)phase=(phase+dt*(2.18+(speed-12)*.065))%1;
  const index=poseIndex(phase,front,slide,air);
  const [key,x,y,w,h,px,py,ratio]=pose(id,index);
  const height=2.82*ratio;
  sprite.material=frameMaterial(key,x,y,w,h);
  sprite.material.rotation=hero.rotation.z*.64;
  sprite.center.set((px-x)/w,1-(py-y)/h);
  sprite.scale.set(height*w/h,height,1);
  sprite.position.y=jump+glideHeight+(running&&!slide&&!air?.045*(1-Math.cos(phase*4*Math.PI)):0);
  const item=hero.userData.worn;
  gear.visible=item in gearIndex;
  if(gear.visible){
   const [dx,dy,s]=placement(item);
   gear.material=frameMaterial('Icons',gearIndex[item]*418+4,840,410,410);
   gear.scale.set(2.82*s,height*s,1);
   gear.position.set((front?-1:1)*dx*2.82,sprite.position.y+dy*height,0);
  }
 }};
 return hero;
}
