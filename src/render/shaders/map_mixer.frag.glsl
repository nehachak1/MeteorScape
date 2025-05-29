precision mediump float;
		
varying vec4 canvas_pos;

uniform sampler2D shadows;
uniform sampler2D blinn_phong;
uniform sampler2D bloom;

void main()
{
    float shadows_strength = 0.4;
    vec2 uv = (canvas_pos.xy / canvas_pos.w) * 0.5 + 0.5;

    float shadow_factor = texture2D(shadows, uv).x;
    vec3 phong_color = texture2D(blinn_phong, uv).rgb;
    vec3 bloom_color = texture2D(bloom, uv).rgb;

    vec3 shadowed_color = (1.0 - (shadow_factor * shadows_strength)) * phong_color;
    vec3 lit_color = (shadow_factor > 0.0) ? shadowed_color : phong_color;

    vec3 final_color = lit_color * 0.8 + bloom_color * 0.15;
    gl_FragColor = vec4(final_color, 1.0);
}
