# MASTER PROMPT — Add an AI Order-Taking Agent to the Restaurant Website

> Copy everything below the line and give it to the AI developer (Claude Code or similar).

---

You are a senior front-end developer. Add a **premium AI order-taking chat agent** to my existing restaurant website. Read this whole brief before writing any code.

## 1. Project context
- Static website: plain **HTML + CSS + vanilla JavaScript**. No framework, no build step, no npm.
- Pages: `index.html`, `menu.html`, `about.html`, `locations.html`, `catering.html`, `contact.html`, `faq.html`, `404.html`.
- Shared files: `assets/css/styles.css`, `assets/js/config.js` (all settings), `assets/js/layout.js` (header and footer), `assets/js/main.js`.
- Brand: **Verdant Kitchen**, a dummy demo site used to pitch restaurant clients. Colours are CSS variables in `styles.css` (`--forest`, `--cream`, `--clay`, etc.). Fonts are Fraunces (headings) and Inter (body).
- Every page has a strict **Content-Security-Policy** meta tag. Keep it working: no inline scripts and no external scripts unless the CSP is updated on every page.
- The menu (16 items, 4 categories, prices in `$`) is in `menu.html`.

## 2. Goal
A customer can open a chat on any page, type their order in natural language (**English or Roman Urdu**), and the agent builds the cart, collects pickup or delivery details, shows a summary, gets confirmation and places the order.

## 3. Two modes (switch in `config.js`)
Add to `window.SITE_CONFIG`:
```js
agentMode: 'demo',   // 'off' | 'demo' | 'live'
agentEndpoint: '',   // live mode only: URL of the server proxy
```
- **demo:** no AI API and no cost. A smart rule-based assistant in JavaScript that understands quantities ("2", "do", "ek", "x2"), dish names and casual names (coffee → Cold Brew, chai → Iced Tea, nimbu pani → Mint Lemonade, pizza → Flatbread, machli → Salmon), add, remove, clear, cart, checkout and cancel. It must also handle questions about price, vegan or veg options, recommendations, delivery and allergies. It must work fully offline so I can show it to clients.
- **live:** real AI (Claude API, model `claude-haiku-5-5` for low cost). The browser must **never** hold the API key. Build a small **Cloudflare Worker** in `/worker` that keeps the key as a secret, adds the system prompt from `docs/order-agent-master-prompt.md`, calls the API and returns the reply. It must also limit requests per visitor and only accept requests from the site's domain.

## 4. Chat UI requirements
- Floating **"Order with AI"** button at the bottom right of every page, styled with the site's colours and fonts. It should look premium, not like a generic chatbot.
- Chat panel: header (brand avatar, "Ordering assistant", a "Demo" badge in demo mode, close button), message list, **quick-reply chips** (Show menu, Recommend, Vegan options, Checkout, Pickup/Delivery, Confirm), and a text input with a send button.
- A typing indicator with a short realistic delay.
- **Mobile (≤760px):** the panel opens full screen. The button must not cover the existing `.mobile-order` bar. Input font must be 16px to stop iOS zoom.
- Every existing **"Order Online" / "Start Your Order" / "Order from here"** button (links ending in `#order`) should open the chat when `orderUrl` in `config.js` is empty.
- Keep the cart and the chat history in `sessionStorage`, so they survive moving between pages.
- Accessibility: `role="dialog"`, `aria-live` on the message list, keyboard support (Enter to send, Esc to close), focus goes to the input on open and returns to the button on close, and visible focus styles.
- Security: render all customer text with `textContent`, never `innerHTML`.

## 5. Order flow (both modes)
1. Greet, then take items. If a word matches more than one dish (e.g. "chicken"), ask which one with chips.
2. After each change, show the cart with item lines, quantities and subtotal.
3. Suggest a drink once if the cart has none.
4. Pickup or delivery → delivery address (delivery only) → name → phone (validate 7–15 digits).
5. Final summary: lines, subtotal, delivery fee (`$2.99`), **total**. Ask for an explicit confirmation.
6. On confirmation: generate an order number (`VK-1234`) and show the ready time (pickup ~20 min, delivery 35–45 min).
7. **Sending the order:** if `web3formsKey` is set in `config.js`, email the full order to the restaurant through Web3Forms (the same way `main.js` sends forms). If it is not set, show "Demo mode — order not actually sent."
8. The customer can edit, remove items or cancel at any step.

## 6. Rules for the agent
Follow `docs/order-agent-master-prompt.md`:
- Only items from the menu.
- Never invent prices or deals, and do the maths correctly to 2 decimals.
- Never ask for card details or OTPs.
- Give the allergy warning when allergies come up.
- Maximum 20 of any one item; send larger orders to the Catering page.

## 7. Files to create or change
- `assets/js/menu-data.js`: menu items (id, name, price, category, tags, popular, keys or aliases, description). It is the single source for the agent.
- `assets/js/order-agent.js`: the widget plus the demo brain plus a live-mode client.
- `assets/css/styles.css`: add an "AI order agent" section at the end.
- `assets/js/config.js`: the new settings with comments.
- Every HTML page: add the two new `<script>` tags after `main.js` (`404.html` uses absolute `/assets/...` paths).
- `worker/` (live mode): `worker.js`, `wrangler.toml`, and a short `README.md` with deploy steps.
- Do **not** break or restyle anything that already exists.

## 8. Testing (required before you finish)
Run the site locally (preview config is in `.claude/launch.json`) and test in the browser:
- "2 shawarma bowl aur ek coffee" → 2 × Chicken Shawarma Bowl + 1 × Cold Brew, subtotal $34.65
- "chicken" → asks which chicken dish
- "remove coffee", "clear cart", "show menu", "vegan options", "how much is the salmon?"
- A full delivery checkout → total includes $2.99 → confirmation shows an order number
- The "Order Online" button opens the chat; the cart survives a page change
- Mobile 375px layout, no console errors, no CSP errors

Share screenshots of desktop and mobile when you are done.

## 9. Deliverables
1. A working demo mode on all pages.
2. Live-mode code plus the worker, ready to deploy (do not deploy it).
3. A short summary: what was added, how to switch modes, and what to fill in for a real client (brand, menu, `web3formsKey`, `agentEndpoint`, API key in the worker secret).

Ask me before anything that costs money, deploys, or deletes files.
