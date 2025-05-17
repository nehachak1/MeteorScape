
const default_texture = null; 
const default_base_color = [1.0, 0.0, 1.0];  // magenta, used when no texture is provided
const default_shininess = 0.1;


/*---------------------------------------------------------------
	Materials
---------------------------------------------------------------*/
/**
 * Materials are defined by parameters that describe how 
 * different objects interact with light.
 * 
 * The `properties` array can be used to indicate by 
 * which shaders will process this material. 
 * ShaderRenderer classes have an `exclude()` function whose
 * behavior can be customized to adapt to different material properties.
 */

class Material {

    constructor(){
        this.texture = default_texture;
        this.color = default_base_color;
        this.shininess = default_shininess;
        this.properties = [];
    }

}

class BackgroundMaterial extends Material {

    constructor({ texture = default_texture, texture2 = null, u_blend_factor = null }) {
        super();
        this.texture = texture;
        this.texture2 = texture2;
        this.u_blend_factor = u_blend_factor;

        this.properties.push("environment");
        this.properties.push("no_blinn_phong");
    }
}

class DiffuseMaterial extends Material {

    constructor({
        texture = null, 
        color = default_base_color, 
        shininess = default_shininess
    }){
        super()
        this.texture = texture;
        this.color = color;
        this.shininess = shininess;
    }
}

class ReflectiveMaterial extends Material {
    constructor(){
        super()
        this.properties.push("reflective");
    }
}

class TerrainMaterial extends Material {
    constructor({
        water_color = [0.29, 0.51, 0.62],
        water_shininess = 30.,
        grass_color = [0.33, 0.43, 0.18],
        grass_shininess = 5.,
        rock_color = [0.4, 0.4, 0.4],
        rock_shininess = 8.,
        peak_color = [0.9, 0.9, 0.9],
        peak_shininess = 10.,
        normal_map_strength = 0.5,
        normal_map = 'terrain_normal.jpg',
    }) {
        super();
        this.color = grass_color;
        this.water_color = water_color;
        this.water_shininess = water_shininess;
        this.grass_color = grass_color;
        this.grass_shininess = grass_shininess;
        this.rock_color = rock_color;
        this.rock_shininess = rock_shininess;
        this.peak_color = peak_color;
        this.peak_shininess = peak_shininess;
        this.normal_map_strength = normal_map_strength;
        this.normal_map = normal_map;

        this.properties.push("terrain");
    }
}



/*---------------------------------------------------------------
	Material Instantiation
---------------------------------------------------------------*/
/**
 * Here materials are defined to later be assigned to objects.
 * Choose the material class, and specify its customizable parameters.
 */
export const sunset_sky = new BackgroundMaterial({
    texture: 'kloppenheim_07_puresky_blur.jpg'
});

export const smooth_sky = new BackgroundMaterial({
    texture: 'mixedsky.jpg'
})
  

export const night_sky = new BackgroundMaterial({
    texture: 'nightsky.png'
});


export const gray = new DiffuseMaterial({
    color: [0.4, 0.4, 0.4],
    shininess: 0.5
});

export const gold = new DiffuseMaterial({
    texture: 'tex_gold',
    shininess: 14.0
});

export const pine = new DiffuseMaterial({
    texture: 'pine.png',
    shininess: 0.5
});

export const terrain = new TerrainMaterial({
    water_color: [0.45, 0.5, 0.4],  
    grass_color: [0.9, 0.9, 0.9],    
    rock_color: [0.4, 0.4, 0.4],         
    peak_color: [1.0, 1.0, 1.0],     
    water_shininess: 3, 
    grass_shininess: 1.5,
    rock_shininess: 3,
    peak_shininess: 1,
    normal_map: 'terrain_normal',
    normal_map_strength: 0.9
});
