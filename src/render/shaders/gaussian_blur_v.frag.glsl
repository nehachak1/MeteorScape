precision mediump float;
uniform sampler2D u_texture;
uniform vec2 u_texelSize;
varying vec2 v2f_tex_coords;

void main() {
float weights[5];
weights[0] = 0.227027;
weights[1] = 0.1945946;
weights[2] = 0.1216216;
weights[3] = 0.054054;
weights[4] = 0.016216;
  vec3 color = texture2D(u_texture, v2f_tex_coords).rgb * weights[0];
  for (int i = 1; i < 5; ++i) {
    color += texture2D(u_texture, v2f_tex_coords + vec2(0.0, u_texelSize.y * float(i))).rgb * weights[i];
    color += texture2D(u_texture, v2f_tex_coords - vec2(0.0, u_texelSize.y * float(i))).rgb * weights[i];
  }
  gl_FragColor = vec4(color, 1.0);
}