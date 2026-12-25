import {actor,dress,turn} from './rig.mjs?v=30';
import {Raster,portrait} from './soft3d.mjs?v=30';
import {makeDanav,animateDanav} from './danav.mjs?v=30';
import {animateHero} from './character.mjs?v=30';
import {batch} from './batch.mjs';
// Perspective renderer for WebViews without a WebGL2 context.
import {art,props} from './art.mjs?v=16';

import {renderRatio} from './display.mjs';
function oval(c,x,y,w,h,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
}
export class CanvasWorld{
 constructor(canvas,quality){
  this.heroes=new Map();this.enemy=batch(makeDanav());
  this.playerView=new Raster(224);this.largeView=new Raster(432);this.rivalView=new Raster(148);
  this.canvas=canvas;this.c=canvas.getContext('2d');this.time=0;this.quality(quality);
 }
 character(name){
  if(!this.heroes.has(name))this.heroes.set(name,actor(name));
  this.hero=this.heroes.get(name);
 }
 dress(gear){dress(this.hero,gear)}
 clear(){this.time=0;this.spin=0;this.hero.userData.phase=this.hero.userData.slideBlend=0}
 quality(q){this.q=q;this.resize()}
 resize(){
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
  const budget=this.q==='high'?1900000:this.q==='low'?400000:780000;
  const d=Math.min(renderRatio(w,h,devicePixelRatio,this.q),Math.sqrt(budget/(w*h)));
  this.frozen=false;this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);
 }
 portrait(name,gear){return portrait(name,gear)}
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
   turn(this.hero,t,this.spin||0);this.largeView.paint(c,this.hero,x,h*.73,size);return
  }
  const lead=r.duel?-20:r.intro?2-21*Math.max(0,(2.5-r.intro)/2.5):-19+Math.min(9,r.chaseFeathers*.6);
  draw.push({z:lead,type:'rival',lane:r.duel?r.duel.lane:r.intro?Math.min(.76,r.intro*.45):r.rivalX/2.55},...r.objects);
  for(const o of draw.sort((a,b)=>a.z-b.z)){
   if(o.z>3.5||o.done)continue;
   const p=project(o.z),s=scale*p,y=ground(p);
   const attraction=o.type==='coin'&&r.magnet?Math.min(1,Math.max(0,(o.z+11)/12)):0;
   const x=center+(o.lane*2.55*(1-attraction)+r.x*attraction)*s;
   oval(c,x,y,s*.63,s*.12,'#40151c55');
   if(o.type==='ember'){
    c.fillStyle='#ff390646';c.beginPath();
    for(const [z,side] of [[p,-1],[p,1],[1.1,1],[1.1,-1]])c.lineTo(center+(o.lane*2.55+side*1.17)*scale*z,ground(z));
    c.fill();
    oval(c,x,y-.72*s,.72*s,.72*s,'#fb350bba');
    oval(c,x,y-.72*s,.49*s,.49*s,'#ffcc42');
    oval(c,x,y-.72*s,.28*s,.28*s,'#fffcbe');
   }else if(o.type==='rival'){
    const width=s*(r.duel?4.2:1.88)+close*w*.115,thiefX=x+close*w*.09;
    this.enemy.rotation.y=r.duel||r.intro>2.5||r.catchAnimation?Math.PI:0;
    animateDanav(this.enemy,t,r.catchAnimation);
    this.rivalView.paint(c,this.enemy,thiefX,y,width*1.74,.13);
    if(!r.duel&&r.intro<=2.5)sprite(6,thiefX-width*.34,y-width*.6,width*.42);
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

  this.hero.rotation.y=Math.PI*Math.min(1,Math.max(0,(r.intro-1.7)/.8));
  this.hero.rotation.z=Math.max(-.2,Math.min(.2,(r.x-r.lane*2.55)*.12));
  animateHero(this.hero,t,{jump:r.jump,glide:r.glide,glideHeight:r.glideHeight,slide:r.slide,speed:r.speed,running:!r.intro&&r.state==='running',dt});
  // Track projection owns vertical travel so keep mesh positions local to the offscreen buffer.
  this.hero.userData.body.position.y-=r.jump+r.glideHeight;
  (close?this.largeView:this.playerView).paint(c,this.hero,x,y,size,.19*(1-close));
  if(r.intro>2.5)sprite(6,x,y-size*.38,size*.23);
 }
}
