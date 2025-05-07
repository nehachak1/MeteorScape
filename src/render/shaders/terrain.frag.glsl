precision highp float;

varying float v2f_height;

// Varying values passed to fragment shader
varying vec2 v2f_tex_coords;
varying vec3 v2f_normal;
varying vec3 v2f_frag_pos;
varying vec3 v2f_light_position;

// Global variables specified in "uniforms" entry of the pipeline
uniform vec3 light_color;
uniform vec3 water_color;
uniform vec3 grass_color;
uniform vec3 peak_color;
uniform vec3 rock_color;
uniform float water_shininess;
uniform float grass_shininess;
uniform float peak_shininess;
uniform float rock_shininess;
uniform sampler2D normal_map;
uniform float ambient_factor;

// Small perturbation to prevent "z-fighting" on the water on some machines...
const float terrain_water_level = -0.03125 + 1e-6;

void main()
{
    float material_ambient = 0.1; // Ambient light coefficient
    float height = v2f_height;
    vec3 light_position = v2f_light_position;

   vec3 material_color;
	float shininess;

	if (height <= terrain_water_level) {
		material_color = water_color;
		shininess = water_shininess;
	}
	else{
		float a = (height - terrain_water_level)*2.;
		material_color = mix(grass_color, peak_color, a);
		shininess = mix(grass_shininess, peak_shininess, a);
	}



    // Blinn-Phong lighting model for diffuse, specular, and ambient lighting
    vec3 v = normalize(-v2f_frag_pos); // View direction
    vec3 l = normalize(light_position - v2f_frag_pos); // Light direction

    // Sample the normal map and transform the normal from tangent space to world space
    vec3 normal_map_value = texture2D(normal_map, v2f_tex_coords).xyz;
    normal_map_value = normalize(normal_map_value * 2.0 - 1.0);

    if (normal_map_value == vec3(0.0)) {
        normal_map_value = vec3(0.0, 0.0, 1.0); // Default normal in case of failure
    }

    // Optionally, transform the normal from tangent space to world space using TBN matrix
    vec3 n = normalize(v2f_normal + normal_map_value); // Combine original normal with normal map
    float dist_frag_light = length(v2f_frag_pos - light_position);

    // Halfway vector for specular calculation
    vec3 h = normalize(l + v);

    // Compute diffuse
    vec3 diffuse = material_color * max(dot(n, l), 0.0);

    // Compute specular
    vec3 specular = vec3(0.0);
    float s = dot(h, n);
    if (s > 0.0) {
        specular = material_color * pow(s, shininess);
    }

    // Compute ambient light
    vec3 ambient = ambient_factor * material_color * material_ambient;

    // Apply the final color and attenuation
    vec3 color = (ambient + (light_color * (diffuse + specular)));
    gl_FragColor = vec4(color, 1.0); // Output final color
}
