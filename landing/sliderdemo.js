// Plays a list of slider moves in a loop, one slider at a time, so visitors see
// what each one does. Touching a slider hands control over; the button resumes it.

const PAUSE_BETWEEN_MOVES = 450;

export class SliderDemo {
  // sliders: { name: { element, get(), set(value) } }
  // moves:   [[name, target, duration in ms], ...]
  constructor({ container, button, sliders, moves }) {
    Object.assign(this, { container, button, sliders, moves });
    this.index = 0;
    this.playing = false;
    this.visible = false;

    button.addEventListener('click', () => this.setPlaying(!this.playing));
    for (const type of ['pointerdown', 'keydown']) {
      container.addEventListener(type, event => {
        if (event.key !== 'Tab') this.setPlaying(false);
      });
    }
    // Nothing runs while the demo is scrolled out of view.
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.schedule();
    }, { threshold: 0.2 }).observe(container);

    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.setPlaying(!calm);
  }

  setPlaying(playing) {
    this.playing = playing;
    this.button.textContent = playing ? 'Pause demo' : 'Play demo';
    this.move = null;          // a resumed move starts again from the slider's current value
    if (!playing) this.highlight(null);
    this.schedule();
  }

  schedule() {
    const shouldRun = this.playing && this.visible;
    if (shouldRun && !this.frame) this.frame = requestAnimationFrame(now => this.tick(now));
    if (!shouldRun && this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.move = null;
    }
  }

  tick(now) {
    this.frame = 0;
    if (!this.move) this.beginMove(now);
    const { slider, from, to, start, duration } = this.move;
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const eased = t * t * (3 - 2 * t);
    slider.set(from + (to - from) * eased);

    if (now > start + duration + PAUSE_BETWEEN_MOVES) {
      this.index = (this.index + 1) % this.moves.length;
      this.move = null;
    }
    this.schedule();
  }

  beginMove(now) {
    const [name, to, duration] = this.moves[this.index];
    const slider = this.sliders[name];
    this.move = { slider, from: slider.get(), to, duration, start: now };
    this.highlight(slider.element);
    this.scrollIntoView(slider.element);
  }

  highlight(element) {
    this.highlighted?.classList.remove('active');
    element?.classList.add('active');
    this.highlighted = element;
  }

  // On narrow screens the tree scrolls sideways, so follow the slider being moved.
  scrollIntoView(element) {
    const scroller = this.container;
    if (scroller.scrollWidth <= scroller.clientWidth) return;
    const box = element.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    const offset = box.left + box.width / 2 - (frame.left + frame.width / 2);
    scroller.scrollBy({ left: offset, behavior: 'smooth' });
  }
}
