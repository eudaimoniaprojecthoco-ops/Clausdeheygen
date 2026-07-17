import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body?.package_id) {
    return NextResponse.json({ error: "package_id is required" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to buy credits." }, { status: 401 });
  }

  const { data: pkg, error: pkgError } = await supabase
    .from("credit_packages")
    .select("id, name, credits, price_cents, stripe_price_id, active")
    .eq("id", body.package_id)
    .single();

  if (pkgError || !pkg || !pkg.active) {
    return NextResponse.json({ error: "That credit package is not available." }, { status: 404 });
  }

  const origin = request.headers.get("origin") || new URL(request.url).origin;
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [{ price: pkg.stripe_price_id, quantity: 1 }],
    customer_email: user.email ?? undefined,
    client_reference_id: user.id,
    metadata: {
      user_id: user.id,
      package_id: pkg.id,
      credits: String(pkg.credits),
    },
    success_url: `${origin}/wallet?purchase=success`,
    cancel_url: `${origin}/wallet?purchase=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
