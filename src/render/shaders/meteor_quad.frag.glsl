precision mediump float;

varying float v_alpha;
varying vec2 v_uv;
varying vec3 v_color;
uniform float u_time;

void main() {
    vec2 uv = v_uv - vec2(0.5); 
    
    float dist = length(uv); 
    float falloff = 1.0 - smoothstep(0.15, 0.45, dist); 

    // Optional flicker
    float flicker = 0.9 + 0.2 * sin(u_time * 25.0 + dist * 30.0);

    
    vec3 core = vec3(1.2, 1.6, 2.5);  
    vec3 edge = vec3(0.1, 0.3, 1.8);  
    vec3 base_color = mix(edge, core, 1.0 - dist * 2.0);

    vec3 final_color = mix(base_color, v_color, 0.5);  

    float final_alpha = clamp(v_alpha * falloff * flicker * 2.5, 0.0, 1.0);
    gl_FragColor = vec4(final_color, final_alpha);
}

float rand(float val){
    return floor(sin(val) * 43758.543123);
}
