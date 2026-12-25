import {playersReady,makePlayer,portrait,drawPlayer,poseIndex} from './players.mjs?v=21';
// Perspective renderer for WebViews without a WebGL2 context.
import {art,props} from './art.mjs?v=16';
import {CHARACTERS} from './roster.mjs';
import {renderRatio} from './display.mjs';
function oval(c,x,y,w,h,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
}
function runner(c,name,gear,x,y,size,phase,face,slide=false,air=false){
 if(playersReady())return drawPlayer(c,name,gear,x,y,size,poseIndex(phase/(Math.PI*2),face,slide,air));
 const cloth=CHARACTERS.find(a=>a.id===name).color;
 const skin=name==='radha'?'#efa375':'#5ab7f4',gold='#ffca46',hair='#201937';
 const swing=face?0:Math.sin(phase);
 c.save();c.translate(x,y);c.scale(size/100,size/100);
 const dot=(...a)=>oval(c,...a);
 const shade=(x,y,r,light,mid,dark)=>{
  const paint=c.createRadialGradient(x-r*.38,y-r*.4,0,x,y,r);
  paint.addColorStop(0,light);paint.addColorStop(.68,mid);paint.addColorStop(1,dark);
  return paint;
 };
 if(slide)c.translate(0,26);
 else c.translate(0,-Math.abs(swing)*3);
 for(const s of [-1,1]){
  const step=slide?18:air?10+s*4:Math.max(0,s*swing*13);
  dot(s*7,-14-step,4.2,12,skin,s*.14);
  dot(s*8,-5-step,5,4,'#23437d');
  dot(s*7,-19-step*.46,8,11,shade(s*7,-19-step*.46,12,'#ffefac',cloth,'#a24d35'),s*.13);
  dot(s*7,-10-step*.46,5,.9,gold,s*.13);
  dot(s*8,-9-step,4.8,1.2,gold);
  dot(s*15,-34-s*swing*6,4.7,11,skin,-s*.45);
  dot(s*19,-27-s*swing*6,5,5,gold);
 }
 dot(0,-38,13,15,name==='radha'?cloth:skin);
 dot(0,-27,16,4,'#df3551');
 dot(-12,-34,5,20,gear==='patka'?gold:'#ee354d',.78+swing*.13);
 dot(0,-60,22,22,shade(0,-60,22,name==='radha'?'#ffc9a1':'#96e2ff',skin,name==='radha'?'#ac5931':'#3659b7'));
 dot(0,face?-73:-68,23,face?11:18,hair);
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  const lx=Math.sin(a)*18,ly=(face?-72:-67)+Math.cos(a)*(face?5:16);
  dot(lx,ly,6,7,shade(lx,ly,7,'#554065','#291f43','#110d22'));
 }
 if(!face)for(let j=0;j<9;j++){
  const x=(j%3-1)*10,y=-73+Math.floor(j/3)*10;
  dot(x,y,8,8,shade(x,y,8,'#443158','#241a36','#17112a'));
 }
 for(const s of [-1,1]){
  dot(s*21,-53,3,5,'#c87822');
  dot(s*21,-54,2.6,4,gold);dot(s*21,-56,1,1.4,'#fff7b4');
  if(face){
   dot(s*8,-54,5,6,'#fffbed');dot(s*8,-54,3.7,5,hair);dot(s*8-1,-56,1.35,1.35,'white');
  }
 }
 if(face){
  c.beginPath();c.arc(0,-49,4,.2,Math.PI-.2);c.fillStyle='#71233b';c.fill();
  dot(0,-46,2.4,.74,'#fb92a1');
  for(const s of [-1,1]){
   dot(s*1.2,-61,.55,3,'ivory',s*.14);
   dot(s*9,-61,4,.83,hair,s*.15);
   dot(s*14,-50,2.4,1.2,'#db8b9f');
  }
  dot(0,-60,.52,2,gold);
 }
 if(name==='festival'){
  for(let j=0;j<4;j++)dot(0,-75-j*3,25-j*1.5,6,j%2?'#ffac26':'#e8591b',j%2?.14:-.14);
  dot(-15,-80,5,6,'#e83b47');dot(-15,-80,2,3,gold);
 }
 if(name==='royal'||name==='peacock'){
  for(let j=-3;j<=3;j++){
   const y=-79+Math.abs(j)*1.4;
   dot(j*6,y,5,12,gold,j*.15);
   dot(j*6,y,3.6,9,name==='royal'?'#e18a26':'#02836e',j*.15);
   dot(j*6,y-4,1.8,2.7,name==='royal'?'#bf1951':'#25dcfe');
  }
 }
 if(name==='cowherd'){
  for(let i=-5;i<=5;i++)dot(i*2.8,-32-i*i*.51,2.5,2.5,i%2?'#ffe391':'ivory');
 }
 dot(0,-73,24,3.1,name==='cowherd'?'#f35440':name==='festival'?'#ff784a':gold,-.08);
 for(let j=-3;j<=3;j++)dot(j*6,-73-j*.48,1.12,1.12,'#fff9cc');
 dot(11,-74,4,4,'#f9e7a2');dot(11,-74,3,3,'#c32b48');
 if(name==='radha'){
  for(let i=0;i<6;i++)dot(16+Math.cos(i)*5,-68+Math.sin(i)*5,3.4,3.4,'#ff859e');
 }else if(name!=='cowherd'||gear==='plume'){
  const k=gear==='plume'?1.3:1;
  dot(15,-85,7*k,14*k,'#06756f',.52);
  for(let j=0;j<6;j++)dot(10+j*1.8,-77-j*2,6*k,.8,j%2?'#6fd687':'#0eb692',.35);
  dot(17,-89,5.6*k,7*k,'#00daca',.52);
  dot(17,-89,5*k,6*k,gold,.52);dot(17,-89,3.5*k,4.5*k,'#15419a',.52);
 }
 if(!face||gear==='bansuri'){
  c.save();c.translate(0,-33);c.rotate(-.32);
  const length=gear==='bansuri'?27:19;
  c.fillStyle='#c46d21';c.fillRect(-length,-1.6,length*2,3.6);
  c.fillStyle=gold;c.fillRect(-length,-1.6,length*2,2.2);
  for(let i=-3;i<4;i++)dot(i*3,0,.72,.72,'#64331c');
  c.restore();
 }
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
  const budget=this.q==='high'?1900000:this.q==='low'?400000:780000;
  const d=Math.min(renderRatio(w,h,devicePixelRatio,this.q),Math.sqrt(budget/(w*h)));
  this.frozen=false;this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);
 }
 portrait(name,gear){
  if(playersReady())return portrait(name,gear);
  const el=document.createElement('canvas');el.width=el.height=150;
  const c=el.getContext('2d');c.fillStyle='#004756';c.fillRect(0,0,150,150);
  runner(c,name,gear,75,gear?145:227,gear?140:234,0,true);
  return el.toDataURL();
 }
 update(dt,r,menu){
  this.time+=dt;
  if(!dt&&this.frozen)return;this.frozen=!dt;
  const c=this.c,w=this.canvas.width,h=this.canvas.height,t=this.time;
  const stage=r?.stage||0,d=r?.distance||0,sky=h*.36,bottom=h*.82;
  const scale=Math.min(h*.121,w*.105),center=w/2;
  const close=Math.max(0,Math.min(1,((r?.intro||0)-1.2)/1.3));
  const project=z=>10/(12-z);
  const ground=p=>sky+(bottom-sky)*p;
  const sprite=(i,x,y,size)=>c.drawImage(art.Props.image,...props[i],x-size/2,y-size,size,size);
  const bw=Math.max(w,h*1.43);
  c.drawImage(art.Vistas.image,2,stage*418+3,1250,412,center-bw/2,0,bw,sky/.68);
  const bank=c.createLinearGradient(0,sky,0,h);
  bank.addColorStop(0,'#f9d99500');bank.addColorStop(.22,['#969847','#599aa0','#466439'][stage]);
  bank.addColorStop(1,['#426535','#115f78','#174931'][stage]);
  c.fillStyle=bank;c.fillRect(0,sky,w,h-sky);
  const road=(x,y)=>center+x*scale*(y-sky)/(bottom-sky);
  for(const [width,color] of [[4.48,'#ffda8e'],[4.22,'#ae744f'],[4.07,'#d89d68']]){
   c.fillStyle=color;c.beginPath();c.moveTo(center,sky);
   c.lineTo(road(width,h),h);c.lineTo(road(-width,h),h);c.fill();
  }
  const strip=Math.max(2,Math.ceil(h/140));
  for(let y=sky+1;y<h;y+=strip){
   const p=(y-sky)/(bottom-sky),z=10/p-d;
   c.drawImage(art.Paths.image,stage%2*627+3,Math.floor(stage/2)*627+3+((z*55%615)+615)%615,621,5,road(-4.07,y),y,scale*8.14*p,strip+.5);
  }
  for(const side of [-1,1]){
   c.strokeStyle='#fff1b895';c.lineWidth=w*.003;c.beginPath();c.moveTo(center,sky);
   c.lineTo(road(side*1.275,h),h);c.stroke();
  }
  const draw=[];
  for(let i=0;i<11;i++){
   const z=-i*6+d%6;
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
  if(menu){
   const x=w>=h?w*.31:center,size=Math.min(h*.48,w*.9);
   const mist=c.createRadialGradient(x,h*.5,0,x,h*.5,h*.65);
   mist.addColorStop(0,'#fff3bf91');mist.addColorStop(1,'#002b39cd');
   c.fillStyle=mist;c.fillRect(0,0,w,h);
   oval(c,x,h*.728,size*.28,size*.034,'#301c1c66');
   runner(c,this.name,this.gear,x,h*.73,size,0,true);return
  }
  const lead=r.intro?2-21*Math.max(0,(2.5-r.intro)/2.5):-19+Math.min(9,r.chaseFeathers*.6);
  draw.push({z:lead,type:'rival',lane:r.intro?Math.min(.76,r.intro*.45):r.rivalX/2.55},...r.objects);
  for(const o of draw.sort((a,b)=>a.z-b.z)){
   if(o.z>3.5||o.done)continue;
   const p=project(o.z),s=scale*p,y=ground(p);
   const attraction=o.type==='coin'&&r.magnet?Math.min(1,Math.max(0,(o.z+11)/12)):0;
   const x=center+(o.lane*2.55*(1-attraction)+r.x*attraction)*s;
   oval(c,x,y,s*.63,s*.12,'#40151c55');
   if(o.type==='rival'){
    const width=s*1.88+close*w*.115,thiefX=x+close*w*.09;
    c.drawImage(art.Props.image,...props[r.intro>2.5||r.catchAnimation?7:8],thiefX-width/2,y-width*1.51-Math.abs(Math.sin(t*10))*s*.16,width,width*1.51);
    if(r.intro<=2.5)sprite(6,thiefX-width*.34,y-width*.6,width*.42);
   }else if(o.type==='cart'||o.type==='arch')sprite(o.type==='cart'?0:1,x,y,s*(o.type==='cart'?2.08:2.8));
   else sprite({coin:2,shield:3,magnet:4,glide:5}[o.type],x,y-s*((o.y??1)-.33+Math.sin(t*4)*.09),s*(o.type==='coin'?.84:1.38));
  }
  if(r.bestTarget>0&&r.bestTarget>r.distance&&r.bestTarget-r.distance<80){
   const p=project(2-r.bestTarget+r.distance);
   c.fillStyle='#ffdc5b';c.fillRect(center-4*scale*p,ground(p),8*scale*p,4*p);
  }
  const x=center+r.x*scale-close*w*.115,y=bottom-(r.jump+r.glideHeight)*scale;
  const size=scale*2.55+close*Math.max(0,Math.min(h*.47,w*.74)-scale*2.55);
  oval(c,x,bottom,.76*scale,.15*scale,'#3c17266b');
  if(r.shield||r.invincible||r.rush)oval(c,x,y-scale,scale,1.46*scale,r.rush?'#ffdf516e':'#63faff65');
  if(r.glide)for(const side of [-1,1])sprite(5,x+side*scale,y-.8*scale,scale);
  runner(c,this.name,this.gear,x,y,size,d*1.12,r.intro>2.5,r.slide,r.jump||r.glide);
  if(r.intro>2.5)sprite(6,x,y-size*.38,size*.23);
 }
}
