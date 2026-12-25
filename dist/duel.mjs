// Keep the encounter deterministic and lock the target before each launch.
export function duelStep(run){
 const sector=Math.floor(run.distance/450),m=run.distance-sector*450;
 if(m<240||m>=378){
  if(run.duel&&run.state==='running'){
   const bonus=run.duel.clean?450:150;
   run.score+=bonus;
   run.events.push(run.duel.clean?'perfect-duel':'duel-end');
  }
  run.duel=null;
  return;
 }
 if(!run.duel){
  run.duel={wave:0,clean:true,lane:0};
  run.events.push('duel');
 }
 const d=run.duel;
 if(d.wave<3&&m>=246+d.wave*44){
  d.lane=run.lane;
  d.wave++;
  // Distance-independent warning at both the initial and maximum run speed.
  run.add('ember',d.lane,-19,{velocity:14.6});
  run.events.push('cast');
 }
}
export function duelHint(run){
 const o=run.objects.find(o=>o.type==='ember'&&!o.done&&o.z<=3.5);
 return o?'Dodge '+['left','centre','right'][o.lane+1]+' lane · or jump':'Danav attack · '+run.duel.wave+' / 3';
}
