import { TurntableCamera } from "../scene_resources/camera.js"
import * as MATERIALS from "../render/materials.js"
import { cg_mesh_make_uv_sphere } from "../cg_libraries/cg_mesh.js"
import { terrain_build_mesh } from "../scene_resources/terrain_generation.js"
import { noise_functions } from "../render/shader_renderers/noise_sr.js"
import { Scene } from "./scene.js"
import { vec3 } from "../../lib/gl-matrix_3.3.0/esm/index.js"
import { create_button, create_slider, create_hotkey_action} from "../cg_libraries/cg_web.js"
import { ResourceManager } from "../scene_resources/resource_manager.js"
import { ProceduralTextureGenerator } from "../render/procedural_texture_generator.js"
import { MeteorRenderer } from '../render/shader_renderers/meteor_sr.js';
import { quat } from "../../lib/gl-matrix_3.3.0/esm/index.js"

export class FinalScene extends Scene {

  /**
   * A scene featuring a procedurally generated terrain with dynamic objects
   * 
   * @param {ResourceManager} resource_manager 
   * @param {ProceduralTextureGenerator} procedural_texture_generator 
   */
  constructor(resource_manager, procedural_texture_generator){
    super();

    this.resource_manager = resource_manager;    
    this.procedural_texture_generator = procedural_texture_generator;
    this.meteor_renderer = null;

    // Additional helper lists to better organize dynamic object generation
    this.static_objects = [];
    this.dynamic_objects = [];

    this.initialize_scene();
    this.initialize_actor_actions();
  }

  initialize_scene(){

    // Add lights
    this.lights.push({
      position : [-150, -150, 100],  
      color: [0.2, 0.2, 0.2]     
    });

    this.lights.push({
      position : [150, 150, 100],  
      color: [0.5, 0.5, 0.5]     
    });

    // Add a procedurally generated mesh
    const height_map = this.procedural_texture_generator.compute_texture(
      "perlin_heightmap", 
      noise_functions.rough_peak, 
      {width: 128, height: 128, mouse_offset: [-12.24, 8.15]}
    );

    this.WATER_LEVEL = -0.5;
    this.TERRAIN_SCALE = [75, 75, 50];
    const terrain_mesh = terrain_build_mesh(height_map, this.WATER_LEVEL);
    this.resource_manager.add_procedural_mesh("mesh_terrain", terrain_mesh);
    this.resource_manager.add_procedural_mesh("mesh_sphere_env_map", cg_mesh_make_uv_sphere(16));

    this.meteor_renderer = new MeteorRenderer(this.resource_manager.regl, this.resource_manager,
      this.ui_params.meteor_mode
    );

    // Add some meshes to the static objects list (no trees placed now)
    const env_sphere = {
      translation: [0, 0, 0],
      scale: [80., 80., 80.],
      rotation: quat.fromEuler(quat.create(), 0., 0., 0.),
      mesh_reference: 'mesh_sphere_env_map',
      material: MATERIALS.smooth_sky
    };
    
    this.dynamic_objects.push(env_sphere);
    this.actors["env_sphere"] = env_sphere;

    this.static_objects.push({
      translation: [0, 0, 0],
      scale: this.TERRAIN_SCALE,
      mesh_reference: 'mesh_terrain',
      material: MATERIALS.terrain
    });

    // Combine the dynamic & static objects into one array
    this.objects = this.static_objects.concat(this.dynamic_objects);

    // We add the (static) lights to the actor list to allow them to be modified from the UI
    this.lights.forEach((light, i) => {
      this.actors[`light_${i}`] = light
    });
  }

  /**
   * Initialize the evolve function that describes the behaviour of each actor 
   */
  initialize_actor_actions(){
    for (const name in this.actors) {
      // Lights
      if (name.includes("light")){
        const light = this.actors[name];
        const light_idx = parseInt(name.split("_")[1]);
        light.evolve = (dt) => {
          const curr_pos = light.position;
          light.position = [curr_pos[0], curr_pos[1], this.ui_params.light_height[light_idx]];
        }
      }
      else if (name.includes("env_sphere")) {
        const sphere = this.actors[name];
        sphere.rotation_angle = 0;

        sphere.evolve = (dt) => {
          if (!this.ui_params.rotate_env_sphere) return;

          const rotation_speed = 0.2;
          sphere.rotation_angle += dt * rotation_speed;
        
          if (sphere.rotation_angle >= 2 * Math.PI) {
            sphere.rotation_angle -= 2 * Math.PI;
          }
          quat.fromEuler(sphere.rotation, 0, 0, sphere.rotation_angle * 180 / Math.PI);
        }
        
      }
    }

    this.actors["meteor_fx"] = {
    evolve: (dt) => {
      const sphere = this.actors["env_sphere"];
      const angle = sphere.rotation_angle;
      const isNight = (angle <= (Math.PI / 2 - 1.1)) || (angle >= (3 * Math.PI / 2 - 1.3));

      const mode = this.ui_params.meteor_mode;

      if (
        (mode === "on") ||
        (mode === "default" && isNight)
      ) {
        this.meteor_renderer.should_render = true;
        this.meteor_renderer.update(dt, this.ui_params.meteor_spawn_scale);
      } else {
        this.meteor_renderer.should_render = false;
      }
    }
  };
}

  initFogButton() {
  const button = create_button("Fog: OFF", () => {
    this.ui_params.fog_enabled = !this.ui_params.fog_enabled;
    button.querySelector("button").textContent = this.ui_params.fog_enabled ? "Fog: ON" : "Fog: OFF";
    console.log("Fog:", this.ui_params.fog_enabled ? "ON" : "OFF");
  });
  button.id = "fog-toggle-button";
}

  initMeteorToggleButton() {
  this.meteor_toggle_button = create_button("Meteors: AUTO (night only)", () => {
    // Cycle through the modes
    if (this.ui_params.meteor_mode === "default") {
      this.ui_params.meteor_mode = "on";
    } else if (this.ui_params.meteor_mode === "on") {
      this.ui_params.meteor_mode = "off";
    } else {
      this.ui_params.meteor_mode = "default";
    }

    if (this.meteor_renderer) {
      this.meteor_renderer.force_on = this.ui_params.meteor_mode === "on";
    }

    // Update the button label
    const mode = this.ui_params.meteor_mode;
    let label = "";
    if (mode === "default") label = "Meteors: AUTO (night only)";
    else if (mode === "on") label = "Meteors: FORCED ON";
    else label = "Meteors: OFF";

    this.meteor_toggle_button.querySelector("button").textContent = label;
    console.log("Meteors:", label);
  });

  this.meteor_toggle_button.id = "meteor-toggle-button";
}


  /**
   * Initialize custom scene-specific UI parameters to allow interactive control of selected scene elements.
   * This function is called in main() if the scene is active.
   */
  initialize_ui_params(){
    this.ui_params.light_height = [7, 6];
    this.ui_params.meteor_mode = "default";
    this.ui_params.meteor_spawn_scale = 50;
    this.ui_params.bloom_enabled = true;
    this.ui_params.use_normal_map = true;
    this.ui_params.rotate_env_sphere = true;



    create_hotkey_action("Preset view", "1", () => {
      this.camera.set_preset_view({
        distance_factor: 1.0,
        angle_z: -0.1619,  
        angle_y: 0.4208,
        look_at: [0, 0, 0]
      });
    });

    create_hotkey_action("Preset view", "2", () => {
      this.camera.set_preset_view({
        distance_factor: 1.1,
        angle_z: 1.673,    
        angle_y: -0.288,  
        look_at: [0, 0, 0]
      });
    });    

    // Meteor spawn scale (1.0 is default, 0 = none, >1 = more)
    create_slider("Meteor Density", [0, 300], (i) => {
      this.ui_params.meteor_spawn_scale = i;
    });
    
    this.initFogButton();
    this.initMeteorToggleButton();

    const bloom_button = create_button("Bloom: ON", () => {
      this.ui_params.bloom_enabled = !this.ui_params.bloom_enabled;
      bloom_button.querySelector("button").textContent = this.ui_params.bloom_enabled ? "Bloom: ON" : "Bloom: OFF";
      console.log("Bloom:", this.ui_params.bloom_enabled ? "ON" : "OFF");
    });

    bloom_button.id = "bloom-toggle-button";

    const normal_map_button = create_button("Normal Map: ON", () => {
      this.ui_params.use_normal_map = !this.ui_params.use_normal_map;
      normal_map_button.querySelector("button").textContent = this.ui_params.use_normal_map ? "Normal Map: ON" : "Normal Map: OFF";
      console.log("Normal Mapping:", this.ui_params.use_normal_map ? "ENABLED" : "DISABLED");
    });
    normal_map_button.id = "normal-map-toggle-button";

    const rotate_sphere_button = create_button("Rotate Sphere: ON", () => {
      this.ui_params.rotate_env_sphere = !this.ui_params.rotate_env_sphere;
      rotate_sphere_button.querySelector("button").textContent = this.ui_params.rotate_env_sphere ? "Rotate Sphere: ON" : "Rotate Sphere: OFF";
      console.log("Sphere Rotation:", this.ui_params.rotate_env_sphere ? "ENABLED" : "DISABLED");
    });
    rotate_sphere_button.id = "rotate-sphere-toggle-button";
  }

  /**
   * Generate a random terrain
   */
  /*random_terrain(){
    const x = Math.round((Math.random()-0.5)*1000);
    const y = Math.round((Math.random()-0.5)*1000);
    console.log(`seed: [${x}, ${y}]`)
    this.recompute_terrain([x, y]);
  }*/

  /**
   * Allow the generate a new terrain without recreating the whole scene
   * @param {*} offset the new offset to compute the noise for the heightmap
   */
  /*recompute_terrain(offset){
    // Clear the list of dynamic objects
    this.dynamic_objects = [];

    // Compute a new height map
    const height_map = this.procedural_texture_generator.compute_texture(
      "perlin_heightmap", 
      noise_functions.mountain_peak, 
      {width: 96, height: 96, mouse_offset: offset}
    );

    // Recompute the terrain mesh with the new heigthmap and replace
    // the old one in the resources manager
    const terrain_mesh = terrain_build_mesh(height_map, this.WATER_LEVEL);
    this.resource_manager.add_procedural_mesh("mesh_terrain", terrain_mesh);
    
    // **Removed tree placement here**: No trees are placed on this new terrain

    // Reinitialize the actors actions
    this.initialize_actor_actions();

    // Update the scene objects
    this.objects = this.static_objects.concat(this.dynamic_objects);
  }*/

}
