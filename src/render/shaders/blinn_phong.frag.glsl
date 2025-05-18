precision mediump float;

uniform vec3 fog_color;
uniform float fog_near;
uniform float fog_far;
uniform bool isNight;

varying vec3 v2f_frag_pos;
varying vec3 v2f_normal;
varying vec2 v2f_uv;

uniform sampler2D material_texture;
uniform bool is_textured;
uniform vec3 material_base_color;
uniform float material_shininess;
uniform vec3 light_color;
uniform vec3 light_position;
uniform float ambient_factor;
uniform float light_intensity;


vec3 computeLighting(vec3 material_color, vec3 frag_pos, vec3 normal) {
    float material_ambient = 0.6;
    vec3 v = normalize(-frag_pos);
    vec3 l = normalize(light_position - frag_pos);
    vec3 h = normalize(l + v);
    float h_dot_n = clamp(dot(h, normal), 1e-12, 1.0);

    float diffuse = max(0.0, dot(normal, l));
    float specular = (diffuse > 0.0) ? pow(h_dot_n, material_shininess) : 0.0;

    vec3 ambient = ambient_factor * material_color * material_ambient;

    float light_distance = length(light_position - frag_pos);
    // float attenuation = 1.0 / pow(light_distance, 0.25);
    float attenuation = 1.0 / (1.0 + 0.5 * light_distance + 0.3 * light_distance * light_distance);

    vec3 lighting = attenuation * light_color * material_color * (diffuse + specular) * light_intensity;

    return ambient + lighting;
}

vec3 applyFog(vec3 lit_color, float dist) {
    float fog_factor = clamp((fog_far - dist) / (fog_far - fog_near), 0.0, 1.0);
    // fog_factor = fog_factor-0.3;

    vec3 mixed = mix(fog_color, lit_color, fog_factor);

    return mixed;
}

void main() {
    vec3 material_color = material_base_color;
    if (is_textured) {
        vec4 frag_color_from_texture = texture2D(material_texture, v2f_uv);
        material_color = frag_color_from_texture.rgb;
    }

    vec3 normal = normalize(v2f_normal);
    vec3 lit_color = computeLighting(material_color, v2f_frag_pos, normal);
    float dist = length(v2f_frag_pos);
    vec3 final_color = lit_color;
    if(!isNight){
        final_color = applyFog(lit_color, dist);
    }
    
    gl_FragColor = vec4(clamp(final_color, 0.0, 1.0), 1.0);
}