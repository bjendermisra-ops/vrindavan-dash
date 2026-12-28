extends RefCounted
## Deterministic runner logic, independent of Godot's rendering tree.
const LANES := [-2.35, 0.0, 2.35]
const MAX_SPEED := 22.0
const POWER_TIME := 10.0
var distance := 0.0
var speed := 9.0
var lane := 1
var x := 0.0
var y := 0.0
var vy := 0.0
var slide := 0.0
var collected := 0
var score := 0
var shield := 0.0
var magnet := 0.0
var glide := 0.0
var alive := true
var mission := false
var won := false
var next_row := 19.0
var rows: Array[Dictionary] = []
var rng := RandomNumberGenerator.new()
var next_id := 0
var bump := 0.0
var last_hit := ""
func reset(seed_: int, mission_: bool = false) -> void:
	distance = 0.0
	speed = 9.0
	lane = 1
	x = 0.0
	y = 0.0
	vy = 0.0
	slide = 0.0
	collected = 0
	score = 0
	shield = 0.0
	magnet = 0.0
	glide = 0.0
	bump = 0.0
	alive = true
	won = false
	mission = mission_
	next_row = 18.0
	next_id = 0
	rows.clear()
	rng.seed = seed_
	extend()
func action(input: String) -> void:
	if not alive:
		return
	match input:
		"left":
			lane = maxi(0,lane-1)
		"right":
			lane = mini(2,lane+1)
		"jump":
			if y <= 0.005 and slide <= 0.0:
				vy = 8.4
		"slide":
			if y > 0.05:
				vy = minf(vy,-10.0)
			else:
				slide = 1.05
func add(kind: String, lane_: int, d: float) -> void:
	rows.append({"id":next_id,"kind":kind,"lane":lane_,"d":d,"done":false})
	next_id += 1
func extend() -> void:
	while next_row < distance + 145.0:
		var blocked := rng.randi_range(0,2)
		var clear_lane := (blocked+1+rng.randi_range(0,1))%3
		var kind := "pot" if rng.randf()<0.65 else "gate"
		if next_row < 35.0:
			kind = "pot"
		add(kind,blocked,next_row)
		if next_row > 65.0 and rng.randf()<0.40:
			var second := 3-blocked-clear_lane
			add("cart",second,next_row)
		for j in 4:
			add("coin",clear_lane,next_row-3.4+j*1.9)
		if next_row > 42.0 and rng.randf()<0.20:
			var powers := ["shield","magnet","glide"]
			add(powers[rng.randi_range(0,2)],clear_lane,next_row+5.0)
		next_row += rng.randf_range(12.0,16.0)
func tick(dt: float) -> void:
	if not alive:
		return
	var old_distance := distance
	speed = minf(MAX_SPEED,9.0+distance*.017)
	distance += speed*dt
	x = move_toward(x,LANES[lane],14.5*dt)
	slide = maxf(0,slide-dt)
	shield = maxf(0,shield-dt)
	magnet = maxf(0,magnet-dt)
	glide = maxf(0,glide-dt)
	bump = maxf(0,bump-dt)
	if glide > 0.0:
		y = move_toward(y,2.4,5.0*dt)
		vy = 0.0
	elif y > 0.0 or vy>0.0:
		vy -= 23.0*dt
		y += vy*dt
		if y<=0.0:
			y=0.0
			vy=0.0
	for o in rows:
		if o.done:
			continue
		var kind: String = o.kind
		var dx: float = absf(x-LANES[o.lane])
		var forward: float = o.d-distance
		if kind=="coin" and magnet>0 and absf(forward)<4.0:
			o.done=true
			collected+=1
			continue
		if old_distance-0.52 <= o.d and distance+0.52 >= o.d and dx < 0.94:
			o.done=true
			match kind:
				"coin": collected+=1
				"shield": shield=POWER_TIME
				"magnet": magnet=POWER_TIME
				"glide": glide=6.0
				"pot":
					if y<0.86: hit(kind)
				"gate":
					if slide<=0.0 and y<1.95: hit(kind)
				"cart":
					if y<1.8: hit(kind)
		elif forward < -1.2:
			o.done=true
		if not alive:
			break
	rows = rows.filter(func(o: Dictionary) -> bool: return o.d >= distance-8.0)
	extend()
	score = int(distance*2)+collected*15
	if mission and distance >= 500 and alive:
		won=true
		alive=false
func hit(kind: String) -> void:
	last_hit=kind
	if shield>0.0:
		shield=0.0
		bump=0.32
	else:
		alive=false
