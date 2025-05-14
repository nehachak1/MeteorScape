/*precision mediump float;

varying float v_alpha;
varying vec2 v_uv;

void main() {
    float dist = distance(v_uv, vec2(0.5));
    float falloff = smoothstep(0.5, 0.0, dist);
    gl_FragColor = vec4(1.0, 0.4, 0.1, v_alpha * falloff);
}*/

precision mediump float;

varying float v_alpha;
varying vec2 v_uv;
uniform float u_time;

void main() {
    // Recenter and stretch UV vertically to get a flame-like shape
    vec2 uv = v_uv - vec2(0.5);
    uv.y *= 2.5; // elongate vertically

    float dist = length(uv); // elliptical distance

    // Radial fade (soft edges)
    float falloff = 1.0 - smoothstep(0.2, 0.6, dist);

    // Flicker (slight intensity variation over time)
    float flicker = 0.85 + 0.15 * sin(u_time * 15.0 + dist * 30.0);

    // Color gradient: core is white-hot, edge is orange/red
    vec3 core_color = vec3(1.0, 1.0, 0.8);   // hot white center
    vec3 edge_color = vec3(1.0, 0.3, 0.0);   // reddish orange
    vec3 color = mix(edge_color, core_color, 1.0 - dist * 2.0);

    color *= flicker;

    // Final alpha: based on age, shape falloff, and flicker
    float final_alpha = clamp(v_alpha * falloff * flicker * 1.5, 0.0, 1.0);

    gl_FragColor = vec4(color, final_alpha);
}


