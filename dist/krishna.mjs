import * as T from './vendor/three.module.js';

// Pixel pivots are measured from the top left of each 512 px tile.
const tiles=[[285,500],[768-512,498],[1250-1024,500],[285,466],[256,377],[233,501]];
export async function loadKrishna(){
 const loader=new T.TextureLoader();
 const [front,sheet]=await Promise.all(['Krishna','Stride'].map(name=>loader.loadAsync(new URL('./assets/'+name+'.webp',import.meta.url).href)));
 for(const tex of [front,sheet]){tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;}
 const hero=new T.Group(),body=new T.Group(),head=new T.Group();
 hero.add(body);body.add(head);head.position.y=2.32;
 const material=new T.SpriteMaterial({map:front,transparent:true,alphaTest:.085,depthWrite:false,toneMapped:false});
 const sprite=new T.Sprite(material);body.add(sprite);
 const run=[0,1,3,2,1,3];
 let phase=0;
 hero.userData={spriteHero:true,head,body,animate(t,{running,speed,slide,jump,glideHeight,dt}){
  const facing=Math.cos(hero.rotation.y)<0;
  if(running&&jump===0&&!slide&&!glideHeight)phase=(phase+dt*(2.08+(speed-12)*.072))%1;
  const step=Math.floor(phase*6);
  const frame=slide?5:jump>.01||glideHeight>.04?4:run[step];
  const airborne=frame===4;
  const height=2.89;
  material.rotation=hero.rotation.z*.65;
  if(facing){
   material.map=front;
   sprite.center.set(.447,.009);
   sprite.scale.set(1.83,2.74,1);
   body.position.y=0;
  }else{
   const mirror=!airborne&&!slide&&(step===2||step===3||step===4);
   const [x,foot]=tiles[frame];
   const pad=.004;
   sheet.repeat.set((mirror?-1:1)*(1/3-2*pad),.5-2*pad);
   sheet.offset.set((frame%3+(mirror?1:0))/3+(mirror?-pad:pad),frame<3?.5+pad:pad);
   material.map=sheet;
   sprite.center.set(mirror?1-x/512:x/512,1-foot/512);
   sprite.scale.setScalar(height);
   body.position.y=jump+glideHeight+(airborne||slide?0:.06*(1+Math.cos(phase*Math.PI*4)));
  }
 }};
 return hero;
}
