extends SceneTree
const RunState := preload("res://scripts/run_state.gd")
const Main := preload("res://scenes/main.tscn")
var failed:=0
var checks:=0
func check(ok: bool,msg: String) -> void:
	checks+=1
	if not ok:
		failed+=1
		push_error("FAIL "+msg)
	else:
		print("PASS "+msg)
func _initialize() -> void:
	call_deferred("verify")
func verify() -> void:
	var r=RunState.new()
	r.reset(19)
	check(r.rows.size()>20,"procedural rows populated")
	var row_d: Dictionary={}
	for o in r.rows:
		if o.kind in ["pot","gate","cart"]:
			row_d[o.d]=row_d.get(o.d,0)+1
	var safe:=true
	for n in row_d.values():
		if n>=3: safe=false
	check(safe,"every obstacle row has a safe lane")
	r.rows.clear()
	r.next_row=10000
	r.action("left")
	for i in 30:r.tick(1.0/60.0)
	check(absf(r.x+2.35)<.01,"smooth lane motion")
	r.action("jump")
	for i in 15:r.tick(1.0/60.0)
	check(r.y>.8,"jump trajectory")
	for i in 50:r.tick(1.0/60.0)
	check(r.y<.01,"landing")
	r.action("slide")
	check(r.slide>0,"slide active")
	r.add("coin",0,r.distance+.1)
	r.tick(.03)
	check(r.collected==1,"coin collect")
	r.shield=5.0
	r.add("cart",0,r.distance+.14)
	r.tick(.03)
	check(r.alive and r.shield==0,"shield absorbs collision")
	r.add("cart",0,r.distance+.14)
	r.tick(.03)
	check(not r.alive,"collision ends run")
	r.reset(99,true)
	r.rows.clear()
	r.next_row=10000
	r.distance=499.95
	r.tick(.04)
	check(r.won and not r.alive,"mission completion")
	var scene=Main.instantiate()
	root.add_child(scene)
	await process_frame
	check(scene.started and scene.mode=="menu","native scene initialized")
	check(scene.anim!=null,"GLB AnimationPlayer imported")
	var clips:=true
	for c in ["Idle","Run","Jump","Slide"]:
		if not scene.anim.has_animation(c): clips=false
	check(clips,"all 4 animation clips present")
	check(scene.world.chunks.size()==8,"bounded track pool")
	check(scene.world.stats.instances>0,"GPU instanced world generated")
	scene.begin(false)
	check(scene.mode=="running" and scene.hud.visible,"play starts")
	scene.dispatch("right")
	for i in 25:
		scene._physics_process(.0166667)
	check(scene.run.x>2.0,"input reaches simulation")
	scene.pause()
	var old: float=scene.run.distance
	scene._physics_process(.0166667)
	check(scene.run.distance==old and scene.mode=="paused","pause freezes simulation")
	scene.resume()
	check(scene.mode=="running","resume restores play")
	scene.run.rows.clear()
	scene.run.next_row=10000
	for i in 80:
		scene.world.update_track(float(i)*8.0)
	check(scene.world.stage==2 and scene.world.chunks.size()==8,"recycled world reached Yamuna")
	scene.set_scene_stage(2,true)
	scene.run.shield=2.0
	scene._process(.016)
	check(scene.aura.visible,"shield visual")
	scene.run.alive=false
	scene.finish()
	check(scene.mode=="result" and scene.result.visible,"game-over UI")
	scene.show_menu()
	check(scene.mode=="menu" and scene.world.stage==0,"restart resets world")
	scene.audio.player.stop()
	await create_timer(.12).timeout
	scene.queue_free()
	await process_frame
	print("SMOKE: %d checks, %d failures" % [checks,failed])
	quit(1 if failed else 0)
