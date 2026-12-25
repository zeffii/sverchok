// A small WebGL viewport: flat-shaded quads with black edges, drag to orbit.
import { faceNormal } from './geometry.js';

const FACE_VERTEX = `
  attribute vec3 position, normal;
  uniform mat4 camera;
  varying vec3 vNormal;
  void main() { vNormal = normal; gl_Position = camera * vec4(position, 1.0); }`;

// Outside faces run from white to grey, inside faces are the vertex socket's orange.
const FACE_FRAGMENT = `
  precision mediump float;
  varying vec3 vNormal;
  uniform vec3 light;
  void main() {
    float lit = dot(normalize(vNormal), light) * 0.5 + 0.5;
    vec3 outside = mix(vec3(0.66, 0.71, 0.70), vec3(0.97, 0.98, 0.98), smoothstep(0.25, 0.85, lit));
    vec3 inside = mix(vec3(0.90, 0.60, 0.20), vec3(0.74, 0.42, 0.10), lit);
    gl_FragColor = vec4(gl_FrontFacing ? outside : inside, 1.0);
  }`;

const EDGE_VERTEX = `
  attribute vec3 position;
  uniform mat4 camera;
  void main() { gl_Position = camera * vec4(position, 1.0); gl_Position.z -= 0.0006 * gl_Position.w; }`;
const EDGE_FRAGMENT = `
  precision mediump float;
  void main() { gl_FragColor = vec4(0.17, 0.20, 0.20, 1.0); }`;

export class Viewport {
  constructor(canvas, { getFrame }) {
    this.canvas = canvas;
    this.getFrame = getFrame;      // returns the CSS-pixel box the scene should sit in
    this.orbit = { yaw: -0.5, pitch: 0.3 };
    this.bounds = null;            // size of the scene
    this.framed = null;            // size the camera currently fits, eases towards bounds
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!this.gl) return;

    this.faces = this.createProgram(FACE_VERTEX, FACE_FRAGMENT);
    this.edges = this.createProgram(EDGE_VERTEX, EDGE_FRAGMENT);
    this.buffers = { position: this.gl.createBuffer(), normal: this.gl.createBuffer(), edge: this.gl.createBuffer() };
    this.faceCount = this.edgeCount = 0;
    this.listenForOrbit();
    new ResizeObserver(() => this.requestDraw()).observe(canvas);
  }

  get supported() { return Boolean(this.gl); }

  createProgram(vertexSource, fragmentSource) {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  }

  // objects: [{ verts, polygons, location }]
  setObjects(objects) {
    if (!this.supported) return;
    const positions = [], normals = [], edges = [];
    let reach = 0, height = 0.1;

    for (const { verts, polygons, location } of objects) {
      const placed = verts.map(v => [v[0] + location[0], v[1] + location[1], v[2] + location[2]]);
      for (const v of placed) {
        reach = Math.max(reach, Math.hypot(v[0], v[1]));
        height = Math.max(height, v[2]);
      }
      for (const polygon of polygons) {
        const quad = polygon.map(i => placed[i]);
        const normal = faceNormal(quad);
        for (const i of [0, 1, 2, 0, 2, 3]) { positions.push(...quad[i]); normals.push(...normal); }
        for (let i = 0; i < 4; i++) edges.push(...quad[i], ...quad[(i + 1) % 4]);
      }
    }

    this.bounds = { reach, height };
    if (!this.framed || this.calm) this.framed = { ...this.bounds };
    this.upload(this.buffers.position, positions);
    this.upload(this.buffers.normal, normals);
    this.upload(this.buffers.edge, edges);
    this.faceCount = positions.length / 3;
    this.edgeCount = edges.length / 3;
    this.requestDraw();
  }

  upload(buffer, data) {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(data), this.gl.DYNAMIC_DRAW);
  }

  requestDraw() {
    if (this.pending) return;
    this.pending = requestAnimationFrame(() => { this.pending = 0; this.draw(); });
  }

  // Moves the framing a little closer to the scene's size; true while still moving.
  easeFraming() {
    let moving = false;
    for (const key of ['reach', 'height']) {
      const gap = this.bounds[key] - this.framed[key];
      if (Math.abs(gap) > 0.004) {
        this.framed[key] += gap * 0.14;
        moving = true;
      } else {
        this.framed[key] = this.bounds[key];
      }
    }
    return moving;
  }

  // Orthographic camera that fits the scene into the frame box.
  cameraMatrix(width, height) {
    const frame = this.getFrame(width, height);
    const { yaw, pitch } = this.orbit;
    const { reach, height: tall } = this.framed;
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];

    const sceneHeight = tall * cp + 2 * reach * Math.abs(sp);
    const pixelsPerUnit = Math.min(frame.width / (2 * reach), frame.height / sceneHeight);
    const sx = 2 * pixelsPerUnit / width;
    const sz = 2 * pixelsPerUnit / height;
    const depth = 1 / (reach * 2 + tall * 2);
    const offsetX = 2 * (frame.x + frame.width / 2) / width - 1;
    const offsetY = 1 - 2 * (frame.y + frame.height / 2) / height;
    const mid = tall / 2;

    return new Float32Array([
      cy * sx,  sy * sp * sz,  sy * cp * depth, 0,
      -sy * sx, cy * sp * sz,  cy * cp * depth, 0,
      0,        cp * sz,       -sp * depth,     0,
      offsetX,  offsetY - mid * cp * sz, mid * sp * depth, 1,
    ]);
  }

  draw() {
    const { gl, canvas } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !this.bounds) return;
    if (this.easeFraming()) this.requestDraw();
    const [pixelWidth, pixelHeight] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const camera = this.cameraMatrix(width, height);
    const { yaw } = this.orbit;
    const light = [-0.55, -0.62, 0.56];
    const turned = [
      light[0] * Math.cos(yaw) + light[1] * Math.sin(yaw),
      -light[0] * Math.sin(yaw) + light[1] * Math.cos(yaw),
      light[2],
    ];

    gl.useProgram(this.faces);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.faces, 'camera'), false, camera);
    gl.uniform3fv(gl.getUniformLocation(this.faces, 'light'), turned);
    this.bindAttribute(this.faces, 'position', this.buffers.position);
    this.bindAttribute(this.faces, 'normal', this.buffers.normal);
    gl.drawArrays(gl.TRIANGLES, 0, this.faceCount);

    gl.useProgram(this.edges);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.edges, 'camera'), false, camera);
    this.bindAttribute(this.edges, 'position', this.buffers.edge);
    gl.drawArrays(gl.LINES, 0, this.edgeCount);
  }

  bindAttribute(program, name, buffer) {
    const { gl } = this;
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
  }

  listenForOrbit() {
    let last = null;
    this.canvas.addEventListener('pointerdown', event => {
      last = [event.clientX, event.clientY];
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener('pointermove', event => {
      if (!last) return;
      this.orbit.yaw += (event.clientX - last[0]) * 0.008;
      this.orbit.pitch = Math.min(1.4, Math.max(-0.2, this.orbit.pitch + (event.clientY - last[1]) * 0.006));
      last = [event.clientX, event.clientY];
      this.requestDraw();
    });
    for (const end of ['pointerup', 'pointercancel']) this.canvas.addEventListener(end, () => { last = null; });
  }
}
