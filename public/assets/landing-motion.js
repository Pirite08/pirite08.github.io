const prefersMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const statements = document.querySelectorAll('[data-word-reveal]');

if (prefersMotion.matches && 'IntersectionObserver' in window) {
  for (const statement of statements) {
    const words = Array.from(statement.querySelectorAll('.statement-word'));
    if (!words.length) continue;
    let revealed = 0;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const amount = Math.min(words.length, Math.ceil(entry.intersectionRatio * words.length));
        for (; revealed < amount; revealed += 1) words[revealed].classList.add('is-readable');
        if (revealed === words.length) observer.disconnect();
      }
    }, {
      rootMargin: '0px 0px -28% 0px',
      threshold: Array.from({ length: words.length + 1 }, (_, index) => index / words.length),
    });
    statement.classList.add('has-word-motion');
    observer.observe(statement);
    prefersMotion.addEventListener('change', event => {
      if (!event.matches) {
        observer.disconnect();
        statement.classList.remove('has-word-motion');
      }
    }, { once: true });
  }
}
