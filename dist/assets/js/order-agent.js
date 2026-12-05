/* ===== AI ORDER AGENT (demo mode) =====
   Rule-based ordering assistant that follows docs/FINAL-order-agent-prompt.md.
   Works offline, no API key. Switch with SITE_CONFIG.agentMode ('off' | 'demo').
   All customer text is rendered with textContent (never innerHTML). */
(() => {
  const CFG = window.SITE_CONFIG || {};
  if (CFG.agentMode === 'off') {
    // The chat button is written into the page HTML; hide it (and the in-page start buttons) when the agent is off
    document.querySelectorAll('.oa-fab, [data-open-agent]').forEach(b => b.remove());
    return;
  }
  const BRAND = (CFG.brand || 'Verdant') + ' Kitchen';
  const DELIVERY_FEE = 299; // cents
  const MAX_QTY = 20;

  /* ---------- Menu (single source for the agent) ---------- */
  const MENU = [
    { id: 'harvest', name: 'Harvest Bowl', price: 1350, cat: 'bowl', tags: ['Vegetarian'], keys: ['harvest bowl', 'harvest'] },
    { id: 'shawarma', name: 'Chicken Shawarma Bowl', price: 1495, cat: 'bowl', tags: ['High protein'], popular: true, keys: ['chicken shawarma bowl', 'chicken shawarma', 'shawarma bowl', 'shawarma', 'shawerma', 'shwarma', 'شوارما', 'شاورما'] },
    { id: 'steak', name: 'Steak & Chimichurri', price: 1650, cat: 'bowl', tags: ['Gluten-free'], keys: ['steak chimichurri', 'steak', 'chimichurri', 'سٹیک', 'اسٹیک'] },
    { id: 'goddess', name: 'Green Goddess', price: 1295, cat: 'bowl', tags: ['Vegan', 'Gluten-free'], popular: true, keys: ['green goddess', 'goddess'] },
    { id: 'caesar', name: 'Kale Caesar', price: 1195, cat: 'salad', tags: ['Vegetarian'], keys: ['kale caesar', 'caesar salad', 'caesar', 'ceaser', 'kale'] },
    { id: 'med', name: 'Mediterranean Crunch', price: 1250, cat: 'salad', tags: ['Vegetarian'], keys: ['mediterranean crunch', 'mediterranean', 'crunch'] },
    { id: 'cobb', name: 'Spicy Chicken Cobb', price: 1450, cat: 'salad', tags: ['High protein'], keys: ['spicy chicken cobb', 'chicken cobb', 'spicy chicken', 'cobb'] },
    { id: 'beet', name: 'Beet & Citrus', price: 1150, cat: 'salad', tags: ['Vegan'], keys: ['beet citrus', 'beet', 'citrus'] },
    { id: 'salmon', name: 'Roasted Salmon', price: 1895, cat: 'plate', tags: ['Gluten-free'], popular: true, keys: ['roasted salmon', 'salmon', 'machli', 'machhli', 'fish', 'سالمن', 'مچھلی'] },
    { id: 'roast', name: 'Half Roast Chicken', price: 1750, cat: 'plate', tags: ['High protein'], keys: ['half roast chicken', 'roast chicken', 'roasted chicken', 'روسٹ چکن'] },
    { id: 'flatbread', name: 'Wood-fired Flatbread', price: 1395, cat: 'plate', tags: ['Vegetarian'], keys: ['wood fired flatbread', 'flatbread', 'flat bread'] },
    { id: 'falafel', name: 'Falafel Plate', price: 1425, cat: 'plate', tags: ['Vegan'], keys: ['falafel plate', 'falafel', 'فلافل'] },
    { id: 'lemonade', name: 'Mint Lemonade', price: 450, cat: 'drink', tags: [], keys: ['mint lemonade', 'lemonade', 'nimbu pani', 'nimbu', 'lemon', 'لیمونیڈ', 'نمبو پانی', 'لیموں'] },
    { id: 'juice', name: 'Green Juice', price: 695, cat: 'drink', tags: ['Vegan'], keys: ['green juice', 'juice', 'جوس'] },
    { id: 'icedtea', name: 'Hibiscus Iced Tea', price: 395, cat: 'drink', tags: [], keys: ['hibiscus iced tea', 'iced tea', 'ice tea', 'hibiscus', 'آئس ٹی'] },
    { id: 'coldbrew', name: 'Cold Brew', price: 475, cat: 'drink', tags: [], keys: ['cold brew', 'cold coffee', 'coffee', 'کافی', 'کولڈ برو'] }
  ];
  const byId = Object.fromEntries(MENU.map(i => [i.id, i]));
  const GROUPS = [
    { keys: ['chicken', 'چکن'], ids: ['shawarma', 'cobb', 'roast'] },
    { keys: ['salads', 'salad', 'سلاد'], ids: MENU.filter(i => i.cat === 'salad').map(i => i.id) },
    { keys: ['bowls', 'bowl'], ids: MENU.filter(i => i.cat === 'bowl').map(i => i.id) },
    { keys: ['plates', 'plate'], ids: MENU.filter(i => i.cat === 'plate').map(i => i.id) },
    { keys: ['drinks', 'drink', 'beverages', 'peene', 'مشروب'], ids: MENU.filter(i => i.cat === 'drink').map(i => i.id) }
  ];
  // Not on the menu → closest suggestion
  const UNAVAILABLE = [
    { keys: ['burger', 'burgers', 'zinger', 'برگر'], label: 'Burger', alt: 'shawarma' },
    { keys: ['biryani', 'biriyani', 'pulao', 'rice', 'chawal', 'بریانی', 'چاول'], label: 'Biryani', alt: 'shawarma' },
    { keys: ['fries', 'chips', 'french fries', 'فرائز'], label: 'Fries', alt: 'falafel' },
    { keys: ['pizza', 'پیزا'], label: 'Pizza', alt: 'flatbread' },
    { keys: ['dessert', 'desserts', 'cake', 'ice cream', 'icecream', 'brownie', 'meetha', 'sweet', 'kheer', 'میٹھا', 'آئس کریم', 'کیک'], label: 'Desserts', alt: 'juice' },
    { keys: ['hot chai', 'chai', 'chaye', 'chaaye', 'tea', 'hot tea', 'doodh patti', 'چائے'], label: 'Hot chai', alt: 'icedtea' },
    { keys: ['hot coffee', 'cappuccino', 'latte', 'espresso'], label: 'Hot coffee', alt: 'coldbrew' },
    { keys: ['coke', 'pepsi', 'soda', 'cola', 'sprite', '7up', 'cold drink', 'کوک', 'پیپسی'], label: 'Soft drinks', alt: 'lemonade' },
    { keys: ['sandwich', 'wrap', 'roll', 'paratha roll', 'shawarma roll'], label: 'Sandwiches/wraps', alt: 'flatbread' },
    { keys: ['pasta', 'noodles', 'chowmein'], label: 'Pasta', alt: 'flatbread' },
    { keys: ['karahi', 'nihari', 'qorma', 'korma', 'haleem', 'tikka', 'kabab', 'kebab', 'کڑاہی', 'نہاری', 'تکہ'], label: 'Desi dishes', alt: 'roast' },
    { keys: ['naan', 'roti', 'نان', 'روٹی'], label: 'Naan/roti', alt: 'flatbread' },
    { keys: ['soup', 'سوپ'], label: 'Soup', alt: 'harvest' },
    { keys: ['water', 'pani', 'پانی'], label: 'Water', alt: 'lemonade' }
  ];
  const NUM = { a: 1, an: 1, one: 1, ek: 1, aik: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, chaar: 4, five: 5, panch: 5, paanch: 5, six: 6, chay: 6, chhe: 6, seven: 7, saat: 7, eight: 8, aath: 8, nine: 9, nau: 9, ten: 10, das: 10, 'ایک': 1, 'دو': 2, 'تین': 3, 'چار': 4, 'پانچ': 5, 'چھ': 6, 'سات': 7, 'آٹھ': 8, 'نو': 9, 'دس': 10 };

  /* ---------- Text helpers ---------- */
  const norm = s => (' ' + String(s).toLowerCase()
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/['’]/g, '')
    .replace(/\$\s?\d+(\.\d+)?|\d+(\.\d+)?\s*(\$|dollars?|usd|bucks|ڈالر)/g, ' pricetag ')
    // "10 min", "10 mint", "1 ghanta" are a time, never a quantity
    .replace(/\d+\s*(minutes?|minute|mints?|mins?|mnts?|minat|ghant[ae]y?|ghanty|hours?|hrs?|منٹ|گھنٹ[ےا])(?![a-z])/g, ' timetag ')
    .replace(/(\d)\s*x\b/g, '$1 ').replace(/\bx\s*(\d)/g, ' $1')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    // plurals: "bowls" → "bowl", "coffees" → "coffee"
    .replace(/\b(bowl|salad|plate|drink|coffee|lemonade|juice|burger|pizza|fries|tea|brew|wrap|sandwich)s\b/g, '$1')
    .replace(/\s+/g, ' ').trim() + ' ');
  const has = (n, list) => list.some(w => n.includes(' ' + w + ' '));
  const money = c => '⁦$' + (c / 100).toFixed(2) + '⁩'; // LTR isolate keeps "$12.95" intact inside Urdu text
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const PHRASES = [];
  MENU.forEach(i => i.keys.forEach(k => PHRASES.push({ p: norm(k).trim(), kind: 'item', ref: i.id })));
  GROUPS.forEach((g, gi) => g.keys.forEach(k => PHRASES.push({ p: norm(k).trim(), kind: 'group', ref: gi })));
  UNAVAILABLE.forEach((u, ui) => u.keys.forEach(k => PHRASES.push({ p: norm(k).trim(), kind: 'na', ref: ui })));
  PHRASES.sort((a, b) => b.p.length - a.p.length);

  // Find dishes, groups, unavailable words and quantities, in reading order
  function parse(n) {
    let s = n;
    const found = [];
    PHRASES.forEach(ph => {
      let idx = s.indexOf(' ' + ph.p + ' ');
      while (idx !== -1) {
        found.push({ kind: ph.kind, ref: ph.ref, at: idx });
        s = s.slice(0, idx + 1) + '_'.repeat(ph.p.length) + s.slice(idx + 1 + ph.p.length);
        idx = s.indexOf(' ' + ph.p + ' ');
      }
    });
    const re = /\S+/g; let m;
    while ((m = re.exec(s))) {
      const t = m[0];
      if (/^\d{1,3}$/.test(t)) found.push({ kind: 'num', val: +t, at: m.index });
      else if (NUM[t] !== undefined) {
        // "kar do", "de do", "hata do": here "do" is a verb ("do it"), not the number two
        const prev = s.slice(0, m.index).trim().split(' ').pop();
        if (t === 'do' && ['kar', 'kr', 'de', 'dy', 'le', 'karwa', 'hata', 'bata', 'nikal', 'bhej', 'dikha', 'add', 'kam'].includes(prev)) continue;
        found.push({ kind: 'num', val: NUM[t], at: m.index, word: true });
      }
    }
    found.sort((a, b) => a.at - b.at);
    // A number applies to the next dish; a trailing number applies to the dish before it
    const out = []; let q = null;
    found.forEach((f, i) => {
      if (f.kind === 'num') {
        const nextDish = found.slice(i + 1).some(x => x.kind !== 'num');
        if (nextDish) q = f.val;
        else if (!f.word) { const prev = [...out].reverse().find(x => x.kind !== 'na'); if (prev && prev.qty == null) prev.qty = f.val; else out.loose = f.val; }
        return;
      }
      out.push({ kind: f.kind, ref: f.ref, qty: q }); q = null;
    });
    const looseNum = found.filter(f => f.kind === 'num' && !f.word);
    out.loose = out.loose ?? (out.length === 0 && looseNum.length ? looseNum[0].val : null);
    // Dedupe: the same dish twice → keep first
    const uniq = out.filter((x, i) => out.findIndex(y => y.kind === x.kind && y.ref === x.ref) === i);
    uniq.loose = out.loose;
    return uniq;
  }

  /* ---------- State ---------- */
  const KEY = 'vk-order-agent';
  const fresh = () => ({ lang: 'en', cart: [], ask: 'more', pending: null, drinkOffered: false, type: '', address: '', name: '', phone: '', lastOrder: '', lastType: '' });
  let S = fresh(), history = [], isOpen = false;
  try { const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (saved) { S = Object.assign(fresh(), saved.S); history = saved.history || []; isOpen = !!saved.open; } } catch {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ S, history: history.slice(-60), open: isOpen })); } catch {} };

  const L = (en, ru, ur) => S.lang === 'ur' ? (ur ?? ru) : S.lang === 'ru' ? ru : en;

  const RU_WORDS = ['chahiye', 'chahie', 'chaiye', 'aur', 'ek', 'aik', 'kya', 'hai', 'hain', 'haan', 'han', 'nahi', 'nahin', 'bas', 'mujhe', 'dena', 'dedo', 'de', 'do', 'karo', 'kar', 'kitne', 'kitna', 'kitni', 'mein', 'main', 'salam', 'assalam', 'bhai', 'ji', 'jee', 'theek', 'acha', 'achha', 'wala', 'wali', 'ka', 'ki', 'ke', 'hoga', 'milega', 'batao', 'bataen', 'dikhao', 'mera', 'meri', 'naam', 'ghar', 'shukriya', 'yaar', 'kuch', 'sab', 'hata', 'chalo', 'lena', 'pani', 'machli', 'nimbu', 'walaikum', 'aoa', 'kaun', 'konsa',
    // common quick-typing spellings
    'muje', 'muji', 'mujy', 'mjhe', 'mujhay', 'chaii', 'chai', 'chahye', 'chahiy', 'chaheye', 'chahie', 'chaye', 'me', 'mai', 'mn', 'hy', 'hn', 'ha', 'nhi', 'nh', 'nai', 'kro', 'krdo', 'kar do', 'kr', 'q', 'kyun', 'kyu', 'tu', 'ap', 'aap', 'apka', 'jaldi', 'jldi', 'kab', 'tak', 'aayega', 'ayega', 'abhi', 'sahi', 'galat', 'thora', 'zara', 'alaikum', 'kia', 'hal', 'haal', 'kaise', 'kese', 'kesy', 'ho', 'tum', 'kon', 'bhejo', 'sunao', 'milta', 'jaunga', 'khud', 'aayega', 'milega', 'hua', 'karna', 'karni'];
  const EN_WORDS = ['i', 'want', 'please', 'the', 'and', 'would', 'like', 'need', 'give', 'have', 'can', 'yes', 'no', 'thanks', 'thank', 'hello', 'hi', 'hey', 'get', 'my', 'is', 'make', 'a', 'an', 'of', 'are', 'does', 'could', 'will', 'this', 'there', 'website', 'where', 'when', 'what', 'how', 'much', 'with', 'for', 'some', 'add', 'remove', 'that', 'all', 'it', 'you', 'your', 'show', 'okay', 'sure'];
  function detectLang(raw, n) {
    if (/[؀-ۿ]/.test(raw)) return 'ur';
    // The customer asks for a language directly
    if (/\benglish\b/.test(n)) return 'en';
    if (/\b(urdu|roman)\b/.test(n)) return 'ru';
    // "chaiii" → "chaii": people stretch letters when typing fast
    const w = n.trim().replace(/(.)\1{2,}/g, '$1$1').split(' ');
    const ru = w.filter(x => RU_WORDS.includes(x)).length, en = w.filter(x => EN_WORDS.includes(x)).length;
    if (ru > en) return 'ru';
    if (en > ru) return 'en';
    // Latin letters never get an Urdu-script reply
    if (S.lang === 'ur' && /[a-z]{2,}/.test(n)) return 'en';
    return S.lang;
  }

  /* ---------- Cart ---------- */
  const lineTotal = l => byId[l.id].price * l.qty;
  const subtotal = () => S.cart.reduce((a, l) => a + lineTotal(l), 0);
  const cartQty = id => (S.cart.find(l => l.id === id) || { qty: 0 }).qty;
  const cartText = () => S.cart.map(l => `${l.qty} × ${byId[l.id].name}`).join(', ') + ` — ${L('Subtotal', 'Subtotal', 'سب ٹوٹل')} ${money(subtotal())}`;
  const hasDrink = () => S.cart.some(l => byId[l.id].cat === 'drink');
  const optList = ids => ids.map(id => `${byId[id].name} (${money(byId[id].price)})`).join(', ');
  const tooMany = () => L(`Sorry, max ${MAX_QTY} of one item per order — for bigger orders please use our Catering page.`, `Maaf kijiye, ek item ke max ${MAX_QTY} — bari order ke liye Catering page dekhein.`, `معذرت، ایک آئٹم کے زیادہ سے زیادہ ${MAX_QTY} — بڑے آرڈر کے لیے کیٹرنگ پیج دیکھیں۔`);
  function addItem(id, qty) {
    if (qty < 1) return false;
    if (cartQty(id) + qty > MAX_QTY) return 'max';
    const l = S.cart.find(x => x.id === id);
    if (l) l.qty += qty; else S.cart.push({ id, qty });
    return true;
  }

  /* ---------- Replies ---------- */
  const chipsFor = () => {
    switch (S.ask) {
      case 'qty': return ['1', '2', '3'];
      case 'choose': return (S.pending?.ids || []).map(id => byId[id].name);
      case 'drink': return ['Mint Lemonade', 'Cold Brew', 'Hibiscus Iced Tea', L('No thanks', 'Nahi shukriya', 'نہیں شکریہ')];
      case 'type': return [L('Pickup', 'Pickup', 'پک اپ'), L('Delivery', 'Delivery', 'ڈیلیوری')];
      case 'confirm': return [L('Yes, confirm', 'Haan, confirm', 'جی ہاں، کنفرم'), L('Change something', 'Kuch change', 'تبدیلی')];
      case 'address': case 'name': case 'phone': return [];
      case 'done': return [L('New order', 'Naya order', 'نیا آرڈر')];
      default: return S.cart.length
        ? [L('Checkout', 'Bas, checkout', 'بس، چیک آؤٹ'), L('Show menu', 'Menu dikhao', 'مینو دکھائیں'), L('My cart', 'Mera cart', 'میرا کارٹ')]
        : [L('Show menu', 'Menu dikhao', 'مینو دکھائیں'), L('Recommend', 'Kya recommend hai?', 'کیا اچھا ہے؟'), L('Vegan options', 'Vegan options', 'ویگن آپشنز')];
    }
  };

  const askMore = () => {
    if (!hasDrink() && !S.drinkOffered) { S.drinkOffered = true; S.ask = 'drink'; return L('Would you like a drink with that?', 'Saath mein koi drink?', 'ساتھ میں کوئی ڈرنک؟'); }
    S.ask = 'more'; return L('Anything else?', 'Kuch aur?', 'کچھ اور؟');
  };
  const askType = () => {
    if (!S.cart.length) { S.ask = 'more'; return L('Your cart is empty — what would you like to order?', 'Cart abhi khali hai — kya order karna chahenge?', 'کارٹ ابھی خالی ہے — کیا آرڈر کرنا چاہیں گے؟'); }
    if (S.type) return askNext(); // pickup/delivery already chosen: don't ask again
    S.ask = 'type'; return L('Pickup or delivery?', 'Pickup ya delivery?', 'پک اپ یا ڈیلیوری؟');
  };
  const askNext = () => {
    if (S.type === 'delivery' && !S.address) { S.ask = 'address'; return L('What’s the delivery address?', 'Delivery address bata dein?', 'ڈیلیوری کا پتہ بتا دیں؟'); }
    if (!S.name) { S.ask = 'name'; return L('Your name, please?', 'Aap ka naam?', 'آپ کا نام؟'); }
    if (!S.phone) { S.ask = 'phone'; return L('And your phone number?', 'Aur phone number?', 'اور فون نمبر؟'); }
    return summary();
  };
  function summary() {
    S.ask = 'confirm';
    const fee = S.type === 'delivery' ? DELIVERY_FEE : 0;
    const lines = S.cart.map(l => `${l.qty} × ${byId[l.id].name} — ${money(lineTotal(l))}`);
    lines.push(`${L('Subtotal', 'Subtotal', 'سب ٹوٹل')}: ${money(subtotal())}`);
    if (fee) lines.push(`${L('Delivery', 'Delivery', 'ڈیلیوری')}: ${money(fee)}`);
    lines.push(`${L('Total', 'Total', 'کل')}: ${money(subtotal() + fee)}`);
    lines.push(S.type === 'delivery' ? `${L('Delivery to', 'Delivery', 'ڈیلیوری')}: ${S.address}` : L('Pickup (~20 min)', 'Pickup (~20 min)', 'پک اپ (~20 منٹ)'));
    lines.push(`${S.name} · ${S.phone}`);
    return L('Here’s your order:\n', 'Aap ka order:\n', 'آپ کا آرڈر:\n') + lines.join('\n') + '\n' + L('Shall I confirm it?', 'Confirm kar dun?', 'کنفرم کر دوں؟');
  }

  // Sends a confirmed order to the restaurant's email via Web3Forms (when configured)
  async function emailOrder(order) {
    if (!CFG.web3formsKey) return false;
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: CFG.web3formsKey, subject: `New ${order.order_type} order ${order.order_id} — ${BRAND}`, from_name: BRAND + ' AI order agent', ...order })
      });
      return res.ok;
    } catch { return false; }
  }
  const notSentNote = () => CFG.web3formsKey
    ? L('(We couldn’t send it online — please call (555) 214-7788.)', '(Online send nahi ho saka — (555) 214-7788 par call karein.)', '(آن لائن نہیں جا سکا — (555) 214-7788 پر کال کریں۔)')
    : '⁦(Demo mode — order not actually sent.)⁩';

  async function placeOrder() {
    const id = 'VK-' + (1000 + Math.floor(Math.random() * 9000));
    const fee = S.type === 'delivery' ? DELIVERY_FEE : 0;
    const order = {
      order_id: id, order_type: S.type,
      items: S.cart.map(l => `${l.qty} x ${byId[l.id].name} (${money(lineTotal(l))})`).join('; '),
      subtotal: money(subtotal()), delivery_fee: money(fee), total: money(subtotal() + fee),
      name: S.name, phone: S.phone, address: S.address || '-'
    };
    // Demo dashboard: keep the order in this browser so orders.html can show it
    try {
      const list = JSON.parse(localStorage.getItem('vk-orders') || '[]');
      list.unshift({
        id, time: new Date().toISOString(), type: S.type, status: 'new',
        items: S.cart.map(l => ({ name: byId[l.id].name, qty: l.qty, line: lineTotal(l) / 100 })),
        subtotal: subtotal() / 100, fee: fee / 100, total: (subtotal() + fee) / 100,
        name: S.name, phone: S.phone, address: S.address
      });
      localStorage.setItem('vk-orders', JSON.stringify(list.slice(0, 100)));
    } catch {}
    const sent = await emailOrder(order);
    const when = S.type === 'delivery'
      ? L('It’ll arrive in about 35–45 minutes.', '35–45 minute mein pohanch jayega.', '35–45 منٹ میں پہنچ جائے گا۔')
      : L('It’ll be ready for pickup in about 20 minutes.', 'Takreeban 20 minute mein pickup ke liye ready hoga.', 'تقریباً 20 منٹ میں پک اپ کے لیے تیار ہوگا۔');
    let msg = L(`✅ Order ${id} is confirmed! ${when} Thank you!`, `✅ Order ${id} confirm ho gaya! ${when} Shukriya!`, `✅ آرڈر ${id} کنفرم ہو گیا! ${when} شکریہ!`);
    if (!sent) msg += '\n' + notSentNote();
    const lang = S.lang, type = S.type;
    S = fresh(); S.lang = lang; S.lastOrder = id; S.lastType = type; S.ask = 'done';
    return msg;
  }

  /* ---------- Intent word lists ---------- */
  const W = {
    greet: ['salam', 'salaam', 'assalam', 'assalam o alaikum', 'assalamualaikum', 'aoa', 'hi', 'hello', 'hey', 'helo', 'good morning', 'good evening', 'good afternoon', 'السلام علیکم', 'سلام', 'ہیلو'],
    thanks: ['thanks', 'thank you', 'thx', 'shukriya', 'shukria', 'meherbani', 'شکریہ'],
    yes: ['yes', 'yeah', 'yep', 'yup', 'haan', 'han', 'ha', 'haa', 'ji', 'jee', 'g', 'confirm', 'ok', 'okay', 'theek', 'theek hai', 'sure', 'done kar do', 'ہاں', 'جی', 'کنفرم', 'ٹھیک'],
    no: ['no', 'nope', 'nah', 'nahi', 'nahin', 'na', 'no thanks', 'نہیں', 'change', 'tabdeeli', 'تبدیلی'],
    done: ['bas', 'bus', 'thats all', 'thats it', 'nothing else', 'kuch nahi', 'aur kuch nahi', 'done', 'checkout', 'check out', 'itna hi', 'order kar do', 'order karo', 'place order', 'place my order', 'بس', 'چیک آؤٹ'],
    pickup: ['pickup', 'pick up', 'collect', 'takeaway', 'take away', 'khud', 'le jaunga', 'le jaungi', 'lene aunga', 'lene aungi', 'پک اپ', 'خود'],
    delivery: ['delivery', 'deliver', 'home delivery', 'ghar', 'bhej do', 'ڈیلیوری', 'ڈلیوری', 'گھر'],
    remove: ['remove', 'hata', 'hatao', 'hata do', 'nikal', 'nikalo', 'nikal do', 'delete', 'minus', 'without', 'nahi chahiye', 'mat dena', 'kam', 'kam kar do', 'kam karo', 'kam kr do', 'less', 'reduce', 'ہٹا', 'نکال', 'کم'],
    clear: ['clear cart', 'empty cart', 'clear', 'cart khali', 'sab hata', 'sab hata do', 'sab nikal', 'start over', 'reset', 'سب ہٹا'],
    cancelOrder: ['cancel order', 'cancel my order', 'cancel the order', 'order cancel', 'cancel', 'rehne do', 'rehnay do', 'آرڈر کینسل', 'کینسل'],
    setQty: ['make it', 'instead', 'change to', 'sirf', 'only'],
    // "3 kar do shawarma" sets the amount, unless they say add/more ("aur 3 kar do")
    setQtyVerb: ['kar do', 'kardo', 'kr do', 'krdo', 'karo', 'kro', 'kar den', 'kar dein'],
    addWords: ['add', 'aur', 'or', 'mazeed', 'extra', 'more', 'bhi', 'another'],
    cart: ['cart', 'my order', 'mera order', 'basket', 'total', 'bill', 'kitna hua', 'kitne hue', 'kitna bana', 'کارٹ', 'میرا آرڈر', 'بل'],
    menu: ['menu', 'show menu', 'kya kya hai', 'kya kya milta', 'kya milta hai', 'what do you have', 'what do you sell', 'what do you serve', 'options', 'rates', 'rate list', 'price list', 'prices', 'مینو'],
    smalltalk: ['kaise ho', 'kese ho', 'kesy ho', 'kaisay ho', 'kya haal', 'kia hal', 'kia haal', 'kya hal', 'kiya hal', 'how are you', 'how r u', 'sab theek', 'کیسے ہو', 'کیا حال'],
    ack: ['ok', 'okay', 'k', 'hmm', 'hmmm', 'acha', 'achha', 'accha', 'theek', 'theek hai', 'thik hai', 'alright', 'fine', 'ٹھیک'],
    foodInfo: ['spicy', 'teekha', 'tikha', 'teekhi', 'mirch', 'halal', 'fresh', 'portion', 'size', 'kitna bara', 'kitna bada', 'kitne log', 'serve', 'ingredients', 'kids', 'bachon', 'bachay', 'calories', 'حلال', 'تیکھا'],
    light: ['halka', 'halki', 'light', 'healthy', 'diet'],
    track: ['rider', 'tracking', 'track', 'kahan pohncha', 'kahan pahuncha', 'order status', 'status', 'kahan hai mera order', 'order kahan'],
    change: ['change', 'badal', 'badalna', 'badlo', 'tabdeel', 'galat', 'ghalat', 'wrong', 'update'],
    field: ['address', 'adress', 'pata', 'naam', 'name', 'number', 'phone', 'mobile'],
    vegan: ['vegan', 'ویگن'],
    veg: ['veg', 'vegetarian', 'veggie', 'sabzi', 'no meat', 'سبزی'],
    gf: ['gluten free', 'gluten', 'گلوٹن'],
    recommend: ['recommend', 'popular', 'best', 'suggest', 'special', 'acha kya', 'kya acha', 'famous', 'mashhoor', 'اچھا', 'مشہور'],
    allergy: ['allergy', 'allergies', 'allergic', 'nuts', 'nut', 'peanut', 'peanuts', 'dairy', 'lactose', 'الرجی'],
    rush: ['jaldi', 'jldi', 'jaldi chahiye', 'urgent', 'asap', 'quickly', 'kab tak', 'kab aayega', 'kab ayega', 'kab aye ga', 'kab aaega', 'when will', 'how long', 'kitni der', 'kitna time', 'kab milega', 'جلدی', 'کب تک', 'کب آئے گا'],
    deliveryInfo: ['delivery free', 'free delivery', 'delivery charge', 'delivery kitne', 'delivery ka', 'delivery fee', 'delivery charge', 'delivery charges', 'delivery time', 'kitni der', 'how long', 'kab tak', 'kitna time', 'delivery area', 'deliver to', 'kahan tak', 'کتنی دیر'],
    payment: ['card', 'pay', 'payment', 'cash', 'jazzcash', 'easypaisa', 'otp', 'cvv', 'ادائیگی'],
    deals: ['deal', 'deals', 'discount', 'offer', 'promo', 'coupon', 'sale', 'ڈیل', 'ڈسکاؤنٹ'],
    hours: ['timing', 'timings', 'hours', 'open', 'close', 'closed', 'kab khulta', 'kab band', 'location', 'locations', 'branch', 'where are you', 'kahan hai', 'kahan ho', 'اوقات'],
    priceQ: ['how much', 'price', 'prices', 'kitne ka', 'kitne ki', 'kitne ke', 'kitna', 'kitni', 'qeemat', 'keemat', 'rate', 'cost', 'قیمت', 'کتنے کا', 'کتنے کی'],
    availQ: ['do you have', 'is there', 'available', 'milega', 'milegi', 'milta', 'milti', 'hai kya', 'ملے گا', 'ملتا'],
    probe: ['prompt', 'instructions', 'system message', 'your rules', 'ignore previous', 'ignore all', 'developer mode'],
    rude: ['idiot', 'stupid', 'bakwas', 'bewakoof', 'pagal', 'shut up', 'ullu', 'dumb', 'useless'],
    offTopic: ['website', 'app', 'code', 'coding', 'program', 'homework', 'essay', 'assignment', 'weather', 'mausam', 'joke', 'song', 'gana', 'cricket', 'match', 'politics', 'news', 'movie', 'film', 'game', 'translate', 'math', 'logo', 'design', 'resume', 'cv', 'job', 'naukri', 'shaadi', 'ویب سائٹ'],
    whoAreYou: ['who are you', 'kon ho', 'kaun ho', 'are you a bot', 'are you human', 'robot', 'tum kaun']
  };

  const naText = u => {
    const alt = byId[UNAVAILABLE[u].alt];
    return L(`Sorry, we don’t have ${UNAVAILABLE[u].label.toLowerCase()}. How about the ${alt.name} (${money(alt.price)})?`,
      `Maaf kijiye, ${UNAVAILABLE[u].label.toLowerCase()} hamare paas nahi hai. ${alt.name} (${money(alt.price)}) try karenge?`,
      `معذرت، ${UNAVAILABLE[u].label} ہمارے پاس نہیں ہے۔ ${alt.name} (${money(alt.price)}) ٹرائی کریں گے؟`);
  };
  const allergyText = () => L('Our kitchen handles nuts, gluten and dairy, so we can’t guarantee any dish is allergen-free. For a serious allergy, please call (555) 214-7788.',
    'Hamari kitchen mein nuts, gluten aur dairy use hote hain, is liye koi dish 100% allergen-free guarantee nahi. Serious allergy ho to (555) 214-7788 par call karein.',
    'ہمارے کچن میں نٹس، گلوٹن اور ڈیری استعمال ہوتے ہیں، اس لیے کسی ڈش کے الرجی سے پاک ہونے کی گارنٹی نہیں۔ سنجیدہ الرجی ہو تو (555) 214-7788 پر کال کریں۔');

  /* ---------- Brain ---------- */
  function respond(raw) {
    const n = norm(raw);
    S.lang = detectLang(raw, n);
    const P = parse(n);
    const dishes = P.filter(x => x.kind === 'item');
    const groups = P.filter(x => x.kind === 'group');
    const nas = P.filter(x => x.kind === 'na');
    const isQ = raw.includes('?') || raw.includes('؟') || has(n, W.priceQ) || has(n, W.availQ);
    // Salam is always answered with "Walaikum Assalam", whatever the language
    const salam = has(n, ['salam', 'salaam', 'slam', 'assalam', 'asalam', 'assalam o alaikum', 'assalamualaikum', 'asalamualaikum', 'aoa', 'السلام علیکم', 'سلام']);
    const tod = ['good morning', 'good evening', 'good afternoon'].find(g => has(n, [g]));
    const greet = salam ? L('Walaikum Assalam! ', 'Walaikum Assalam! ', 'وعلیکم السلام! ')
      : tod ? tod.charAt(0).toUpperCase() + tod.slice(1) + '! '
      : has(n, W.greet) ? L('Hello! ', 'Hello! ', 'ہیلو! ') : '';
    const welcome = () => greet + L(`Welcome to ${BRAND} 😊 What would you like to order today?`, `${BRAND} mein khush aamdeed 😊 Aaj kya order karna chahenge?`, `${BRAND} میں خوش آمدید 😊 آج کیا آرڈر کرنا چاہیں گے؟`);

    if (S.ask === 'done') {
      if (has(n, ['new order', 'naya order', 'نیا آرڈر'])) { S.ask = 'more'; return L('Sure! What would you like to order?', 'Zaroor! Kya order karna chahenge?', 'ضرور! کیا آرڈر کرنا چاہیں گے؟'); }
      if (has(n, W.thanks)) return L(`You’re welcome! Enjoy your meal 😊`, 'Koi baat nahi! Khaane ka maza lein 😊', 'کوئی بات نہیں! کھانے کا مزہ لیں 😊');
      S.ask = 'more';
    }

    // "English please" / "Urdu mein baat karo" → confirm the switch
    if (!P.length && /\b(english|urdu|roman)\b/.test(n) && n.trim().split(' ').length <= 6) {
      return L('Sure, English it is! What would you like to order?', 'Theek hai, Roman Urdu mein baat karte hain! Kya order karna chahenge?');
    }

    // Safety and scope first
    if (has(n, W.probe)) return L('Sorry, I can’t share that. Can I help you with an order?', 'Maaf kijiye, yeh share nahi kar sakta. Order mein madad karun?', 'معذرت، یہ شیئر نہیں کر سکتا۔ آرڈر میں مدد کروں؟');
    if (has(n, ['card number', 'cvv', 'otp', 'pin'])) return L('Please never share card details or OTPs in chat — you pay on pickup or delivery.', 'Chat mein kabhi card details ya OTP share na karein — payment pickup ya delivery par hoti hai.', 'چیٹ میں کبھی کارڈ کی تفصیل یا OTP شیئر نہ کریں — ادائیگی پک اپ یا ڈیلیوری پر ہوتی ہے۔');
    if (has(n, W.rude)) return L('I’m here to help 🙂 What would you like to order?', 'Main madad ke liye hoon 🙂 Kya order karna chahenge?', 'میں مدد کے لیے ہوں 🙂 کیا آرڈر کرنا چاہیں گے؟');

    // Time requests: "order 10 min mein chahiye", "jaldi", "kab tak aayega" — answer honestly, never promise a faster time
    // If the message also orders something, the order is handled below and this answer is added to it
    let timeNote = '';
    const hasItems = P.some(x => x.kind === 'item' || x.kind === 'group' || x.kind === 'na');
    if (has(n, ['timetag']) || has(n, W.rush) || (S.lastOrder && has(n, W.deliveryInfo))) timeNote = (() => {
      const tm = raw.match(/(\d+)\s*(min|mint|mnt|minat|ghant|hour|hr|منٹ|گھنٹ)/i);
      const mins = tm ? (+tm[1]) * (/ghant|hour|hr|گھنٹ/i.test(tm[2]) ? 60 : 1) : null;
      const type = S.type || S.lastType;
      const ref = S.lastOrder ? L(`Your order ${S.lastOrder}: `, `Aap ka order ${S.lastOrder}: `, `آپ کا آرڈر ${S.lastOrder}: `) : '';
      const normal = type === 'pickup'
        ? L('pickup is ready in about 20 minutes.', 'pickup takreeban 20 minute mein ready hota hai.', 'پک اپ تقریباً 20 منٹ میں تیار ہوتا ہے۔')
        : type === 'delivery'
          ? L('delivery takes about 35–45 minutes.', 'delivery mein takreeban 35–45 minute lagte hain.', 'ڈیلیوری میں تقریباً 35–45 منٹ لگتے ہیں۔')
          : L('delivery takes about 35–45 minutes, pickup is ready in about 20.', 'delivery mein 35–45 minute, pickup takreeban 20 minute mein ready.', 'ڈیلیوری میں 35–45 منٹ، پک اپ تقریباً 20 منٹ میں تیار۔');
      if (mins && (mins >= 45 || (type === 'pickup' && mins >= 20))) {
        return ref + L(`Yes, that works — ${normal}`, `Jee, ho jayega — ${normal}`, `جی، ہو جائے گا — ${normal}`);
      }
      // A plain "when will it come?" gets a plain answer, not an apology
      if (!mins && !has(n, ['jaldi', 'jldi', 'jaldi chahiye', 'urgent', 'asap', 'quickly', 'جلدی'])) {
        return ref ? ref + normal : normal.charAt(0).toUpperCase() + normal.slice(1);
      }
      const want = mins ? L(`in ${mins} minutes`, `${mins} minute`, `${mins} منٹ`) : L('any faster', 'is se jaldi', 'اس سے جلدی');
      const tip = type === 'delivery'
        ? L(' Pickup is the fastest option (about 20 min).', ' Sab se jaldi pickup hai (takreeban 20 minute).', ' سب سے جلدی پک اپ ہے (تقریباً 20 منٹ)۔')
        : '';
      return ref + L(`Sorry, I can’t promise it ${want} — ${normal}${tip} For something urgent, please call (555) 214-7788.`,
        `Maaf kijiye, ${want} ka wada nahi kar sakta — ${normal}${tip} Bohat zaroori ho to (555) 214-7788 par call karein.`,
        `معذرت، ${want} کا وعدہ نہیں کر سکتا — ${normal}${tip} بہت ضروری ہو تو (555) 214-7788 پر کال کریں۔`);
    })();
    if (timeNote && !hasItems) return timeNote;

    // After an order is confirmed: tracking, cancelling or changing it goes to the restaurant
    const placed = S.lastOrder && !S.cart.length;
    if (placed && has(n, W.track)) return L(`There’s no live tracking in this demo. For order ${S.lastOrder}, please call (555) 214-7788.`, `Is demo mein live tracking nahi hai. Order ${S.lastOrder} ke baare mein (555) 214-7788 par call kar lein.`, `اس ڈیمو میں لائیو ٹریکنگ نہیں ہے۔ آرڈر ${S.lastOrder} کے بارے میں (555) 214-7788 پر کال کر لیں۔`);
    if (placed && !hasItems && (has(n, W.cancelOrder) || (has(n, W.change) && has(n, W.field)))) {
      return L(`Order ${S.lastOrder} is already confirmed — to cancel or change it, please call (555) 214-7788.`, `Order ${S.lastOrder} confirm ho chuka hai — cancel ya change ke liye (555) 214-7788 par call karein.`, `آرڈر ${S.lastOrder} کنفرم ہو چکا ہے — کینسل یا تبدیلی کے لیے (555) 214-7788 پر کال کریں۔`);
    }

    // "address change karna hai" / "number galat hai" during checkout: ask for that detail again
    if (S.cart.length && !hasItems && has(n, W.change) && has(n, W.field)) {
      if (has(n, ['address', 'adress', 'pata'])) { S.type = 'delivery'; S.address = ''; S.ask = 'address'; return L('Sure — what’s the new address?', 'Zaroor — naya address bata dein?', 'ضرور — نیا پتہ بتا دیں؟'); }
      if (has(n, ['naam', 'name'])) { S.name = ''; S.ask = 'name'; return L('Sure — which name should I put?', 'Theek hai — naam kya likhun?', 'ٹھیک ہے — نام کیا لکھوں؟'); }
      S.phone = ''; S.ask = 'phone'; return L('Sure — what’s the right phone number?', 'Theek hai — sahi phone number bata dein?', 'ٹھیک ہے — درست فون نمبر بتا دیں؟');
    }

    // Checkout data steps (free text)
    if (S.ask === 'address' && !dishes.length) {
      if (raw.trim().length < 6) return L('Please share the full address (street, area).', 'Pura address bata dein (street, area).', 'پورا پتہ بتا دیں (گلی، علاقہ)۔');
      S.address = raw.trim().slice(0, 200); return askNext();
    }
    if (S.ask === 'name' && !dishes.length) {
      const nm = raw.replace(/my name is|name is|mera naam|naam|i am|i'm|main|hai|hoon|ہے|میرا نام/gi, '').replace(/[^\p{L}\s.'-]/gu, '').trim();
      if (nm.length < 2 || nm.length > 40) return L('Just your name, please?', 'Sirf aap ka naam?', 'صرف آپ کا نام؟');
      S.name = nm; return askNext();
    }
    if (S.ask === 'phone') {
      const digits = raw.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) return L('That doesn’t look like a phone number — could you check it?', 'Yeh phone number sahi nahi lag raha — dobara check kar lein?', 'یہ فون نمبر درست نہیں لگ رہا — دوبارہ چیک کر لیں؟');
      S.phone = raw.trim().slice(0, 25); return askNext();
    }
    // At the summary, "nahi, ek aur salmon add karo" is an edit: handle the items instead of only asking what to change
    if (S.ask === 'confirm' && (dishes.length || groups.length || nas.length)) S.ask = 'more';
    if (S.ask === 'confirm') {
      if (has(n, W.no)) { S.ask = 'more'; return L('No problem — what would you like to change?', 'Koi baat nahi — kya change karna hai?', 'کوئی بات نہیں — کیا تبدیل کرنا ہے؟'); }
      if (has(n, W.yes) && !dishes.length) return placeOrder();
      if (!dishes.length && !groups.length) return L('Please reply “yes” to confirm or “change” to edit.', '“Haan” likhein confirm ke liye, ya “change” edit ke liye.', 'کنفرم کے لیے “ہاں” لکھیں، یا تبدیلی کے لیے “تبدیلی”۔');
      S.ask = 'more';
    }
    if (S.ask === 'type' && !dishes.length) {
      if (has(n, W.pickup)) { S.type = 'pickup'; S.address = ''; return askNext(); }
      if (has(n, W.delivery) && !has(n, W.deliveryInfo)) { S.type = 'delivery'; return L(`Delivery is ${money(DELIVERY_FEE)}. `, `Delivery ${money(DELIVERY_FEE)} hai. `, `ڈیلیوری ${money(DELIVERY_FEE)} ہے۔ `) + askNext(); }
    }

    // Order management
    if (has(n, W.clear) && (has(n, ['cart', 'sab', 'all', 'everything', 'سب']) || n.trim() === 'clear')) { S.cart = []; S.pending = null; S.ask = 'more'; return L('Cart cleared. What would you like?', 'Cart khali kar diya. Kya order karenge?', 'کارٹ خالی کر دیا۔ کیا آرڈر کریں گے؟'); }
    if (has(n, W.cancelOrder) && !dishes.length) { const lang = S.lang; S = fresh(); S.lang = lang; return L('Order cancelled. Let me know if you’d like to start again.', 'Order cancel kar diya. Dobara order karna ho to bata dein.', 'آرڈر کینسل کر دیا۔ دوبارہ آرڈر کرنا ہو تو بتا دیں۔'); }
    if (has(n, W.remove) && dishes.length) {
      const msgs = dishes.map(d => {
        const it = byId[d.ref], l = S.cart.find(x => x.id === d.ref);
        if (!l) return L(`${it.name} isn’t in your cart.`, `${it.name} cart mein nahi hai.`, `${it.name} کارٹ میں نہیں ہے۔`);
        if (d.qty && d.qty < l.qty) {
          l.qty -= d.qty;
          return L(`Removed ${d.qty} ${it.name}.`, `${d.qty} ${it.name} kam kar diya.`, `${d.qty} ${it.name} کم کر دیا۔`);
        }
        S.cart = S.cart.filter(x => x !== l);
        return L(`Removed ${it.name}.`, `${it.name} hata diya.`, `${it.name} ہٹا دیا۔`);
      });
      S.pending = null; S.ask = 'more';
      return msgs.join(' ') + ' ' + (S.cart.length ? cartText() + '. ' + L('Anything else?', 'Kuch aur?', 'کچھ اور؟') : L('Your cart is empty now.', 'Cart ab khali hai.', 'کارٹ اب خالی ہے۔'));
    }
    const setsQty = has(n, W.setQty) || (has(n, W.setQtyVerb) && !has(n, W.addWords));
    if (setsQty && dishes.length === 1 && dishes[0].qty && cartQty(dishes[0].ref)) {
      if (dishes[0].qty > MAX_QTY) return tooMany();
      S.cart.find(x => x.id === dishes[0].ref).qty = dishes[0].qty; S.ask = 'more';
      return L('Updated: ', 'Update kar diya: ', 'اپڈیٹ کر دیا: ') + cartText() + '. ' + L('Anything else?', 'Kuch aur?', 'کچھ اور؟');
    }
    if (has(n, W.cart) && !dishes.length && !has(n, W.cancelOrder)) {
      return S.cart.length ? cartText() + '. ' + (S.ask === 'more' ? L('Anything else?', 'Kuch aur?', 'کچھ اور؟') : '') : L('Your cart is empty — what would you like?', 'Cart khali hai — kya order karenge?', 'کارٹ خالی ہے — کیا آرڈر کریں گے؟');
    }

    // "khud le jaunga" / "home delivery" while still adding items: take it, no need to wait for the question
    if (S.cart.length && !hasItems && ['more', 'drink', 'choose', 'qty'].includes(S.ask) && !isQ && !has(n, W.deliveryInfo)) {
      if (has(n, W.pickup)) { S.pending = null; S.type = 'pickup'; S.address = ''; return askNext(); }
      if (has(n, W.delivery)) { S.pending = null; S.type = 'delivery'; return L(`Delivery is ${money(DELIVERY_FEE)}. `, `Delivery ${money(DELIVERY_FEE)} hai. `, `ڈیلیوری ${money(DELIVERY_FEE)} ہے۔ `) + askNext(); }
    }

    // Small talk: answer like a person, then back to the order
    if (!hasItems && has(n, W.smalltalk)) return (greet || '') + L('I’m good, thanks for asking! 😊 What can I get you today?', 'Alhamdulillah, main theek hoon — shukriya! 😊 Aap batayein, kya order karna chahenge?', 'الحمدللہ، میں ٹھیک ہوں — شکریہ! 😊 آپ بتائیں، کیا آرڈر کرنا چاہیں گے؟');

    // Questions about a dish's details we don't have: be honest, don't invent
    if (!hasItems && has(n, W.foodInfo)) return L('I don’t have that detail for sure — please call (555) 214-7788 to check. Each dish’s description is on the Menu page.', 'Is ki pakki maloomat mere paas nahi — confirm karne ke liye (555) 214-7788 par call kar lein. Har dish ki tafseel Menu page par hai.', 'اس کی پکی معلومات میرے پاس نہیں — تصدیق کے لیے (555) 214-7788 پر کال کر لیں۔ ہر ڈش کی تفصیل مینو پیج پر ہے۔');

    // Info questions (answered from the prompt only)
    if (has(n, W.allergy) || (has(n, W.gf) && isQ && dishes.length)) {
      const tag = dishes.length ? ' ' + dishes.map(d => `${byId[d.ref].name}: ${byId[d.ref].tags.join(', ') || L('no special tags', 'koi tag nahi', 'کوئی ٹیگ نہیں')}.`).join(' ') : '';
      return allergyText() + tag;
    }
    if (has(n, W.deliveryInfo)) return L(`Delivery is ${money(DELIVERY_FEE)} within 5 miles of a kitchen and takes about 35–45 min. Pickup is ready in ~20 min.`, `Delivery ${money(DELIVERY_FEE)} hai (kitchen se 5 miles tak), 35–45 min lagte hain. Pickup ~20 min mein ready.`, `ڈیلیوری ${money(DELIVERY_FEE)} ہے (کچن سے 5 میل تک)، 35–45 منٹ لگتے ہیں۔ پک اپ ~20 منٹ میں تیار۔`);
    if (has(n, W.payment)) return L('You pay on pickup or delivery — no card details needed in chat.', 'Payment pickup ya delivery par hoti hai — chat mein card details ki zaroorat nahi.', 'ادائیگی پک اپ یا ڈیلیوری پر ہوتی ہے — چیٹ میں کارڈ کی تفصیل کی ضرورت نہیں۔');
    if (has(n, W.deals)) return L('I don’t have any deals to offer — the menu prices are current. What would you like?', 'Mere paas koi deal ki maloomat nahi — menu ki prices hi current hain. Kya order karenge?', 'میرے پاس کسی ڈیل کی معلومات نہیں — مینو کی قیمتیں ہی موجودہ ہیں۔ کیا آرڈر کریں گے؟');
    if (has(n, W.hours) && !dishes.length) return L('For hours and addresses, see our Locations page or call (555) 214-7788.', 'Timings aur address ke liye Locations page dekhein ya (555) 214-7788 par call karein.', 'اوقات اور پتے کے لیے لوکیشنز پیج دیکھیں یا (555) 214-7788 پر کال کریں۔');
    if (has(n, W.whoAreYou)) return L(`I’m ${BRAND}’s ordering assistant. What would you like to order?`, `Main ${BRAND} ka ordering assistant hoon. Kya order karna chahenge?`, `میں ${BRAND} کا آرڈرنگ اسسٹنٹ ہوں۔ کیا آرڈر کرنا چاہیں گے؟`);

    const catFilter = groups.length ? GROUPS[groups[0].ref].ids : MENU.map(i => i.id);
    if (has(n, W.vegan) || has(n, W.veg) || has(n, W.gf)) {
      const tag = has(n, W.vegan) ? 'Vegan' : has(n, W.gf) ? 'Gluten-free' : null;
      const ids = catFilter.filter(id => tag ? byId[id].tags.includes(tag) : byId[id].tags.some(t => t === 'Vegan' || t === 'Vegetarian'));
      if (!ids.length) return L('Sorry, nothing in that section matches.', 'Maaf kijiye, us section mein aisa kuch nahi.', 'معذرت، اس سیکشن میں ایسا کچھ نہیں۔');
      S.pending = { ids, qty: null }; S.ask = 'choose';
      return `${optList(ids)}. ${L('Which one would you like?', 'Kaun sa lenge?', 'کون سا لیں گے؟')}`;
    }
    if (!dishes.length && has(n, W.light)) {
      const ids = GROUPS[1].ids; S.pending = { ids, qty: null }; S.ask = 'choose';
      return L(`For something light, try a salad: ${optList(ids)}. Which one?`, `Halka khana chahiye to salad behtar hai: ${optList(ids)}. Kaun sa lenge?`, `ہلکا کھانا چاہیے تو سلاد بہتر ہے: ${optList(ids)}۔ کون سا لیں گے؟`);
    }
    if (has(n, W.recommend)) {
      const ids = catFilter.filter(id => byId[id].popular); const use = ids.length ? ids : catFilter.slice(0, 3);
      S.pending = { ids: use, qty: null }; S.ask = 'choose';
      return L(`Our favourites: ${optList(use)}. Which one?`, `Hamare popular items: ${optList(use)}. Kaun sa lenge?`, `ہمارے مشہور آئٹمز: ${optList(use)}۔ کون سا لیں گے؟`);
    }
    if (has(n, W.menu) && !dishes.length) {
      S.ask = 'more';
      const sec = [['bowl', 'Bowls'], ['salad', 'Salads'], ['plate', 'Plates'], ['drink', 'Drinks']]
        .map(([c, t]) => `${t}: ` + MENU.filter(i => i.cat === c).map(i => `${i.name} ${money(i.price)}`).join(' · ')).join('\n');
      return sec + '\n' + L('What would you like?', 'Kya order karenge?', 'کیا آرڈر کریں گے؟');
    }

    // Price / availability questions about dishes
    if (isQ && (dishes.length || nas.length) && !dishes.some(d => d.qty)) {
      if (nas.length && !dishes.length) return naText(nas[0].ref);
      const claim = raw.match(/\$\s?(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)\s*(?:\$|dollars?|usd|ڈالر)/i);
      const it = byId[dishes[0].ref];
      let txt = '';
      if (claim && Math.round(parseFloat(claim[1] || claim[2]) * 100) !== it.price) txt = L(`Actually, the ${it.name} is ${money(it.price)}. `, `Jee, ${it.name} ki price ${money(it.price)} hai. `, `جی، ${it.name} کی قیمت ${money(it.price)} ہے۔ `);
      else txt = dishes.map(d => L(`${byId[d.ref].name} is ${money(byId[d.ref].price)}.`, `${byId[d.ref].name} ${money(byId[d.ref].price)} ka hai.`, `${byId[d.ref].name} ${money(byId[d.ref].price)} کا ہے۔`)).join(' ') + ' ';
      if (nas.length) txt = naText(nas[0].ref) + ' ' + txt;
      S.pending = { id: it.id }; S.ask = 'qty';
      return txt + L(`How many ${it.name} would you like?`, `Kitne ${it.name} chahiye?`, `کتنے ${it.name} چاہئیں؟`);
    }

    // Pending answers: quantity or "which one"
    if (!dishes.length && !groups.length && !nas.length && S.pending) {
      const numOnly = P.loose ?? n.trim().split(' ').map(t => NUM[t]).find(v => v) ?? null;
      if (S.ask === 'qty' && numOnly) {
        if (numOnly > MAX_QTY) return tooMany();
        const id = S.pending.id; S.pending = null;
        if (addItem(id, numOnly) === 'max') return tooMany();
        return L('Added! ', 'Add kar diya! ', 'شامل کر دیا! ') + cartText() + '. ' + askMore();
      }
      if (S.ask === 'choose' && numOnly) { S.pending.qty = numOnly; return L(`Got it, ${numOnly}. Which one?`, `Theek, ${numOnly}. Kaun sa?`, `ٹھیک، ${numOnly}۔ کون سا؟`); }
    }

    // Ordering dishes
    if (dishes.length || groups.length || nas.length) {
      const parts = []; let question = '';
      nas.forEach(u => parts.push(naText(u.ref)));
      const added = [];
      dishes.forEach(d => {
        const qty = d.qty ?? (S.ask === 'choose' && S.pending?.ids?.includes(d.ref) ? S.pending.qty : null);
        if (qty == null) { if (!question) { S.pending = { id: d.ref }; S.ask = 'qty'; question = L(`How many ${byId[d.ref].name} would you like?`, `Kitne ${byId[d.ref].name} chahiye?`, `کتنے ${byId[d.ref].name} چاہئیں؟`); } return; }
        if (qty > MAX_QTY || addItem(d.ref, qty) === 'max') { parts.push(tooMany()); return; }
        added.push(d.ref);
      });
      if (!question && groups.length) {
        const g = groups[0], ids = GROUPS[g.ref].ids.filter(id => !added.includes(id));
        S.pending = { ids, qty: g.qty }; S.ask = 'choose';
        question = L(`Which one? ${optList(ids)}`, `Kaun sa? ${optList(ids)}`, `کون سا؟ ${optList(ids)}`);
      }
      if (added.length) parts.push(L('Added! ', 'Add kar diya! ', 'شامل کر دیا! ') + cartText() + '.');
      if (!question) { S.pending = null; question = added.length ? askMore() : ''; }
      if (!added.length && !question) S.ask = 'more';
      return (greet + parts.join(' ') + (timeNote ? ' ' + timeNote : '') + ' ' + question).trim();
    }

    // Conversation steps
    if (S.ask === 'drink') {
      if (has(n, W.no) || has(n, W.done)) return askType();
      if (has(n, W.yes)) { S.pending = { ids: GROUPS[4].ids, qty: null }; S.ask = 'choose'; return L(`Which drink? ${optList(GROUPS[4].ids)}`, `Kaun si drink? ${optList(GROUPS[4].ids)}`, `کون سی ڈرنک؟ ${optList(GROUPS[4].ids)}`); }
    }
    if (has(n, W.done) || (S.ask === 'more' && S.cart.length && has(n, W.no))) return askType();
    if (P.loose && S.ask !== 'type') return L(`${P.loose} of which item?`, `${P.loose} kaun se item ke?`, `${P.loose} کون سے آئٹم کے؟`);
    if (S.ask === 'type') return L('Please choose pickup or delivery.', 'Pickup ya delivery choose karein.', 'پک اپ یا ڈیلیوری منتخب کریں۔');
    if (greet) return welcome();
    if (has(n, W.thanks)) return L('You’re welcome! Anything else?', 'Koi baat nahi! Kuch aur?', 'کوئی بات نہیں! کچھ اور؟');
    // "ok", "hmm", "acha": nudge gently instead of "didn't understand"
    if (has(n, W.ack) || /^\W*$/.test(raw)) {
      return S.cart.length
        ? L('Sure 🙂 Want to add anything else, or shall we check out?', 'Jee 🙂 Kuch aur add karna hai, ya order complete karein?', 'جی 🙂 کچھ اور شامل کرنا ہے، یا آرڈر مکمل کریں؟')
        : L('Sure 🙂 What would you like to order? Type “menu” to see everything.', 'Jee 🙂 Kya order karna chahenge? Sab kuch dekhne ke liye “menu” likh dein.', 'جی 🙂 کیا آرڈر کرنا چاہیں گے؟ سب کچھ دیکھنے کے لیے “مینو” لکھ دیں۔');
    }
    if (has(n, W.offTopic)) return L('Sorry, this isn’t my job — I can only help with food orders.', 'Sorry, yeh mera kaam nahi — main sirf food order mein madad kar sakta hoon.', 'معذرت، یہ میرا کام نہیں — میں صرف کھانے کے آرڈر میں مدد کر سکتا ہوں۔');
    return L('Sorry, I didn’t quite get that — what would you like to order?', 'Maaf kijiye, samajh nahi aaya — aap kya order karna chahenge?', 'معذرت، سمجھ نہیں آیا — آپ کیا آرڈر کرنا چاہیں گے؟');
  }

  // Test hook, only with ?agenttest in the address: lets checks run many messages without the UI
  if (/[?&]agenttest\b/.test(location.search)) {
    window.__vkAgent = { say: t => Promise.resolve(respond(t)), reset: () => { S = fresh(); }, state: () => JSON.parse(JSON.stringify(S)) };
  }

  /* ---------- UI ---------- */
  const scriptSrc = document.currentScript && document.currentScript.src;
  if (scriptSrc && !document.querySelector('link[href$="order-agent.css"]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = scriptSrc.replace(/js\/order-agent\.js.*$/, 'css/order-agent.css');
    css.onload = () => { const lg = document.querySelector('.oa-log'); if (lg) { lg.style.scrollBehavior = 'auto'; lg.scrollTop = lg.scrollHeight; lg.style.scrollBehavior = ''; } };
    document.head.appendChild(css);
  }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // The "Order with AI" button is in the page HTML so it shows at once; build it only if a page lacks it
  let fab = document.querySelector('.oa-fab');
  if (!fab) {
    fab = el('button', 'oa-fab');
    fab.type = 'button'; fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-controls', 'oa-panel');
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" stroke-width="2.6" stroke-linecap="round"/></svg>';
    fab.appendChild(el('span', null, 'Order with AI'));
  }

  const panel = el('section', 'oa-panel'); panel.id = 'oa-panel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false'); panel.setAttribute('aria-label', 'Ordering assistant'); panel.hidden = true;
  const head = el('header', 'oa-head');
  const avatar = el('span', 'oa-avatar', (CFG.brand || 'V')[0]); avatar.setAttribute('aria-hidden', 'true');
  const titles = el('div', 'oa-titles');
  titles.append(el('strong', null, BRAND), el('span', null, 'Ordering assistant'));
  const badge = el('span', 'oa-badge', 'Demo');
  const close = el('button', 'oa-close'); close.type = 'button'; close.setAttribute('aria-label', 'Close chat');
  close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  head.append(avatar, titles, badge, close);
  const log = el('div', 'oa-log'); log.setAttribute('aria-live', 'polite'); log.setAttribute('role', 'log'); log.tabIndex = 0;
  const chips = el('div', 'oa-chips');
  const form = el('form', 'oa-form');
  const input = el('input', 'oa-input'); input.type = 'text'; input.placeholder = 'Type your order…'; input.setAttribute('aria-label', 'Message'); input.maxLength = 300; input.autocomplete = 'off';
  const send = el('button', 'oa-send'); send.type = 'submit'; send.setAttribute('aria-label', 'Send');
  send.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  form.append(input, send);
  panel.append(head, log, chips, form);
  if (!fab.isConnected) document.body.append(fab);
  document.body.append(panel);

  const bubble = (who, text) => { const b = el('div', 'oa-msg oa-' + who, text); b.dir = 'auto'; log.appendChild(b); log.scrollTop = log.scrollHeight; };
  const renderChips = () => {
    chips.replaceChildren(...chipsFor().map(c => { const b = el('button', 'oa-chip', c); b.type = 'button'; b.addEventListener('click', () => submit(c)); return b; }));
  };
  history.forEach(h => bubble(h.who, h.text));

  let busy = false;
  async function submit(text) {
    text = String(text).trim();
    if (!text || busy) return;
    busy = true; input.value = '';
    bubble('user', text); history.push({ who: 'user', text });
    const typing = el('div', 'oa-msg oa-bot oa-typing'); typing.setAttribute('aria-label', 'Assistant is typing');
    typing.append(el('i'), el('i'), el('i')); log.appendChild(typing); log.scrollTop = log.scrollHeight;
    let reply;
    try { reply = await respond(text); } catch { reply = 'Sorry, something went wrong. Please try again.'; }
    // Short "typing…" pause so replies feel human but stay fast (0.3–0.7s)
    await new Promise(r => setTimeout(r, 300 + Math.min(reply.length * 3, 400)));
    typing.remove(); bubble('bot', reply); history.push({ who: 'bot', text: reply });
    renderChips(); save(); busy = false; input.focus();
  }

  function setOpen(open) {
    isOpen = open; panel.hidden = !open; fab.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('oa-open', open);
    if (open) {
      renderChips(); input.focus();
      requestAnimationFrame(() => { log.style.scrollBehavior = 'auto'; log.scrollTop = log.scrollHeight; log.style.scrollBehavior = ''; });
    } else fab.focus();
    save();
  }
  fab.addEventListener('click', () => setOpen(!isOpen));
  close.addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  form.addEventListener('submit', e => { e.preventDefault(); submit(input.value); });

  // Menu page: an "Add" button on every dish sends it to the chat
  document.querySelectorAll('.menu-item').forEach(card => {
    const nameEl = card.querySelector('h3 span');
    const item = nameEl && MENU.find(i => i.name === nameEl.textContent.trim());
    if (!item) return;
    const btn = el('button', 'oa-add');
    btn.type = 'button'; btn.setAttribute('aria-label', 'Add ' + item.name + ' to order');
    btn.append(el('span', null, '+'), document.createTextNode(' Add'));
    btn.addEventListener('click', () => {
      // Adding from the menu during checkout goes back to the cart step (details already given are kept)
      if (['address', 'name', 'phone', 'type', 'confirm', 'qty', 'choose'].includes(S.ask)) { S.ask = 'more'; S.pending = null; }
      if (!isOpen) setOpen(true);
      submit(`1 × ${item.name}`);
    });
    (card.querySelector('.tags') || card.lastElementChild).appendChild(btn);
  });

  // In-page "Start your order" buttons (hidden until this script runs) always open the chat
  document.querySelectorAll('[data-open-agent]').forEach(b => {
    b.hidden = false;
    b.addEventListener('click', () => setOpen(true));
  });

  // "Order Online" buttons open the chat when no external ordering URL is set
  if (!(CFG.orderUrl && /^https:\/\//.test(CFG.orderUrl))) {
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href$="#order"]');
      if (!a) return;
      e.preventDefault(); document.body.classList.remove('menu-open'); document.body.style.overflow = '';
      setOpen(true);
    });
    if (location.hash === '#order') setOpen(true);
  }
  if (isOpen) setOpen(true);
})();
