/** Light and depth that follow the mouse on colored cards. Does nothing on a phone or with "reduce motion". */
export function setupMotion() {
  if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
  for (const card of document.querySelectorAll<HTMLElement>('.glow')) {
    card.addEventListener('pointermove', ({ clientX, clientY }) => {
      const box = card.getBoundingClientRect();
      const x = clientX - box.left;
      const y = clientY - box.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      card.style.setProperty('--px', `${((x / box.width - 0.5) * 22).toFixed(1)}px`);
      card.style.setProperty('--py', `${((y / box.height - 0.5) * 16).toFixed(1)}px`);
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--px');
      card.style.removeProperty('--py');
    });
  }
}
