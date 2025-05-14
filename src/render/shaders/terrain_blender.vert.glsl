attribute vec3 vertex_positions;
attribute vec2 vertex_tex_coords;

uniform mat4 mat_model_view_projection;

varying vec2 v_uv;

void main() {
    v_uv = vertex_tex_coords;
    gl_Position = mat_model_view_projection * vec4(vertex_positions, 1.0);
}