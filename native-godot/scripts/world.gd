extends Node3D
## Recycled fixed-length track chunks. Every static repeated surface is
## GPU-instanced per chunk; no image billboard is used as terrain or architecture.
const LENGTH := 24.0
const COUNT := 8
const STAGES := ["Vrindavan Gali", "Nidhivan", "Yamuna Ghat"]
var chunks: Array[Node3D] = []
var materials: Dictionary = {}
var meshes: Dictionary = {}
var rng := RandomNumberGenerator.new()
var river_mat: ShaderMaterial
var stage := 0
var next_index := 0
var last_distance := 0.0
var rng_seed := 72431
var stats := {"chunks": COUNT, "instances": 0}
func _ready() -> void:
	prepare()
	reset()
func pbr(name: String, tint: Color, rough: float = 0.75, texture_name: String = "") -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.resource_name = name
	m.albedo_color = tint
	m.roughness = rough
	if not texture_name.is_empty():
		m.albedo_texture = load("res://assets/" + texture_name + "_albedo.jpg")
		m.normal_enabled = true
		m.normal_texture = load("res://assets/" + texture_name + "_normal.png")
		m.normal_scale = 0.75
		m.roughness_texture = load("res://assets/" + texture_name + "_rough.jpg")
		m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
		m.uv1_scale = Vector3(2,2,2)
	return m
func box(size: Vector3) -> BoxMesh:
	var m := BoxMesh.new()
	m.size = size
	return m
func cylinder(radius: float, height: float, top: float = -1.0, sides: int = 12) -> CylinderMesh:
	var m := CylinderMesh.new()
	m.bottom_radius = radius
	m.top_radius = radius if top < 0.0 else top
	m.height = height
	m.radial_segments = sides
	m.rings = 1
	return m
func sphere(radius: float, height: float, segments: int = 12) -> SphereMesh:
	var m := SphereMesh.new()
	m.radius = radius
	m.height = height
	m.radial_segments = segments
	m.rings = 6
	return m
func prepare() -> void:
	materials.stone = pbr("Sculpted sandstone",Color(1.0,0.92,0.83),0.76,"stone")
	materials.paving = pbr("Old paving",Color(0.86,0.76,0.65),0.82,"stone")
	materials.earth = pbr("Forest soil",Color(0.82,0.83,0.61),0.94,"earth")
	materials.cream = pbr("Lime plaster",Color(0.90,0.76,0.53),0.82,"stone")
	materials.rose = pbr("Rose limestone",Color(0.77,0.42,0.27),0.77,"stone")
	materials.wood = pbr("Weathered timber",Color(0.95,0.85,0.76),0.8,"wood")
	materials.dark = pbr("Carved recess",Color(0.16,0.12,0.095),0.85)
	materials.green = pbr("Leaf jade",Color(0.10,0.32,0.16),0.89)
	materials.leaf = pbr("Leaf olive",Color(0.31,0.48,0.13),0.9)
	materials.grass = pbr("Grass",Color(0.31,0.40,0.12),0.94)
	materials.gold = pbr("Brass",Color(0.91,0.55,0.16),0.35)
	materials.gold.metallic = 0.6
	materials.clay = pbr("Terracotta",Color(0.66,0.26,0.12),0.8)
	materials.flag = pbr("Marigold cloth",Color(1.0,0.46,0.08),0.91)
	materials.flower = pbr("Jasmine",Color(1.0,0.71,0.34),0.85)
	materials.flame = pbr("Diya flame",Color(1.0,0.65,0.12),0.42)
	materials.flame.emission_enabled = true
	materials.flame.emission = Color(1.0,0.43,0.08)
	materials.flame.emission_energy_multiplier = 2.0
	meshes.cube = box(Vector3.ONE)
	meshes.pillar = cylinder(0.5,1.0,0.4)
	meshes.column = cylinder(0.5,1.0,-1,16)
	meshes.cone = cylinder(0.5,1.0,0.0,12)
	meshes.ball = sphere(0.5,1.0,14)
	meshes.leaves = sphere(0.5,1.0,10)
	meshes.pot = sphere(0.5,0.75,16)
	meshes.bowl = cylinder(0.5,0.25,0.6,16)
	meshes.arch = arch_mesh()
	river_mat = ShaderMaterial.new()
	river_mat.shader = preload("res://scripts/water.gdshader")
	materials.water = river_mat
func arch_mesh() -> ArrayMesh:
	# Real half annulus with depth; sandstone voussoirs share this silhouette.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var inner := 0.72
	var outer := 1.0
	for i in range(16):
		var a := PI * i / 16.0
		var b := PI * (i+1) / 16.0
		var a0 := Vector3(cos(a)*inner,sin(a)*inner,0.18)
		var a1 := Vector3(cos(a)*outer,sin(a)*outer,0.18)
		var b0 := Vector3(cos(b)*inner,sin(b)*inner,0.18)
		var b1 := Vector3(cos(b)*outer,sin(b)*outer,0.18)
		var back := Vector3(0,0,-0.36)
		for quad in [[a0,b0,b1,a1],[a1+back,b1+back,b0+back,a0+back],[a1,b1,b1+back,a1+back],[b0,a0,a0+back,b0+back]]:
			for k: int in [0,1,2,0,2,3]:
				var v: Vector3 = quad[k]
				st.set_uv(Vector2(v.x,v.y))
				st.add_vertex(v)
	st.generate_normals()
	return st.commit()
func reset() -> void:
	for c in chunks:
		remove_child(c)
		c.queue_free()
	chunks.clear()
	next_index = 0
	last_distance = 0.0
	stage = 0
	for i in COUNT:
		var c := Node3D.new()
		c.name = "Track_%02d" % i
		add_child(c)
		chunks.append(c)
		fill_chunk(c, i)
		c.position.z = 9.0 - i * LENGTH
		next_index += 1
func zone_at(d: float) -> int:
	return int(floor(maxf(d,0.0)/280.0)) % STAGES.size()
func update_track(distance: float) -> void:
	var delta := maxf(0.0,distance-last_distance)
	last_distance = distance
	stage = zone_at(distance)
	for c in chunks:
		c.position.z += delta
		if c.position.z > LENGTH + 12.0:
			var farthest := 0.0
			for other in chunks:
				farthest = minf(farthest,other.position.z)
			c.position.z = farthest - LENGTH
			fill_chunk(c,next_index)
			next_index += 1
func add(batches: Dictionary, mesh_key: String, mat_key: String, p: Vector3, scale_: Vector3 = Vector3.ONE, yaw: float = 0.0, tilt: float = 0.0) -> void:
	var basis := Basis.from_euler(Vector3(0,yaw,tilt)).scaled_local(scale_)
	var key := mesh_key + "|" + mat_key
	if not batches.has(key):
		batches[key] = []
	batches[key].append(Transform3D(basis,p))
func flush(c: Node3D, batches: Dictionary) -> void:
	var total := 0
	for key: String in batches:
		var split := key.split("|")
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = meshes[split[0]]
		var transforms: Array = batches[key]
		mm.instance_count = transforms.size()
		for i in transforms.size():
			mm.set_instance_transform(i,transforms[i])
		var mi := MultiMeshInstance3D.new()
		mi.name = key.replace("|","_")
		mi.multimesh = mm
		mi.material_override = materials[split[1]]
		if split[1] in ["water","paving","earth"]:
			mi.layers=2
		if split[1] in ["water","flame","grass","flower"] or split[0] in ["arch"]:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		c.add_child(mi)
		total += transforms.size()
	stats.instances = total
func fill_chunk(c: Node3D, index: int) -> void:
	for child in c.get_children():
		c.remove_child(child)
		child.queue_free()
	rng.seed = rng_seed + index*193
	var zone := zone_at(index * LENGTH)
	var b: Dictionary = {}
	var ground := "earth" if zone == 1 else "paving"
	add(b,"cube",ground,Vector3(0,-0.28,-LENGTH/2),Vector3(8.2,.48,LENGTH))
	# Edge coping and inlaid stone stripes frame the three lanes without UI markers.
	for side: int in [-1,1]:
		add(b,"cube","stone",Vector3(side*4.3,-.05,-LENGTH/2),Vector3(.34,.17,LENGTH))
		if zone == 0:
			add(b,"cube","earth",Vector3(side*10.4,-.3,-LENGTH/2),Vector3(12.0,.5,LENGTH))
			for j in 3:
				building(b,side,-4.0-j*8.0,rng.randi_range(0,2),rng.randf_range(0.96,1.22))
			if index % 3 == 0:
				temple(b,side*12.8,-12.0,1.35)
			for j in 3:
				pot(b,side*4.95,-2.7-j*8.0)
		elif zone == 1:
			add(b,"cube","earth",Vector3(side*12.5,-.35,-LENGTH/2),Vector3(16.0,.6,LENGTH))
			for j in 5:
				tree(b,side*rng.randf_range(5.1,9.5),-2.0-j*5.0,rng.randf_range(.8,1.35))
				tree(b,side*rng.randf_range(12.0,17.0),-1.0-j*5.0,rng.randf_range(1.2,1.7))
			for j in 22:
				add(b,"cone","grass",Vector3(side*rng.randf_range(4.8,10.0),.18,-rng.randf_range(0,LENGTH)),Vector3(.35,.45,.35),rng.randf()*TAU)
			if index%3==0:
				temple(b,side*11.0,-13.0,.80)
		else:
			if side == -1:
				add(b,"cube","earth",Vector3(-11.0,-.3,-LENGTH/2),Vector3(13,.5,LENGTH))
				for j in 3:
					building(b,side,-4.0-j*8.0,1,1.0)
				if index%2==0:
					temple(b,-13.0,-12.0,1.6)
			else:
				for step in 4:
					add(b,"cube","stone",Vector3(4.9+step*1.1,-.22-step*.27,-LENGTH/2),Vector3(1.1,.45,LENGTH))
				add(b,"cube","water",Vector3(20.0,-1.22,-LENGTH/2),Vector3(24.0,.04,LENGTH))
				for j in 5:
					var z := -2.0-j*5.0
					add(b,"column","stone",Vector3(4.65,.65,z),Vector3(.31,1.3,.31))
					add(b,"ball","gold",Vector3(4.65,1.38,z),Vector3(.38,.38,.38))
					diya(b,4.65,z,1.56)
				if index%2==0:
					add(b,"cube","stone",Vector3(8.5,-.45,-12.0),Vector3(4.4,.35,3.3))
					for x in [7.1,9.9]:
						for z in [-13.2,-10.8]:
							add(b,"pillar","stone",Vector3(x,1.2,z),Vector3(.45,3.0,.45))
					add(b,"cube","cream",Vector3(8.5,2.78,-12.0),Vector3(4.2,.3,3.0))
					add(b,"cone","rose",Vector3(8.5,3.47,-12.0),Vector3(3.5,1.4,2.7))
	# small stone borders broken up with brass lamp stands
	for j in 4:
		var z := -3.0-j*6.0
		if zone != 1:
			diya(b,-4.1,z,.13)
			if zone == 0:
				diya(b,4.1,z,.13)
	flush(c,b)
func building(b: Dictionary, side: int,z: float, variant: int, s: float) -> void:
	var x := side * 7.5
	var h := 4.5*s
	var col := ["stone","cream","rose"][variant] as String
	add(b,"cube",col,Vector3(x,h/2-.1,z),Vector3(5.3,h,7.55))
	var face := side*4.82
	var yaw := -side*PI/2.0
	for y in [0.3,2.48*s,h-.18]:
		add(b,"cube","stone",Vector3(x,y,z),Vector3(5.7,.18,7.85))
	for j in 3:
		var zz := z-2.45+j*2.45
		var p := Vector3(face,1.34,zz)
		add(b,"cube","dark",p,Vector3(.06,1.83,1.1))
		add(b,"arch","stone",Vector3(face-side*.13,1.85,zz),Vector3(.82,.88,.38),yaw)
		for off: int in [-1,1]:
			add(b,"pillar","stone",Vector3(face-side*.14,1.04,zz+off*.71),Vector3(.21,1.65,.21))
		var uy := 3.45*s
		add(b,"cube","dark",Vector3(face,uy,zz),Vector3(.07,1.02,1.12))
		add(b,"arch","stone",Vector3(face-side*.1,uy+.4,zz),Vector3(.66,.55,.4),yaw)
		add(b,"cube","stone",Vector3(face-side*.25,uy-.48,zz),Vector3(.7,.16,1.55))
		for k in 5:
			add(b,"cube","wood",Vector3(face-side*.14,uy,zz-.47+k*.235),Vector3(.13,.9,.065))
		add(b,"cube","wood",Vector3(face-side*.13,uy,zz),Vector3(.13,.07,1.1))
	add(b,"cube","cream",Vector3(x,h+.25,z),Vector3(5.78,.33,7.85))
	for j in 7:
		add(b,"cube","stone",Vector3(face,h+.62,z-3.3+j*1.1),Vector3(.43,.48,.55))
	if variant==2:
		add(b,"cube","wood",Vector3(face-side*.65,2.38,z),Vector3(1.7,.16,3.3),0.0,side*.17)
func temple(b: Dictionary,x: float,z: float,s: float) -> void:
	add(b,"cube","stone",Vector3(x,1.85*s,z),Vector3(4.8,3.7,4.8)*s)
	for j in 7:
		var rad := (4.4-j*.49)*s
		add(b,"cube","cream",Vector3(x,(3.8+j*.5)*s,z),Vector3(rad,.32*s,rad))
		for side: int in [-1,1]:
			for k in 3:
				add(b,"pillar","stone",Vector3(x+side*(rad*.46),(3.9+j*.5)*s,z+(k-1)*rad*.30),Vector3(.24,.42,.24)*s)
	add(b,"cone","rose",Vector3(x,7.7*s,z),Vector3(1.42,1.55,1.42)*s)
	add(b,"ball","gold",Vector3(x,8.49*s,z),Vector3(.56,.56,.56)*s)
	add(b,"column","gold",Vector3(x,8.98*s,z),Vector3(.05,1.0,.05)*s)
	add(b,"cube","flag",Vector3(x+.41*s,9.25*s,z),Vector3(.84,.32,.055)*s)
func tree(b: Dictionary,x: float,z: float,s: float) -> void:
	add(b,"pillar","wood",Vector3(x,2.2*s,z),Vector3(.67,4.5,.67)*s)
	for j in 5:
		var a := j*TAU/5.0+rng.randf()*.3
		var offset := Vector3(cos(a)*1.25,3.6+sin(a)*.25,sin(a)*1.25)*s
		add(b,"pillar","wood",Vector3(x,2.8*s,z)+offset*Vector3(.35,.18,.35),Vector3(.32,2.6,.32)*s,-a,1.0)
		for k in 3:
			var p := Vector3(x,0,z)+offset+Vector3(cos(k*TAU/3)*.7,.5+k*.4,sin(k*TAU/3)*.7)*s
			add(b,"leaves","green" if k%2==0 else "leaf",p,Vector3(2.6,1.7,2.3)*s,a)
	add(b,"leaves","leaf",Vector3(x,5.3*s,z),Vector3(3.1,2.0,2.8)*s)
func pot(b: Dictionary,x: float,z: float) -> void:
	add(b,"pot","clay",Vector3(x,.34,z),Vector3(.9,1.12,.9))
	add(b,"bowl","clay",Vector3(x,.73,z),Vector3(.58,.47,.58))
	for j in 5:
		add(b,"leaves","green",Vector3(x+cos(j*TAU/5)*.21,1.0,z+sin(j*TAU/5)*.21),Vector3(.39,.65,.36))
		add(b,"ball","flower",Vector3(x+cos(j*TAU/5)*.28,1.27,z+sin(j*TAU/5)*.28),Vector3(.21,.21,.21))
func diya(b: Dictionary,x: float,z: float,y: float) -> void:
	add(b,"bowl","clay",Vector3(x,y,z),Vector3(.34,.32,.34))
	add(b,"ball","flame",Vector3(x,y+.14,z),Vector3(.095,.23,.095))
