extends Node
## Original short non-musical synthesized feedback sounds (no background music).
var enabled := true
var player: AudioStreamPlayer
var clips: Dictionary={}
func _ready() -> void:
	player=AudioStreamPlayer.new()
	add_child(player)
	clips.coin=make_clip(.085,960,1720)
	clips.jump=make_clip(.15,340,620)
	clips.hit=make_clip(.22,170,48)
	clips.power=make_clip(.25,470,870)
func make_clip(duration: float, f0: float, f1: float) -> AudioStreamWAV:
	var samples:=PackedByteArray()
	var rate:=22050
	var n:=int(duration*rate)
	samples.resize(n*2)
	var phase:=0.0
	for i in n:
		var t:=float(i)/n
		phase+=TAU*lerpf(f0,f1,t)/rate
		var envelope:=minf(t*17.0,1.0)*pow(1.0-t,2.5)
		var val:=int(sin(phase)*envelope*6500)
		samples.encode_s16(i*2,val)
	var wav:=AudioStreamWAV.new()
	wav.format=AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate=rate
	wav.data=samples
	return wav
func play(kind: String) -> void:
	if enabled and clips.has(kind):
		player.stream=clips[kind]
		player.play()
