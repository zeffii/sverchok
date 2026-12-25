// Starts the live parts of the page.
import { NodeTree } from './nodetree.js';
import { Viewport } from './viewport.js';
import { startScriptDemo } from './scriptdemo.js';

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

// Once, on load: turn one number and let the towers follow.
function playOpening() {
  const [from, to, duration] = [0, 120, 1400];
  const begin = performance.now();
  let interrupted = false;
  treePanel.addEventListener('pointerdown', () => { interrupted = true; }, { once: true });
  treePanel.addEventListener('keydown', () => { interrupted = true; }, { once: true });

  const frame = now => {
    if (interrupted) return;
    const t = Math.min(1, Math.max(0, (now - begin) / duration));
    const eased = 1 - (1 - t) ** 3;
    tree.setValue('range.stop', Math.round((from + (to - from) * eased) / 5) * 5);
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) playOpening();

startScriptDemo(document.querySelector('.script-demo'));
