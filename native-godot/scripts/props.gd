extends Node3D
## Pooled real 3D obstacles and pickups.
var templates: Dictionary = {}
var live: Dictionary = {}
var pool: Dictionary = {}
var materials: Dictionary={}
const LANES := [-2.35,0.0,2.35]
func setup(world) -> void:
	materials=world.materials
	for kind in ["pot","cart","gate","coin","shield","magnet","glide"]:
		templates[kind]=create(kind)
		pool[kind]=[]
func _exit_tree() -> void:
	for p in templates.values():
		p.free()
	for list in pool.values():
		for p in list:
			p.free()
func material(c: Color, metal: float=0.0, glow: float=0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color=c
	m.metallic=metal
	m.roughness=.3 if metal>0.0 else .65
	if glow>0.0:
		m.emission_enabled=true
		m.emission=c
		m.emission_energy_multiplier=glow
	return m
func add_mesh(g: Node3D, mesh: Mesh, mat: Material, p: Vector3, s: Vector3=Vector3.ONE, rot: Vector3=Vector3.ZERO) -> MeshInstance3D:
	var n := MeshInstance3D.new()
	n.mesh=mesh
	n.material_override=mat
	n.position=p
	n.scale=s
	n.rotation=rot
	g.add_child(n)
	return n
func cube(g: Node3D, s: Vector3, p: Vector3, mat: Material) -> void:
	var m:=BoxMesh.new()
	m.size=s
	add_mesh(g,m,mat,p)
func tube(g: Node3D,r: float,h: float, p: Vector3,mat: Material,rot: Vector3=Vector3.ZERO,top: float=-1.0) -> void:
	var m:=CylinderMesh.new()
	m.top_radius=r if top<0 else top
	m.bottom_radius=r
	m.height=h
	m.radial_segments=20
	m.rings=1
	add_mesh(g,m,mat,p,Vector3.ONE,rot)
func ball(g: Node3D,r:float,p:Vector3,s:Vector3,mat:Material) -> void:
	var m:=SphereMesh.new()
	m.radius=r
	m.height=r*2
	m.radial_segments=20
	m.rings=10
	add_mesh(g,m,mat,p,s)
func ring(g: Node3D,r: float,p: Vector3,mat:Material,rot: Vector3=Vector3.ZERO) -> void:
	var mesh:=TorusMesh.new()
	mesh.inner_radius=r*.82
	mesh.outer_radius=r
	mesh.rings=24
	mesh.ring_segments=10
	add_mesh(g,mesh,mat,p,Vector3.ONE,rot)
func create(kind: String) -> Node3D:
	var g:=Node3D.new()
	g.name=kind
	var gold: Material=materials.gold
	var wood: Material=materials.wood
	match kind:
		"pot":
			for x: float in [-.5,.5]:
				ball(g,.48,Vector3(x,.45,0),Vector3(1,1.06,1),materials.clay)
				tube(g,.28,.19,Vector3(x,.93,0),materials.clay,Vector3.ZERO,.32)
				tube(g,.25,.035,Vector3(x,1.035,0),materials.dark)
				ring(g,.37,Vector3(x,.7,0),gold)
		"cart":
			cube(g,Vector3(1.7,.23,1.42),Vector3(0,.55,0),wood)
			for x: float in [-.91,.91]:
				for z: float in [-.53,.53]:
					tube(g,.37,.14,Vector3(x,.39,z),wood,Vector3(0,0,PI/2))
					tube(g,.12,.18,Vector3(x,.39,z),gold,Vector3(0,0,PI/2))
			for i in 5:
				cube(g,Vector3(.32,.33,1.38),Vector3(-.66+i*.33,.83,0),wood)
			ball(g,.51,Vector3(0,1.07,0),Vector3(1,.9,1),materials.clay)
			cube(g,Vector3(1.5,.19,.25),Vector3(0,1.47,0),wood)
		"gate":
			for x: float in [-.98,.98]:
				cube(g,Vector3(.18,2.65,.22),Vector3(x,1.32,0),wood)
				cube(g,Vector3(.34,.19,.34),Vector3(x,.1,0),gold)
			cube(g,Vector3(2.14,.9,.32),Vector3(0,1.53,0),materials.flag)
			cube(g,Vector3(2.14,.12,.4),Vector3(0,1.03,0),gold)
			cube(g,Vector3(2.14,.14,.4),Vector3(0,2.0,0),wood)
		"coin":
			tube(g,.27,.075,Vector3.ZERO,gold,Vector3(PI/2,0,0))
			ring(g,.28,Vector3(0,0,.044),material(Color(1,.79,.29),.55,.32),Vector3(PI/2,0,0))
			ball(g,.13,Vector3(0,0,.055),Vector3(.75,1,.25),material(Color(1,.74,.19),.5,.3))
		_:
			var col := Color(.25,.85,1.0) if kind=="shield" else Color(.96,.31,.48) if kind=="magnet" else Color(.32,1.0,.48)
			var glow: Material=material(col,.31,1.55)
			var crystal:=PrismMesh.new()
			crystal.size=Vector3(.55,.72,.36)
			add_mesh(g,crystal,glow,Vector3.ZERO)
			ring(g,.48,Vector3.ZERO,glow,Vector3(PI/2,0,0))
			ring(g,.42,Vector3.ZERO,gold,Vector3(0,0,PI/3))
	return g
func clear() -> void:
	for id in live.keys():
		release(id)
func release(id: int) -> void:
	var n: Node3D=live[id]
	remove_child(n)
	pool[n.get_meta("kind")].append(n)
	live.erase(id)
func frame(run, time: float) -> void:
	var wanted: Dictionary={}
	for o in run.rows:
		if o.done or o.d>run.distance+105.0 or o.d<run.distance-4.0:
			continue
		var id: int=o.id
		wanted[id]=true
		var kind: String=o.kind
		if not live.has(id):
			var n: Node3D=pool[kind].pop_back() if not pool[kind].is_empty() else templates[kind].duplicate()
			n.set_meta("kind",kind)
			add_child(n)
			live[id]=n
		var prop: Node3D=live[id]
		var pickup: bool=kind in ["coin","shield","magnet","glide"]
		var height:=0.0
		if pickup:
			height=1.0+.11*sin(time*4.0+id)
			prop.rotation.y=time*2.5
		prop.position=Vector3(LANES[o.lane],height,run.distance-o.d)
	for id in live.keys():
		if not wanted.has(id):
			release(id)
