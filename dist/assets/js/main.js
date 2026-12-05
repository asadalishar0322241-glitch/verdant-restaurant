(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const body = document.body;

  // Header style on scroll
  const orderBar = document.querySelector('.mobile-order');
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
    if (orderBar) {
      const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 320;
      orderBar.classList.toggle('show', window.scrollY > window.innerHeight * 0.6 && !nearEnd);
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  document.querySelectorAll('.mobile-nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', () => { if (window.innerWidth > 1024) setMenu(false); });

  // Marquee: the HTML holds the lines once; add a hidden copy so the loop scrolls seamlessly
  document.querySelectorAll('.marquee-track').forEach(track => {
    [...track.children].forEach(c => {
      const copy = c.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
    });
  });

  // Scroll reveal
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => io.observe(el));
  } else {
    items.forEach(el => el.classList.add('in'));
  }

  // Menu tabs: highlight current category
  const tabs = document.querySelectorAll('.menu-tabs a');
  if (tabs.length && 'IntersectionObserver' in window) {
    const tio = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) tabs.forEach(t => t.classList.toggle('active', t.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.menu-cat').forEach(s => tio.observe(s));
  }

  const CFG = window.SITE_CONFIG || {};

  // Menu diet filter
  const dietBtns = document.querySelectorAll('.diet-filter button');
  dietBtns.forEach(b => b.addEventListener('click', () => {
    const diet = b.dataset.diet;
    dietBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    let shown = 0;
    document.querySelectorAll('.menu-cat').forEach(cat => {
      let n = 0;
      cat.querySelectorAll('.menu-item').forEach(it => {
        const ok = !diet || [...it.querySelectorAll('.tag')].some(t => t.textContent.trim() === diet);
        it.classList.toggle('hide', !ok); if (ok) { n++; it.classList.add('in'); }
      });
      cat.classList.toggle('hide', n === 0); shown += n;
    });
    document.querySelectorAll('.menu-tabs a').forEach(t => {
      const sec = document.querySelector(t.getAttribute('href'));
      t.hidden = sec ? sec.classList.contains('hide') : false;
    });
    const nr = document.querySelector('.no-results'); if (nr) nr.hidden = shown > 0;
  }));

  // Links still waiting for client URLs (href="#"): mark as unavailable instead of jumping to top
  document.querySelectorAll('a[href="#"]').forEach(a => {
    a.setAttribute('aria-disabled', 'true');
    a.title = 'Coming soon';
    a.style.cursor = 'not-allowed';
    a.addEventListener('click', e => e.preventDefault());
  });

  // Ordering: point every order link to the client's ordering platform when configured
  if (CFG.orderUrl && /^https:\/\//.test(CFG.orderUrl)) {
    document.querySelectorAll('a[href$="#order"]').forEach(a => {
      a.href = CFG.orderUrl; a.target = '_blank'; a.rel = 'noopener';
    });
  }

  // Google Analytics 4 (only when an ID is configured)
  if (/^G-[A-Z0-9]+$/.test(CFG.ga4Id || '')) {
    const s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CFG.ga4Id;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', CFG.ga4Id, { anonymize_ip: true });
  }

  // Forms: validate, then send via Web3Forms when configured
  document.querySelectorAll('form[data-form]').forEach(form => {
    form.setAttribute('novalidate', '');
    // Honeypot field to block spam bots (hidden from people)
    form.insertAdjacentHTML('afterbegin', '<input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none">');
    const status = form.querySelector('.form-status');
    const btn = form.querySelector('button[type="submit"]');
    let sending = false;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (sending) return;
      let ok = true;
      form.querySelectorAll('input, select, textarea').forEach(el => {
        const field = el.closest('.field');
        if (!field) return;
        const err = field.querySelector('.err');
        let msg = '';
        if (el.validity.valueMissing) msg = 'This field is required.';
        else if (el.validity.typeMismatch) msg = 'Please enter a valid ' + (el.type === 'email' ? 'email address.' : 'value.');
        else if (el.validity.rangeUnderflow) msg = 'Value is too low.';
        else if (el.validity.patternMismatch) msg = 'Please check the format.';
        field.classList.toggle('invalid', !!msg);
        if (err) err.textContent = msg;
        if (msg && ok) { el.focus(); ok = false; }
      });
      status.className = 'form-status';
      status.textContent = '';
      if (!ok) return;

      if (!CFG.web3formsKey && CFG.demoMode) {
        btn.disabled = true; btn.textContent = 'Sending…';
        setTimeout(() => {
          form.reset(); btn.disabled = false; btn.textContent = btn.dataset.label;
          status.className = 'form-status ok';
          status.textContent = 'Thank you — your message has been received. We\'ll be in touch soon.';
        }, 900);
        return;
      }
      if (!CFG.web3formsKey) {
        status.textContent = 'Online sending is not set up yet. Please contact us by phone or email for now.';
        return;
      }
      if (form.botcheck.checked) return;

      const data = Object.fromEntries(new FormData(form));
      delete data.botcheck;
      data.access_key = CFG.web3formsKey;
      data.subject = `New ${form.dataset.form} enquiry — ${CFG.brand || 'Website'}`;
      data.from_name = (CFG.brand || 'Website') + ' website';

      sending = true; btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.success) {
          form.reset();
          status.className = 'form-status ok';
          status.textContent = 'Thank you — your message has been sent. We\'ll be in touch soon.';
        } else {
          throw new Error(json.message || 'Request failed');
        }
      } catch {
        status.textContent = 'Sorry, your message could not be sent. Please try again or contact us by phone or email.';
      } finally {
        sending = false; btn.disabled = false; btn.textContent = btn.dataset.label || btn.textContent.replace('Sending…', 'Send');
      }
    });
    if (btn) btn.dataset.label = btn.textContent;
  });

  // Footer year
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
