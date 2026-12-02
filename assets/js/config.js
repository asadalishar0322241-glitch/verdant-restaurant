/* ===== SITE CONFIG — the only file to edit for integrations =====
   Every value here is PUBLIC (visible in the browser). Never put secret API keys here.
   Leave a value empty ('') to keep that integration switched off. */
window.SITE_CONFIG = {
  brand: 'Verdant', // PLACEHOLDER: client brand name

  // Online ordering: full URL of the client's ordering page (e.g. Toast, Square, Foodpanda, own system).
  // When set, every "Order Online" button opens it in a new tab.
  orderUrl: '',

  // Contact & catering forms via Web3Forms (https://web3forms.com — free tier).
  // The access key is designed to be public; it only allows sending to the owner's email.
  web3formsKey: '',

  // DEMO ONLY: when true and no web3formsKey is set, forms show a success message without sending anything.
  // Set to false before the site goes live for a real client.
  demoMode: true,

  // AI order agent chat: 'demo' = offline rule-based assistant (no API cost), 'off' = hidden.
  // Orders are emailed through web3formsKey when set; otherwise they are shown as demo only.
  agentMode: 'demo',

  // Google Analytics 4 measurement ID, e.g. 'G-XXXXXXXXXX'.
  ga4Id: ''
};
