shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
uniform vec4 deep : source_color = vec4(0.035,0.21,0.22,1.0);
uniform vec4 shallow : source_color = vec4(0.17,0.40,0.34,1.0);
uniform sampler2D reflection_tex : filter_linear, repeat_disable;
uniform bool use_planar = false;
varying vec3 world_position;
void vertex(){
	world_position = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz;
}
void fragment(){
	vec2 p=world_position.xz;
	float w=sin(p.x*2.8+p.y*1.6+TIME*1.1)*0.04+sin(p.x*4.2-p.y*3.1-TIME*1.7)*0.025;
	vec3 ripple = normalize(vec3(cos(p.x*2.8+p.y*1.6+TIME*1.1)*0.18, sin(p.y*3.1-p.x*4.2+TIME*1.7)*0.13, 1.0));
	NORMAL_MAP = ripple * 0.5 + 0.5;
	NORMAL_MAP_DEPTH=0.36;
	float fresnel=pow(1.0-clamp(dot(normalize(NORMAL),normalize(VIEW)),0.0,1.0),3.0);
	ALBEDO=mix(deep.rgb,shallow.rgb,clamp(fresnel+w,0.0,1.0));
	if(use_planar){
		vec2 uv=vec2(SCREEN_UV.x,1.0-SCREEN_UV.y)+ripple.xy*0.017;
		vec3 reflection=texture(reflection_tex,clamp(uv,vec2(0.001),vec2(0.999))).rgb;
		ALBEDO=mix(ALBEDO,reflection,0.25+fresnel*0.5);
	}
	ROUGHNESS=0.20;
	METALLIC=0.43;
	SPECULAR=0.65;
}
