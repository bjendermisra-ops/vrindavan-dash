import {gate} from './shakti.mjs';
const colors=['#ffc155','#63edea','#aafa89'],tau=Math.PI*2;
function lotus(c,x,y,r,t,color){
 c.save();c.translate(x,y);c.rotate(t);c.scale(r,r);
 for(const [size,ink] of [[1,'#ffedac'],[.94,color],[.77,'#fff7ce']]){
  c.beginPath();c.arc(0,0,size,0,tau);c.strokeStyle=ink;c.lineWidth=.013;c.stroke();
 }
 for(let i=0;i<24;i++){
  c.rotate(tau/24);c.beginPath();c.moveTo(0,-.77);
  c.quadraticCurveTo(-.14,-.9,0,-1.07);c.quadraticCurveTo(.14,-.9,0,-.77);
  c.fillStyle=i%2?color+'66':'#ffdc6c85';c.fill();c.stroke();
 }
 c.restore();
}
export function effects(canvas,label){
 const c=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let key='';
 return (r,names)=>{
  const g=gate(r.distance),a=r.active;
  canvas.hidden=!g&&!a;label.hidden=!g||g.offset<0;
  if(!label.hidden){
   const id=g.n+'-'+r.lastBonus;
   if(key!==id){
    key=id;label.querySelector('b').textContent=names[g.stage];
    label.querySelector('small').textContent='ZONE '+(g.n+1)+'  ✦  '+(r.lastBonus===15?'FLAWLESS  ·  ':'')+'+'+r.lastBonus+' MAKHAN';
   }
   label.style.opacity=Math.min(1,(32-g.offset)/7);
  }
  if(canvas.hidden)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(1.5,devicePixelRatio,1100/Math.max(w,h,1));
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  const x=w/2,y=h*.44,s=Math.min(w,h),m=Math.max(w,h),t=r.distance;
  if(a){
   const ink=r.skill[2],fade=c.createLinearGradient(0,0,w,0);
   for(const [at,alpha] of [[0,'88'],[.13,'00'],[.87,'00'],[1,'88']])fade.addColorStop(at,ink+alpha);
   c.fillStyle=fade;c.fillRect(0,0,w,h);
   if(!reduce.matches){
    for(let i=0;i<16;i++){
     const p=(i*.618+t*.033)%1;
     c.fillStyle=i%3?ink:'#fff8ca';
     c.beginPath();c.arc((i%2?.93:.07)*w+Math.sin(i+t*.12)*s*.05,h*(1-p),1+2*p,0,tau);c.fill();
    }
    if(r.hero==='krishna'){
     const p=(5-a)%1;
     c.globalAlpha=1-p;lotus(c,x,y,s*(.12+.67*p),t*.2,ink);c.globalAlpha=1;
    }
   }
  }
  if(!g)return;
  const ink=colors[g.stage],p=(g.offset+26)/58;
  if(!reduce.matches){
   c.globalAlpha=Math.min(1,p*6,(1-p)*4);
   if(g.offset<5)lotus(c,x,y,s*.13*Math.exp((g.offset+26)*.098),p*2,ink);
   for(let i=0;i<54;i++){
    const u=(p+i*.618)%1,angle=i*2.4+p*.32,dist=s*.12+u*u*m*.84;
    c.save();c.translate(x+dist*Math.cos(angle),y+dist*Math.sin(angle));c.rotate(angle+u*6);
    c.fillStyle=[ink,'#fff6c4','#ffac64','#ff8faa'][i%4];
    c.beginPath();c.ellipse(0,0,1+10*u,1+4*u,0,0,tau);c.fill();c.restore();
   }
   c.globalAlpha=1;
  }
  if(g.veil){
   c.globalAlpha=g.veil*(reduce.matches?.3:.96);
   const light=c.createRadialGradient(x,y,0,x,y,m*.73);
   light.addColorStop(0,'#fff9df');light.addColorStop(.55,ink);light.addColorStop(1,'#234763');
   c.fillStyle=light;c.fillRect(0,0,w,h);c.globalAlpha=1;
  }
 };
}
