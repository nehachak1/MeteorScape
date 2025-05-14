precision mediump float;

uniform sampler2D u_texture1;
uniform sampler2D u_texture2; 
uniform float u_blend_factor;

varying vec2 v_uv;

void main() {
    vec4 dayTex = texture2D(u_texture1, v_uv);
    vec4 nightTex = texture2D(u_texture2, v_uv);

    gl_FragColor = mix(dayTex, nightTex, u_blend_factor);
}