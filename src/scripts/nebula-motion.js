const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const elements = document.querySelectorAll('[data-nebula-reveal]');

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
