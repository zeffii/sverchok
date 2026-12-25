// The live node tree in the hero: node definitions, evaluation, wires, dragging.
import { numberRange, line, cylinder, insetSpecial } from './geometry.js';

// Socket types, coloured in style.css with Sverchok's own socket colours.
const NUMBER = 'number', VERTICES = 'vertices', MATRIX = 'matrix';

// slider = [min, max, step, default]; an input without a slider only takes a wire.
// process() receives every input by name and returns every output by name.
const NODES = {
  count: {
    title: 'A Number', x: 24, y: 28,
    inputs: { value: { label: 'Int', slider: [2, 5, 1, 3], socket: null } },
    outputs: { number: ['Int', NUMBER] },
    process: ({ value }) => ({ number: value }),
  },
  range: {
    title: 'Number Range', x: 24, y: 142,
    inputs: {
      start: { label: 'Start', slider: [-180, 180, 1, 0], socket: NUMBER },
      stop: { label: 'Stop', slider: [-180, 180, 1, 0], socket: NUMBER },
      count: { label: 'Count', socket: NUMBER },
    },
    outputs: { range: ['Range', NUMBER] },
    process: ({ start, stop, count }) => ({ range: numberRange(start, stop, count) }),
  },
  line: {
    title: 'Line', x: 24, y: 408,
    inputs: {
      num: { label: 'Num', socket: NUMBER },
      step: { label: 'Steps', slider: [1, 4, 0.1, 2.4], socket: NUMBER },
    },
    outputs: { verts: ['Verts', VERTICES] },
    process: ({ num, step }) => ({ verts: line(num, step) }),
  },
  cylinder: {
    title: 'Cylinder', x: 252, y: 28,
    inputs: {
      radiusTop: { label: 'RadiusT', slider: [0.1, 1.5, 0.05, 0.6], socket: NUMBER },
      radiusBottom: { label: 'RadiusB', slider: [0.1, 1.5, 0.05, 1], socket: NUMBER },
      parallels: { label: 'Parallels', slider: [2, 30, 1, 15], socket: NUMBER },
      meridians: { label: 'Meridians', slider: [3, 24, 1, 8], socket: NUMBER },
      height: { label: 'Height', slider: [1, 8, 0.1, 5], socket: NUMBER },
      twist: { label: 'Twist', socket: NUMBER },
    },
    outputs: { verts: ['Vertices', VERTICES], polygons: ['Polygons', NUMBER] },
    // One cylinder for every number that arrives on Twist
    process: ({ twist, ...settings }) => {
      const meshes = twist.map(angle => cylinder({ ...settings, twist: angle }));
      return { verts: meshes.map(m => m.verts), polygons: meshes.map(m => m.polygons) };
    },
  },
  matrix: {
    title: 'Matrix In', x: 252, y: 440,
    inputs: { location: { label: 'Location', socket: VERTICES } },
    outputs: { matrices: ['Matrices', MATRIX] },
    process: ({ location }) => ({ matrices: location }),
  },
  inset: {
    title: 'Inset Special', x: 480, y: 90,
    inputs: {
      verts: { label: 'Vertices', socket: VERTICES },
      polygons: { label: 'Polygons', socket: NUMBER },
      inset: { label: 'Inset', slider: [0, 0.9, 0.01, 0.45], socket: NUMBER },
      distance: { label: 'Distance', slider: [-0.4, 0.4, 0.01, 0], socket: NUMBER },
    },
    outputs: { verts: ['Vertices', VERTICES], polygons: ['Polygons', NUMBER] },
    process: ({ verts, polygons, inset, distance }) => {
      const meshes = verts.map((v, i) => insetSpecial({ verts: v, polygons: polygons[i] }, inset, distance));
      return { verts: meshes.map(m => m.verts), polygons: meshes.map(m => m.polygons) };
    },
  },
  viewer: {
    title: 'Viewer Draw', x: 480, y: 390,
    inputs: {
      verts: { label: 'Vertices', socket: VERTICES },
      polygons: { label: 'Polygons', socket: NUMBER },
      matrix: { label: 'Matrix', socket: MATRIX },
    },
    outputs: {},
    process: inputs => inputs,
  },
};

// Listed so that every node comes after the nodes it depends on.
const EVALUATION_ORDER = ['count', 'range', 'line', 'cylinder', 'matrix', 'inset', 'viewer'];

const WIRES = [
  ['count.number', 'range.count'],
  ['count.number', 'line.num'],
  ['range.range', 'cylinder.twist'],
  ['line.verts', 'matrix.location'],
  ['cylinder.verts', 'inset.verts'],
  ['cylinder.polygons', 'inset.polygons'],
  ['inset.verts', 'viewer.verts'],
  ['inset.polygons', 'viewer.polygons'],
  ['matrix.matrices', 'viewer.matrix'],
];

export class NodeTree {
  constructor(container, { onResult }) {
    this.container = container;
    this.onResult = onResult;
    this.values = {};       // slider values, keyed "node.input"
    this.sliders = {};      // { element, get, set } per slider, keyed the same way
    this.sockets = {};      // socket elements, keyed "in:node.input" / "out:node.output"

    this.wireLayer = container.querySelector('.wires');
    this.probe = container.querySelector('.stethoscope');
    for (const [id, node] of Object.entries(NODES)) this.buildNode(id, node);
    this.wirePaths = WIRES.map(wire => this.buildWire(wire));
    this.layoutWires();
    this.evaluate();
    new ResizeObserver(() => this.layoutWires()).observe(container);
    document.fonts?.ready.then(() => this.layoutWires());
  }

  buildNode(id, node) {
    const element = document.createElement('div');
    element.className = 'node';
    element.setAttribute('role', 'group');
    element.setAttribute('aria-label', `${node.title} node`);
    element.style.left = `${node.x}px`;
    element.style.top = `${node.y}px`;

    const header = document.createElement('div');
    header.className = 'node-header';
    header.textContent = node.title;
    element.append(header);

    for (const [name, [label, type]] of Object.entries(node.outputs)) {
      const row = document.createElement('div');
      row.className = 'row output';
      row.append(label, this.buildSocket(`out:${id}.${name}`, type));
      element.append(row);
    }
    for (const [name, input] of Object.entries(node.inputs)) {
      const row = document.createElement('div');
      row.className = 'row input';
      if (input.socket) row.append(this.buildSocket(`in:${id}.${name}`, input.socket));
      row.append(input.slider ? this.buildField(`${id}.${name}`, node.title, input) : input.label);
      element.append(row);
    }

    this.container.append(element);
    this.makeDraggable(element, header);
  }

  buildSocket(key, type) {
    const socket = document.createElement('span');
    socket.className = `socket ${type}`;
    this.sockets[key] = socket;
    return socket;
  }

  // A Blender-style number field: a range input with its label and value drawn on top.
  buildField(key, nodeTitle, { label, slider: [min, max, step, initial] }) {
    const field = document.createElement('label');
    field.className = 'field';
    const name = document.createElement('span');
    name.textContent = label;
    const readout = document.createElement('output');
    const range = document.createElement('input');
    Object.assign(range, { type: 'range', min, max, step, value: initial });
    range.setAttribute('aria-label', `${nodeTitle}: ${label}`);
    field.append(range, name, readout);

    const decimals = (String(step).split('.')[1] || '').length;
    const show = wanted => {
      range.value = wanted;                // the browser snaps this to the slider's step
      const value = Number(range.value);
      if (value === this.values[key]) return false;
      this.values[key] = value;
      readout.textContent = value.toFixed(decimals);
      field.style.setProperty('--fill', (value - min) / (max - min));
      return true;
    };
    range.addEventListener('input', () => { show(range.value); this.evaluate(); });
    show(initial);
    this.sliders[key] = {
      element: field,
      get: () => this.values[key],
      set: value => { if (show(value)) this.evaluate(); },
    };
    return field;
  }

  evaluate() {
    const results = {};
    for (const id of EVALUATION_ORDER) {
      const inputs = {};
      for (const name of Object.keys(NODES[id].inputs)) inputs[name] = this.values[`${id}.${name}`];
      for (const [from, to] of WIRES) {
        const [target, input] = to.split('.');
        if (target === id) inputs[input] = results[from];
      }
      for (const [name, value] of Object.entries(NODES[id].process(inputs))) results[`${id}.${name}`] = value;
    }

    const twists = results['range.range'].map(t => Number(t.toFixed(1)));
    this.probe.textContent = `[[${twists.join(', ')}]]`;
    this.onResult(results['viewer.verts'].map((verts, i) => ({
      verts, polygons: results['viewer.polygons'][i], location: results['viewer.matrix'][i],
    })));
  }

  buildWire([from]) {
    const [node, output] = from.split('.');
    const type = NODES[node].outputs[output][1];
    return ['wire-outline', `wire ${type}`].map(className => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', className);
      this.wireLayer.append(path);
      return path;
    });
  }

  layoutWires() {
    const origin = this.container.getBoundingClientRect();
    const centreOf = socket => {
      const box = socket.getBoundingClientRect();
      return [box.left + box.width / 2 - origin.left, box.top + box.height / 2 - origin.top];
    };
    WIRES.forEach(([from, to], i) => {
      const [x1, y1] = centreOf(this.sockets[`out:${from}`]);
      const [x2, y2] = centreOf(this.sockets[`in:${to}`]);
      const pull = Math.max(28, Math.abs(x2 - x1) * 0.5);
      const d = `M${x1},${y1} C${x1 + pull},${y1} ${x2 - pull},${y2} ${x2},${y2}`;
      for (const path of this.wirePaths[i]) path.setAttribute('d', d);
    });
  }

  makeDraggable(element, handle) {
    let grab = null;
    handle.addEventListener('pointerdown', event => {
      grab = [event.clientX - element.offsetLeft, event.clientY - element.offsetTop];
      handle.setPointerCapture(event.pointerId);
      element.style.zIndex = this.topLayer = (this.topLayer || 2) + 1;
    });
    handle.addEventListener('pointermove', event => {
      if (!grab) return;
      const limitX = this.container.clientWidth - element.offsetWidth;
      const limitY = this.container.clientHeight - element.offsetHeight;
      element.style.left = `${Math.min(limitX, Math.max(0, event.clientX - grab[0]))}px`;
      element.style.top = `${Math.min(limitY, Math.max(0, event.clientY - grab[1]))}px`;
      this.layoutWires();
    });
    for (const end of ['pointerup', 'pointercancel']) handle.addEventListener(end, () => { grab = null; });
  }
}
