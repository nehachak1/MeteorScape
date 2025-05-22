import { ShaderRenderer } from './shader_renderer.js';

export class GaussianBlurHSR extends ShaderRenderer {
  constructor(regl, resource_manager, inputFbo) {
    super(regl, resource_manager, 'buffer_to_screen.vert.glsl', 'gaussian_blur_h.frag.glsl');
    this.inputFbo = inputFbo;
    this.pipeline = this.init_pipeline();
  }

  uniforms(regl) {
    return {
      u_texture: () => this.inputFbo.color[0],
      u_texelSize: ({viewportWidth, viewportHeight}) => [1 / viewportWidth, 1 / viewportHeight],
    };
  }

  attributes(regl) {
    return {
      vertex_positions: [
        [-1, -1], [1, -1], [-1, 1],
        [-1, 1], [1, -1], [1, 1],
      ]
    };
  }

    init_pipeline() {
    const regl = this.regl;
    return regl({
      attributes: this.attributes(regl),
      uniforms: this.uniforms(regl),
      depth: { enable: false },
      count: 6,
      vert: this.vert_shader,
      frag: this.frag_shader,
    });
  }

  render() {
    this.pipeline({});
  }
}
