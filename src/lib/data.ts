import { configured, supabase } from './supabase';
import { bassinOf, fee, MODES } from './theme';

export type Listing = {
  id: string;
  seller: string;
  seller_name: string;
  seller_is_shop: boolean;
  title: string;
  brand: string;
  category: string;
  size: string;
  condition: string;
  price: number;
  description: string;
  town: string;
  photos: string[];
  status: 'active' | 'sold';
  created_at: string;
};
export type Message = { id: string; listing_id: string; buyer: string; seller: string; sender: string; body: string; offer: number | null; created_at: string };
export type Thread = { listing: Listing; buyer: string; last: Message };
export type Order = {
  id: string; listing_id: string; title: string; buyer: string; seller: string; price: number; fee: number;
  shipping: number; mode: string; point: string; status: 'paid' | 'done' | 'issue'; created_at: string; code?: string;
};
export type NewListing = Pick<Listing, 'title' | 'brand' | 'category' | 'size' | 'condition' | 'price' | 'description' | 'town'>;
export type Filters = { q?: string; category?: string; bassin?: string };

// ---------- Mode démonstration (pas de base branchée) ----------
const ME = 'demo-moi';
const now = () => new Date().toISOString();
const demo = {
  seq: 100,
  listings: [
    ['Survêtement noir à bandes', 'Sans marque', 'Streetwear', 'L', 'Très bon état', 45, 'Saint-Louis', 'Friperie Ti Kaz', true, 'Veste zippée et bas assortis, bandes blanches, aucun accroc.'],
    ['Air Max Plus TN noires', 'Nike', 'Baskets', '42', 'Très bon état', 95, 'Le Tampon', 'Kenzo Sneakers', true, 'Portées une saison, bulles intactes, nettoyées.'],
    ['Chaîne maille cubaine dorée', 'Sans marque', 'Bijoux', 'Unique', 'Comme neuf', 35, 'Saint-André', 'Yanis', false, 'Plaqué or, 55 cm, fermoir solide.'],
    ['Robe longue fleurie', 'Pardon !', 'Robes', 'S', 'Bon état', 22, 'Saint-Denis', 'Lakour Vintage', true, 'Tissu léger, parfaite pour un dimanche au bord de mer.'],
    ['Sacoche bandoulière noire', 'Lacoste', 'Sacs', 'Unique', 'Très bon état', 35, 'Saint-Paul', 'Inès', false, 'Zip et sangle impeccables.'],
    ['Créoles dorées 4 cm', 'Sans marque', 'Bijoux', 'Unique', 'Comme neuf', 14, 'Saint-Benoît', 'Clara', false, 'Portées une fois, légères.'],
    ['Jordan 1 Mid', 'Nike', 'Baskets', '43', 'Comme neuf', 85, 'Le Tampon', 'Kenzo Sneakers', true, "Portées deux fois, boîte d'origine."],
    ['Casquette blanche', 'Lacoste', 'Accessoires', 'Unique', 'Comme neuf', 22, 'Saint-Pierre', 'Maëva', false, "Réglable à l'arrière."],
  ].map((r, i): Listing => ({
    id: `demo-${i + 1}`, seller: `vendeur-${r[7]}`, seller_name: r[7] as string, seller_is_shop: r[8] as boolean,
    title: r[0] as string, brand: r[1] as string, category: r[2] as string, size: r[3] as string, condition: r[4] as string,
    price: r[5] as number, town: r[6] as string, description: r[9] as string, photos: [], status: 'active', created_at: now(),
  })),
  favorites: new Set<string>(),
  messages: [] as Message[],
  orders: [] as Order[],
};

const rowToListing = (r: any): Listing => ({
  ...r,
  price: Number(r.price),
  photos: r.photos ?? [],
  seller_name: r.profiles?.name ?? 'Membre',
  seller_is_shop: !!r.profiles?.is_shop,
});
const SELECT = '*, profiles!listings_seller_fkey(name,is_shop)';

export async function myId(): Promise<string | null> {
  if (!configured) return ME;
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function listListings(f: Filters = {}): Promise<Listing[]> {
  let rows: Listing[];
  if (!configured) rows = demo.listings.filter((l) => l.status === 'active');
  else {
    let q = supabase.from('listings').select(SELECT).eq('status', 'active').order('created_at', { ascending: false }).limit(60);
    if (f.category) q = q.eq('category', f.category);
    const { data, error } = await q;
    if (error) throw new Error('Impossible de charger les annonces. Vérifie ta connexion.');
    rows = (data ?? []).map(rowToListing);
  }
  const q = (f.q ?? '').trim().toLowerCase();
  return rows.filter(
    (l) =>
      (!f.category || l.category === f.category) &&
      (!f.bassin || bassinOf(l.town) === f.bassin) &&
      (!q || `${l.title} ${l.brand} ${l.town}`.toLowerCase().includes(q)),
  );
}

export async function getListing(id: string): Promise<Listing | null> {
  if (!configured) return demo.listings.find((l) => l.id === id) ?? null;
  const { data } = await supabase.from('listings').select(SELECT).eq('id', id).maybeSingle();
  return data ? rowToListing(data) : null;
}

export async function myListings(): Promise<Listing[]> {
  const me = await myId();
  if (!configured) return demo.listings.filter((l) => l.seller === me);
  if (!me) return [];
  const { data } = await supabase.from('listings').select(SELECT).eq('seller', me).order('created_at', { ascending: false });
  return (data ?? []).map(rowToListing);
}

export async function createListing(input: NewListing, localUris: string[]): Promise<string> {
  const me = await myId();
  if (!me) throw new Error('Connecte-toi pour vendre.');
  if (!configured) {
    const id = `demo-${++demo.seq}`;
    demo.listings.unshift({ ...input, id, seller: me, seller_name: 'Toi', seller_is_shop: false, photos: localUris, status: 'active', created_at: now() });
    return id;
  }
  const photos: string[] = [];
  for (const [i, uri] of localUris.entries()) {
    const body = await (await fetch(uri)).arrayBuffer();
    const path = `${me}/${Date.now()}-${i}.jpg`;
    const { error } = await supabase.storage.from('photos').upload(path, body, { contentType: 'image/jpeg' });
    if (error) throw new Error("La photo n'a pas pu être envoyée. Réessaie.");
    photos.push(supabase.storage.from('photos').getPublicUrl(path).data.publicUrl);
  }
  const { data, error } = await supabase.from('listings').insert({ ...input, seller: me, photos }).select('id').single();
  if (error) throw new Error("L'annonce n'a pas pu être publiée. Réessaie.");
  return data.id;
}

export async function removeListing(id: string) {
  if (!configured) { demo.listings = demo.listings.filter((l) => l.id !== id); return; }
  await supabase.from('listings').delete().eq('id', id);
}

export async function favoriteIds(): Promise<Set<string>> {
  if (!configured) return new Set(demo.favorites);
  const me = await myId();
  if (!me) return new Set();
  const { data } = await supabase.from('favorites').select('listing_id').eq('user_id', me);
  return new Set((data ?? []).map((r) => r.listing_id));
}

export async function toggleFavorite(id: string, on: boolean) {
  if (!configured) { on ? demo.favorites.add(id) : demo.favorites.delete(id); return; }
  const me = await myId();
  if (!me) throw new Error('Connecte-toi pour garder des favoris.');
  if (on) await supabase.from('favorites').upsert({ user_id: me, listing_id: id });
  else await supabase.from('favorites').delete().eq('user_id', me).eq('listing_id', id);
}

export async function listFavorites(): Promise<Listing[]> {
  const ids = [...(await favoriteIds())];
  if (!configured) return demo.listings.filter((l) => ids.includes(l.id));
  if (!ids.length) return [];
  const { data } = await supabase.from('listings').select(SELECT).in('id', ids);
  return (data ?? []).map(rowToListing);
}

// ---------- Messages ----------
export async function listMessages(listingId: string, buyer: string): Promise<Message[]> {
  if (!configured) return demo.messages.filter((m) => m.listing_id === listingId && m.buyer === buyer);
  const { data } = await supabase.from('messages').select('*').eq('listing_id', listingId).eq('buyer', buyer).order('created_at');
  return (data ?? []).map((m) => ({ ...m, offer: m.offer === null ? null : Number(m.offer) }));
}

export async function sendMessage(l: Listing, buyer: string, body: string, offer: number | null = null) {
  const me = await myId();
  if (!me) throw new Error('Connecte-toi pour écrire au vendeur.');
  const row = { listing_id: l.id, buyer, seller: l.seller, sender: me, body, offer };
  if (!configured) {
    demo.messages.push({ ...row, id: `m-${++demo.seq}`, created_at: now() });
    // En démonstration, le vendeur répond tout seul.
    const reply = offer === null ? "Bien reçu ! Je suis disponible en fin d'après-midi cette semaine."
      : offer >= l.price * 0.85 ? `Ça marche pour ${offer} €.` : `C'est un peu bas pour moi. Je peux descendre à ${Math.round(l.price * 0.9)} €.`;
    demo.messages.push({ ...row, sender: l.seller, body: reply, offer: null, id: `m-${++demo.seq}`, created_at: now() });
    return;
  }
  const { error } = await supabase.from('messages').insert(row);
  if (error) throw new Error("Le message n'est pas parti. Réessaie.");
}

export async function listThreads(): Promise<Thread[]> {
  const me = await myId();
  if (!me) return [];
  const all: Message[] = configured
    ? ((await supabase.from('messages').select('*').or(`buyer.eq.${me},seller.eq.${me}`).order('created_at', { ascending: false }).limit(200)).data ?? [])
    : [...demo.messages].reverse();
  const seen = new Map<string, Message>();
  for (const m of all) if (!seen.has(`${m.listing_id}|${m.buyer}`)) seen.set(`${m.listing_id}|${m.buyer}`, m);
  const out: Thread[] = [];
  for (const last of seen.values()) {
    const listing = await getListing(last.listing_id);
    if (listing) out.push({ listing, buyer: last.buyer, last });
  }
  return out;
}

// ---------- Commandes ----------
export async function createOrder(l: Listing, mode: string, point: string, stripeSession = ''): Promise<string> {
  const me = await myId();
  if (!me) throw new Error('Connecte-toi pour acheter.');
  if (!configured) {
    const id = `c-${++demo.seq}`;
    demo.orders.unshift({
      id, listing_id: l.id, title: l.title, buyer: me, seller: l.seller, price: l.price, fee: fee(l.price),
      shipping: MODES.find((m) => m.id === mode)?.cost ?? 0, mode, point, status: 'paid', created_at: now(),
      code: String(1000 + Math.floor(Math.random() * 9000)),
    });
    l.status = 'sold';
    return id;
  }
  const { data, error } = await supabase.rpc('create_order', { p_listing: l.id, p_mode: mode, p_point: point, p_session: stripeSession });
  if (error) throw new Error("La commande n'a pas pu être créée. L'article est peut-être déjà vendu.");
  return data as string;
}

export async function listOrders(): Promise<Order[]> {
  const me = await myId();
  if (!me) return [];
  if (!configured) return demo.orders;
  const { data } = await supabase.from('orders').select('*, listings(title), order_codes(code)').or(`buyer.eq.${me},seller.eq.${me}`).order('created_at', { ascending: false });
  return (data ?? []).map((o: any) => ({
    ...o, price: Number(o.price), fee: Number(o.fee), shipping: Number(o.shipping), title: o.listings?.title ?? 'Article',
    code: Array.isArray(o.order_codes) ? o.order_codes[0]?.code : o.order_codes?.code,
  }));
}

export async function validateCode(orderId: string, code: string): Promise<boolean> {
  if (!configured) {
    const o = demo.orders.find((x) => x.id === orderId);
    if (!o || o.code !== code) return false;
    o.status = 'done';
    return true;
  }
  const { data, error } = await supabase.rpc('validate_code', { p_order: orderId, p_code: code });
  return !error && data === true;
}

export async function openDispute(orderId: string) {
  if (!configured) { const o = demo.orders.find((x) => x.id === orderId); if (o) o.status = 'issue'; return; }
  await supabase.rpc('open_dispute', { p_order: orderId });
}

// ---------- Paiement (Stripe en mode test, via une fonction Supabase) ----------
export async function startPayment(l: Listing, mode: string): Promise<{ url: string; session: string } | null> {
  if (!configured) return null;
  const { data, error } = await supabase.functions.invoke('payment', { body: { action: 'create', listing: l.id, mode } });
  if (error || !data?.url) return null; // Stripe pas encore branché : on retombe sur le paiement simulé.
  return { url: data.url, session: data.session };
}
export async function paymentIsPaid(session: string): Promise<boolean> {
  const { data } = await supabase.functions.invoke('payment', { body: { action: 'check', session } });
  return data?.paid === true;
}

// ---------- Sécurité et compte ----------
export async function reportListing(listingId: string, reason: string) {
  if (!configured) return;
  const me = await myId();
  if (!me) throw new Error('Connecte-toi pour signaler.');
  await supabase.from('reports').insert({ reporter: me, listing_id: listingId, reason });
}
export async function blockUser(userId: string) {
  if (!configured) { demo.listings = demo.listings.filter((l) => l.seller !== userId); return; }
  const me = await myId();
  if (!me) throw new Error('Connecte-toi pour bloquer.');
  await supabase.from('blocks').upsert({ blocker: me, blocked: userId });
}
export async function deleteAccount() {
  if (!configured) return;
  await supabase.rpc('delete_my_account');
  await supabase.auth.signOut();
}
