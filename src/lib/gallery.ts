/** Makes the arrows, dots and arrow keys work. */
export function setupGalleries(root: ParentNode = document) {
  for (const gallery of root.querySelectorAll<HTMLElement>('.gallery')) {
    const track = gallery.querySelector<HTMLElement>('.track')!;
    const slides = [...gallery.querySelectorAll<HTMLElement>('.slide')];
    const dots = gallery.querySelectorAll('.dots i');
    const prev = gallery.querySelector<HTMLButtonElement>('.prev');
    const next = gallery.querySelector<HTMLButtonElement>('.next');
    const count = gallery.querySelector('.count b');
    if (!prev || !next || !count) continue;

    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0;
    let goal: number | undefined;

    const left = (slide: HTMLElement) =>
      slide.offsetLeft - track.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;

    const show = (index: number) => {
      if (index === current) return;
      current = index;
      count.textContent = String(index + 1);
      dots.forEach((dot, i) => dot.classList.toggle('on', i <= index));
      prev.disabled = index === 0;
      next.disabled = index === slides.length - 1;
    };
    const go = (index: number) => {
      goal = Math.max(0, Math.min(slides.length - 1, index));
      track.scrollTo({ left: left(slides[goal]!), behavior: calm.matches ? 'auto' : 'smooth' });
    };

    let waiting = false;
    track.addEventListener('scroll', () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => {
        waiting = false;
        const distances = slides.map((slide) => Math.abs(left(slide) - track.scrollLeft));
        const focused = document.activeElement;
        show(distances.indexOf(Math.min(...distances)));
        // A disabled button cannot keep focus, so hand it to the other one.
        if ((focused === prev && prev.disabled) || (focused === next && next.disabled))
          (prev.disabled ? next : prev).focus({ preventScroll: true });
      });
    }, { passive: true });
    const settled = () => (goal = undefined);
    track.addEventListener('scrollend', settled);
    track.addEventListener('pointerdown', settled);

    // Fast clicks count from where the gallery is heading, not from where it is.
    prev.addEventListener('click', () => go((goal ?? current) - 1));
    next.addEventListener('click', () => go((goal ?? current) + 1));
    track.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      go((goal ?? current) + (event.key === 'ArrowRight' ? 1 : -1));
    });
    slides.forEach((slide, index) => slide.addEventListener('click', () => index !== current && go(index)));
  }
}
