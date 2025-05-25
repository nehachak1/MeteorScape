precision mediump float;
uniform sampler2D u_texture;
uniform float u_threshold;
varying vec2 v2f_tex_coords;

void main() {
  vec3 color = texture2D(u_texture, v2f_tex_coords).rgb;
  float brightness = dot(color, vec3(0.2126, 0.7152, 0.0722));
  gl_FragColor = vec4(brightness > u_threshold ? color : vec3(0.0), 1.0);
}