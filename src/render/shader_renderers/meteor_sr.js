export class MeteorRenderer {
  constructor(regl, resource_manager) {
    this.regl = regl;
    this.maxMeteors = 30;
    this.meteors = [];
    this.trailParticles = [];
    this.burstParticles = [];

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
        u_stretch_scale: regl.prop("stretch_scale"),
        u_time: regl.prop('u_time')
      },
      elements: this.buffers.elements,
      blend: {
        enable: true,
        func: { src: "src alpha", dst: "one minus src alpha" }
      },
      depth: { enable: true }
    });
  }

  spawnMeteor() {
    const pos = [
      Math.random() * 100 - 50,        // Random X position
      130.0 + Math.random() * 20,      // High Y spawn
      Math.random() * 100 - 50         // Random Z position
    ];
  
    // Define a diagonal direction vector with strong downward and horizontal components
    const dir = [
      (Math.random() < 0.5 ? -1 : 1) * 0.7,  // Strong diagonal X
      -1.0,                                  // Always falling downward
      (Math.random() < 0.5 ? -1 : 1) * 0.7   // Strong diagonal Z
    ];
  
    // Normalize the direction vector to keep speed consistent
    const length = Math.hypot(...dir);
    const normDir = dir.map(d => d / length);
  
    const speed = 25 + Math.random() * 10; // Consistent diagonal speed
    const vel = normDir.map(d => d * speed);
  
    const lifetime = 1.5 + Math.random(); // Short meteor visibility
  
    this.meteors.push({ pos, vel, lifetime, age: 0 });
  }
  
  
  update(dt) {
    // Handle expired meteors and spawn bursts
    this.meteors.forEach(m => {
      if (m.age >= m.lifetime) {
        const burstCount = 8;
        for (let i = 0; i < burstCount; i++) {
          const dir = [
            (Math.random() - 0.5) * 2.0,
            (Math.random() - 0.5) * 2.0,
            (Math.random() - 0.5) * 2.0
          ];
          const speed = 5 + Math.random() * 3;
          this.burstParticles.push({
            pos: [...m.pos],
            vel: dir.map(d => d * speed),
            alpha: 1.0,
            age: 0,
            life: 0.6
          });
        }
      }
    });
  
    // Remove expired meteors
    this.meteors = this.meteors.filter(m => m.age < m.lifetime);
  
    // Spawn new meteors
    while (this.meteors.length < this.maxMeteors) {
      this.spawnMeteor();
      if (Math.random() < 0.5 && this.meteors.length < this.maxMeteors) {
        this.spawnMeteor();
      }
    }
  
    // Update active meteors
    this.meteors.forEach(m => {
      m.age += dt;
      for (let i = 0; i < 3; i++) {
        m.pos[i] += m.vel[i] * dt * 3.0;
      }
      m.vel[1] += -9.81 * dt * 0.2; // gravity
  
      this.trailParticles.push({
        pos: [...m.pos],
        vel: [...m.vel],
        alpha: 1.0,
        life: 0.6,
        age: 0
      });
    });
  
    // Update trail particles
    this.trailParticles = this.trailParticles.filter(p => p.age < p.life);
    this.trailParticles.forEach(p => {
      p.age += dt;
      p.alpha = 1.0 - p.age / p.life;
      for (let i = 0; i < 3; i++) {
        p.pos[i] += p.vel[i] * dt * 0.2;
      }
    });
  
    // Update burst particles
    this.burstParticles = this.burstParticles.filter(p => p.age < p.life);
    this.burstParticles.forEach(p => {
      p.age += dt;
      p.alpha = 1.0 - p.age / p.life;
      for (let i = 0; i < 3; i++) {
        p.pos[i] += p.vel[i] * dt;
      }
    });
  }
  

get_light_sources(time = 0) {
  return this.meteors.map((m, idx) => {
    const flicker = 0.8 + 0.2 * Math.sin(time * 10 + idx); // animated pulse
    const life_ratio = 1.0 - (m.age / m.lifetime);         // from 1 → 0
    const base_intensity = 0.002;                          // adjust as needed
    return {
      position: [m.pos[0], m.pos[1], m.pos[2]],
      color: [1.0, 0.6, 0.3],
      intensity: base_intensity * flicker * life_ratio,
      isMeteor: true
    };
  });
}

  //render(view_proj) 
  render({ view_proj, cam_right, cam_up, stretch_scale }) {
    //const cam_right = [1, 0, 0];
    //const cam_up = [0, 0, 1]; // vertical up
    const offsets = [
      [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]
    ];

    console.log("Active meteors:", this.meteors.length);


    const vCount = this.meteors.length;
    for (let i = 0; i < vCount; i++) {
      const m = this.meteors[i];
      //const fade_scale = 1.0 / this.maxMeteors;
      const alpha = 1 * (1.0 - m.age / m.lifetime);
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
      stretch_scale,
      u_time: performance.now() / 1000
    });

  }
}

  