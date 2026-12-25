// Runs the same maths as the Scripted Node Lite example printed on the page.

export function startScriptDemo(container) {
  const outline = container.querySelector('.flower');
  const points = container.querySelector('.flower-points');
  const sliders = [...container.querySelectorAll('input')];

  const update = () => {
    const { petals, radius, amp } = Object.fromEntries(sliders.map(s => [s.name, Number(s.value)]));
    for (const slider of sliders) {
      const field = slider.closest('.field');
      field.querySelector('output').textContent = slider.name === 'petals' ? slider.value : Number(slider.value).toFixed(2);
      field.style.setProperty('--fill', (slider.value - slider.min) / (slider.max - slider.min));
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

  for (const slider of sliders) slider.addEventListener('input', update);
  update();
}
