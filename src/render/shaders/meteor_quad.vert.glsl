/*precision mediump float;

attribute vec3 a_position;
attribute vec2 a_offset;
attribute float a_alpha;

uniform mat4 u_view_proj;
uniform vec3 u_cam_right;
uniform vec3 u_cam_up;

varying float v_alpha;
varying vec2 v_uv;

void main() {
    vec3 world_pos = a_position + a_offset.x * u_cam_right + a_offset.y * u_cam_up;
    gl_Position = u_view_proj * vec4(world_pos, 1.0);

    v_alpha = a_alpha;
    v_uv = a_offset + 0.5; // map [-0.5, 0.5] to [0, 1]
}*/
precision mediump float;

attribute vec3 a_position;
attribute vec2 a_offset;       // quad corner
attribute vec3 a_velocity;
attribute float a_alpha;

uniform mat4 u_view_proj;
uniform vec3 u_cam_right;
uniform vec3 u_cam_up;
uniform float u_stretch_scale;

varying vec2 v_uv;
varying float v_alpha;

void main() {
    vec3 stretch_dir = normalize(a_velocity);
    vec3 offset_world =
        u_cam_right * a_offset.x +
        u_cam_up * a_offset.y +
        stretch_dir * a_offset.y * u_stretch_scale;

    vec3 world_pos = a_position + offset_world;
    gl_Position = u_view_proj * vec4(world_pos, 1.0);

    v_uv = a_offset * 0.5 + 0.5;
    v_alpha = a_alpha;
}

