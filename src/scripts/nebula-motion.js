const headings = document.querySelectorAll('[data-nebula-reveal]');

if ('IntersectionObserver' in window) {
  const headingObserver = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.setAttribute('data-nebula-entered', '');
      headingObserver.unobserve(target);
    }
  }, { threshold: .45 });

  headings.forEach(heading => headingObserver.observe(heading));
}

const sectionLinks = [...document.querySelectorAll('[data-site-nav] nav a[href^="#"]')];
const sections = [...new Set(sectionLinks.map(link => link.hash))]
  .map(hash => document.getElementById(hash.slice(1)))
  .filter(Boolean);

if (sections.length) {
  let frame = 0;
  let currentSection;

  function updateSection() {
    frame = 0;
    const readingLine = Math.min(window.innerHeight * .35, 230);
    let active;

    for (const section of sections) {
      if (section.getBoundingClientRect().top <= readingLine) active = section.id;
    }

    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      active = sections.at(-1).id;
    }

    if (active === currentSection) return;
    for (const link of sectionLinks) {
      if (link.hash.slice(1) === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    currentSection = active;
  }

  function queueUpdate() {
    if (!frame) frame = requestAnimationFrame(updateSection);
  }

  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  window.addEventListener('hashchange', queueUpdate);
  queueUpdate();
}
