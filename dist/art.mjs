import * as T from './vendor/three.module.js';
const art={};
const props=[[20,4,390,392],[421,10,411,367],[881,35,327,330],[59,402,306,330],[466,411,325,316],[873,382,368,350],[55,750,320,490],[468,736,324,507],[877,735,300,508]];
const outfits=['festival','peacock','cowherd','radha','royal'];
export async function loadArt(){
 const loader=new T.TextureLoader();
 await Promise.all(['Vistas','Paths','Props','Decor'].map(async key=>{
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
     if(stage!==2)add(g,[0,1,0,2,0][n],s*11,-3,8,n===1?12:7.7);
     add(g,3+n%3,s*(stage===2?7.8:10.3),4,stage===2?8:6.4,stage===2?9:6.8);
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
