// Runs the same maths as the Scripted Node Lite example printed on the page.

// Returns the sliders in the form SliderDemo expects.
export function startScriptDemo(container) {
  const outline = container.querySelector('.flower');
  const points = container.querySelector('.flower-points');
  const inputs = [...container.querySelectorAll('input')];

  const update = () => {
    const { petals, radius, amp } = Object.fromEntries(inputs.map(s => [s.name, Number(s.value)]));
    for (const input of inputs) {
      const field = input.closest('.field');
      field.querySelector('output').textContent = input.name === 'petals' ? input.value : Number(input.value).toFixed(2);
      field.style.setProperty('--fill', (input.value - input.min) / (input.max - input.min));
    }

    const count = petals * 12;
    const verts = Array.from({ length: count }, (_, i) => {
      const angle = 2 * Math.PI * i / count;
      const arm = radius + amp * Math.cos(petals * angle);
      return [(arm * Math.cos(angle)).toFixed(3), (-arm * Math.sin(angle)).toFixed(3)];
    });
    outline.setAttribute('d', `M${verts.map(v => v.join(',')).join('L')}Z`);
    // Zero-length segments with round caps draw as dots
    points.setAttribute('d', verts.map(v => `M${v.join(',')}h0`).join(''));
  };

  for (const input of inputs) input.addEventListener('input', update);
  update();

  return Object.fromEntries(inputs.map(input => [input.name, {
    element: input.closest('.field'),
    get: () => Number(input.value),
    set: value => { input.value = value; update(); },
  }]));
}
