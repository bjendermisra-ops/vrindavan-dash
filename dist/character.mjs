import {batch} from './batch.mjs';
import {surface} from './materials.mjs';
import * as T from './vendor/three.module.js';
// Original authored surfaces and articulated animation; no external model dependency.
const materials={};
function material(c,metal=0){const key=c+metal;return materials[key]??=new T.MeshStandardMaterial({color:c,map:['#ffbd32','#189d89','#e74555','#184aad','#f3e7c9','#ed6b9c','#f5a42a','#ffbd59'].includes(c)?surface('silk'):null,roughness:metal?.48:.93,metalness:metal});}
function add(parent,geo,color,p=[0,0,0],scale=[1,1,1],metal=0){const m=new T.Mesh(geo,material(color,metal));m.position.set(...p);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
const ellipsoid=new T.SphereGeometry(1,12,9);
function oval(g,c,p,s){return add(g,ellipsoid,c,p,s)}
function profile(g,c,rings,p=[0,0,0],pleats=0){const N=40,v=[],uv=[],idx=[];for(let j=0;j<rings.length;j++){const [y,rx,rz]=rings[j];for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=1+pleats*Math.sin(a*12);v.push(Math.cos(a)*rx*r,y,Math.sin(a)*rz*r);uv.push(i/N,j/(rings.length-1));if(j&&i){const k=j*(N+1)+i;if(rings[1][0]>rings[0][0])idx.push(k,k-N-2,k-1,k,k-N-1,k-N-2);else idx.push(k,k-1,k-N-2,k,k-N-2,k-N-1);}}}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return add(g,geo,c,p);}
function curve(g,c,points,r=.015,metal=0){return add(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(12,points.length*4),r,6,false),c,[0,0,0],[1,1,1],metal);}
function ring(g,c,p,r,t=.014,rot=Math.PI/2){const m=add(g,new T.TorusGeometry(r,t,7,28),c,p,[1,1,1],.65);m.rotation.x=rot;return m;}
function pivot(g,p){const v=new T.Group();v.position.set(...p);g.add(v);return v;}
export function makeHero(outfit='krishna'){
 const g=new T.Group(),body=pivot(g,[0,0,0]);
 const spine=pivot(body,[0,1.015,0]),chest=pivot(spine,[0,-1.015,0]);
 g.name=outfit;body.name='Hips';spine.name='Spine';chest.name='Chest';const isRadha=outfit==='radha',skin=isRadha?'#ce906d':'#758de6',light=isRadha?'#d99978':'#93afff',gold='#ffc957',cloth=outfit==='royal'?'#184aad':outfit==='peacock'?'#189d89':outfit==='cowherd'?'#f3e7c9':isRadha?'#ed6b9c':outfit==='festival'?'#f5a42a':'#ffbd32',sashColor=outfit==='peacock'?'#184aad':isRadha?'#ffbd59':'#e74555';
 // Continuous torso surface, sculpted shoulders and gently tapered waist.
 profile(chest,skin,[[.96,.16,.12],[1.02,.23,.16],[1.17,.23,.16],[1.38,.30,.18],[1.55,.32,.175],[1.65,.24,.15],[1.69,.12,.10],[1.76,.10,.09]]);
 profile(body,cloth,[[.81,.25,.21],[.88,.33,.24],[1,.31,.21],[1.06,.25,.17]],undefined,.035);
 // Rounded cheeks, wide eyes, individual locks and a double-sided feather.
 const head=pivot(chest,[0,2.025,0]);head.name='Head';head.scale.set(.94,.97,.95);
 const eyes=[];
 const hair='#21172c',ink='#281730';
 oval(head,skin,[0,0,0],[.426,.411,.395]);
 oval(head,hair,[0,.109,.082],[.465,.449,.425]);
 for(let i=0;i<14;i++){
  const angle=i*Math.PI/7,back=Math.cos(angle);
  const curl=oval(head,i%3?hair:'#302645',
   [.363*Math.sin(angle),.17-.165*back,.078+.302*back],[.147,.179,.14]);
  curl.rotation.z=Math.sin(angle)*.54;
 }
 // Swept locks over the nape, spiral topknot and gold hair tie.
 for(let j=0;j<3;j++)for(let i=0;i<12;i++){
  const a=(i+j*.43)*Math.PI/6;
  if(Math.cos(a)<-.48&&j<2)continue;
  const radius=[.379,.433,.367][j];
  const curl=oval(head,['#221a30','#2e2033','#201627'][(i+j)%3],
   [Math.sin(a)*radius,-.07+j*.224,.058+Math.cos(a)*radius*.94],
   [.147,.14,.137]);
  curl.rotation.set(.3,a,.4);
 }
 if(!isRadha&&outfit!=='royal'){
  oval(head,hair,[.02,.494,.124],[.236,.2,.216]);
  for(let j=0;j<7;j++)oval(head,j%2?'#291c32':hair,[.02+.157*Math.sin(j*.898),.539,.126+.15*Math.cos(j*.898)],[.106,.128,.1]);
  ring(head,gold,[.02,.469,.126],.225,.022);
 }
 for(const s of [-1,1]){
  oval(head,skin,[s*.415,-.061,0],[.074,.116,.067]);
  ring(head,gold,[s*.44,-.16,-.036],.059,.015,0);
  oval(head,gold,[s*.44,-.235,-.036],[.032,.046,.032]);
  const eye=pivot(head,[s*.16,.002,-.365]);eyes.push(eye);eye.rotation.y=-s*.38;
  oval(eye,'#fff5ec',[0,0,0],[.118,.12,.036]);
  oval(eye,'#673127',[-s*.008,.003,-.022],[.09,.106,.029]);
  oval(eye,'#100e23',[-s*.008,.012,-.042],[.069,.087,.019]);
  oval(eye,'#ffffff',[.025,.057,-.059],[.026,.028,.008]);
  oval(eye,'#ffddb6',[-.039,-.039,-.058],[.011,.012,.005]);
  curve(eye,ink,[[-.119,.02,0],[-.06,.104,-.021],[.032,.12,-.024],[.12,.045,0]],.012);
  curve(eye,ink,[[-.088,.158,.024],[0,.191,.022],[.085,.162,.028]],.016);
  oval(head,isRadha?'#f28c78':'#8c9dea',[s*.249,-.119,-.29],[.057,.024,.014]);
 }
 oval(head,light,[0,-.088,-.383],[.039,.035,.023]);
 oval(head,'#552036',[0,-.18,-.359],[.095,.043,.013]);
 curve(head,'#ffedda',[[-.085,-.158,-.365],[0,-.166,-.376],[.085,-.158,-.365]],.009);
 oval(head,'#f56b79',[0,-.199,-.37],[.048,.012,.005]);
 if(!isRadha){
  curve(head,'#fff8de',[[-.038,.234,-.33],[-.027,.12,-.38],[0,.085,-.396],[.027,.12,-.38],[.038,.234,-.33]],.009);
  oval(head,'#ffb52a',[0,.169,-.367],[.009,.048,.014]);
 }else oval(head,'#c3204d',[0,.15,-.374],[.022,.026,.012]);
 for(let i=0;i<21;i++){
  const a=(i-10)*.113;
  oval(head,i%4?'#ffd574':'#fff6c2',[Math.sin(a)*.434,.23+.046*Math.abs(a),-.402*Math.cos(a)],[.022,.024,.023]);
 }
 for(let i=0;i<2;i++){
  const band=ring(head,i?gold:sashColor,[0,.264+i*.04,.051],.441,.025);
  band.rotation.z=.065;
 }
 oval(head,gold,[.175,.277,-.369],[.078,.086,.034]);
 oval(head,'#e53242',[.175,.277,-.4],[.042,.051,.02]);
 if(isRadha){
  for(let j=0;j<8;j++)oval(head,hair,[.06*Math.sin(j*2),-.18-j*.107,.39],[.091,.105,.093]);
  for(let j=0;j<8;j++)oval(head,j%2?'#ffaac1':'#fff9cc',[.39,.19+.086*Math.sin(j*.785),-.16+.086*Math.cos(j*.785)],[.065,.055,.06]);
 }else{
  const plume=pivot(head,[.19,.32,-.12]);plume.rotation.z=-.55;
  for(let i=0;i<11;i++)for(const side of [-1,1]){
   const y=.115+i*.031,x=side*(.054+Math.sin(i*.29)*.082);
   curve(plume,i%2?'#178c73':'#5bc08f',[[0,y,0],[x*.62,y+.035,0],[x,y+.086,.002]],.005);
  }
  curve(plume,gold,[[0,0,0],[0,.24,0],[.028,.42,0]],.012);
  oval(plume,'#0b9b79',[0,.315,0],[.129,.206,.027]);
  for(const side of [-1,1]){
   for(const [i,c] of ['#74d994','#ffc84c','#07bcd4','#252489'].entries()){
    oval(plume,c,[0,.33-i*.009,side*(.021+i*.009)],[.108-i*.021,.155-i*.033,.012]);
   }
  }
 }
 if(outfit==='royal'){profile(head,gold,[[.20,.33,.28],[.34,.30,.26],[.39,.27,.24]]);for(let i=0;i<9;i++){const a=i/9*Math.PI*2;oval(head,gold,[Math.cos(a)*.28,.43+Math.max(0,-Math.sin(a))*.05,Math.sin(a)*.24],[.05,.12,.035]);}oval(head,'#2388bf',[0,.37,-.28],[.06,.075,.018]);for(let side of [-1,1])oval(body,gold,[side*.31,1.55,0],[.14,.09,.19]);profile(body,'#184aad',[[1.1,.24,.17],[1.45,.31,.19],[1.6,.25,.17]]);}
 if(outfit==='festival'){for(let i=0;i<4;i++){const wrap=ring(head,'#ffbd32',[0,.18+i*.047,.025],.34-i*.025,.043);wrap.rotation.z=(i%2?1:-1)*.09;}oval(head,'#e74555',[.23,.27,-.13],[.09,.12,.05]);ring(head,gold,[.20,.27,-.2],.045,.016,0);}
 if(outfit==='peacock'){for(let i=0;i<7;i++){const x=(i-3)*.075;oval(head,gold,[x,.26+(.1-Math.abs(x)*.3),-.23],[.043,.105,.018]);}oval(head,'#189d89',[0,.31,-.255],[.038,.048,.012]);}
 if(outfit==='cowherd'){for(let i=0;i<19;i++){const a=i/18*Math.PI;oval(body,i%2?'#fff3d5':'#ffbd35',[Math.cos(a)*.255,1.59-Math.sin(a)*.32,-.21],[.035,.04,.032]);}ring(head,'#e74555',[0,.15,.02],.335,.025);}
 if(isRadha){profile(body,cloth,[[.33,.35,.29],[.45,.40,.31],[.70,.34,.26],[.96,.26,.20]],undefined,.055);profile(body,'#e86299',[[1.06,.24,.17],[1.25,.26,.18],[1.5,.32,.19],[1.61,.23,.15]]);ring(body,gold,[0,.39,0],.36,.025);oval(head,'#9e2546',[0,.15,-.285],[.015,.024,.007]);for(let i=0;i<8;i++)oval(head,'#191727',[0,-.12-i*.10,.26],[.065,.075,.048]);for(let side of [-1,1])for(let i=0;i<4;i++)oval(head,i%2?'#fff1d1':'#f39eb4',[side*.27,.19-i*.045,-.15],[.03,.035,.025]);}
 // Necklace chains and a central pendant.
 for(const depth of [.05,.14]){const points=[];for(let i=0;i<=20;i++){const a=i/20*Math.PI;points.push([Math.cos(a)*.21,1.60-Math.sin(a)*(.13+depth),-.15-Math.sin(a)*.04]);}curve(chest,gold,points,.012,.6);}ring(chest,gold,[0,1.31,-.204],.042,.012,0);oval(chest,'#ee6154',[0,1.31,-.205],[.024,.027,.012]);
 profile(body,sashColor,[[.97,.30,.22],[1.04,.29,.205],[1.09,.25,.18]],undefined,.02);ring(body,gold,[0,1.04,0],.285,.013);oval(body,gold,[.12,1.045,-.204],[.055,.05,.022]);
 // Legs have hip/knee joints, fabric folds, ankles and bare feet.
 const limbs=[];
 for(const side of [-1,1]){
 const leg=pivot(body,[side*.153,.94,0]);profile(leg,cloth,[[0,.135,.16],[-.08,.174,.19],[-.25,.181,.195],[-.39,.158,.165],[-.46,.10,.11]],undefined,.07);
 const cuff=ring(leg,gold,[0,-.405,0],.145,.014);
 cuff.rotation.z=side*.15;
 const shin=pivot(leg,[0,-.43,0]);profile(shin,skin,[[0,.092,.092],[-.08,.098,.10],[-.23,.065,.07],[-.34,.057,.055]]);ring(shin,gold,[0,-.29,0],.067,.016);oval(shin,skin,[0,-.385,-.068],[.083,.067,.17]);
 for(let k=0;k<4;k++)oval(shin,light,[(k-1.5)*.033,-.383,-.195],[.017,.026,.032]);
 const arm=pivot(chest,[side*.30,1.57,0]);profile(arm,skin,[[.03,.07,.075],[-.04,.11,.105],[-.17,.09,.085],[-.30,.065,.063]]);ring(arm,gold,[0,-.1,0],.102,.016);
 const fore=pivot(arm,[0,-.29,0]);profile(fore,skin,[[0,.064,.063],[-.08,.072,.069],[-.20,.05,.048],[-.26,.045,.045]]);ring(fore,gold,[0,-.22,0],.053,.014);oval(fore,skin,[0,-.30,-.012],[.065,.077,.046]);oval(fore,light,[-side*.053,-.29,-.025],[.025,.045,.025]);const suffix=side<0?'L':'R';
 leg.name='Thigh'+suffix;shin.name='Shin'+suffix;arm.name='Arm'+suffix;fore.name='Elbow'+suffix;
 limbs.push({leg,shin,arm,fore,side});
 }
 // Cross-body scarf and flute read from the chase camera.
 curve(chest,sashColor,[[-.265,1.61,-.14],[-.32,1.615,.06],[-.19,1.48,.18],[.21,1.07,.17]],.084);
 const flute=pivot(body,[0,1.12,.231]);flute.rotation.z=.32;
 curve(flute,gold,[[-.51,0,0],[0,0,0],[.51,0,0]],.031);
 for(let i=0;i<6;i++)oval(flute,'#622b22',[i*.09-.23,0,.03],[.015,.015,.006]);
 const tails=[];for(const side of [-1,1]){const tail=pivot(body,[side*.21,1.02,.10]);const geo=new T.PlaneGeometry(.17,.63,4,12);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,Math.sin(y*18)*.018);p.setY(i,y-.30);}geo.computeVertexNormals();const m=add(tail,geo,sashColor);m.material=material(sashColor).clone();m.material.side=T.DoubleSide;tails.push(tail);}
 for(let i=0;i<13;i++){
  const a=i*Math.PI/12;
  oval(chest,i%3?'#ffcb55':'#fff3c3',[Math.cos(a)*.236,1.61-Math.sin(a)*.31,-.203],[.025,.027,.026]);
 }
 const scarf=pivot(chest,[-.26,1.54,.185]);scarf.name='Scarf';
 const stream=[];
 for(let j=0;j<5;j++){
  const piece=pivot(j?stream[j-1]:scarf,[0,j?-.178:0,0]);
  piece.name='Silk'+j;
  oval(piece,sashColor,[0,-.088,0],[.111,.136,.032]);
  for(const s of [-1,1])oval(piece,gold,[s*.099,-.087,0],[.009,.106,.011]);
  stream.push(piece);
 }
 const wing=new T.Group();wing.visible=false;body.add(wing);for(let side of [-1,1])for(let i=0;i<7;i++){const p=oval(wing,i%2?'#20b9b2':'#146ab3',[side*(.4+i*.14),1.5-i*.07,.20],[.13,.48,.055]);p.rotation.z=side*(.65+i*.11);oval(wing,'#e5c862',[side*(.43+i*.14),1.72-i*.09,.14],[.045,.07,.018]);}
 g.userData={body,spine,head,eyes,stream,limbs,tails,wing,phase:0,slideBlend:0,air:0,land:1};return batch(g);
}
export function animateHero(g,t,{jump=0,slide=0,glide=0,glideHeight=glide?1.2:0,running=true,dt=0,speed=12}={}){
 if(g.userData.rigged)return g.userData.animate(t,{jump,slide,glide,glideHeight,running,dt,speed});
 const {body,spine,eyes,stream,head,limbs,tails,wing}=g.userData;
 if(running&&!slide&&jump<.03&&!glide)g.userData.phase+=dt*(13.2+Math.min(5,(speed-12)*.45));
 const phase=g.userData.phase,air=jump>.03;const targetSlide=slide>0?1:0;g.userData.slideBlend=T.MathUtils.damp(g.userData.slideBlend??0,targetSlide,24,dt);const crouch=g.userData.slideBlend;const blend=(normal,sliding)=>T.MathUtils.lerp(normal,sliding,crouch);
 if(g.userData.air>.02&&jump<=.02)g.userData.land=0;
 g.userData.air=jump;g.userData.land=Math.min(1,g.userData.land+dt*6);
 const impact=Math.sin(g.userData.land*Math.PI)*(1-crouch);
 const sprint=running&&!air&&!glide;
 body.position.y=jump+glideHeight+blend(sprint?-.035+.118*Math.sin(phase)**2-.06*impact:0,-.68);
 spine.rotation.y=sprint?-.22*Math.sin(phase):.055*Math.sin(t*2);
 spine.rotation.z=sprint?.045*Math.cos(phase):0;
 spine.rotation.x=-.13*impact+.025*Math.sin(t*3);
 head.rotation.z=running?-.018*Math.sin(phase):.06*Math.sin(t*1.5);
 for(const eye of eyes)eye.scale.y=1-.94*Math.max(0,1-Math.abs((t%3.7)-3.5)*15);
 stream.forEach((section,i)=>{
  section.rotation.x=i===0?(running?-1.33:-.48):Math.sin(t*(running?13:3)-i*.9)*.22;
  section.rotation.z=i===0?-.51:Math.sin(t*6-i)*.08;
 });
 body.rotation.x=blend(glide?-.28:running?-.17:0,.50);
 body.position.z=-.1*crouch;body.scale.set(1,1,1);
 body.rotation.y=running&&!air?Math.sin(phase)*.055:0;
 head.rotation.x=blend(running?.1:Math.sin(t*.8)*.025,-.50);head.rotation.y=running?Math.sin(phase)*.14:Math.sin(t*.5)*.10;
 wing.visible=glideHeight>.08;wing.scale.setScalar(Math.min(1,glideHeight/.8));
 for(const a of limbs){const p=phase+(a.side===1?Math.PI:0),s=Math.sin(p);
 a.leg.rotation.x=blend(glide?.15:air?(a.side===1?-.85:.5):running?s*.93:.02,1.05);
 // Feet-first slide: lower the hips without folding the head toward the road.
 a.shin.rotation.x=blend(glide?-.65:air?-1.1:running?-.18-Math.max(0,-Math.sin(p-.46))*1.48:-.04,-.35);
 a.arm.rotation.x=blend(glide?-1.2:air?-1.15:running?-s*.86:-.08,.3);
 a.arm.rotation.z=glide?a.side*1.05:slide?a.side*.08:a.side*.12;
 a.fore.rotation.x=blend(glide?.3:running?1.1+Math.max(0,-s)*.25:.18,.8);
 }
 tails.forEach((tail,i)=>{tail.rotation.x=running?-1.15+Math.sin(t*13-i)*.28:Math.sin(t*2+i)*.07;tail.rotation.z=(i?1:-1)*.2+Math.sin(t*9-i)*.13;});
}

export {profile,oval,curve,ring,pivot};
