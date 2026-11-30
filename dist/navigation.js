(() => {
  const header = document.querySelector('.site-header');
  const desktop = document.getElementById('desktop-navigation');
  const drawer = document.getElementById('mobile-navigation');
  const menuButton = document.getElementById('open-navigation');
  const mobile = drawer.querySelector('nav');
  const narrow = matchMedia('(max-width: 799px)');
  mobile.append(...[...desktop.children].map(item => item.cloneNode(true)));

  function closeDisclosures(scope, except) {
    scope.querySelectorAll('details[open]').forEach(item => {
      if (item !== except) item.open = false;
    });
  }

  function updateHeader() {
    header.classList.toggle('is-scrolled', window.scrollY >= 48);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, {passive: true});

  for (const nav of [desktop, mobile]) {
    nav.querySelectorAll('details').forEach(item => {
      item.addEventListener('toggle', () => {
        if (item.open) closeDisclosures(nav, item);
      });
    });
    nav.addEventListener('click', event => {
      if (!event.target.closest('a[href]') || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      closeDisclosures(nav);
      if (drawer.open) drawer.close();
    });
  }

  menuButton.addEventListener('click', () => {
    if (drawer.open) return;
    drawer.showModal();
    menuButton.setAttribute('aria-expanded', 'true');
  });
  document.getElementById('close-navigation').addEventListener('click', () => drawer.close());
  drawer.addEventListener('close', () => {
    closeDisclosures(mobile);
    menuButton.setAttribute('aria-expanded', 'false');
  });
  narrow.addEventListener('change', () => {
    if (!narrow.matches && drawer.open) drawer.close();
    closeDisclosures(desktop);
  });

  document.addEventListener('click', event => {
    if (!desktop.contains(event.target)) closeDisclosures(desktop);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = desktop.querySelector('details[open]');
    if (!open) return;
    closeDisclosures(desktop);
    open.querySelector('summary').focus();
  });
  window.addEventListener('hashchange', () => {
    closeDisclosures(desktop);
    if (drawer.open) drawer.close();
  });
})();
