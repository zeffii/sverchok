// Starts the live parts of the page.
import { NodeTree } from './nodetree.js';
import { Viewport } from './viewport.js';
import { startScriptDemo } from './scriptdemo.js';
import { SliderDemo } from './sliderdemo.js';

const stage = document.querySelector('.stage');
const treePanel = document.querySelector('.tree');
const canvas = document.querySelector('.viewport');

// On wide screens the tree overlaps the viewport, so the towers get the space beside it.
const viewport = new Viewport(canvas, {
  getFrame(width, height) {
    const sideBySide = getComputedStyle(stage).getPropertyValue('--side-by-side').trim() === '1';
    const left = sideBySide ? treePanel.offsetWidth + 24 : 16;
    return { x: left, y: 28, width: width - left - (sideBySide ? 48 : 16), height: height - 56 };
  },
});
if (!viewport.supported) document.querySelector('.no-webgl').hidden = false;

const tree = new NodeTree(treePanel, { onResult: objects => viewport.setObjects(objects) });

// Visitors who ask for less motion get the finished twist straight away.
if (matchMedia('(prefers-reduced-motion: reduce)').matches) tree.sliders['range.stop'].set(120);

new SliderDemo({
  container: document.querySelector('.tree-scroller'),
  button: document.querySelector('.stage .demo-button'),
  sliders: tree.sliders,
  moves: [
    ['range.stop', 120, 1500],
    ['count.value', 5, 1200],
    ['inset.inset', 0.85, 1300],
    ['inset.inset', 0.35, 1500],
    ['range.stop', -120, 2400],
    ['cylinder.meridians', 3, 1200],
    ['cylinder.meridians', 11, 1800],
    ['cylinder.radiusTop', 1.4, 1400],
    ['cylinder.radiusTop', 0.2, 1800],
    ['inset.distance', 0.25, 1200],
    ['inset.distance', 0, 1000],
    ['cylinder.parallels', 5, 1500],
    ['cylinder.height', 2.5, 1300],
    ['cylinder.height', 5, 1300],
    // back to where the page started
    ['cylinder.parallels', 15, 1300],
    ['cylinder.meridians', 8, 1000],
    ['cylinder.radiusTop', 0.6, 1000],
    ['inset.inset', 0.45, 1000],
    ['count.value', 3, 1000],
    ['range.stop', 0, 1500],
  ],
});

const scriptDemo = document.querySelector('.script-demo');
new SliderDemo({
  container: scriptDemo.querySelector('.node'),
  button: scriptDemo.querySelector('.demo-button'),
  sliders: startScriptDemo(scriptDemo),
  moves: [
    ['petals', 14, 2200],
    ['amp', 0.3, 1400],
    ['petals', 5, 1800],
    ['amp', 1.4, 1600],
    ['radius', 1.2, 1600],
    ['radius', 2.3, 1600],
    ['petals', 8, 1000],
    ['amp', 1, 1000],
  ],
});
