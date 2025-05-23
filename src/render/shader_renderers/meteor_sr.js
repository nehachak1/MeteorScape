export class MeteorRenderer {
  constructor(regl, resource_manager, meteor_mode) {
    this.regl = regl;
    this.maxMeteors = 150; // Increased from 50 to 150
    this.meteors = [];
    this.trailParticles = [];
    this.burstParticles = [];
    this.meteor_mode = meteor_mode;
    this.force_on = false;

    this.vert = resource_manager.get_shader("meteor_quad.vert.glsl");
    this.frag = resource_manager.get_shader("meteor_quad.frag.glsl");

    // 4 vertices per meteor, each with position + offset + alpha
    this.vertexCount = this.maxMeteors * 4;
    this.indexCount = this.maxMeteors * 6;

    this.positions = new Float32Array(this.vertexCount * 3);
    this.offsets = new Float32Array(this.vertexCount * 2);
    this.alphas = new Float32Array(this.vertexCount);
    this.velocities = new Float32Array(this.vertexCount * 3);
    this.colors = new Float32Array(this.vertexCount * 3);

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
      velocity: regl.buffer(this.velocities),
      color: regl.buffer(this.colors)
    };

    this.draw = regl({
      vert: this.vert,
      frag: this.frag,
      attributes: {
        a_position: this.buffers.position,
        a_offset: this.buffers.offset,
        a_alpha: this.buffers.alpha,
        a_velocity: this.buffers.velocity,
        a_color: this.buffers.color
      },
      uniforms: {
        u_view_proj: regl.prop("view_proj"),
        u_cam_right: regl.prop("cam_right"),
        u_cam_up: regl.prop("cam_up"),
        u_stretch_scale: regl.prop("stretch_scale"),
        u_time: regl.prop('u_time'),
        u_bloomEnabled: regl.prop("u_bloomEnabled")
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
      Math.random() * 100 - 50,   // spawn anywhere on X axis
      130.0 + Math.random() * 20, // high Y spawn
      Math.random() * 100 - 50    // spawn anywhere on Z axis
    ];

    const color = Math.random() < 0.5
    ? [1.4, 0.6, 0.2]  // bright orange
    : [0.1, 0.3, 1.8]; // blue

  
    // Fixed direction roughly diagonally across mountain:
    // X positive (right), Y down (-1), Z positive (forward)
    const dir = [0.7, -3.0, 0.7];
  
    const length = Math.hypot(...dir);
    const normDir = dir.map(d => d / length);
  
    const speed = 25 + Math.random() * 10;
    const vel = normDir.map(d => d * speed);
  
    const lifetime = 3.0 + Math.random() * 2.0;
  
    this.meteors.push({ pos, vel, lifetime, age: 0, color});
  }  
  
  

  update(dt, spawn_scale = 1.0) {
    const targetMeteorCount = Math.max(0, Math.floor(spawn_scale));
  
    // === Always update and remove expired meteors ===
    const updatedMeteors = [];
  
    // Process existing meteors
    for (let m of this.meteors) {
      m.age += dt;
  
      if (m.age >= m.lifetime) {
        // === Handle burst/explosion ===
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
        // Skip adding expired meteor to updated list
        continue;
      }
  
      for (let i = 0; i < 3; i++) {
        m.pos[i] += m.vel[i] * dt * 3.0;
      }
      m.vel[2] += -9.8 * dt;
  
      // Add trail particles for active meteors
      this.trailParticles.push({
        pos: [...m.pos],
        vel: [...m.vel],
        alpha: 1.0,
        life: 0.6,
        age: 0
      });
  
      // Keep active meteor in the list
      updatedMeteors.push(m);
    }
  
    // Now update meteors to only keep the active ones (without expired)
    // Apply updated meteors
    this.meteors = updatedMeteors;

    // Forcefully trim meteors if current count exceeds desired density
    if (this.meteors.length > targetMeteorCount) {
      this.meteors.length = targetMeteorCount;
    }
  
    // === Spawn new meteors if needed ===
    while (this.meteors.length < targetMeteorCount && this.meteors.length < this.maxMeteors) {
      this.spawnMeteor(); // Spawn new meteors to maintain target count
    }
  
    // === Trail particle updates ===
    this.trailParticles = this.trailParticles.filter(p => p.age < p.life);
    this.trailParticles.forEach(p => {
      p.age += dt;
      p.alpha = 1.0 - p.age / p.life;
      for (let i = 0; i < 3; i++) {
        p.pos[i] += p.vel[i] * dt * 0.2;
      }
    });
  
    // === Burst particle updates ===
    this.burstParticles = this.burstParticles.filter(p => p.age < p.life);
    this.burstParticles.forEach(p => {
      p.age += dt;
      p.alpha = 1.0 - p.age / p.life;
      for (let i = 0; i < 3; i++) {
        p.pos[i] += p.vel[i] * dt;
      }
    });
  }
  
  
  

  get_light_sources(time = 0, sphere_angle = 0) {
    const isNight = (
      sphere_angle <= (Math.PI / 2 - 1.1) ||
      sphere_angle >= (3 * Math.PI / 2 - 1.3) || 
      this.force_on
    );

    if (!isNight) {
      return []; 
    }
  
    return this.meteors.map((m, idx) => {
      const flicker = 0.8 + 0.2 * Math.sin(time * 10 + idx); 
      const life_ratio = 1.0 - (m.age / m.lifetime);
      const base_intensity = 0.;
      
      return {
        position: [m.pos[0], m.pos[1], m.pos[2]],
        color: [1.0, 0.6, 0.3],
        intensity: base_intensity * flicker * life_ratio,
        isMeteor: true
      };
    });
  }

  render({ view_proj, cam_right, cam_up, stretch_scale, bloom_enabled = false }) {
    const offsets = [
      [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]
    ];
  
    const vCount = this.meteors.length;
    this.colors = this.colors || new Float32Array(this.vertexCount * 3);
    for (let i = 0; i < vCount; i++) {
      const m = this.meteors[i];
      const alpha = 1 * (1.0 - m.age / m.lifetime);
      const base = i * 4;
  
      for (let j = 0; j < 4; j++) {
        const vIdx = base + j;
        const offset = offsets[j];
  
        this.positions.set(m.pos, vIdx * 3);
        this.offsets.set(offset, vIdx * 2);
        this.alphas[vIdx] = alpha;
        this.velocities.set(m.vel, vIdx * 3);
        this.colors.set(m.color, vIdx * 3);
      }
    }
  
    // === 🔧 Clear rest of the buffer (avoids frozen leftover meteors) ===
    const activeVerts = vCount * 4;
    const totalVerts = this.maxMeteors * 4;
  
    for (let i = activeVerts; i < totalVerts; i++) {
      this.positions.set([0, 0, 0], i * 3);
      this.offsets.set([0, 0], i * 2);
      this.alphas[i] = 0.0;
      this.velocities.set([0, 0, 0], i * 3);
      this.colors.set([0, 0, 0], i * 3);
    }
  
    // Upload buffer data
    this.buffers.position.subdata(this.positions);
    this.buffers.offset.subdata(this.offsets);
    this.buffers.alpha.subdata(this.alphas);
    this.buffers.velocity.subdata(this.velocities);
    this.buffers.color.subdata(this.colors);
  
    this.draw({
      view_proj,
      cam_right,
      cam_up,
      stretch_scale,
      u_time: performance.now() / 1000,
      u_bloomEnabled: bloom_enabled ? 1.0 : 0.0
    });
  }
  
}
