
import { BlinnPhongShaderRenderer } from "./shader_renderers/blinn_phong_sr.js"
import { FlatColorShaderRenderer } from "./shader_renderers/flat_color_sr.js"
import { MirrorShaderRenderer } from "./shader_renderers/mirror_sr.js"
import { ShadowsShaderRenderer } from "./shader_renderers/shadows_sr.js"
import { MapMixerShaderRenderer } from "./shader_renderers/map_mixer_sr.js"
import { TerrainShaderRenderer } from "./shader_renderers/terrain_sr.js"
import { PreprocessingShaderRenderer } from "./shader_renderers/pre_processing_sr.js"
import { ResourceManager } from "../scene_resources/resource_manager.js"
import { mat4 } from "../../lib/gl-matrix_3.3.0/esm/index.js";
import {BloomExtractSR} from "./shader_renderers/bloom_extract_sr.js";
import {GaussianBlurHSR} from "./shader_renderers/gaussian_blur_h_sr.js";
import {GaussianBlurVSR }from "./shader_renderers/gaussian_blur_v_sr.js";



export class SceneRenderer {

    /** 
     * Create a new scene render to display a scene on the screen
     * @param {*} regl the canvas to draw on 
     * @param {ResourceManager} resource_manager 
     */
    constructor(regl, resource_manager) {
        this.regl = regl;
        this.resource_manager = resource_manager;

        this.textures_and_buffers = {};

        // Creates the renderer object for each shader kind
        this.pre_processing = new PreprocessingShaderRenderer(regl, resource_manager);

        this.flat_color = new FlatColorShaderRenderer(regl, resource_manager);
        this.blinn_phong = new BlinnPhongShaderRenderer(regl, resource_manager);
        this.terrain = new TerrainShaderRenderer(regl, resource_manager);

        this.mirror = new MirrorShaderRenderer(regl, resource_manager);
        this.shadows = new ShadowsShaderRenderer(regl, resource_manager);
        this.map_mixer = new MapMixerShaderRenderer(regl, resource_manager);
        // this.terrain_blender = new TerrainBlenderRender(regl, resource_manager);
        
        // Create textures & buffers FIRST
        this.create_texture_and_buffer("base", {});
        this.create_texture_and_buffer("bloom_extract", {});
        this.create_texture_and_buffer("blur_h", {});
        this.create_texture_and_buffer("blur_v", {});
        this.create_texture_and_buffer("shadows", {}); 
        this.create_texture_and_buffer("meteor_base", {});
        this.create_texture_and_buffer("meteor_bloom_extract", {});
        this.create_texture_and_buffer("meteor_blur_h", {});
        this.create_texture_and_buffer("meteor_blur_v", {});
        this.create_texture_and_buffer("combined_bloom", {});

        // THEN instantiate bloom pipeline using valid FBOs
        this.bloom_extract = new BloomExtractSR(regl, resource_manager , this.textures_and_buffers["base"][1]);
        this.blur_h = new GaussianBlurHSR(regl, resource_manager, this.textures_and_buffers["bloom_extract"][1]);
        this.blur_v = new GaussianBlurVSR(regl, resource_manager, this.textures_and_buffers["blur_h"][1]);
    }

    /**
     * Helper function to create regl texture & regl buffers
     * @param {*} name the name for the texture (used to save & retrive data)
     * @param {*} parameters use if you need specific texture parameters
     */
    create_texture_and_buffer(name, {wrap = 'clamp', format = 'rgba', type = 'float'}){
        const regl = this.regl;
        const framebuffer_width = window.innerWidth;
        const framebuffer_height = window.innerHeight;

        // Create a regl texture and a regl buffer linked to the regl texture
        const text = regl.texture({ width: framebuffer_width, height: framebuffer_height, wrap: wrap, format: format, type: type })
        const buffer = regl.framebuffer({ color: [text], width: framebuffer_width, height: framebuffer_height, })
        
        this.textures_and_buffers[name] = [text, buffer]; 
    }

    /**
     * Function to run a rendering process and save the result in the designated texture
     * @param {*} name of the texture to render in
     * @param {*} render_function that is used to render the result to be saved in the texture
     * @returns 
     */
    render_in_texture(name, render_function){
        const regl = this.regl;
        const [texture, buffer] = this.textures_and_buffers[name];
        regl({ framebuffer: buffer })(() => {
            regl.clear({ color: [0,0,0,1], depth: 1 });
            render_function();
        });
        return texture;
    }

    /**
     * Retrieve a render texture with its name
     * @param {*} name 
     * @returns 
     */
    texture(name){
        const [texture, buffer] = this.textures_and_buffers[name];
        return texture;
    }

/**
 * Core function to render a scene
 * Call the render passes in this function
 * @param {*} scene_state the description of the scene, time, dynamically modified parameters, etc.
 */
render(scene_state, force_on = false) {
    
    const scene = scene_state.scene;
    const frame = scene_state.frame;

    // Backup original lights
    const original_lights = scene.lights;

    // Get dynamic meteor lights, if available
    const time = frame.time || performance.now() / 1000;
    const sphere = scene.actors["env_sphere"];
    const angle = sphere?.rotation_angle ?? 0;
    const isNight = (angle <= (Math.PI / 2 - 1.1)) || (angle >= (3 * Math.PI / 2 - 1.3));

    const meteor_lights = (isNight || force_on) && scene.meteor_renderer?.get_light_sources?.(time) || [];

    // Limit number of dynamic lights (optional but recommended)
    const MAX_DYNAMIC_LIGHTS = 4;
    const limited_meteor_lights = meteor_lights.slice(0, MAX_DYNAMIC_LIGHTS/4);

    // Inject meteors as lights
    scene.lights = [...original_lights, ...limited_meteor_lights];
    //scene.lights = limited_meteor_lights;

        /*---------------------------------------------------------------
            0. Camera Setup
        ---------------------------------------------------------------*/

        // Update the camera ratio in case the windows size changed
        scene.camera.update_format_ratio(frame.framebufferWidth, frame.framebufferHeight);
        
        // Compute the objects matrices at the beginning of each frame
        // Note: for optimizing performance, some matrices could be precomputed and shared among different objects
        scene.camera.compute_objects_transformation_matrices(scene.objects);

        /*---------------------------------------------------------------
            1. Base Render Passes
        ---------------------------------------------------------------*/

        // Render call: the result will be stored in the texture "base"
        this.render_in_texture("base", () =>{

            // Prepare the z_buffer and object with default black color
            this.pre_processing.render(scene_state);

            // Render the background
            this.flat_color.render(scene_state);


            // Render the terrain
            this.terrain.render(scene_state);

            // Render shaded objects
            this.blinn_phong.render(scene_state, isNight);

            // Render the reflection of mirror objects on top
            this.mirror.render(scene_state, (s_s) => {
                this.pre_processing.render(scene_state);
                this.flat_color.render(s_s);
                this.terrain.render(scene_state);
                this.blinn_phong.render(s_s, isNight);
            });
        })

        /*---------------------------------------------------------------
            2. Shadows Render Pass
        ---------------------------------------------------------------*/
        
        // Render the shadows of the scene in a black & white texture. White means shadow.
        this.render_in_texture("shadows", () =>{

            // Prepare the z_buffer and object with default black color
            this.pre_processing.render(scene_state);

            // Render the shadows
            this.shadows.render(scene_state) 

        })

        // === 2.5 Bloom Post-Processing ===
        if (scene_state.scene.ui_params.bloom_enabled) {
            this.render_in_texture("bloom_extract", () => {
                this.bloom_extract.render();
            });

            this.render_in_texture("blur_h", () => {
                this.blur_h.render();
            });

            this.render_in_texture("blur_v", () => {
                this.blur_v.render();
            });

            this.render_in_texture("meteor_base", () => {
                this.regl.clear({ color: [0, 0, 0, 0], depth: 1 });
                if (scene.meteor_renderer?.should_render) {
                    const view_proj = mat4.create();
                    mat4.multiply(view_proj, scene.camera.mat.projection, scene.camera.mat.view);
                    const cam_right = [
                        scene.camera.mat.view[0],
                        scene.camera.mat.view[4],
                        scene.camera.mat.view[8],
                    ];
                    const cam_up = [
                        scene.camera.mat.view[1],
                        scene.camera.mat.view[5],
                        scene.camera.mat.view[9],
                    ];
                    scene.meteor_renderer.render({ view_proj, cam_right, cam_up, stretch_scale: 2.5 });
                }
            });

            this.render_in_texture("meteor_bloom_extract", () => {
                this.bloom_extract.render(this.texture("meteor_base"));
            });
            
            this.render_in_texture("meteor_blur_h", () => {
                this.blur_h.render(this.texture("meteor_bloom_extract"));
            });
            
            this.render_in_texture("meteor_blur_v", () => {
                this.blur_v.render(this.texture("meteor_blur_h"));
            });

            this.render_in_texture("combined_bloom", () => {
                this.regl({
                    vert: `
                        precision mediump float;
                        attribute vec2 position;
                        varying vec2 uv;
                        void main() {
                            uv = 0.5 * (position + 1.0);
                            gl_Position = vec4(position, 0, 1);
                        }
                    `,
                    frag: `
                        precision mediump float;
                        varying vec2 uv;
                        uniform sampler2D sceneBloom;
                        uniform sampler2D meteorBloom;
                        void main() {
                            vec4 sceneColor = texture2D(sceneBloom, uv);
                            vec4 meteorColor = texture2D(meteorBloom, uv);
                            gl_FragColor = sceneColor + meteorColor;
                        }
                    `,
                    attributes: {
                        position: this.regl.buffer([
                            [-1, -1],
                            [1, -1],
                            [1, 1],
                            [-1, -1],
                            [1, 1],
                            [-1, 1],
                        ]),
                    },
                    uniforms: {
                        sceneBloom: this.texture("blur_v"),
                        meteorBloom: this.texture("meteor_blur_v")
                    },
                    count: 6,
                    depth: { enable: false },
                    blend: { enable: false }
                })();
            });

            this.map_mixer.render(
                scene_state,
                this.texture("shadows"),
                this.texture("base"),
                this.texture("combined_bloom")  
            );
            
            } else {
            this.map_mixer.render(
                scene_state,
                this.texture("shadows"),
                this.texture("base"),
                this.resource_manager.get_texture("tex_black")
            );
            }


        // Mix the base color of the scene with the shadows information to create the final result
        //this.map_mixer.render(scene_state, this.texture("shadows"), this.texture("base"));

    // Visualize cubemap
    // this.mirror.env_capture.visualize();
    if (scene.meteor_renderer && scene.meteor_renderer.should_render) {
        const view_proj = mat4.create();
        mat4.multiply(view_proj, scene.camera.mat.projection, scene.camera.mat.view);
      
        const cam_right = [
          scene.camera.mat.view[0],
          scene.camera.mat.view[4],
          scene.camera.mat.view[8]
        ];
      
        const cam_up = [
          scene.camera.mat.view[1],
          scene.camera.mat.view[5],
          scene.camera.mat.view[9]
        ];
      
        scene.meteor_renderer.render({
          view_proj,
          cam_right,
          cam_up,
          stretch_scale: 2.5,
          bloom_enabled: scene_state.scene.ui_params.bloom_enabled
        });
      }
      
      // Restore original lights regardless
      scene.lights = original_lights;          

}
}