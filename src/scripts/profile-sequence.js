for (const sequence of document.querySelectorAll('[data-profile-sequence]')) {
  const stage = sequence.querySelector('[data-profile-stage]');
  const moments = [...sequence.querySelectorAll('[data-profile-moment]')];
  if (!stage || moments.length === 0) continue;

  const stickyLayout = window.matchMedia('(min-width: 52rem) and (min-height: 36rem)');
  let isNearViewport = !('IntersectionObserver' in window);
  let frame = 0;

  function update() {
    frame = 0;
    let activeMoment = moments[0];

    if (stickyLayout.matches) {
      const activationLine = window.innerHeight * .51;
      for (const moment of moments) {
        if (moment.getBoundingClientRect().top > activationLine) break;
        activeMoment = moment;
      }
    }

    const activeState = activeMoment.dataset.profileMoment;
    if (stage.dataset.state === activeState) return;

    stage.dataset.state = activeState;
    for (const moment of moments) moment.toggleAttribute('data-active', moment === activeMoment);
  }

  function scheduleUpdate() {
    if (isNearViewport && frame === 0) frame = window.requestAnimationFrame(update);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      isNearViewport = entry.isIntersecting;
      scheduleUpdate();
    }, { rootMargin: '160px 0px' });
    observer.observe(sequence);
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  scheduleUpdate();
}
