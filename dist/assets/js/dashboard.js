/* Demo Orders Dashboard — reads orders saved by the AI chat (localStorage 'vk-orders').
   Customer text is always rendered with textContent. */
(() => {
  const KEY = 'vk-orders';
  const list = document.getElementById('dash-list');
  const empty = document.getElementById('dash-empty');
  const STEPS = ['new', 'preparing', 'ready', 'completed'];
  const LABEL = { new: 'New', preparing: 'Preparing', ready: 'Ready', completed: 'Completed' };
  const NEXT = { new: 'Start preparing', preparing: 'Mark ready', ready: 'Complete' };
  let filter = 'all';
  let seen = null;

  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const store = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const money = n => '$' + Number(n || 0).toFixed(2);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const timeAgo = iso => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  };

  function stats(orders) {
    const today = new Date().toDateString();
    const t = orders.filter(o => new Date(o.time).toDateString() === today);
    const rev = t.reduce((a, o) => a + Number(o.total || 0), 0);
    document.getElementById('st-today').textContent = t.length;
    document.getElementById('st-rev').textContent = money(rev);
    document.getElementById('st-active').textContent = orders.filter(o => o.status === 'new' || o.status === 'preparing').length;
    document.getElementById('st-avg').textContent = money(t.length ? rev / t.length : 0);
  }

  function card(o, isNew) {
    const c = el('article', 'order-card s-' + o.status + (isNew ? ' fresh' : ''));
    const head = el('div', 'oc-head');
    const left = el('div');
    left.append(el('strong', 'oc-id', o.id), el('span', 'oc-time', timeAgo(o.time)));
    const badges = el('div', 'oc-badges');
    badges.append(el('span', 'oc-type', o.type === 'delivery' ? 'Delivery' : 'Pickup'), el('span', 'oc-status', LABEL[o.status] || o.status));
    head.append(left, badges);

    const items = el('ul', 'oc-items');
    (o.items || []).forEach(i => {
      const li = el('li');
      li.append(el('span', null, `${i.qty} × ${i.name}`), el('span', null, money(i.line)));
      items.appendChild(li);
    });

    const tot = el('div', 'oc-total');
    if (Number(o.fee)) tot.append(el('span', null, `Subtotal ${money(o.subtotal)} + delivery ${money(o.fee)}`));
    tot.append(el('strong', null, 'Total ' + money(o.total)));

    const cust = el('div', 'oc-cust');
    cust.append(el('span', null, o.name || '—'), el('span', null, o.phone || '—'));
    if (o.type === 'delivery' && o.address) cust.append(el('span', 'oc-addr', o.address));

    c.append(head, items, tot, cust);
    if (NEXT[o.status]) {
      const b = el('button', 'btn btn-primary oc-next', NEXT[o.status]);
      b.type = 'button';
      b.addEventListener('click', () => {
        const all = load(); const x = all.find(y => y.id === o.id && y.time === o.time);
        if (x) { x.status = STEPS[STEPS.indexOf(x.status) + 1] || 'completed'; store(all); render(); }
      });
      c.appendChild(b);
    }
    return c;
  }

  function render() {
    const orders = load();
    const keys = orders.map(o => o.id + o.time);
    const fresh = seen ? keys.filter(k => !seen.includes(k)) : [];
    seen = keys;
    stats(orders);
    const shown = orders.filter(o => filter === 'all' || o.status === filter);
    list.replaceChildren(...shown.map(o => card(o, fresh.includes(o.id + o.time))));
    empty.hidden = orders.length > 0;
    if (orders.length && !shown.length) list.appendChild(el('p', 'dash-none', 'No orders with this status.'));
    if (fresh.length) document.title = `(${fresh.length}) New order — Orders Dashboard`;
  }

  document.querySelectorAll('.dash-filter button').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.f;
    document.querySelectorAll('.dash-filter button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
  }));
  document.querySelector('.dash-clear').addEventListener('click', () => {
    if (!load().length) return;
    if (window.confirm('Delete all demo orders saved in this browser?')) { store([]); render(); }
  });
  // New orders from another tab appear instantly
  window.addEventListener('storage', e => { if (e.key === KEY) render(); });
  window.addEventListener('focus', () => { document.title = 'Orders Dashboard — Verdant Kitchen'; });
  setInterval(() => document.querySelectorAll('.oc-time').length && render(), 60000);
  render();
})();
