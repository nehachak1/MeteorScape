attribute vec2 vertex_positions;

uniform vec2 viewer_position;
uniform float viewer_scale;

varying vec2 v2f_tex_coords;

void main() {
	v2f_tex_coords = (vertex_positions * 0.5) + vec2(0.5);
	
	gl_Position = vec4(vertex_positions, 0.0, 1.0);
}
