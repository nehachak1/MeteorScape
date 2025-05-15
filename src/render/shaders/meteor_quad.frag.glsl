precision mediump float;

varying float v_alpha;
varying vec2 v_uv;
uniform float u_time;

void main() {
    // Recenter UVs to range [-0.5, 0.5]
    vec2 uv = v_uv - vec2(0.5);

    // Taper vertically slightly (like a teardrop), not stretch
    uv.y *= mix(1.0, 1.6, smoothstep(0.0, 0.5, abs(uv.x)));

    // True radial falloff
    float dist = length(uv);

    // Soft edge fade
    float falloff = 1.0 - smoothstep(0.15, 0.45, dist);

    // Flame flicker
    float flicker = 0.85 + 0.15 * sin(u_time * 20.0 + dist * 40.0);

    // Hot core gradient (white → orange/red)
    vec3 core = vec3(1.0, 1.0, 0.85);
    vec3 edge = vec3(1.0, 0.3, 0.05);
    vec3 color = mix(edge, core, 1.0 - dist * 2.5);
    color *= flicker;

    // Final alpha based on age + shape + flicker
    float final_alpha = clamp(v_alpha * falloff * flicker * 1.2, 0.0, 1.0);

    gl_FragColor = vec4(color, final_alpha);
}


