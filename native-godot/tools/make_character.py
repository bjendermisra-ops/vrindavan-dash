"""Original Vrindavan Dash character. Blender 4.x, background mode.
The body/limbs are deforming meshes weighted to a real armature; clothing and
accessories share the same skeleton. All geometry and animations authored here.
"""
import bpy, math, os, sys
from mathutils import Vector, Quaternion
from math import sin, cos, pi
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for x in list(bpy.data.materials): bpy.data.materials.remove(x)
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../assets/krishna.glb"))
def mat(name, color, rough=.65, metallic=0):
 m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metallic
 return m
skin=mat('Indigo skin',(0.145,.31,.58),.5); lip=mat('Lips',(.29,.115,.18),.64); inner=mat('Ear',(.24,.22,.44)); hair=mat('Midnight curls',(.022,.015,.032),.5); hair2=mat('Hair warm highlight',(.045,.032,.052),.55)
gold=mat('Hammered gold',(.83,.49,.115),.32,.68); silk=mat('Saffron silk',(.96,.55,.035),.5); silk2=mat('Golden woven border',(.76,.32,.025),.6); sash=mat('Lotus silk',(.53,.075,.125),.64); white=mat('Ivory',(.91,.86,.73),.37); black=mat('Pupil',(.011,.014,.018),.26); iris=mat('Iris',(.23,.095,.035),.42); teal=mat('Feather jade',(.045,.38,.29),.55); blue=mat('Feather cobalt',(.02,.18,.48),.48); pink=mat('Jasmine rose',(.7,.17,.27),.72)
parts=[]
bpy.ops.object.armature_add(); arm=bpy.context.object; arm.name='KanhaRig'; bpy.ops.object.mode_set(mode='EDIT'); bones=arm.data.edit_bones; bones.remove(bones[0])
def bone(name,head,tail,parent=None):
 b=bones.new(name); b.head=head;b.tail=tail
 if parent: b.parent=bones[parent]
 return b
bone('pelvis',(0,0,.88),(0,0,1.06))
bone('spine',(0,0,1.06),(0,0,1.37),'pelvis')
bone('neck',(0,0,1.37),(0,0,1.49),'spine')
bone('head',(0,0,1.49),(0,0,1.79),'neck')
for sig,s in [('L',1),('R',-1)]:
 bone('upper_arm.'+sig,(s*.235,0,1.35),(s*.35,0,1.08),'spine')
 bone('forearm.'+sig,(s*.35,0,1.08),(s*.38,.045,.86),'upper_arm.'+sig)
 bone('hand.'+sig,(s*.38,.045,.86),(s*.38,.045,.77),'forearm.'+sig)
 bone('thigh.'+sig,(s*.12,0,.88),(s*.135,.012,.49),'pelvis')
 bone('shin.'+sig,(s*.135,.012,.49),(s*.135,-.01,.15),'thigh.'+sig)
 bone('foot.'+sig,(s*.135,-.01,.15),(s*.135,.16,.09),'shin.'+sig)
bpy.ops.object.mode_set(mode='OBJECT')
def attach(o,m,weight):
 o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 if isinstance(weight,str):o.vertex_groups.new(name=weight).add(list(range(len(o.data.vertices))),1,'REPLACE')
 else:
  groups={}
  for v in o.data.vertices:
   for name,w in weight(v.index,v.co):
    if w>0:
     if name not in groups:groups[name]=o.vertex_groups.new(name=name)
     groups[name].add([v.index],w,'REPLACE')
 parts.append(o);return o
def sphere(name,p,sc,m,b,seg=20,rings=12,rot=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=p)
 o=bpy.context.object;o.name=name;o.scale=sc
 if rot:o.rotation_euler=rot
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 return attach(o,m,b)
def mesh(name,v,f,m,b):
 d=bpy.data.meshes.new(name);d.from_pydata(v,[],f);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);return attach(o,m,b)
def rings(name, rr,m,b,pleat=0,n=32):
 # x/y/depth radii around z, independently offset
 v=[];f=[]
 for x,y,z,rx,ry in rr:
  for j in range(n):
   a=2*pi*j/n; r=1+pleat*cos(a*12);v.append((x+rx*r*cos(a),y+ry*r*sin(a),z))
 for i in range(len(rr)-1):
  for j in range(n): a=i*n+j;d=i*n+(j+1)%n;f.append((a,d,d+n,a+n))
 f.append(tuple(reversed(range(n))));f.append(tuple(range((len(rr)-1)*n,len(rr)*n)))
 return mesh(name,v,f,m,b)
def tube(name,pts,r,m,b,n=8):
 # circular profiles normal to tangent
 v=[];f=[]
 for i,p in enumerate(pts):
  p=Vector(p); t=Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)]);t.normalize(); u=t.cross(Vector((0,1,0)))
  if u.length<.05:u=t.cross(Vector((0,0,1)))
  u.normalize();w=t.cross(u).normalized();rr=r[i] if isinstance(r,list) else r
  for j in range(n):v.append(tuple(p+rr*(cos(j*2*pi/n)*u+sin(j*2*pi/n)*w)))
 for i in range(len(pts)-1):
  for j in range(n):a=i*n+j;d=i*n+(j+1)%n;f.append((a,d,d+n,a+n))
 f.append(tuple(reversed(range(n))));f.append(tuple(range((len(pts)-1)*n,len(pts)*n)));return mesh(name,v,f,m,b)
def loop(name,p,rx,ry,r,m,b,plane='xy', n=28):
 pts=[]
 for i in range(n+1):
  a=2*pi*i/n;d=(rx*cos(a),ry*sin(a),0) if plane=='xy' else (rx*cos(a),0,ry*sin(a));pts.append(tuple(Vector(p)+Vector(d)))
 return tube(name,pts,r,m,b,6)
def bodyweights(i,v):
 t=max(0,min(1,(v.z-1.0)/.27));return [('pelvis',1-t),('spine',t)]
rings('Continuous torso',[(0,0,.9,.14,.095),(0,0,.98,.18,.115),(0,0,1.09,.157,.10),(0,0,1.22,.18,.12),(0,0,1.32,.238,.125),(0,0,1.37,.213,.108),(0,0,1.42,.09,.083)],skin,bodyweights)
sphere('Neck',(0,0,1.445),(.085,.082,.12),skin,'neck')
# fluid arms and legs with gradual joint weights
for sig,s in [('L',1),('R',-1)]:
 a='upper_arm.'+sig; b='forearm.'+sig; h='hand.'+sig; t='thigh.'+sig; k='shin.'+sig; ft='foot.'+sig
 def armweight(i,v,a=a,b=b,h=h):
  f=max(0,min(1,(1.14-v.z)/.13));q=max(0,min(1,(.91-v.z)/.065));return [(a,1-f),(b,f*(1-q)),(h,f*q)]
 tube('Continuous arm '+sig,[(s*.21,0,1.365),(s*.27,0,1.31),(s*.31,0,1.22),(s*.35,.006,1.09),(s*.365,.023,1.015),(s*.38,.043,.905),(s*.38,.045,.85)],[.073,.081,.068,.057,.05,.04,.035],skin,armweight,18)
 sphere('Hand '+sig,(s*.38,.06,.814),(.052,.036,.079),skin,h)
 for j in range(4):
  sphere('Finger',(s*.38+(j-1.5)*.021,.065,.76),(.013,.017,.037),skin,h,10,8)
 sphere('Thumb',(s*.335,.085,.825),(.021,.025,.046),skin,h,12,8)
 def legweight(i,v,t=t,k=k):
  f=max(0,min(1,(.61-v.z)/.21));return [(t,1-f),(k,f)]
 tube('Leg '+sig,[(s*.12,0,.91),(s*.125,0,.77),(s*.135,.012,.55),(s*.135,.012,.49),(s*.135,0,.34),(s*.135,-.01,.15)],[.101,.105,.073,.067,.071,.045],skin,legweight,18)
 sphere('Bare foot',(s*.135,.064,.095),(.068,.145,.055),skin,ft,22,12)
 for j in range(4):sphere('Toe',(s*.135+(j-1.5)*.023,.177,.087),(.016,.033,.023),skin,ft,10,8)
 rings('Pleated dhoti '+sig,[(s*.105,0,.96,.16,.137),(s*.13,0,.82,.18,.15),(s*.139,0,.66,.145,.13),(s*.139,.015,.51,.102,.118),(s*.14,.015,.43,.078,.083)],silk,legweight,.09)
 loop('Dhoti hem',(s*.14,.015,.45),.079,.086,.012,silk2,k)
 loop('Wrist bracelet',(s*.38,.045,.90),.048,.045,.013,gold,b)
 loop('Anklet',(s*.135,-.01,.16),.055,.055,.012,gold,k)
 loop('Upper arm band',(s*.29,0,1.26),.082,.081,.014,gold,a)
rings('Waistband',[(0,0,.91,.255,.15),(0,0,.98,.242,.15),(0,0,1.01,.22,.139)],silk2,'pelvis',.03)
loop('Waist chain',(0,0,.975),.25,.156,.014,gold,'pelvis')
sphere('Belt pendant',(0,.162,.947),(.047,.022,.047),gold,'pelvis')
# draped crossing sash polyline ribbons
tube('Silk stole',[(-.21,.015,1.39),(-.16,.105,1.29),(-.005,.14,1.13),(.15,.13,1.01),(.225,.10,.89),(.22,.13,.65)],[.055,.05,.045,.048,.05,.032],sash,bodyweights,12)
# hair/head: sculpted profile, cheeks and a subtle tapered chin
rings('Sculpted head',[(0,.018,1.48,.071,.066),(0,.011,1.51,.115,.10),(0,.006,1.55,.155,.132),(0,0,1.61,.179,.147),(0,-.002,1.69,.184,.145),(0,-.008,1.76,.171,.137),(0,-.017,1.81,.12,.10),(0,-.02,1.84,.035,.03)],skin,'head',0,36)
sphere('Hair cap',(0,-.025,1.74),(.187,.155,.144),hair,'head',32,18)
for sign in [-1,1]:
 sphere('Ear',(sign*.174,.008,1.632),(.035,.035,.059),skin,'head');sphere('Ear inset',(sign*.192,.022,1.635),(.013,.022,.037),inner,'head')
 loop('Earring',(sign*.181,.019,1.575),.032,.039,.009,gold,'head','xz',20)
 sphere('Earring pendant',(sign*.182,.022,1.53),(.018,.015,.025),gold,'head')
 # almond eye whites, pigment, iris and brow
 sphere('Eye white',(sign*.079,.135,1.657),(.059,.022,.037),white,'head',24,12,(0,sign*.1,sign*.12))
 sphere('Iris',(sign*.073,.154,1.657),(.025,.012,.026),iris,'head',20,12)
 sphere('Pupil',(sign*.073,.165,1.657),(.014,.006,.017),black,'head')
 sphere('Catchlight',(sign*.073-.006,.171,1.667),(.005,.003,.005),white,'head',12,8)
 tube('Upper lash',[(sign*.031,.15,1.666),(sign*.057,.157,1.686),(sign*.091,.15,1.687),(sign*.128,.122,1.669)],.0045,hair,'head',6)
 tube('Brow',[(sign*.035,.141,1.704),(sign*.075,.145,1.719),(sign*.121,.119,1.708)],.007,hair,'head')
 sphere('Cheek',(sign*.111,.119,1.613),(.054,.025,.034),skin,'head')
sphere('Nose',(0,.153,1.626),(.024,.035,.036),skin,'head')
sphere('Nose tip',(0,.174,1.615),(.026,.020,.019),skin,'head')
tube('Upper lip',[(-.042,.135,1.575),(-.019,.151,1.58),(0,.158,1.575),(.019,.151,1.58),(.042,.135,1.575)],.007,lip,'head')
tube('Lower lip',[(-.04,.136,1.573),(0,.156,1.565),(.04,.136,1.573)],.008,lip,'head')
tube('Tilak left',[(-.024,.146,1.75),(-.016,.152,1.721),(0,.157,1.708)],.0045,white,'head')
tube('Tilak right',[(.024,.146,1.75),(.016,.152,1.721),(0,.157,1.708)],.0045,white,'head')
sphere('Tilak dot',(0,.158,1.702),(.007,.004,.01),gold,'head',10,8)
# swept locks framing face; bun
for j in range(3):
 for i in range(16):
  a=2*pi*i/16+j*.2
  if sin(a)>.36 and j<2:continue
  sphere('Curls',(cos(a)*(.16-j*.015),sin(a)*.14-.015,1.64+j*.069),(.052,.052,.07),hair2 if i%4==0 else hair,'head',14,10,(.1,.2,a))
for i in range(8):
 a=2*pi*i/8;sphere('Bun curl',(.07*cos(a),-.04+.07*sin(a),1.865),(.055,.055,.07),hair,'head',16,10)
sphere('Topknot',(0,-.045,1.875),(.09,.09,.09),hair,'head')
loop('Gold hair crown',(0,-.045,1.846),.091,.09,.009,gold,'head')
# feather shape, layered barb edges and signature eye
def feather_oval(name,cx,cy,cz,rx,rz,material):
 v=[(cx,cy,cz)]+[(cx+rx*cos(i*pi/16),cy-.011*cos(i*pi/16)**2,cz+rz*sin(i*pi/16)) for i in range(32)]
 return mesh(name,v,[(0,i+1,(i+1)%32+1) for i in range(32)],material,'head')
tube('Feather shaft',[(0,-.05,1.87),(.074,-.055,1.98),(.135,-.06,2.19)],.005,gold,'head')
for i in range(12):
 z=1.93+i*.019;x=.035+i*.009;w=.065*sin(pi*(i+1)/13)
 for s in [-1,1]:tube('Feather barb',[(x,-.061,z),(x+s*w,-.067,z+.034)],.0044,teal,'head',5)
feather_oval('Feather',.122,-.059,2.107,.064,.103,teal)
feather_oval('Feather eye gold',.122,-.047,2.117,.038,.055,gold)
feather_oval('Feather iris',.122,-.043,2.113,.027,.040,blue)
feather_oval('Feather heart',.122,-.04,2.113,.014,.023,black)
# layered jewellery and flower mala (weighted to spine)
for i in range(19):
 a=pi*i/18; x=.155*cos(a); z=1.355-.26*sin(a); y=.105+.035*sin(a)
 sphere('Mala blossom',(x,y,z),(.025,.02,.027),white if i%4 else pink,'spine',12,8)
sphere('Mala pendant',(0,.155,1.108),(.041,.022,.047),gold,'spine')
for i in range(11):
 a=i*pi/10; sphere('Necklace bead',(.087*cos(a),.085+.035*sin(a),1.438-.075*sin(a)),(.011,.01,.01),gold,'spine',10,8)
# flute tucked into waistband
tube('Flute',[(-.24,.11,.99),(.26,.12,.92)],.018,gold,'pelvis',14)
for i in range(6):sphere('Flute hole',(-.12+i*.055,.13,.974-i*.008),(.008,.004,.009),hair,'pelvis',8,6)
# Merge into one mesh with material slots, skin modifier.
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join(); body=bpy.context.object;body.name='KanhaSkinned';body.parent=arm
mod=body.modifiers.new('Kanha armature','ARMATURE');mod.object=arm
# Blender poses in local-bone axes. World rotations converted to local pose axes.
def setpose(name, axis, angle):
 pb=arm.pose.bones[name]; local=pb.bone.matrix_local.to_3x3().inverted() @ Vector(axis);pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Quaternion(local,angle)
def reset():
 for p in arm.pose.bones:p.rotation_mode='QUATERNION';p.rotation_quaternion=Quaternion((1,0,0,0));p.location=(0,0,0)
def key(frame):
 for p in arm.pose.bones:
  p.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=p.name);p.keyframe_insert(data_path='location',frame=frame,group=p.name)
def clip(name,frames,fn):
 arm.animation_data_create();act=bpy.data.actions.new(name);arm.animation_data.action=act
 for frame in frames:reset();fn(frame,frames[-1]);key(frame)
 track=arm.animation_data.nla_tracks.new();track.name=name;strip=track.strips.new(name,int(frames[0]),act);strip.name=name;arm.animation_data.action=None
def idle(f,end):
 a=2*pi*(f-1)/(end-1);setpose('spine',(0,1,0),.025*sin(a));setpose('head',(0,1,0),.03*sin(a))
 for s,i in [('L',1),('R',-1)]:setpose('forearm.'+s,(1,0,0),-.10);setpose('upper_arm.'+s,(0,1,0),i*.07)
def run(f,end):
 a=2*pi*(f-1)/(end-1)
 setpose('spine',(1,0,0),.12);setpose('spine',(0,0,1),.055*sin(a))
 for s,i in [('L',1),('R',-1)]:
  q=sin(a)*i;setpose('thigh.'+s,(1,0,0),.76*q);setpose('shin.'+s,(1,0,0),-max(0,-q)*1.15-.13)
  setpose('foot.'+s,(1,0,0),.20*q);setpose('upper_arm.'+s,(1,0,0),-.7*q);setpose('forearm.'+s,(1,0,0),.9)
def leap(f,end):
 t=(f-1)/(end-1);a=sin(pi*t);setpose('spine',(1,0,0),.14)
 for s,i in [('L',1),('R',-1)]:
  setpose('thigh.'+s,(1,0,0),(.4+.25*i)*a);setpose('shin.'+s,(1,0,0),-.88*a);setpose('upper_arm.'+s,(1,0,0),-.68*a);setpose('forearm.'+s,(1,0,0),.5*a)
def slide(f,end):
 setpose('spine',(1,0,0),-.54)
 for s,i in [('L',1),('R',-1)]:
  setpose('thigh.'+s,(1,0,0),.96);setpose('shin.'+s,(1,0,0),-1.34);setpose('upper_arm.'+s,(1,0,0),-.35);setpose('forearm.'+s,(1,0,0),.68)
clip('Idle',[1,13,25,37,49],idle);clip('Run',[1,4,7,10,13,16,19,22,25],run);clip('Jump',[1,5,10,15,20,25],leap);clip('Slide',[1,12,24],slide)
reset();bpy.context.scene.render.fps=30
# Export only authored objects. Animation clips from NLA track names.
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);body.select_set(True);bpy.context.view_layer.objects.active=arm
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_yup=True)
print('Wrote',OUT,os.path.getsize(OUT))
