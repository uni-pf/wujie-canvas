const vertexSource = `#version 300 es
out vec2 vUv;
void main() {
    vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(p, 0.0, 1.0);
    vUv = p * 0.5 + 0.5;
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

export const glassDefaults = {
  opacity: .96, refraction: 1.25, range: 28, thickness: 26,
  edge: .86, fresnel: 1.2, specular: .94, smoke: 0, scatter: 0,
};

export const smokedGlass = {
  ...glassDefaults, opacity: .97, refraction: 1.21, range: 36, thickness: 37,
  edge: .86, fresnel: 1.10, specular: .76, smoke: .96, scatter: 15,
};

export class GlassRenderer {
  static async create(canvas, shaderUrl = new URL('./glass.frag', import.meta.url)) {
    const responses = await Promise.all([
      fetch(shaderUrl),
      fetch(new URL('../vendor/smooth-min/poly.glsl', import.meta.url)),
    ]);
    if (responses.some(response => !response.ok)) throw new Error('无法读取玻璃着色器');
    const [shader, smoothMin] = await Promise.all(responses.map(response => response.text()));
    return new GlassRenderer(canvas, shader.replace('/* SMOOTH_MIN */', smoothMin.replace(/^#pragma.*$/m, '')));
  }

  constructor(canvas, source) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!gl) throw new Error('当前浏览器未启用 WebGL2');
    this.gl = gl;
    this.program = gl.createProgram();
    const shaders = [compile(gl, gl.VERTEX_SHADER, vertexSource), compile(gl, gl.FRAGMENT_SHADER, source)];
    for (const shader of shaders) gl.attachShader(this.program, shader);
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.program));
    for (const shader of shaders) gl.deleteShader(shader);
    gl.useProgram(this.program);
    this.uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS); i++) {
      const uniform = gl.getActiveUniform(this.program, i);
      this.uniforms[uniform.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(this.program, uniform.name);
    }
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.hasTexture = false;
    this.bodyData = new Float32Array(64);
    this.shapeData = new Float32Array(32);
  }

  resize(width, height, ratio = Math.min(devicePixelRatio, 1.5)) {
    this.width = width;
    this.height = height;
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  setBackdrop(source) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.hasTexture = true;
  }

  draw({ bodies, pointer, params = glassDefaults, fusion = 0, overlay = false, regions }) {
    if (!this.hasTexture || this.gl.isContextLost()) return;
    const gl = this.gl;
    const u = this.uniforms;
    gl.useProgram(this.program);
    gl.uniform2f(u.uResolution, this.width, this.height);
    gl.uniform2f(u.uPointer, pointer.x, pointer.y);
    const count = Math.min(16, bodies.length);
    for (let i = 0; i < count; i++) {
      const body = bodies[i];
      this.bodyData.set([body.x, body.y, body.w, body.h], i * 4);
      this.shapeData.set([Math.min(body.r, body.w, body.h), body.angle || 0], i * 2);
    }
    gl.uniform4fv(u.uBodies, this.bodyData, 0, count * 4);
    gl.uniform2fv(u.uDetails, this.shapeData, 0, count * 2);
    gl.uniform1i(u.uBodyCount, count);
    gl.uniform1f(u.uFusion, fusion);
    gl.uniform1i(u.uOverlay, overlay ? 1 : 0);
    for (const key of Object.keys(glassDefaults)) {
      gl.uniform1f(u['u' + key[0].toUpperCase() + key.slice(1)], params[key] ?? glassDefaults[key]);
    }
    if (!regions) {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    const sx = this.canvas.width / this.width, sy = this.canvas.height / this.height;
    for (const region of regions) {
      const x = Math.floor(region.left * sx);
      const y = Math.floor((this.height - region.bottom) * sy);
      const right = Math.ceil(region.right * sx);
      const top = Math.ceil((this.height - region.top) * sy);
      gl.scissor(x, y, right - x, top - y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
  }

  pixel(x, y) {
    const rgba = new Uint8Array(4);
    this.gl.readPixels(
      Math.min(this.canvas.width - 1, Math.max(0, Math.floor(x * this.canvas.width / this.width))),
      Math.min(this.canvas.height - 1, Math.max(0, Math.floor((this.height - y) * this.canvas.height / this.height))),
      1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, rgba,
    );
    return [...rgba];
  }
}
