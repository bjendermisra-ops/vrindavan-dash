// Mastery is per hero. Each rank reduces the cost of the next cast.
export const ranks=[0,500,1500,3500,7000];
export function mastery(m){
 const meters=Math.max(0,Math.floor(Number(m)||0)),rank=ranks.filter(n=>meters>=n).length;
 return {meters,rank,next:ranks[rank],cost:24-rank*2};
}
export const skills={
 krishna:['Chakra','✵','#ffbd38','Clears hazards and fireballs for 5s',5],
 festival:['Holi','✺','#ff8060','3× makhan and a magnet for 7s',7],
 peacock:['Mayur','❧','#28e2e0','Fly with a magnet for 10s',10],
 cowherd:['Govardhan','◆','#95ea83','8s protection, then keep a shield',8],
 radha:['Lotus','❀','#ff91c3','Restore a heart and attract makhan for 9s',9],
 royal:['Raj Tej','♛','#ca9bff','6s protection and 5× distance points',6]
};
export function empower(r,id,xp){
 r.hero=Object.hasOwn(skills,id)?id:'krishna';
 r.skill=skills[r.hero];r.mastery=mastery(xp);r.energy=r.mastery.cost;
 r.active=0;r.casts=0;r.gates=0;r.cleanGates=0;r.gateBonus=0;
}
export function charge(r,n){
 if(!r.active)r.energy=Math.min(r.mastery.cost,r.energy+n);
}
export function cast(r){
 if(r.state!=='running'||r.intro||r.active||r.energy<r.mastery.cost)return false;
 const t=r.active=r.skill[4];r.energy=0;r.casts++;
 switch(r.hero){
  case 'peacock':
   r.glide=Math.max(t,r.glide);r.flightFrame=-1;r.jump=r.slide=r.vy=0;
   break;
  case 'radha':
   if(r.hearts<3)r.hearts++;else r.shield=1;
   break;
  case 'cowherd': r.shield=1;break;
 }
 if(['peacock','radha','festival'].includes(r.hero))r.magnet=Math.max(t,r.magnet);
 if(['cowherd','royal'].includes(r.hero))r.invincible=Math.max(t,r.invincible);
 r.events.push('shakti');return true;
}
export function tick(r,dt){
 const sector=Math.floor(r.distance/450);
 if(sector>r.gates){
  r.gates=sector;
  const clean=r.cleanStart<=(sector-1)*450;
  if(clean)r.cleanGates++;
  r.lastBonus=clean?15:5;r.gateBonus+=r.lastBonus;
  r.energy=r.mastery.cost;
  r.events.push('portal');
 }
 if(!r.active)return;
 if(r.hero==='krishna'){
  for(const o of r.objects)if(!o.done&&o.z>=-38&&o.z<=3.5&&['cart','arch','ember'].includes(o.type)){
   o.done=true;o.shattered=true;r.score+=75;r.events.push('break');
  }
 }else if(r.hero==='royal')r.score+=4*r.speed*dt;
 r.active=Math.max(0,r.active-dt);
}
// Normalised travel through the gate, in metres so pausing freezes it.
export function gate(d){
 const n=Math.round(d/450),offset=d-n*450;
 if(!n||offset< -26||offset>32)return null;
 return {n,offset,stage:n%3,veil:Math.max(0,1-Math.abs(offset)/9)};
}
