const siteNav = document.querySelector('[data-site-nav]');
const trigger = siteNav?.querySelector('[data-site-menu-trigger]');
const menu = siteNav?.querySelector('[data-site-menu]');
const closeButton = menu?.querySelector('[data-site-menu-close]');

if (siteNav && trigger && menu && closeButton && typeof menu.showModal === 'function') {
  const narrow = window.matchMedia('(max-width: 42rem)');
  siteNav.dataset.menuReady = '';
  trigger.hidden = false;

  trigger.addEventListener('click', () => {
    if (!narrow.matches || menu.open) return;
    menu.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('site-menu-open');
  });

  closeButton.addEventListener('click', () => menu.close());
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a[href^="#"]')) menu.close('section');
  });
  menu.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('site-menu-open');
    if (menu.returnValue !== 'section') {
      (narrow.matches ? trigger : siteNav.querySelector('.site-nav__home'))?.focus();
    }
    menu.returnValue = '';
  });

  narrow.addEventListener('change', () => {
    if (!narrow.matches && menu.open) menu.close();
  });
}
