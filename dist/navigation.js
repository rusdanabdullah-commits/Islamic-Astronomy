(() => {
  const header = document.querySelector('.site-header');
  const desktop = document.getElementById('desktop-navigation');
  const drawer = document.getElementById('mobile-navigation');
  const menuButton = document.getElementById('open-navigation');
  const mobile = drawer.querySelector('nav');
  const narrow = matchMedia('(max-width: 799px)');
  mobile.append(...[...desktop.children].map(item => item.cloneNode(true)));
  const indicator = document.createElement('span');
  indicator.className = 'nav-active-line';
  indicator.setAttribute('aria-hidden', 'true');
  desktop.append(indicator);

  function updateActiveRoute() {
    const route = location.hash.split('/')[0] || '#home';
    for (const nav of [desktop, mobile]) {
      nav.querySelectorAll('a[href^="#"]').forEach(link => {
        if (link.hash === route) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      nav.querySelectorAll('details').forEach(group => {
        group.toggleAttribute('data-current', Boolean(group.querySelector('[aria-current]')));
      });
    }
    const active = [...desktop.querySelectorAll('a[href^="#"]')].find(link => link.hash === route);
    const topLevel = active?.closest('details')?.querySelector('summary') || active;
    const visible = topLevel?.getClientRects().length;
    indicator.toggleAttribute('data-visible', Boolean(visible));
    if (!visible) return;
    const {left, width} = topLevel.getBoundingClientRect();
    indicator.style.setProperty('--nav-indicator-x', `${left - desktop.getBoundingClientRect().left}px`);
    indicator.style.setProperty('--nav-indicator-width', `${width}px`);
  }
  updateActiveRoute();
  document.fonts?.ready.then(updateActiveRoute);
  window.addEventListener('resize', updateActiveRoute, {passive: true});
  document.addEventListener('alfalak-routechange', () => {
    if (location.hash === '#menu' || modalRoute(location.hash.slice(1))) {
      closeDisclosures(desktop);
      if (drawer.open) drawer.close();
    }
    updateActiveRoute();
  });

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
      const link = event.target.closest('a[href]');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (modalRoute(link.hash.slice(1)) || link.hash === '#menu') return;
      closeDisclosures(nav);
      if (drawer.open) drawer.close();
    });
  }

  function openDrawer() {
    if (drawer.open) return;
    drawer.showModal();
    menuButton.setAttribute('aria-expanded', 'true');
  }
  menuButton.addEventListener('click', openDrawer);
  document.addEventListener('alfalak-restore-navigation', ({detail: origin}) => {
    if (origin.nav !== 'desktop' && origin.nav !== 'mobile') return;
    const nav = narrow.matches ? mobile : desktop;
    if (nav === mobile) openDrawer();
    const group = [...nav.querySelectorAll('[data-nav-group]')].find(item => item.dataset.navGroup === origin.group);
    if (group) group.open = true;
    const link = [...(group || nav).querySelectorAll('a')].find(item => item.getAttribute('href') === origin.href);
    link?.focus({preventScroll: true});
    if (nav === mobile) link?.scrollIntoView({block: 'nearest', behavior: 'instant'});
  });
  document.getElementById('close-navigation').addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const {left, right, top, bottom} = drawer.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) drawer.close();
  });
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
    updateActiveRoute();
  });
})();
