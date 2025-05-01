precision mediump float;

attribute vec3 a_position;
attribute float a_size;
attribute float a_alpha;

uniform mat4 u_view_proj;

varying float v_alpha;

void main() {
    v_alpha = a_alpha;
    gl_Position = u_view_proj * vec4(a_position, 1.0);
    gl_PointSize = a_size;
}
