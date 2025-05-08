attribute vec3 vertex_positions;
attribute vec3 vertex_normal;

varying vec3 v2f_normal;
varying vec3 v2f_frag_pos;
varying vec3 v2f_light_position;
varying float v2f_height;
varying vec2 v2f_tex_coords;
varying vec3 v2f_tangent;
varying vec3 v2f_bitangent;

uniform mat4 mat_model_view_projection;
uniform mat4 mat_model_view;
uniform mat3 mat_normals_model_view;
uniform vec3 light_position;

void main()
{
    v2f_height = vertex_positions.z;
    v2f_tex_coords = vertex_positions.xy + 0.5;
    
    vec4 vertex_positions_v4 = vec4(vertex_positions, 1.0);
    v2f_frag_pos = (mat_model_view * vertex_positions_v4).xyz;
    v2f_normal = normalize(mat_normals_model_view * vertex_normal);
    v2f_light_position = light_position;

    vec3 dp1 = vec3(1.0, 0.0, 0.0); 
    vec3 dp2 = vec3(0.0, 1.0, 0.0); 
    v2f_tangent = normalize(mat_normals_model_view * dp1);
    v2f_bitangent = normalize(mat_normals_model_view * dp2);

    gl_Position = mat_model_view_projection * vertex_positions_v4;
}