import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type Stripe from "stripe";

// Stripe needs the raw, unparsed body to verify the signature — do not add
// any body-parsing middleware in front of this route.
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    const message = err instanceof Error ? err.message : "invalid signature";
    return NextResponse.json({ error: `Webhook signature verification failed: ${message}` }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.user_id;
    const packageId = session.metadata?.package_id;
    const credits = Number(session.metadata?.credits);

    if (!userId || !packageId || !credits) {
      // Malformed metadata — nothing we can safely credit. Log and 200 so
      // Stripe doesn't retry indefinitely for a session we can never fix.
      console.error("checkout.session.completed missing metadata", session.id);
      return NextResponse.json({ received: true });
    }

    const supabase = createServiceRoleClient();
    const { error } = await supabase.rpc("fulfill_purchase", {
      p_user_id: userId,
      p_package_id: packageId,
      p_stripe_session_id: session.id,
      p_stripe_payment_intent:
        typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
      p_credits: credits,
      p_amount_cents: session.amount_total ?? 0,
      p_currency: session.currency ?? "usd",
    });

    if (error) {
      console.error("fulfill_purchase failed", error);
      return NextResponse.json({ error: "Failed to fulfill purchase" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
