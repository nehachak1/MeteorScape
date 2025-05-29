precision mediump float;

attribute vec3 a_position;
attribute vec2 a_offset;
attribute vec3 a_velocity;
attribute float a_alpha;
attribute vec3 a_color;

uniform mat4 u_view_proj;
uniform float u_stretch_scale;

varying vec2 v_uv;
varying float v_alpha;
varying vec3 v_color;

void main() {
    vec3 motion_dir = normalize(a_velocity);

    vec3 up_reference = vec3(0.0, 1.0, 0.0);
    if (abs(dot(motion_dir, up_reference)) > 0.99) {
        up_reference = vec3(1.0, 0.0, 0.0);
    }

    vec3 tangent = normalize(cross(up_reference, motion_dir)); 
    vec3 stretch_axis = motion_dir;

    float speed = length(a_velocity);
    float dynamic_stretch = clamp(speed * 0.03, 1.0, 4.0); 
    vec3 offset = a_offset.x * tangent + a_offset.y * stretch_axis * u_stretch_scale * dynamic_stretch;

    vec3 world_pos = a_position + offset;
    gl_Position = u_view_proj * vec4(world_pos, 1.0);

    v_uv = a_offset * 0.5 + 0.5;
    v_alpha = a_alpha;
    v_color = a_color;
}
