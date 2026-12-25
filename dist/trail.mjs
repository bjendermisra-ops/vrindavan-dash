// Tiled point objects. One column per lane, four metres per tile.
export function opening(map) {
 const layer=map.layers.find(l=>l.name==='Opening');
 return layer.objects.map(o=>{
  const lane=Math.floor(o.x/map.tilewidth)-1;
  const z=(o.y/map.tileheight-map.height)*4;
  if(Math.abs(lane)>1||!Number.isFinite(z)||z>=0||
    !['coin','cart','arch','magnet','shield','glide'].includes(o.type))
    throw Error('Invalid trail point '+o.id);
  return {lane,z,type:o.type};
 });
}

export function startTrail(run,points) {
 for(const p of points)run.add(p.type,p.lane,p.z);
 run.nextRow=44;
 run.nextPower=110;
}

// Choose an open escape lane away from the runner, then commit to it.
export function evade(run,lead){
 const blocked=new Set(run.objects.filter(o=>!o.done&&
  (o.type==='cart'||o.type==='arch')&&o.z<=lead+1.5&&o.z>=lead-12).map(o=>o.lane));
 const choices=[0,-1,1].filter(i=>!blocked.has(i));
 return choices.sort((a,b)=>Math.abs(b-run.lane)-Math.abs(a-run.lane)||
   Math.abs(a-run.rivalLane)-Math.abs(b-run.rivalLane))[0]??run.rivalLane;
}
