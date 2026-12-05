/* Shared header, mobile nav and footer — edit once, applies to every page.
   PLACEHOLDER values (brand, phone, email, socials, ORDER_URL) must be replaced with client data. */
(() => {
  const CFG = window.SITE_CONFIG || {};
  const BRAND = CFG.brand || 'Verdant';
  const ORDER_URL = 'index.html#order'; // swapped for CFG.orderUrl by main.js when set
  const links = [
    ['menu.html', 'Menu'], ['about.html', 'Our Story'], ['locations.html', 'Locations'],
    ['catering.html', 'Catering'], ['contact.html', 'Contact']
  ];
  const page = location.pathname.split('/').pop() || 'index.html';
  const li = links.map(([h, t]) => `<li><a href="${h}"${h === page ? ' aria-current="page"' : ''}>${t}</a></li>`).join('');
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  // Header and footer are written into every page's HTML (so they show without JavaScript).
  // This script only builds them when a page still has an empty <header>/<footer>.
  const header = document.getElementById('site-header');
  if (header && !header.children.length) {
    header.className = 'site-header';
    header.innerHTML = `
      <nav class="container nav" aria-label="Main">
        <a href="index.html" class="logo" aria-label="${BRAND} Kitchen home"><svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M20 8c-6.5 4.2-9.5 9.3-9.5 14.2A9.5 9.5 0 0 0 20 31.7a9.5 9.5 0 0 0 9.5-9.5C29.5 17.3 26.5 12.2 20 8z" fill="currentColor"/><path d="M20 13v19M20 19l-4-3M20 24l4.5-3.5" stroke="#c8643b" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg><span class="logo-text">${BRAND}<span>.</span></span></a>
        <ul class="nav-links">${li}</ul>
        <div class="nav-cta">
          <a href="catering.html" class="btn btn-outline">Catering</a>
          <a href="${ORDER_URL}" class="btn btn-primary">Order Online</a>
          <button class="menu-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav"><span></span><span></span><span></span></button>
        </div>
      </nav>`;
    header.insertAdjacentHTML('afterend', `
      <div class="mobile-nav" id="mobile-nav"><ul>${li}</ul>
        <a href="${ORDER_URL}" class="btn btn-primary">Order Online ${arrow}</a></div>
      <a href="${ORDER_URL}" class="btn btn-primary mobile-order">Order Online ${arrow}</a>`);
  }

  const footer = document.getElementById('site-footer');
  const year = footer && footer.querySelector('.f-year');
  if (year) year.textContent = new Date().getFullYear();
  if (footer && !footer.children.length) {
    footer.className = 'site-footer';
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="index.html" class="logo" aria-label="${BRAND} Kitchen home"><svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M20 8c-6.5 4.2-9.5 9.3-9.5 14.2A9.5 9.5 0 0 0 20 31.7a9.5 9.5 0 0 0 9.5-9.5C29.5 17.3 26.5 12.2 20 8z" fill="currentColor"/><path d="M20 13v19M20 19l-4-3M20 24l4.5-3.5" stroke="#c8643b" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg><span class="logo-text">${BRAND}<span>.</span></span></a>
            <p>Fresh, seasonal food made from scratch every day.</p>
            <div class="socials">
              <span class="social" role="img" aria-label="Instagram (demo)" title="Instagram (demo: link added once the client profile is ready)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg></span>
              <span class="social" role="img" aria-label="Facebook (demo)" title="Facebook (demo: link added once the client profile is ready)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V9H7v3h2v9h3v-9h2.5l.5-3h-3V7a1 1 0 0 1 1-1h2z"/></svg></span>
              <span class="social" role="img" aria-label="TikTok (demo)" title="TikTok (demo: link added once the client profile is ready)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.46M14 3c.5 2.5 2.3 4 5 4.3"/></svg></span>
            </div>
          </div>
          <div><h2 class="f-h">Explore</h2><ul><li><a href="menu.html">Menu</a></li><li><a href="about.html">Our Story</a></li><li><a href="locations.html">Locations</a></li><li><a href="catering.html">Catering</a></li></ul></div>
          <div><h2 class="f-h">Help</h2><ul><li><a href="contact.html">Contact</a></li><li><a href="faq.html">FAQ</a></li><li><a href="${ORDER_URL}">Order Online</a></li><li><a href="orders.html">Orders Dashboard (demo)</a></li></ul></div>
          <div><h2 class="f-h">Get in touch</h2><ul><li><a href="tel:+15552147788">(555) 214-7788</a></li><li><a href="mailto:hello@verdantkitchen.com">hello@verdantkitchen.com</a></li><li>214 Market Street, Downtown</li></ul></div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} ${BRAND} Kitchen. All rights reserved.</span>
          <span>Privacy · Terms</span>
        </div>
      </div>`;
  }
})();
