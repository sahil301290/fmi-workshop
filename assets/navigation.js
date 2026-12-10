/* One content tree: section navigation on wide screens, native scrolling on narrow screens. */
(() => {
  const pages = [...document.querySelectorAll('.workshop-page')];
  const controls = document.getElementById('page-controls');
  const viewControls = document.getElementById('view-controls');
  const viewToggle = document.getElementById('view-toggle');
  const previous = document.getElementById('page-prev');
  const next = document.getElementById('page-next');
  const selector = document.getElementById('page-select');
  const count = document.getElementById('page-count');
  const meter = document.getElementById('page-meter-fill');
  const navLinks = [...document.querySelectorAll('#primary-navigation a')];
  const wide = matchMedia('(min-width: 1000px)');
  let continuous = false;
  let active = 0;
  let paged = false;
  let lastLocation = null;
  const hashId = () => {
    try { return decodeURIComponent(location.hash.slice(1)); }
    catch { return ''; }
  };
  const indexFor = id => {
    if (!id || id === 'top' || id === 'main') return 0;
    const target = document.getElementById(id);
    return target ? pages.indexOf(target.closest('.workshop-page')) : -1;
  };
  const markActive = index => {
    active = index;
    navLinks.forEach(link => {
      const current = indexFor(link.hash.slice(1)) === index;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', paged ? 'page' : 'location');
      else link.removeAttribute('aria-current');
    });
    selector.value = pages[index].dataset.pageAnchor;
    count.textContent = `Page ${index + 1} of ${pages.length}`;
    meter.style.width = `${(index + 1) / pages.length * 100}%`;
    previous.hidden = index === 0;
    next.hidden = index === pages.length - 1;
    if (index > 0) {
      previous.href = `#${pages[index - 1].dataset.pageAnchor}`;
      previous.setAttribute('aria-label', `Previous: ${pages[index - 1].dataset.pageTitle}`);
    }
    if (index < pages.length - 1) {
      next.href = `#${pages[index + 1].dataset.pageAnchor}`;
      next.setAttribute('aria-label', `Next: ${pages[index + 1].dataset.pageTitle}`);
    }
  };
  const show = index => {
    pages.forEach((page, i) => { page.hidden = paged && i !== index; });
    markActive(index);
  };
  const scrollToTarget = (id, focus = false) => {
    const target = document.getElementById(id);
    const page = pages[active];
    const heading = target?.matches('section') ? target.querySelector('h1,h2') : target?.querySelector('h1,h2,h3');
    if (!id || id === 'top' || id === 'main' || id === page.dataset.pageAnchor) {
      window.scrollTo({top:0, behavior:'instant'});
    } else if (target) {
      target.scrollIntoView({block:'start', behavior:'instant'});
    }
    if (focus) {
      const focusTarget = heading || page.querySelector('h1,h2');
      if (focusTarget) {
        focusTarget.setAttribute('tabindex','-1');
        focusTarget.focus({preventScroll:true});
      }
    }
  };
  const fromLocation = (focus = false, force = false) => {
    const id = hashId();
    if (!force && lastLocation === location.href) return;
    lastLocation = location.href;
    const index = indexFor(id);
    if (index < 0) return;
    show(index);
    if (paged) scrollToTarget(id, focus);
  };
  const currentVisible = () => {
    const y = document.querySelector('.site-header').getBoundingClientRect().bottom + 20;
    let index = 0;
    pages.forEach((page, i) => { if (page.getBoundingClientRect().top <= y) index = i; });
    return index;
  };
  const applyMode = (initial = false) => {
    const wasPaged = paged;
    const previousIndex = active;
    const newPaged = wide.matches && !continuous;
    const index = initial ? Math.max(0,indexFor(hashId())) : wasPaged ? previousIndex : currentVisible();
    paged = newPaged;
    document.documentElement.classList.toggle('paged-mode', paged);
    controls.hidden = !paged;
    viewControls.hidden = !wide.matches;
    viewToggle.textContent = paged ? 'View as continuous page' : 'View page by page';
    viewToggle.setAttribute('aria-pressed', String(!paged));
    show(index);
    if (initial) {
      if (paged) fromLocation(false,true);
    } else if (wasPaged !== paged) {
      const id = indexFor(hashId()) === index && hashId() ? hashId() : pages[index].dataset.pageAnchor;
      if (paged) {
        if (hashId() !== id) history.replaceState(null,'',`#${id}`);
        lastLocation = location.href;
        scrollToTarget(id);
      } else {
        document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
  };
  const go = (id, focus = true) => {
    if (indexFor(id) < 0) return;
    if (hashId() !== id) history.pushState(null,'',`#${id}`);
    fromLocation(focus,true);
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!paged || !link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = link.getAttribute('href').slice(1);
    if (indexFor(id) < 0 || id === 'main') return;
    event.preventDefault();
    go(id);
  });
  selector.addEventListener('change', () => go(selector.value));
  viewToggle.addEventListener('click', () => { continuous = !continuous; applyMode(); });
  wide.addEventListener('change', () => applyMode());
  window.addEventListener('popstate', () => fromLocation());
  window.addEventListener('hashchange', () => fromLocation());
  let scheduled = false;
  window.addEventListener('scroll', () => {
    if (paged || scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { if (!paged) markActive(currentVisible()); scheduled = false; });
  }, {passive:true});
  // Arrow navigation is limited to the page controls, leaving forms and normal reading untouched.
  controls.addEventListener('keydown', event => {
    if (!paged || event.target.matches('select,input,textarea') || event.altKey || event.ctrlKey || event.metaKey) return;
    const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (offset && pages[active + offset]) { event.preventDefault(); go(pages[active + offset].dataset.pageAnchor); }
  });
  applyMode(true);
})();
