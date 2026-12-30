// Paiement Stripe en mode test. La clé secrète de test se règle dans Supabase
// (Edge Functions > Secrets > STRIPE_SECRET_KEY), jamais dans l'appli.
import { createClient } from "jsr:@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const stripe = async (path: string, key: string, params?: Record<string, string>) => {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: params ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: params ? new URLSearchParams(params) : undefined,
  });
  return await res.json();
};

Deno.serve(async (req: Request) => {
  const key = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
  if (!key) return json({ error: "Stripe n'est pas encore branché." }, 503);
  if (!key.startsWith("sk_test_")) return json({ error: "Seule une clé de test est acceptée pour l'instant." }, 403);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return json({ error: "Connexion requise." }, 401);

  const body = await req.json().catch(() => ({}));

  if (body.action === "create") {
    const { data: l } = await supabase.from("listings").select("id,title,price,status,seller").eq("id", body.listing).maybeSingle();
    if (!l || l.status !== "active" || l.seller === user.user.id) return json({ error: "Annonce indisponible." }, 400);
    const ship = body.mode === "relais" ? 2.5 : body.mode === "poste" ? 5.49 : 0;
    const total = Math.round((Number(l.price) * 1.05 + 0.7 + ship) * 100);
    const s = await stripe("checkout/sessions", key, {
      mode: "payment",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "eur",
      "line_items[0][price_data][unit_amount]": String(total),
      "line_items[0][price_data][product_data][name]": `${l.title} (protection et remise comprises)`,
      "metadata[listing]": l.id,
      "metadata[buyer]": user.user.id,
      success_url: "https://dalon.re/paiement-ok",
      cancel_url: "https://dalon.re/paiement-annule",
    });
    if (!s.url) return json({ error: "Stripe a refusé la demande." }, 502);
    return json({ url: s.url, session: s.id });
  }

  if (body.action === "check") {
    const s = await stripe(`checkout/sessions/${encodeURIComponent(body.session)}`, key);
    return json({ paid: s.payment_status === "paid" && s.metadata?.buyer === user.user.id });
  }

  return json({ error: "Action inconnue." }, 400);
});
