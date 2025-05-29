attribute vec3 vertex_positions;
attribute vec2 vertex_tex_coords;

varying vec4 canvas_pos;

uniform mat4 mat_model_view_projection;
uniform float canvas_width;
uniform float canvas_height;

void main() {

	gl_Position = mat_model_view_projection * vec4(vertex_positions, 1);
    canvas_pos = gl_Position;
}