import {texture_data, light_to_cam_view} from "../../cg_libraries/cg_render_utils.js"
import { ResourceManager } from "../../scene_resources/resource_manager.js";
import {ShaderRenderer} from "./shader_renderer.js"

export class TerrainShaderRenderer extends ShaderRenderer {

    /**
     * Dedicated blinn_phong shader for terrain rendering.
     * The main difference is, that it assigns different color to
     * the object based on the altitude of the fragment
     * @param {*} regl 
     * @param {ResourceManager} resource_manager 
     */
    constructor(regl, resource_manager){
        super(
            regl, 
            resource_manager, 
            `terrain.vert.glsl`, 
            `terrain.frag.glsl`
        );
    }
    
    /**
     * Render all objects that have a "terrain" material.
     * @param {*} scene_state 
     */
    render(scene_state){

        const scene = scene_state.scene;
        const inputs = [];

        let ambient_factor = scene.ambient_factor;

        scene.lights.forEach(light => {
            const light_position_cam = light_to_cam_view(light.position, scene.camera.mat.view);

            for (const obj of scene.objects) {

                if (this.exclude_object(obj)) continue;

                const mesh = this.resource_manager.get_mesh(obj.mesh_reference);
                const {texture, is_textured} = texture_data(obj, this.resource_manager);

                const { 
                    mat_model_view, 
                    mat_model_view_projection, 
                    mat_normals_model_view 
                } = scene.camera.object_matrices.get(obj);

                inputs.push({
                    mesh: mesh,

                    mat_model_view_projection: mat_model_view_projection,
                    mat_model_view: mat_model_view,
                    mat_normals_model_view: mat_normals_model_view,

                    light_position: light_position_cam,
                    light_color: light.color,

                    ambient_factor : ambient_factor,

                    normal_map: this.resource_manager.get_texture('terrain_normal.jpg'),
                    normal_map_strength: obj.material.normal_map_strength ?? 1.0,
                    use_normal_map: scene_state.ui_params.use_normal_map ?? true,


                    material_texture: texture,
                    is_textured: is_textured,

                    material_water_color: obj.material.water_color,
                    material_water_shininess: obj.material.water_shininess,
                    material_grass_color: obj.material.grass_color,
                    material_grass_shininess: obj.material.grass_shininess,
                    material_peak_color: obj.material.peak_color,
                    material_peak_shininess: obj.material.peak_shininess,
                    material_rock_color: obj.material.rock_color,
                    material_rock_shininess: obj.material.rock_shininess,
                });

            }

            this.pipeline(inputs);
            ambient_factor = 0; 
        });
    }

    exclude_object(obj){
        return !obj.material.properties.includes('terrain');
    }

    depth(){
        return {
            enable: true,
            mask: true,
            func: '<=',
        };
    }

    blend(){
        return {
            enable: true,
            func: {
                src: 1,
                dst: 1,
            },
        };
    }

    uniforms(regl){
        return {
            mat_model_view_projection: regl.prop('mat_model_view_projection'),
            mat_model_view: regl.prop('mat_model_view'),
            mat_normals_model_view: regl.prop('mat_normals_model_view'),

            light_position: regl.prop('light_position'),
            light_color: regl.prop('light_color'),

            ambient_factor: regl.prop('ambient_factor'),

            normal_map: regl.prop('normal_map'),
            normal_map_strength: regl.prop('normal_map_strength'),

            material_texture: regl.prop('material_texture'),
            is_textured: regl.prop('is_textured'),

            water_color: regl.prop('material_water_color'),
            water_shininess: regl.prop('material_water_shininess'),
            grass_color: regl.prop('material_grass_color'),
            grass_shininess: regl.prop('material_grass_shininess'),
            peak_color: regl.prop('material_peak_color'),
            peak_shininess: regl.prop('material_peak_shininess'),
            rock_color: regl.prop('material_rock_color'),
            rock_shininess: regl.prop('material_rock_shininess'),
            u_use_normal_map: regl.prop('use_normal_map'),
        };
    }
}
