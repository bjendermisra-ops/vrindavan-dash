extends Node3D
const Track := preload("res://scripts/world.gd")
const Props := preload("res://scripts/props.gd")
const RunState := preload("res://scripts/run_state.gd")
const Save := preload("res://scripts/save.gd")
const Feedback := preload("res://scripts/sfx.gd")
const HeroModel := preload("res://assets/krishna.glb")
const GOLD := Color("#f8d58a")
const CREAM := Color("#fff3d6")
const INK := Color("#102b29")
const MUTED := Color("#bbd0bf")
var world: Node3D
var props: Node3D
var hero: Node3D
var anim: AnimationPlayer
var aura: MeshInstance3D
var cam: Camera3D
var sun: DirectionalLight3D
var env: Environment
var sky: ProceduralSkyMaterial
var audio: Node
var run = RunState.new()
var save = Save.new()
var mode := "menu"
var clock := 0.0
var animation := ""
var touch_origin := Vector2.ZERO
var touch_id := -1
var dragging := false
var last_stage := -1
var transition := 0.0
var last_coins := 0
var last_powers := 0
var settled := false
var ui: Control
var menu: Control
var hud: Control
var modal: Control
var result: Control
var settings: Control
var toast: Label
var title_label: Label
var status_label: Label
var score_label: Label
var distance_label: Label
var coin_label: Label
var power_label: Label
var best_label: Label
var result_score: Label
var result_detail: Label
var result_title: Label
var quality_label: Label
var sound_btn: Button
var mission_label: Label
var fps_label: Label
var paused_from := "running"
var reflection_view: SubViewport
var reflection_camera: Camera3D
var dark_style: StyleBoxFlat
var started := false
var effects: GPUParticles3D
func _ready() -> void:
	save.read()
	setup_lighting()
	world=Track.new()
	add_child(world)
	props=Props.new()
	add_child(props)
	props.setup(world)
	hero=HeroModel.instantiate()
	hero.name="Kanha"
	add_child(hero)
	hero.scale=Vector3.ONE*1.18
	anim=find_animation(hero)
	if anim:
		for name in anim.get_animation_list():
			if name=="Idle" or name=="Run" or name=="Slide":
				anim.get_animation(name).loop_mode=Animation.LOOP_LINEAR
	var mat:=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=Color(.20,.80,1.0,.15)
	mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	mat.emission_enabled=true
	mat.emission=Color(.19,.7,1.0)
	var sm:=SphereMesh.new()
	sm.radius=1.0
	sm.height=2.0
	sm.radial_segments=24
	sm.rings=12
	aura=MeshInstance3D.new()
	aura.mesh=sm
	aura.material_override=mat
	aura.scale=Vector3(.65,1.27,.65)
	aura.position.y=1.05
	aura.visible=false
	hero.add_child(aura)
	setup_particles()
	cam=Camera3D.new()
	cam.fov=56
	cam.near=.10
	cam.far=180.0
	add_child(cam)
	cam.current=true
	setup_reflection()
	audio=Feedback.new()
	add_child(audio)
	audio.enabled=save.sound
	setup_ui()
	apply_quality()
	show_menu()
	started=true
func setup_reflection() -> void:
	reflection_view=SubViewport.new()
	reflection_view.world_3d=get_world_3d()
	reflection_view.size=Vector2i(256,456)
	reflection_view.render_target_update_mode=SubViewport.UPDATE_DISABLED
	add_child(reflection_view)
	reflection_camera=Camera3D.new()
	reflection_camera.cull_mask=1
	reflection_camera.near=.15
	reflection_camera.far=100
	reflection_view.add_child(reflection_camera)
	reflection_camera.current=true
	world.river_mat.set_shader_parameter("reflection_tex",reflection_view.get_texture())
func update_reflection() -> void:
	var enabled: bool=save.quality==2 and mode=="running" and world.stage==2
	world.river_mat.set_shader_parameter("use_planar",enabled)
	reflection_view.render_target_update_mode=SubViewport.UPDATE_ALWAYS if enabled else SubViewport.UPDATE_DISABLED
	if not enabled: return
	var screen_size:=get_viewport().get_visible_rect().size
	reflection_view.size=Vector2i(maxi(64,int(screen_size.x*.42)),maxi(64,int(screen_size.y*.42)))
	var water_y: float=-1.2
	var p:=cam.global_position
	p.y=water_y*2.0-p.y
	var forward: Vector3=-cam.global_transform.basis.z
	forward.y=-forward.y
	reflection_camera.global_position=p
	reflection_camera.look_at(p+forward,Vector3.UP)
	reflection_camera.fov=cam.fov
func find_animation(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer: return n
	for c in n.get_children():
		var a:=find_animation(c)
		if a: return a
	return null
func setup_lighting() -> void:
	env=Environment.new()
	env.background_mode=Environment.BG_SKY
	var sk:=Sky.new()
	sky=ProceduralSkyMaterial.new()
	sky.sky_top_color=Color("#3497a1")
	sky.sky_horizon_color=Color("#ffdfae")
	sky.ground_bottom_color=Color("#746a4e")
	sky.ground_horizon_color=Color("#e8c497")
	sky.sun_angle_max=14.0
	sky.sun_curve=.13
	sk.sky_material=sky
	env.sky=sk
	env.ambient_light_source=Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution=.75
	env.ambient_light_energy=.72
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure=1.15
	env.fog_enabled=true
	env.fog_light_color=Color("#d9c9a5")
	env.fog_density=.010
	env.fog_sun_scatter=.22
	env.glow_enabled=true
	env.glow_intensity=.45
	env.glow_bloom=.06
	env.glow_hdr_threshold=1.15
	var we:=WorldEnvironment.new()
	we.environment=env
	add_child(we)
	sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-38,-35,0)
	sun.light_color=Color("#ffe1ac")
	sun.light_energy=1.45
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=55.0
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.shadow_normal_bias=.6
	add_child(sun)
	var fill:=DirectionalLight3D.new()
	fill.rotation_degrees=Vector3(-18,135,0)
	fill.light_color=Color("#96caf0")
	fill.light_energy=.30
	add_child(fill)
func setup_particles() -> void:
	effects=GPUParticles3D.new()
	effects.amount=48
	effects.lifetime=.8
	effects.explosiveness=.85
	effects.one_shot=true
	effects.emitting=false
	var p:=ParticleProcessMaterial.new()
	p.direction=Vector3(0,1,0)
	p.spread=160.0
	p.initial_velocity_min=.7
	p.initial_velocity_max=2.8
	p.gravity=Vector3(0,-2,0)
	p.scale_min=.35
	p.scale_max=1.0
	p.color=Color("#f6c46a")
	effects.process_material=p
	var sm:=SphereMesh.new()
	sm.radius=.055
	sm.height=.11
	sm.radial_segments=8
	sm.rings=4
	var m:=StandardMaterial3D.new()
	m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color=GOLD
	m.emission_enabled=true
	m.emission=GOLD
	sm.material=m
	effects.draw_pass_1=sm
	add_child(effects)
func play_anim(name: String) -> void:
	if not anim or animation==name or not anim.has_animation(name):
		return
	animation=name
	anim.play(name,.13)
func set_scene_stage(stage: int, instant: bool=false) -> void:
	if stage==last_stage: return
	last_stage=stage
	var colors: Array[Color]=[Color("#ead1a5"),Color("#8cb4a0"),Color("#e3b78c")]
	var tops: Array[Color]=[Color("#419eaa"),Color("#4d9c97"),Color("#707cae")]
	var sun_colors: Array[Color]=[Color("#ffe1ac"),Color("#fff0be"),Color("#ffd294")]
	if instant:
		env.fog_light_color=colors[stage]
		sky.sky_horizon_color=colors[stage]
		sky.sky_top_color=tops[stage]
		sun.light_color=sun_colors[stage]
	else:
		var tween:=create_tween().set_parallel(true)
		tween.tween_property(env,"fog_light_color",colors[stage],2.5)
		tween.tween_property(sky,"sky_horizon_color",colors[stage],2.5)
		tween.tween_property(sky,"sky_top_color",tops[stage],2.5)
		tween.tween_property(sun,"light_color",sun_colors[stage],2.5)
		show_toast(Track.STAGES[stage].to_upper(),2.8)
		transition=1.0
	status_label.text=Track.STAGES[stage].to_upper()
func show_toast(message: String, duration: float=2.0) -> void:
	toast.text=message
	toast.modulate.a=1.0
	toast.visible=true
	# timer tracked by node metadata to avoid stale tween races
	toast.set_meta("until",clock+duration)
func show_menu() -> void:
	mode="menu"
	touch_id=-1
	dragging=false
	update_reflection()
	menu.show()
	hud.hide()
	modal.hide()
	result.hide()
	settings.hide()
	toast.hide()
	world.reset()
	props.clear()
	hero.position=Vector3.ZERO
	hero.rotation=Vector3.ZERO
	hero.scale=Vector3.ONE*1.18
	aura.hide()
	play_anim("Idle")
	best_label.text="%s  BEST     •     %s  LOTUS COINS" % [save.best,save.bank]
	last_stage=-1
	set_scene_stage(0,true)
	cam.position=Vector3(2.25,2.0,-4.1)
	cam.look_at(Vector3(0,1.35,0))
func begin(mission: bool=false) -> void:
	mode="running"
	menu.hide()
	hud.show()
	result.hide()
	modal.hide()
	settings.hide()
	settled=false
	run.reset(int(Time.get_ticks_msec())%2000000000,mission)
	world.reset()
	props.clear()
	last_coins=0
	last_powers=0
	hero.position=Vector3.ZERO
	hero.rotation=Vector3.ZERO
	aura.hide()
	cam.position=Vector3(0,3.1,5.65)
	cam.look_at(Vector3(0,1.12,-4.2))
	last_stage=-1
	set_scene_stage(0,true)
	play_anim("Run")
	show_toast("SWIPE TO DODGE  •  UP TO JUMP  •  DOWN TO SLIDE",4.0)
	mission_label.text="500 M JOURNEY" if mission else "ENDLESS JOURNEY"
	update_hud()
func pause() -> void:
	if mode!="running": return
	paused_from=mode
	mode="paused"
	touch_id=-1
	dragging=false
	update_reflection()
	modal.show()
	if anim: anim.pause()
func resume() -> void:
	if mode=="paused":
		mode=paused_from
		modal.hide()
		if anim: anim.play()
func _notification(what: int) -> void:
	if what==NOTIFICATION_APPLICATION_PAUSED or what==NOTIFICATION_APPLICATION_FOCUS_OUT:
		if started and mode=="running": pause()
	if what==NOTIFICATION_WM_GO_BACK_REQUEST:
		if mode=="running": pause()
		elif mode=="paused": resume()
		elif mode!="menu": show_menu()
func finish() -> void:
	if settled: return
	settled=true
	mode="result"
	update_reflection()
	save.finish(run)
	hud.hide()
	result.show()
	toast.hide()
	play_anim("Idle")
	audio.play("power" if run.won else "hit")
	result_title.text="JOURNEY COMPLETE" if run.won else "JOURNEY ENDED"
	result_score.text=str(run.score)
	result_detail.text="%d m  •  %d lotus coins\nPersonal best  %d" % [int(run.distance),run.collected,save.best]
func dispatch(action: String) -> void:
	if mode!="running": return
	run.action(action)
	if action=="jump" and run.vy>0.0: audio.play("jump")
func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_LEFT, KEY_A: dispatch("left")
			KEY_RIGHT, KEY_D: dispatch("right")
			KEY_UP, KEY_W, KEY_SPACE: dispatch("jump")
			KEY_DOWN, KEY_S: dispatch("slide")
			KEY_ESCAPE, KEY_P:
				if mode=="running": pause()
				elif mode=="paused": resume()
				elif mode=="settings": show_menu()
			KEY_ENTER:
				if mode=="menu": begin(false)
	if mode!="running": return
	if event is InputEventScreenTouch:
		if event.pressed and touch_id==-1:
			touch_id=event.index
			touch_origin=event.position
			dragging=true
		elif not event.pressed and touch_id==event.index:
			if dragging: swipe(event.position-touch_origin)
			touch_id=-1
			dragging=false
	elif event is InputEventScreenDrag and event.index==touch_id and dragging:
		if (event.position-touch_origin).length()>maxf(50.0,get_viewport().get_visible_rect().size.x*.085):
			swipe(event.position-touch_origin)
			dragging=false
	elif event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		if event.pressed:
			touch_origin=event.position
			dragging=true
		elif dragging:
			swipe(event.position-touch_origin)
			dragging=false
func swipe(delta: Vector2) -> void:
	if delta.length()<35.0: return
	if absf(delta.x)>absf(delta.y): dispatch("right" if delta.x>0 else "left")
	else: dispatch("slide" if delta.y>0 else "jump")
func _physics_process(delta: float) -> void:
	if not started or mode!="running": return
	run.tick(minf(delta,.05))
	world.update_track(run.distance)
	props.frame(run,clock)
	if run.collected>last_coins:
		last_coins=run.collected
		audio.play("coin")
		effects.position=Vector3(run.x,run.y+1.0,-.2)
		effects.restart()
		effects.emitting=true
	var powers:=int(run.shield>0)+int(run.magnet>0)+int(run.glide>0)
	if powers>last_powers:
		audio.play("power")
		show_toast("DIVINE POWER",1.3)
	last_powers=powers
	if not run.alive:
		finish()
func _process(delta: float) -> void:
	if not started: return
	if mode!="paused":
		clock+=delta
	if toast.visible and clock>float(toast.get_meta("until",0.0)):
		toast.modulate.a=move_toward(toast.modulate.a,0.0,delta*3)
		if toast.modulate.a<=0.0: toast.hide()
	if mode=="menu" or mode=="settings":
		cam.position=Vector3(2.45+.3*sin(clock*.38),2.05,-4.25+.18*cos(clock*.38))
		cam.look_at(Vector3(0,1.36,0))
		return
	if mode!="running": return
	set_scene_stage(world.stage)
	transition=move_toward(transition,0.0,delta*.8)
	hero.position.x=run.x
	hero.position.y=run.y-.31 if run.slide>0 else run.y
	hero.rotation.z=lerpf(hero.rotation.z,clampf((run.x-RunState.LANES[run.lane])*.12,-.23,.23),minf(1.0,delta*12))
	aura.visible=run.shield>0.0
	if run.slide>0.0: play_anim("Slide")
	elif run.y>.15: play_anim("Jump")
	else: play_anim("Run")
	if anim:
		anim.speed_scale=clampf(run.speed/11.0,.82,1.8) if animation=="Run" else 1.0
	var new_cam:=Vector3(run.x*.36,3.15+run.y*.27,5.7+run.speed*.032)
	if run.bump>0: new_cam.x+=sin(clock*67)*.10
	cam.position=cam.position.lerp(new_cam,minf(1.0,delta*5.2))
	cam.fov=lerpf(cam.fov,57.0+run.speed*.43+transition*4.0,minf(1.0,delta*2.5))
	cam.look_at(Vector3(run.x*.22,1.05+run.y*.13,-4.8))
	update_reflection()
	update_hud()
func update_hud() -> void:
	score_label.text="%07d" % run.score
	distance_label.text="%d m" % int(run.distance)
	coin_label.text="✦  %d" % run.collected
	var text_: Array[String]=[]
	if run.shield>0: text_.append("SHIELD  %ds" % ceili(run.shield))
	if run.magnet>0: text_.append("MAGNET  %ds" % ceili(run.magnet))
	if run.glide>0: text_.append("GLIDE  %ds" % ceili(run.glide))
	power_label.text="   •   ".join(text_)
	power_label.visible=not text_.is_empty()
	if run.mission: mission_label.text="%d / 500 M" % mini(500,int(run.distance))
	fps_label.text="%d FPS" % Engine.get_frames_per_second()
func style(bg: Color, border: Color=Color.TRANSPARENT, radius: int=20, margin: int=18) -> StyleBoxFlat:
	var s:=StyleBoxFlat.new()
	s.bg_color=bg
	s.border_color=border
	s.set_border_width_all(1 if border.a>0 else 0)
	s.set_corner_radius_all(radius)
	s.content_margin_left=margin
	s.content_margin_right=margin
	s.content_margin_top=margin
	s.content_margin_bottom=margin
	return s
func label(text_: String,size_: int,col: Color=CREAM,align: int=HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l:=Label.new()
	l.text=text_
	l.add_theme_font_size_override("font_size",size_)
	l.add_theme_color_override("font_color",col)
	l.horizontal_alignment=align
	l.add_theme_color_override("font_shadow_color",Color(0,0,0,.6))
	l.add_theme_constant_override("shadow_offset_y",2)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return l
func button(text_: String,primary: bool, cb: Callable, h: float=76) -> Button:
	var b:=Button.new()
	b.text=text_
	b.custom_minimum_size=Vector2(110,h)
	b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	b.add_theme_font_size_override("font_size",26)
	b.add_theme_color_override("font_color",INK if primary else CREAM)
	b.add_theme_color_override("font_hover_color",INK if primary else CREAM)
	b.add_theme_color_override("font_pressed_color",INK if primary else CREAM)
	b.add_theme_stylebox_override("normal",style(GOLD if primary else Color("#24443d"),Color("#dbbf83") if not primary else Color.TRANSPARENT,18,14))
	b.add_theme_stylebox_override("hover",style(Color("#ffe1a7") if primary else Color("#35594c"),Color.TRANSPARENT,18,14))
	b.add_theme_stylebox_override("pressed",style(Color("#d5aa58") if primary else Color("#162e29"),Color.TRANSPARENT,18,14))
	b.add_theme_stylebox_override("focus",style(Color.TRANSPARENT,GOLD,18,14))
	b.pressed.connect(cb)
	return b
func screen() -> Control:
	var c:=Control.new()
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	c.mouse_filter=Control.MOUSE_FILTER_IGNORE
	ui.add_child(c)
	return c
func column(parent: Control, anchors: Vector4, offsets: Vector4, separation: int=13) -> VBoxContainer:
	var v:=VBoxContainer.new()
	v.anchor_left=anchors.x
	v.anchor_top=anchors.y
	v.anchor_right=anchors.z
	v.anchor_bottom=anchors.w
	v.offset_left=offsets.x
	v.offset_top=offsets.y
	v.offset_right=offsets.z
	v.offset_bottom=offsets.w
	v.add_theme_constant_override("separation",separation)
	v.mouse_filter=Control.MOUSE_FILTER_IGNORE
	parent.add_child(v)
	return v
func overlay(parent: Control) -> void:
	var shade:=ColorRect.new()
	shade.color=Color(0.025,.07,.065,.78)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter=Control.MOUSE_FILTER_STOP
	parent.add_child(shade)
func panel_column(parent: Control, y: float=.5) -> VBoxContainer:
	var p:=PanelContainer.new()
	p.anchor_left=.5
	p.anchor_right=.5
	p.anchor_top=y
	p.anchor_bottom=y
	p.offset_left=-300
	p.offset_right=300
	p.offset_top=-235
	p.offset_bottom=235
	p.add_theme_stylebox_override("panel",style(Color("#15382e"),Color("#90764b"),30,30))
	parent.add_child(p)
	var v:=VBoxContainer.new()
	v.add_theme_constant_override("separation",16)
	p.add_child(v)
	return v
func setup_ui() -> void:
	var canvas:=CanvasLayer.new()
	add_child(canvas)
	ui=Control.new()
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	canvas.add_child(ui)
	menu=screen()
	var top:=column(menu,Vector4(0,0,1,0),Vector4(36,42,-36,0),6)
	top.add_child(label("VRINDAVAN",28,GOLD,HORIZONTAL_ALIGNMENT_CENTER))
	var title:=label("VRINDAVAN DASH",51,CREAM,HORIZONTAL_ALIGNMENT_CENTER)
	top.add_child(title)
	top.add_child(label("D I V I N E   T R A I L S",22,GOLD,HORIZONTAL_ALIGNMENT_CENTER))
	var panel:=PanelContainer.new()
	panel.anchor_left=0.0
	panel.anchor_right=1.0
	panel.anchor_top=1.0
	panel.anchor_bottom=1.0
	panel.offset_left=26
	panel.offset_right=-26
	panel.offset_top=-335
	panel.offset_bottom=-24
	panel.add_theme_stylebox_override("panel",style(Color(0.06,.17,.145,.94),Color("#c8ad73"),28,20))
	menu.add_child(panel)
	var mc:=VBoxContainer.new()
	mc.add_theme_constant_override("separation",12)
	panel.add_child(mc)
	best_label=label("",21,GOLD,HORIZONTAL_ALIGNMENT_CENTER)
	mc.add_child(best_label)
	mc.add_child(button("START JOURNEY",true,func():begin(false),76))
	mc.add_child(button("500 M CHALLENGE",false,func():begin(true),65))
	mc.add_child(button("SETTINGS",false,open_settings,60))
	hud=screen()
	var hbox:=HBoxContainer.new()
	hbox.anchor_right=1.0
	hbox.offset_left=26
	hbox.offset_right=-26
	hbox.offset_top=28
	hbox.add_theme_constant_override("separation",12)
	hud.add_child(hbox)
	var hleft:=VBoxContainer.new()
	hleft.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	hbox.add_child(hleft)
	status_label=label("VRINDAVAN GALI",21,GOLD)
	hleft.add_child(status_label)
	score_label=label("0000000",49)
	hleft.add_child(score_label)
	distance_label=label("0 m",23,MUTED)
	hleft.add_child(distance_label)
	var hright:=VBoxContainer.new()
	hbox.add_child(hright)
	coin_label=label("✦  0",31,GOLD,HORIZONTAL_ALIGNMENT_RIGHT)
	hright.add_child(coin_label)
	var pb:=button("Ⅱ",false,pause,65)
	pb.custom_minimum_size.x=83
	hright.add_child(pb)
	var hc:=column(hud,Vector4(0,1,1,1),Vector4(25,-90,-25,-20),5)
	power_label=label("",25,GOLD,HORIZONTAL_ALIGNMENT_CENTER)
	hc.add_child(power_label)
	mission_label=label("ENDLESS JOURNEY",20,CREAM,HORIZONTAL_ALIGNMENT_CENTER)
	hc.add_child(mission_label)
	fps_label=label("",13,MUTED,HORIZONTAL_ALIGNMENT_CENTER)
	hc.add_child(fps_label)
	modal=screen()
	overlay(modal)
	var pc:=panel_column(modal)
	pc.add_child(label("TAKE A BREATH",36,GOLD,HORIZONTAL_ALIGNMENT_CENTER))
	pc.add_child(label("Your journey is safely paused.",22,MUTED,HORIZONTAL_ALIGNMENT_CENTER))
	pc.add_child(button("CONTINUE",true,resume))
	pc.add_child(button("RESTART",false,func():begin(run.mission)))
	pc.add_child(button("MAIN MENU",false,show_menu))
	result=screen()
	overlay(result)
	var rc:=panel_column(result)
	result_title=label("JOURNEY COMPLETE",34,GOLD,HORIZONTAL_ALIGNMENT_CENTER)
	rc.add_child(result_title)
	rc.add_child(label("SCORE",22,MUTED,HORIZONTAL_ALIGNMENT_CENTER))
	result_score=label("0",68,CREAM,HORIZONTAL_ALIGNMENT_CENTER)
	rc.add_child(result_score)
	result_detail=label("",25,MUTED,HORIZONTAL_ALIGNMENT_CENTER)
	rc.add_child(result_detail)
	rc.add_child(button("RUN AGAIN",true,func():begin(run.mission)))
	rc.add_child(button("MAIN MENU",false,show_menu))
	settings=screen()
	overlay(settings)
	var sc:=panel_column(settings)
	sc.add_child(label("SETTINGS",37,GOLD,HORIZONTAL_ALIGNMENT_CENTER))
	quality_label=label("",23,MUTED,HORIZONTAL_ALIGNMENT_CENTER)
	sc.add_child(quality_label)
	var q:=HBoxContainer.new()
	q.add_theme_constant_override("separation",8)
	sc.add_child(q)
	for i in 3:
		var name_: String=["LOW","BALANCED","HIGH"][i]
		q.add_child(button(name_,false,func():set_quality(i),60))
	sound_btn=button("SOUND ON",false,toggle_sound)
	sc.add_child(sound_btn)
	sc.add_child(button("BACK",true,show_menu))
	toast=label("",23,GOLD,HORIZONTAL_ALIGNMENT_CENTER)
	toast.anchor_left=.03
	toast.anchor_right=.97
	toast.anchor_top=.29
	toast.anchor_bottom=.29
	toast.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	ui.add_child(toast)
func open_settings() -> void:
	mode="settings"
	menu.hide()
	settings.show()
	apply_quality()
func set_quality(q: int) -> void:
	save.quality=q
	save.write()
	apply_quality()
func toggle_sound() -> void:
	save.sound=not save.sound
	save.write()
	audio.enabled=save.sound
	apply_quality()
func apply_quality() -> void:
	var scale_: float=[.72,.90,1.0][save.quality]
	get_viewport().scaling_3d_scale=scale_
	sun.shadow_enabled=save.quality>0
	sun.directional_shadow_max_distance=32.0 if save.quality==1 else 55.0
	env.glow_enabled=save.quality>0
	effects.amount=20 if save.quality==0 else 48
	quality_label.text="GRAPHICS  •  "+["BATTERY SAVER","BALANCED","HIGH"][save.quality]
	sound_btn.text="SOUND ON" if save.sound else "SOUND OFF"
