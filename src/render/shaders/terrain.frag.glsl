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
uniform bool u_use_normal_map;

const float terrain_water_level = -0.03125 + 1e-6;

vec3 terrain_color_from_height(float h) {
    float level_water = terrain_water_level - 0.3;
    float level_rock  = terrain_water_level - 0.15;
    float level_peak  = terrain_water_level + 0.05;

    // Blend water to rock
    float t1 = smoothstep(level_water - 0.3, level_rock, h);
    vec3 water_to_rock = mix(water_color, rock_color, t1);

    // Blend rock to peak
    float t2 = smoothstep(level_rock, level_peak, h);
    vec3 rock_to_peak = mix(rock_color, peak_color, t2);

    // Final blend: weighted average depending on height
    return mix(water_to_rock, rock_to_peak, t2);
}

float terrain_shininess_from_height(float h) {
    float level_water = terrain_water_level;
    float level_rock  = terrain_water_level - 0.15;
    float level_peak  = terrain_water_level + 0.05;

    float t1 = smoothstep(level_water - 0.05, level_rock, h);
    float water_to_rock = mix(water_shininess, rock_shininess, t1);

    float t2 = smoothstep(level_rock, level_peak, h);
    float rock_to_peak = mix(rock_shininess, peak_shininess, t2);

    return mix(water_to_rock, rock_to_peak, t2);
}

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

    material_color = terrain_color_from_height(height);
    shininess = terrain_shininess_from_height(height);

    vec3 v = normalize(-v2f_frag_pos);
    vec3 l = normalize(light_position - v2f_frag_pos); 

    vec3 n = normalize(v2f_normal);  // default normal

    if (u_use_normal_map) {
        vec3 normal_map_value = normalize(texture2D(normal_map, v2f_tex_coords).xyz * 2.0 - 1.0);
        normal_map_value = normalize(normal_map_value * 2.0 - 1.0);

        mat3 TBN = mat3(normalize(v2f_tangent), normalize(v2f_bitangent), normalize(v2f_normal));
        vec3 perturbed_normal = normalize(TBN * normal_map_value);

        float a = (height - terrain_water_level) * 2.0;
        bool is_mountain = a > 0.5;

        if (is_mountain) {
            n = normalize(mix(n, perturbed_normal, normal_map_strength));
        } else {
            n = normalize(v2f_normal + normal_map_strength * normal_map_value);
        }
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

    color = color / (color + vec3(1.8));
    gl_FragColor = vec4(color, 1.0); 
}
