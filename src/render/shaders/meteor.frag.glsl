precision mediump float;

varying float v_alpha;

void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    float falloff = smoothstep(0.5, 0.0, dist);
    gl_FragColor = vec4(1.0, 0.0, 0.0, falloff * v_alpha); // glowing orange
}
