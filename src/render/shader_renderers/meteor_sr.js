/*export class MeteorRenderer {
    constructor(regl, resource_manager) {
      this.regl = regl;
      this.meteors = [];
  
      this.maxCount = 100;
  
      this.positions = new Float32Array(this.maxCount * 3);
      this.sizes = new Float32Array(this.maxCount);
      this.alphas = new Float32Array(this.maxCount);
  
      this.vert_shader = resource_manager.get_shader("meteor.vert.glsl");
      this.frag_shader = resource_manager.get_shader("meteor.frag.glsl");
  
      this.draw_meteors = this.regl({
        vert: this.vert_shader,
        frag: this.frag_shader,
        attributes: {
          a_position: () => this.positions,
          a_size: () => this.sizes,
          a_alpha: () => this.alphas
        },
        count: () => this.count,
        primitive: 'points',
        uniforms: {
          u_view_proj: regl.prop('view_proj')
        },
        blend: {
          enable: true,
          func: {
            src: 'src alpha',
            dst: 'one'
          }
        },
        depth: { enable: true }
      });

    }
  
    spawnMeteor() {
      const pos = [
        Math.random() * 20 - 10,
        15 + Math.random() * 2,
        Math.random() * 20 - 10
      ];
      const vel = [0, -8 - Math.random() * 2, 0];
      const lifetime = 2 + Math.random();
  
      this.meteors.push({
        position: pos,
        velocity: vel,
        lifetime,
        age: 0
      });
    }
  
    update(dt) {
      this.meteors = this.meteors.filter(m => m.age < m.lifetime);
  
      while (this.meteors.length < this.maxCount) {
        this.spawnMeteor();
      }
  
      for (const m of this.meteors) {
        m.age += dt;
        m.position[0] += m.velocity[0] * dt;
        m.position[1] += m.velocity[1] * dt;
        m.position[2] += m.velocity[2] * dt;
      }
    }
  
    render(view_proj_matrix) {
      this.count = this.meteors.length;
      for (let i = 0; i < this.count; i++) {
        const m = this.meteors[i];
        const base = i * 3;
        this.positions[base] = m.position[0];
        this.positions[base + 1] = m.position[1];
        this.positions[base + 2] = m.position[2];
        this.sizes[i] = 10; // pixels
        this.alphas[i] = 1.0 - m.age / m.lifetime;
      }
  
      this.draw_meteors({ view_proj: view_proj_matrix });
    }
  }*/




export class MeteorRenderer {
  constructor(regl, resource_manager) {
    this.regl = regl;
    this.maxMeteors = 10;
    this.meteors = [];

    this.vert = resource_manager.get_shader("meteor_quad.vert.glsl");
    this.frag = resource_manager.get_shader("meteor_quad.frag.glsl");

    // 4 vertices per meteor, each with position + offset + alpha
    this.vertexCount = this.maxMeteors * 4;
    this.indexCount = this.maxMeteors * 6;

    this.positions = new Float32Array(this.vertexCount * 3);
    this.offsets = new Float32Array(this.vertexCount * 2);
    this.alphas = new Float32Array(this.vertexCount);
    this.velocities = new Float32Array(this.vertexCount * 3);

    // Indices for 2 triangles per quad
    this.elements = [];
    for (let i = 0; i < this.maxMeteors; i++) {
      const base = i * 4;
      this.elements.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    this.buffers = {
      position: regl.buffer(this.positions),
      offset: regl.buffer(this.offsets),
      alpha: regl.buffer(this.alphas),
      elements: regl.elements(this.elements),
      velocity: regl.buffer(this.velocities)
    };

    this.draw = regl({
      vert: this.vert,
      frag: this.frag,
      attributes: {
        a_position: this.buffers.position,
        a_offset: this.buffers.offset,
        a_alpha: this.buffers.alpha,
        a_velocity: this.buffers.velocity,
      },
      uniforms: {
        u_view_proj: regl.prop("view_proj"),
        u_cam_right: regl.prop("cam_right"),
        u_cam_up: regl.prop("cam_up"),
        u_stretch_scale: regl.prop("stretch_scale")
      },
      elements: this.buffers.elements,
      blend: {
        enable: true,
        func: { src: "src alpha", dst: "one" }
      },
      depth: { enable: true }
    });
  }

  spawnMeteor() {
    const pos = [Math.random() * 20 - 10, 12 + Math.random() * 3, Math.random() * 20 - 10];
    const vel = [0, -6 - Math.random() * 3, 0];
    const lifetime = 2 + Math.random();
    this.meteors.push({ pos, vel, lifetime, age: 0 });
  }

  update(dt) {
    this.meteors = this.meteors.filter(m => m.age < m.lifetime);
    while (this.meteors.length < this.maxMeteors) this.spawnMeteor();
    this.meteors.forEach(m => {
      m.age += dt;
      for (let i = 0; i < 3; i++) {
        m.pos[i] += m.vel[i] * dt;
        m.vel[2] += -0.5 * dt; // gravity pulls downward (tweak as needed)
    }
    });
  }

  //render(view_proj) 
  render({ view_proj, cam_right, cam_up, stretch_scale }) {
    //const cam_right = [1, 0, 0];
    //const cam_up = [0, 0, 1]; // vertical up
    const offsets = [
      [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]
    ];

    const vCount = this.meteors.length;
    for (let i = 0; i < vCount; i++) {
      const m = this.meteors[i];
      const alpha = 1.0 - m.age / m.lifetime;
      const base = i * 4;

      for (let j = 0; j < 4; j++) {
        const vIdx = base + j;
        const offset = offsets[j];

        // Position center
        this.positions.set(m.pos, vIdx * 3);
        // Quad offset
        this.offsets.set(offset, vIdx * 2);
        // Opacity
        this.alphas[vIdx] = alpha;
        this.velocities.set(m.vel, vIdx * 3);
      }
    }

    // Upload buffers
    this.buffers.position.subdata(this.positions.subarray(0, vCount * 4 * 3));
    this.buffers.offset.subdata(this.offsets.subarray(0, vCount * 4 * 2));
    this.buffers.alpha.subdata(this.alphas.subarray(0, vCount * 4));
    this.buffers.velocity.subdata(this.velocities.subarray(0, vCount * 4 * 3)); // 

    // Draw
    this.draw({
      view_proj,
      cam_right,
      cam_up,
      stretch_scale
    });
  }
}

  