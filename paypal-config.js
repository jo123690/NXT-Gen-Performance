/**
 * NXT Gen Performance — PayPal Checkout Configuration
 *
 * HOW TO ACTIVATE REAL PAYPAL PAYMENTS:
 * 1. Go to https://developer.paypal.com/dashboard/applications
 * 2. Create an app (or open an existing one) under "Sandbox" (testing) or "Live" (real payments).
 * 3. Copy your Client ID and replace "YOUR_PAYPAL_CLIENT_ID" below.
 * 4. Save this file — PayPal buttons will automatically appear on signup.html.
 */
window.NXT_GEN_PAYPAL_CONFIG = {
  clientId: "YOUR_PAYPAL_CLIENT_ID",
  currency: "USD",
  // Set to "live" when using your Live PayPal Client ID
  environment: "sandbox",
  // Optional: If you later add a backend (e.g. Cloudflare/Netlify/Firebase Function)
  // for server-side order creation & capture, set these endpoints:
  createOrderUrl: "",
  captureOrderUrl: "",
};

window.NXT_GEN_TRAINING_PACKAGES = {
  "1-session": {
    id: "1-session",
    name: "1 Session (Drop-In)",
    price: 30,
    perSession: "$30 / session",
    badge: "Drop-In",
    description: "One 1-hour group training session split by position.",
  },
  "4-pack": {
    id: "4-pack",
    name: "4 Pack",
    price: 100,
    perSession: "$25 / session · Save $20",
    badge: "Save $20",
    description: "Four 1-hour group training sessions for week-to-week consistency.",
  },
  "10-pack": {
    id: "10-pack",
    name: "10 Pack",
    price: 220,
    perSession: "$22 / session · Save $80",
    badge: "Best Value",
    description: "Ten 1-hour group training sessions — lowest rate for full progression.",
  },
  "specialty-camp": {
    id: "specialty-camp",
    name: "3-Hour Specialty Camp",
    price: 50,
    perSession: "Full 3-hour camp (~$16.67/hr)",
    badge: "Extended Camp",
    description: "High-intensity 3-hour camp with competitive reps and game-like drills.",
  },
};
