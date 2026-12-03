const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const elements = document.querySelectorAll('[data-nebula-reveal]');
const hero = document.querySelector('[data-nebula-hero]');
const cloud = hero?.querySelector('[data-nebula-cloud]');

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) reveal(target);
    }
  }, { threshold: .08 });

  function reveal(element) {
    if (element.classList.contains('nebula-pending')) element.classList.add('nebula-visible');
    element.classList.remove('nebula-pending');
    revealObserver.unobserve(element);
  }

  if (!reduceMotion.matches) {
    for (const element of elements) {
      if (element.getBoundingClientRect().top > window.innerHeight) {
        element.classList.add('nebula-pending');
        revealObserver.observe(element);
      }
    }
    document.addEventListener('focusin', ({ target }) => {
      for (const element of elements) {
        if (element.contains(target)) reveal(element);
      }
    });
  }

  reduceMotion.addEventListener('change', ({ matches }) => {
    if (matches) elements.forEach(reveal);
  });
}

if (hero && cloud) {
  let frame = 0;

  function renderSky() {
    frame = 0;
    const shift = reduceMotion.matches ? 0 : Math.min(window.scrollY * .18, hero.offsetHeight * .16);
    cloud.style.setProperty('--cloud-shift', `${shift}px`);
  }

  function queueSky() {
    if (!frame) frame = requestAnimationFrame(renderSky);
  }

  window.addEventListener('scroll', queueSky, { passive: true });
  reduceMotion.addEventListener('change', queueSky);
  renderSky();
}
