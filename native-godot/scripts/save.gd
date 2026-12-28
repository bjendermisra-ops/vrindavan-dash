extends RefCounted
const PATH := "user://divine_trails.cfg"
var best := 0
var bank := 0
var runs := 0
var missions := 0
var quality := 1
var sound := true
func read() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(PATH)!=OK:
		return
	best=maxi(0,int(cfg.get_value("progress","best",0)))
	bank=maxi(0,int(cfg.get_value("progress","coins",0)))
	runs=maxi(0,int(cfg.get_value("progress","runs",0)))
	missions=maxi(0,int(cfg.get_value("progress","missions",0)))
	quality=clampi(int(cfg.get_value("settings","quality",1)),0,2)
	sound=bool(cfg.get_value("settings","sound",true))
func write() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("progress","best",best)
	cfg.set_value("progress","coins",bank)
	cfg.set_value("progress","runs",runs)
	cfg.set_value("progress","missions",missions)
	cfg.set_value("settings","quality",quality)
	cfg.set_value("settings","sound",sound)
	var result := cfg.save(PATH+".tmp")
	if result == OK:
		DirAccess.rename_absolute(PATH+".tmp",PATH)
func finish(run) -> void:
	best=maxi(best,run.score)
	runs+=1
	bank+=run.collected
	if run.won: missions+=1
	write()
