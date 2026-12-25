// Perspective renderer for WebViews without a WebGL2 context.
import {art,props} from './art.mjs?v=16';
import {CHARACTERS} from './roster.mjs';
import {renderRatio} from './display.mjs';
function oval(c,x,y,w,h,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
}
function runner(c,name,gear,x,y,size,phase,face,slide=false,air=false){
 const cloth=CHARACTERS.find(a=>a.id===name).color;
 const skin=name==='radha'?'#efa375':'#5ab7f4',gold='#ffca46',hair='#201937';
 const swing=face?0:Math.sin(phase);
 c.save();c.translate(x,y);c.scale(size/100,size/100);
 const dot=(...a)=>oval(c,...a);
 if(slide)c.translate(0,26);
 else c.translate(0,-Math.abs(swing)*3);
 for(const s of [-1,1]){
  const step=slide?18:air?10+s*4:Math.max(0,s*swing*13);
  dot(s*7,-14-step,4.2,12,skin,s*.14);
  dot(s*8,-5-step,5,4,'#23437d');
  dot(s*7,-19-step*.46,8,11,cloth,s*.13);
  dot(s*15,-34-s*swing*6,4.7,11,skin,-s*.45);
  dot(s*19,-27-s*swing*6,5,5,gold);
 }
 dot(0,-38,13,15,name==='radha'?cloth:skin);
 dot(0,-27,16,4,'#df3551');
 dot(-12,-34,5,20,gear==='patka'?gold:'#ee354d',.78+swing*.13);
 dot(0,-60,22,22,skin);
 dot(0,-68,23,18,hair);
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  dot(Math.sin(a)*18,-67+Math.cos(a)*(face?7:16),6,7,i%2?hair:'#342441');
 }
 if(!face)dot(0,-60,21,16,hair);
 for(const s of [-1,1]){
  dot(s*21,-53,3,5,gold);
  if(face){
   dot(s*8,-54,5,6,'#fffbed');dot(s*8,-54,3.7,5,hair);dot(s*8-1,-56,1.35,1.35,'white');
  }
 }
 if(face){dot(0,-47,3.5,1.5,'#833345');dot(0,-59,1,3,'ivory')}
 dot(0,-73,24,3.1,name==='festival'?'#ff784a':gold,-.08);
 dot(11,-74,4,4,cloth);
 if(name==='radha'){
  for(let i=0;i<6;i++)dot(16+Math.cos(i)*5,-68+Math.sin(i)*5,3.4,3.4,'#ff859e');
 }else{
  const k=gear==='plume'?1.3:1;
  dot(15,-85,6*k,14*k,'#0baf88',.52);
  dot(17,-89,5*k,6*k,gold,.52);dot(17,-89,3.5*k,4.5*k,'#15419a',.52);
 }
 if(!face||gear==='bansuri')dot(0,-33,gear==='bansuri'?27:19,1.8,gold,-.32);
 c.restore();
}
export class CanvasWorld{
 constructor(canvas,quality){
  this.canvas=canvas;this.c=canvas.getContext('2d');this.time=0;this.quality(quality);
 }
 character(name){this.name=name}
 dress(gear){this.gear=gear}
 clear(){this.time=0}
 quality(q){this.q=q;this.resize()}
 resize(){
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
  const d=renderRatio(w,h,devicePixelRatio,this.q);
  this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);
 }
 portrait(name,gear){
  const el=document.createElement('canvas');el.width=el.height=150;
  const c=el.getContext('2d');c.fillStyle='#004756';c.fillRect(0,0,150,150);
  runner(c,name,gear,75,gear?145:227,gear?140:234,0,true);
  return el.toDataURL();
 }
 update(dt,r,menu){
  this.time+=dt;
  const c=this.c,w=this.canvas.width,h=this.canvas.height,t=this.time;
  const stage=r?.stage||0,d=r?.distance||0,sky=h*.36,bottom=h*.82;
  const scale=Math.min(h*.121,w*.105),center=w/2;
  const project=z=>10/(12-z);
  const ground=p=>sky+(bottom-sky)*p;
  const sprite=(i,x,y,size)=>c.drawImage(art.Props.image,...props[i],x-size/2,y-size,size,size);
  const bw=Math.max(w,h*1.43);
  c.drawImage(art.Vistas.image,2,stage*418+3,1250,412,center-bw/2,0,bw,sky/.68);
  c.fillStyle=['#7f963e','#599aa0','#466439'][stage];c.fillRect(0,sky,w,h-sky);
  const road=(x,y)=>center+x*scale*(y-sky)/(bottom-sky);
  for(const [width,color] of [[4.48,'#ffda8e'],[4.22,'#ae744f'],[4.07,'#d89d68']]){
   c.fillStyle=color;c.beginPath();c.moveTo(center,sky);
   c.lineTo(road(width,h),h);c.lineTo(road(-width,h),h);c.fill();
  }
  const strip=Math.max(2,Math.round(h/280));
  for(let y=sky+1;y<h;y+=strip){
   const p=(y-sky)/(bottom-sky),z=10/p-d;
   c.drawImage(art.Paths.image,stage%2*627+3,Math.floor(stage/2)*627+3+((z*55%615)+615)%615,621,5,road(-4.07,y),y,scale*8.14*p,strip+.5);
  }
  for(const side of [-1,1]){
   c.strokeStyle='#fff1b895';c.lineWidth=w*.003;c.beginPath();c.moveTo(center,sky);
   c.lineTo(road(side*1.275,h),h);c.stroke();
  }
  const draw=[];
  for(let i=0;i<18;i++){
   const z=6-i*6+d%6-6;
   const p=project(z),y=ground(p);
   for(const side of [-1,1]){
    const n=Math.abs(i-Math.floor(d/6)+(side===1?2:0));
    const id=stage===1&&side===1?7:stage===2?3+n%3:n%2?3+n%3:n%3;
    const size=(id===7?2:7.7)*scale*p;
    const x=center+side*(4.35*scale*p+.46*size);
    c.drawImage(art.Decor.image,id%3*418+4,Math.floor(id/3)*418+4,410,410,x-size*.5,y-size*.96,size,size);
    if(n%2===0)c.drawImage(art.Decor.image,3,840,410,410,center+side*4.8*scale*p-scale*p,y-1.6*scale*p,2*scale*p,1.7*scale*p);
   }
  }
  if(menu){runner(c,this.name,this.gear,w>=h?w*.31:center,h*.73,h*.48,0,true);return}
  const lead=r.intro?2-21*Math.min(1,(4-r.intro)/4):-19+Math.min(9,r.chaseFeathers*.6);
  draw.push({z:lead,type:'rival',lane:r.rivalX/2.55},...r.objects);
  for(const o of draw.sort((a,b)=>a.z-b.z)){
   if(o.z>3.5||o.done)continue;
   const p=project(o.z),s=scale*p,y=ground(p);
   const attraction=o.type==='coin'&&r.magnet?Math.min(1,Math.max(0,(o.z+11)/12)):0;
   const x=center+(o.lane*2.55*(1-attraction)+r.x*attraction)*s;
   oval(c,x,y,s*.63,s*.12,'#40151c55');
   if(o.type==='rival'){
    sprite(r.intro>2.5||r.catchAnimation?7:8,x,y-Math.abs(Math.sin(t*10))*s*.16,2.85*s);
    sprite(6,x-.61*s,y-s,.8*s);
   }else if(o.type==='cart'||o.type==='arch')sprite(o.type==='cart'?0:1,x,y,s*(o.type==='cart'?2.08:2.8));
   else sprite({coin:2,shield:3,magnet:4,glide:5}[o.type],x,y-s*((o.y??1)-.33+Math.sin(t*4)*.09),s*(o.type==='coin'?.84:1.38));
  }
  const x=center+r.x*scale,y=bottom-(r.jump+r.glideHeight)*scale;
  oval(c,x,bottom,.76*scale,.15*scale,'#3c17266b');
  if(r.shield||r.invincible||r.rush)oval(c,x,y-scale,scale,1.46*scale,r.rush?'#ffdf516e':'#63faff65');
  if(r.glide)for(const side of [-1,1])sprite(5,x+side*scale,y-.8*scale,scale);
  runner(c,this.name,this.gear,x,y,scale*2.4,d*1.27,r.intro>2.5,r.slide,r.jump||r.glide);
 }
}
