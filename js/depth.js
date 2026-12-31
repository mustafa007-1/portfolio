// Depth made with CSS: pictures lean towards the pointer, and sections turn into place when first seen.

export function addDepth() {
  if (matchMedia('(hover: hover)').matches) {
    for (const el of document.querySelectorAll('.poster, .shot')) {
      el.classList.add('lean');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', `${(x - 0.5) * 18}deg`);
        el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
        el.style.setProperty('--mx', `${x * 100}%`);
        el.style.setProperty('--my', `${y * 100}%`);
        el.style.setProperty('--shine', 1);
      });
      el.addEventListener('pointerleave', () => { for (const p of ['--rx', '--ry', '--shine']) el.style.removeProperty(p); });
    }
    // The name is cut from a thick block; its side turns with the pointer.
    const name = document.querySelector('h1');
    name.classList.add('solid');
    const carve = (x) => name.style.setProperty('--deep', Array.from({ length: 9 }, (_, i) => `${(-x * (i + 1) * 0.9).toFixed(1)}px ${i + 1}px 0 ${i < 8 ? '#9a6a14' : '#4a340c'}`).join(', '));
    carve(-0.4);
    addEventListener('pointermove', (e) => carve((e.clientX / innerWidth) * 2 - 1), { passive: true });
  }

  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('entered');
      requestAnimationFrame(() => target.classList.remove('enter'));
      seen.unobserve(target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of document.querySelectorAll('main h2, .posters article, .wide article, .next, .more li, .facts, #form')) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add('enter');
    if (el.matches('.posters article')) el.style.setProperty('--wait', `${[...el.parentElement.children].indexOf(el) * 0.12}s`);
    seen.observe(el);
  }
}
