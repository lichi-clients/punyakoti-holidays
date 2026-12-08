(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // mobile menu
  const burger = $('.burger'), menu = $('.menu');
  const header = $('.site-header');
  const setMenu = (open) => {
    if (open && header) menu.style.top = Math.max(0, header.getBoundingClientRect().bottom) + 'px';
    menu.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    burger.setAttribute('aria-expanded', open);
  };
  burger?.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu?.classList.contains('open')) setMenu(false); });
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

  // reveal on scroll
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach((el) => io.observe(el));
  } else $$('.reveal').forEach((el) => el.classList.add('in'));

  // filter chips (explore places, fleet types)
  const list = $('[data-filter-list]');
  const chips = $$('.fchip');
  const applyFilter = (val) => {
    chips.forEach((c) => c.classList.toggle('on', c.dataset.filter === val));
    $$('[data-cat]', list).forEach((el) => {
      const hide = val && el.dataset.cat !== val;
      el.classList.toggle('is-hidden', hide);
      if (!hide) el.querySelectorAll('.reveal').forEach((r) => r.classList.add('in'));
      if (!hide && el.classList.contains('reveal')) el.classList.add('in');
    });
  };
  chips.forEach((c) => c.addEventListener('click', () => applyFilter(c.dataset.filter)));
  const pre = chips.find((c) => c.classList.contains('on'));
  if (list && pre && pre.dataset.filter) applyFilter(pre.dataset.filter);

  // lightbox with album navigation (items sharing data-group)
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo viewer');
  lb.innerHTML = '<button class="close" aria-label="Close">×</button><div class="lb-content"></div>';
  document.body.appendChild(lb);
  const content = $('.lb-content', lb);
  let lastFocus = null, group = [], idx = 0;
  const close = () => { lb.classList.remove('open'); content.innerHTML = ''; document.body.style.overflow = ''; lastFocus?.focus(); };
  const show = (t) => { const img = document.createElement('img'); img.src = t.dataset.lightbox; img.alt = t.dataset.alt || ''; content.replaceChildren(img); };
  const step = (d) => { idx = (idx + d + group.length) % group.length; show(group[idx]); };
  lb.addEventListener('click', (e) => {
    if (e.target === lb || e.target.classList.contains('close')) close();
    else if (e.target.tagName === 'IMG' && group.length > 1) step(1);
  });
  addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (group.length > 1 && e.key === 'ArrowRight') step(1);
    if (group.length > 1 && e.key === 'ArrowLeft') step(-1);
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-lightbox]');
    if (!t) return;
    e.preventDefault();
    lastFocus = t;
    group = t.dataset.group ? $$(`[data-group="${t.dataset.group}"]`) : [t];
    idx = Math.max(0, group.indexOf(t));
    show(t);
    lb.classList.add('open'); document.body.style.overflow = 'hidden';
    $('.close', lb).focus();
  });

  // booking form: trip fields only for bookings; return date only for multi-day trip types
  const form = $('.bform');
  if (form) {
    const trip = $('.trip-only', form), ret = $('#ret-row'), tt = $('#f-trip'), tour = $('#f-tour');
    const multi = (ret?.dataset.multi || '').split('|');
    const sync = () => {
      const enquiry = $('input[name="kind"]:checked', form)?.value === 'enquiry';
      if (trip) trip.hidden = enquiry;
      if (ret) ret.hidden = !multi.includes(tt?.value);
    };
    tour?.addEventListener('change', () => { if (tour.value && tt && !tt.value) tt.value = 'Tour package'; sync(); });
    form.addEventListener('change', sync); sync();
  }
  // keep the return date on/after the travel date
  const d1 = $('#f-date'), d2 = $('#f-ret');
  d1?.addEventListener('change', () => { if (d2) { d2.min = d1.value; if (d2.value && d2.value < d1.value) d2.value = d1.value; } });
})();
