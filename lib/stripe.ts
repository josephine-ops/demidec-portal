import "server-only";
import Stripe from "stripe";

// Server-only Stripe client. The secret key never reaches the browser: card
// details are entered on Stripe's hosted Checkout page, not on our site.
let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set.");
  }
  client ??= new Stripe(key);
  return client;
}

// Card payments are switched on per environment, so a deploy without Stripe
// keys still serves the print-and-email order form.
export function cardCheckoutEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
