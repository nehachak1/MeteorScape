import { ShaderRenderer } from "./shader_renderer.js";

export class TerrainBlenderRender extends ShaderRenderer{

    /**
     * Used to render the mix between the 
     * two texture maps: shadows & blinn_phong colors
     * @param {*} regl 
     * @param {ResourceManager} resource_manager 
     */
    constructor(regl, resource_manager){
        super(
            regl, 
            resource_manager, 
            `terrain_blender.vert.glsl`, 
            `terrain_blender.frag.glsl`
        );
    }
     /**
     * Render result if the mix of the two texture passed as arguments
     * @param {*} scene_state 
     * @param {*} rendered_shadows a texture containing the shadows information
     * @param {*} rendered_blinn_phong a texture with the objects colors & shading 
     */
     render(scene_state, daysky, nightsky, u_blend_factor = 0.5){

        const scene = scene_state.scene;
        const inputs = [];

        for (const obj of scene.objects) {

            const mesh = this.resource_manager.get_mesh(obj.mesh_reference);
            
            const { 
                mat_model_view, 
                mat_model_view_projection, 
                mat_normals_model_view 
            } = scene.camera.object_matrices.get(obj);
            console.log(u_blend_factor);
            console.log(daysky);
            console.log(nightsky);
            inputs.push({
                // per-object matrices
                mat_model_view_projection: mat_model_view_projection,
                mat_model_view: mat_model_view,
                mat_normals_model_view: mat_normals_model_view,

                // uniform values
                canvas_width: scene_state.frame.framebufferWidth,
                canvas_height: scene_state.frame.framebufferHeight,

                // two textures
                u_texture1: daysky,
                u_texture2: nightsky,

                // add blend factor
                u_blend_factor: u_blend_factor,

                // mesh to render
                mesh: mesh
            });
        }

        this.pipeline(inputs);
    }

    exclude_object(obj){
        return !obj.material.properties.includes('environment');
    }

    uniforms(regl) {
        return {
            mat_model_view_projection: regl.prop('mat_model_view_projection'),
            mat_model_view: regl.prop('mat_model_view'),
            mat_normals_model_view: regl.prop('mat_normals_model_view'),
    
            canvas_width: regl.prop("canvas_width"),
            canvas_height: regl.prop("canvas_height"),
    
            u_texture1: regl.prop("u_texture1"),
            u_texture2: regl.prop("u_texture2"),
    
            u_blend_factor: regl.prop("u_blend_factor"),
        };
    }
}
