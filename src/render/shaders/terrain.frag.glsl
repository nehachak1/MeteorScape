precision highp float;

varying float v2f_height;

// Varying values passed to fragment shader
varying vec2 v2f_tex_coords;
varying vec3 v2f_normal;
varying vec3 v2f_frag_pos;
varying vec3 v2f_light_position;
varying vec3 v2f_tangent;
varying vec3 v2f_bitangent;

// Global variables specified in "uniforms" entry of the pipeline
uniform vec3 light_color;
uniform vec3 water_color;
uniform vec3 grass_color;
uniform vec3 peak_color;
uniform vec3 rock_color;
uniform float normal_map_strength;
uniform float water_shininess;
uniform float grass_shininess;
uniform float peak_shininess;
uniform float rock_shininess;
uniform sampler2D normal_map;
uniform float ambient_factor;
const float terrain_water_level = -0.03125 + 1e-6;

void main()
{
    float material_ambient = 0.1; 
    float height = v2f_height;
    vec3 light_position = v2f_light_position;

    vec3 material_color;
    float shininess;

    float blend1 = terrain_water_level + 0.05;
    float blend2 = terrain_water_level + 0.15;
    float blend3 = terrain_water_level + 0.35;

    if (height <= terrain_water_level) {
        material_color = water_color;
        shininess = water_shininess;

    } else if (height < blend1) {
        float t = (height - terrain_water_level) / (blend1 - terrain_water_level);
        material_color = mix(grass_color, rock_color, t);
        shininess = mix(grass_shininess, rock_shininess, t);

    } else if (height < blend2) {
        float t = (height - blend1) / (blend2 - blend1);
        material_color = mix(rock_color, peak_color, t);
        shininess = mix(rock_shininess, peak_shininess, t);

    } else if (height < blend3) {
        // NEW: Smooth blend into snow
        float t = (height - blend2) / (blend3 - blend2);
        material_color = mix(peak_color, vec3(1.0), t);  // brighten snow if needed
        shininess = mix(peak_shininess, 1.0, t);

    } else {
        material_color = peak_color;
        shininess = peak_shininess;
    }



    vec3 v = normalize(-v2f_frag_pos);
    vec3 l = normalize(light_position - v2f_frag_pos); 

    vec3 normal_map_value = normalize(texture2D(normal_map, v2f_tex_coords).xyz * 2.0 - 1.0);
    normal_map_value = normalize(normal_map_value * 2.0 - 1.0);

    mat3 TBN = mat3(normalize(v2f_tangent), normalize(v2f_bitangent), normalize(v2f_normal));
    vec3 perturbed_normal = normalize(TBN * normal_map_value);

    vec3 n = normalize(v2f_normal + normal_map_strength * normal_map_value);
    float a = (height - terrain_water_level) * 2.0;
    bool is_mountain = a > 0.5;
    if (is_mountain) {
        n = normalize(mix(n, perturbed_normal, normal_map_strength));
    }

    vec3 h = normalize(l + v);

    vec3 diffuse = material_color * max(dot(n, l), 0.0);

    vec3 specular = vec3(0.0);
    float s = dot(h, n);
    if (s > 0.0) {
        specular = material_color * pow(s, shininess);
    }

    vec3 ambient = ambient_factor * material_color * material_ambient;

    vec3 color = (ambient + (light_color * (diffuse + specular)));
    gl_FragColor = vec4(color, 1.0); 
}
