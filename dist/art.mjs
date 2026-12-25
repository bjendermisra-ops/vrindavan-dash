import * as T from './vendor/three.module.js';
const art={};
const props=[[20,4,390,392],[421,10,411,367],[881,35,327,330],[59,402,306,330],[466,411,325,316],[873,382,368,350],[55,750,320,490],[468,736,324,507],[877,735,300,508]];
const outfits=['festival','peacock','cowherd','radha','royal'];
export async function loadArt(){
 const loader=new T.TextureLoader();
 await Promise.all(['Vistas','Paths','Props','Decor','Cast','Moves','Icons'].map(async key=>{
  const t=await loader.loadAsync(new URL('./assets/'+key+'.webp',import.meta.url).href);
  t.colorSpace=T.SRGBColorSpace;art[key]=t;
 }));
}
function crop(source,x,y,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 c.getContext('2d').drawImage(art[source].image,x,y,w,h,0,0,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const mats=new Map();
function tile(source,box){
 const key=source+box.join(':');
 if(!mats.has(key)){
  const t=art[source].clone(),[x,y,w,h]=box;
  t.repeat.set(w/t.image.width,h/t.image.height);
  t.offset.set(x/t.image.width,1-(y+h)/t.image.height);
  mats.set(key,new T.SpriteMaterial({map:t,toneMapped:false,transparent:true,alphaTest:.18,depthWrite:false}));
 }
 return mats.get(key);
}
export function prop(i,w,h,ground=false){
 const s=new T.Sprite(tile('Props',props[i]));
 s.scale.set(w,h,1);if(ground)s.center.y=0;return s;
}
export function cast(name){
 const index=outfits.indexOf(name);
 if(index<0||!art.Cast)return null;
 const x=[216,497,763,1029,1311][index];
 const frames=[[1,349],[352,321],[678,345]].map(([y,h])=>tile('Cast',[x-121,y,242,h]));
 const center=[202,559,897,1230,1586][index];
 frames.push(tile('Moves',[center-167,8,334,448]),tile('Moves',[center-167,482,334,393]));
 const hero=new T.Group(),head=new T.Group(),body=new T.Group();
 hero.add(body);body.add(head);head.position.y=2.34;
 const sprite=new T.Sprite(frames[0]);body.add(sprite);sprite.center.y=0;
 let phase=0;
 hero.userData={head,body,spriteHero:true,animate(t,{running,dt,speed,jump,slide,glideHeight}){
  if(running)phase=(phase+dt*(2+speed*.022))%1;
  const face=Math.cos(hero.rotation.y)<0;
  const frame=face?0:slide?4:jump||glideHeight?3:1+Math.floor(phase*4)%2;
  sprite.material=frames[frame];
  sprite.scale.set(frame>=3?1.92:1.94,frame===4?1.82:frame===3?2.22:2.77,1);
  sprite.material.rotation=hero.rotation.z*.65;
  if(frame<3){sprite.material.map.repeat.x=Math.abs(sprite.material.map.repeat.x)*(frame&&phase>.5?-1:1);
  sprite.material.map.offset.x=(x+(frame&&phase>.5?121:-121))/1536;}
  body.position.y=jump+glideHeight+(face||slide?0:.06*(1+Math.cos(phase*4*Math.PI)));
 }};
 return hero;
}
export function scenery(world){
 const {scene}=world;
 const backdrops=[0,1,2].map(i=>crop('Vistas',2,i*418+3,1250,412));
 const maps=[0,1,2,3].map(i=>{
  const m=crop('Paths',i%2*627+3,Math.floor(i/2)*627+3,621,621);
  m.wrapS=m.wrapT=T.RepeatWrapping;
  m.repeat.set(i===3?6:2,4);return m;
 });
 const paving=new T.MeshBasicMaterial({map:maps[0],toneMapped:false});
 const grass=new T.MeshBasicMaterial({map:maps[3],color:0x99b082,toneMapped:false});
 const water=crop('Vistas',944,680,235,69);
 water.wrapS=water.wrapT=T.MirroredRepeatWrapping;water.repeat.set(3,4);
 const river=new T.MeshBasicMaterial({map:water,toneMapped:false});
 const plane=new T.PlaneGeometry(1,1);
 function floor(g,mat,w,x,y){
  const m=new T.Mesh(plane,mat);m.rotation.x=-Math.PI/2;m.scale.set(w,18,1);
  m.position.set(x,y,0);g.add(m);return m;
 }
 const gold=new T.MeshBasicMaterial({color:0xffdfab,toneMapped:false});
 const edge=new T.MeshBasicMaterial({color:0xbd9067,toneMapped:false});
 const groups=[[],[],[]],banks=[];
 function add(parent,i,x,z,w,h){
  const m=new T.Sprite(tile('Decor',[i%3*418+4,Math.floor(i/3)*418+4,410,410]));
  m.center.set(.5,.028);m.position.set(x,0,z);m.scale.set(w,h,1);parent.add(m);
 }
 for(let k=0;k<10;k++){
  const chunk=new T.Group();world.chunks.push(chunk);scene.add(chunk);
  floor(chunk,paving,8.7,0,-.03);
  for(const s of [-1,1]){
   const bank=floor(chunk,grass,32,20.35*s,-.05);
   if(s>0)banks.push(bank);
   floor(chunk,gold,.08,s*1.275,-.021);
   floor(chunk,edge,.33,s*4.23,-.018);
  }
  for(let stage=0;stage<3;stage++){
   const g=new T.Group();groups[stage].push(g);chunk.add(g);
   for(const s of [-1,1]){
    const n=(k+(s===1?3:0))%5;
    const waterside=s>0&&stage===1;
    if(!waterside){
     if(stage!==2)add(g,[0,1,0,2,0][n],s*8.45,-3,8,n===1?12:7.7);
     add(g,3+n%3,s*(stage===2?6.8:7.3),4,stage===2?8:6.4,stage===2?9:6.8);
     if(stage===2)add(g,3+(n+1)%3,s*8.3,-4,10,10);
    }else if(k%3===1)add(g,2,7,-3,5,5.6);
    for(let j=0;j<3;j++){
     const id=(j===1&&n===2&&!waterside)?8:(waterside?7:(j===2&&stage!==2)?7:6);
     add(g,id,s*4.87,j*6-7,id===7?.99:1.82,id===7?1.38:id===8?2:1.3);
    }
   }
  }
 }
 const tints=[0xffe3bd,0xffbea2,0xb9ddaa];
 scene.fog.near=19;scene.fog.far=95;
 world.setLandscape=n=>{
  scene.background=backdrops[n];scene.fog.color.setHex(tints[n]);paving.map=maps[n];
  banks.forEach(m=>m.material=n===1?river:grass);
  groups.forEach((all,i)=>all.forEach(g=>g.visible=n===i));
 };
 world.setLandscape(0);
 world.frameLandscape=()=>{
  const bg=scene.background;
  const w=Math.min(1,world.camera.aspect*.57);
  bg.repeat.set(w,1.58);bg.offset.set(.5-w/2+world.hero.position.x*.004*(1-w),-.61);
  for(const c of world.chunks)c.visible=c.position.z>-95&&c.position.z<20;
 };
}
export function gearSprites(head,body){
 const item=(index,parent,x,y,w)=>{
  const s=new T.Sprite(tile('Icons',[418*(index%3)+6,842,406,406]));
  s.position.set(x,y,0);s.scale.set(w,w,1);s.renderOrder=2;parent.add(s);return s;
 };
 return {plume:item(8,head,.16,.22,.46),bansuri:item(6,body,.13,1.12,.84),patka:item(7,body,.27,1,.71)};
}
export function obstacle(id){
 const o=new T.Group(),gate=id==='arch';
 const face=gate?prop(1,2.56,3.45,true):prop(0,2.15,2.09,true);
 face.position.y=-.058;
 o.add(face);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.08,.03,.02,.58*(1.-smoothstep(.1,.5,length(v-.5))));}'});
 const shadow=new T.Mesh(new T.PlaneGeometry(3.5,gate?1.55:2.7),mat);
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.013;o.add(shadow);return o;
}
