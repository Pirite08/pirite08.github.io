(() => {
  const story = document.querySelector('[data-ff-story]');
  if (!story || !('IntersectionObserver' in window)) return;

  const supported = window.matchMedia('(min-width: 64rem) and (min-height: 40rem) and (prefers-reduced-motion: no-preference)');
  const chapters = Array.from(story.querySelectorAll('[data-ff-step]'));
  const frames = Array.from(story.querySelectorAll('[data-ff-frame]'));
  const links = Array.from(story.querySelectorAll('[data-ff-anchor]'));
  const stage = story.querySelector('.ff-stage');
  if (!stage || chapters.length === 0 || chapters.length !== frames.length) return;

  let observer;
  let active;
  let resizeFrame;

  function showChapter(id) {
    if (!id || active === id) return;
    active = id;
    for (const chapter of chapters) chapter.toggleAttribute('data-active', chapter.dataset.ffStep === id);
    for (const frame of frames) frame.toggleAttribute('data-active', frame.dataset.ffFrame === id);
    for (const link of links) {
      if (link.dataset.ffAnchor === id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
  }

  function update() {
    // Only evaluate geometry when the trigger band is entered or exited, and on resize.
    const line = window.innerHeight * .43;
    const chapter = chapters.findLast((item) => item.getBoundingClientRect().top <= line) ?? chapters[0];
    showChapter(chapter.dataset.ffStep);
  }

  function configure() {
    observer?.disconnect();
    observer = undefined;
    if (!supported.matches) {
      delete story.dataset.ffMode;
      stage.hidden = true;
      return;
    }

    const height = window.innerHeight;
    const line = Math.round(height * .43);
    story.dataset.ffMode = 'pinned';
    stage.hidden = false;
    observer = new IntersectionObserver(update, {
      rootMargin: `-${line}px 0px -${height - line - 2}px`,
    });
    for (const chapter of chapters) observer.observe(chapter);
    update();
  }

  function queueConfiguration() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = undefined;
      configure();
    });
  }

  supported.addEventListener('change', queueConfiguration);
  window.addEventListener('resize', queueConfiguration, { passive: true });
  configure();
})();
