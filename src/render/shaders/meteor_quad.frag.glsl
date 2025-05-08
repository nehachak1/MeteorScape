precision mediump float;

varying float v_alpha;
varying vec2 v_uv;

void main() {
    float dist = distance(v_uv, vec2(0.5));
    float falloff = smoothstep(0.5, 0.0, dist);
    gl_FragColor = vec4(1.0, 0.4, 0.1, v_alpha * falloff);
}

