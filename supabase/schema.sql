-- Dalon : base de données. À exécuter une fois sur un projet Supabase neuf.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Membre',
  town text not null default 'Saint-Pierre',
  bio text not null default '',
  is_shop boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller uuid not null references public.profiles on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  brand text not null default 'Sans marque',
  category text not null,
  size text not null,
  condition text not null,
  price numeric(8,2) not null check (price > 0 and price <= 5000),
  description text not null default '',
  town text not null,
  photos text[] not null default '{}',
  status text not null default 'active' check (status in ('active','sold')),
  created_at timestamptz not null default now()
);
create index listings_feed on public.listings (status, created_at desc);
create index listings_seller on public.listings (seller);

create table public.favorites (
  user_id uuid not null references public.profiles on delete cascade,
  listing_id uuid not null references public.listings on delete cascade,
  primary key (user_id, listing_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings on delete cascade,
  buyer uuid not null references public.profiles on delete cascade,
  seller uuid not null references public.profiles on delete cascade,
  sender uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  offer numeric(8,2),
  created_at timestamptz not null default now()
);
create index messages_thread on public.messages (listing_id, buyer, created_at);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings,
  buyer uuid not null references public.profiles,
  seller uuid not null references public.profiles,
  price numeric(8,2) not null,
  fee numeric(8,2) not null,
  shipping numeric(8,2) not null default 0,
  mode text not null check (mode in ('main','relais','poste')),
  point text not null default '',
  status text not null default 'paid' check (status in ('paid','done','issue')),
  stripe_session text not null default '',
  created_at timestamptz not null default now()
);

-- Le code de remise vit dans sa propre table : seul l'acheteur peut le lire.
create table public.order_codes (
  order_id uuid primary key references public.orders on delete cascade,
  code text not null
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles on delete cascade,
  listing_id uuid not null references public.listings on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

create table public.blocks (
  blocker uuid not null references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  primary key (blocker, blocked)
);

-- Un profil est créé à chaque inscription.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name', ''), 'Membre'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Règles d'accès
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.favorites enable row level security;
alter table public.messages enable row level security;
alter table public.orders enable row level security;
alter table public.order_codes enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;

create policy "profils lisibles par tous" on public.profiles for select using (true);
create policy "chacun modifie son profil" on public.profiles for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "annonces lisibles par tous" on public.listings for select using (true);
create policy "chacun publie pour soi" on public.listings for insert with check ((select auth.uid()) = seller);
create policy "chacun modifie ses annonces actives" on public.listings for update using ((select auth.uid()) = seller and status = 'active') with check ((select auth.uid()) = seller and status = 'active');
create policy "chacun retire ses annonces actives" on public.listings for delete using ((select auth.uid()) = seller and status = 'active');

create policy "mes favoris" on public.favorites for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "mes conversations" on public.messages for select using ((select auth.uid()) in (buyer, seller));
create policy "j'écris dans mes conversations" on public.messages for insert with check (
  (select auth.uid()) = sender and (select auth.uid()) in (buyer, seller) and buyer <> seller
  and exists (select 1 from public.listings l where l.id = listing_id and l.seller = messages.seller)
  and not exists (select 1 from public.blocks b where b.blocker = messages.seller and b.blocked = messages.buyer)
);

create policy "mes commandes" on public.orders for select using ((select auth.uid()) in (buyer, seller));
create policy "mon code d'acheteur" on public.order_codes for select using (
  exists (select 1 from public.orders o where o.id = order_id and o.buyer = (select auth.uid()))
);

create policy "je signale" on public.reports for insert with check ((select auth.uid()) = reporter);
create policy "mes blocages" on public.blocks for all using ((select auth.uid()) = blocker) with check ((select auth.uid()) = blocker);

-- Création d'une commande : calcule les frais, crée le code, marque l'annonce vendue.
create function public.create_order(p_listing uuid, p_mode text, p_point text, p_session text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l public.listings; o uuid; ship numeric;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into l from public.listings where id = p_listing and status = 'active' for update;
  if not found then raise exception 'annonce indisponible'; end if;
  if l.seller = auth.uid() then raise exception 'achat de sa propre annonce'; end if;
  ship := case p_mode when 'relais' then 2.50 when 'poste' then 5.49 else 0 end;
  insert into public.orders (listing_id, buyer, seller, price, fee, shipping, mode, point, stripe_session)
    values (l.id, auth.uid(), l.seller, l.price, round(l.price * 0.05 + 0.70, 2), ship, p_mode, coalesce(p_point, ''), coalesce(p_session, ''))
    returning id into o;
  insert into public.order_codes (order_id, code) values (o, lpad((floor(random() * 9000) + 1000)::int::text, 4, '0'));
  update public.listings set status = 'sold' where id = l.id;
  return o;
end $$;

-- Le vendeur saisit le code donné par l'acheteur : la vente est validée.
create function public.validate_code(p_order uuid, p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders o set status = 'done'
    where o.id = p_order and o.seller = auth.uid() and o.status = 'paid'
      and exists (select 1 from public.order_codes c where c.order_id = o.id and c.code = p_code);
  return found;
end $$;

create function public.open_dispute(p_order uuid) returns void
language sql security definer set search_path = '' as $$
  update public.orders set status = 'issue' where id = p_order and buyer = auth.uid() and status = 'paid';
$$;

-- Suppression de compte demandée depuis l'appli (exigée par Apple et Google).
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.create_order, public.validate_code, public.open_dispute, public.delete_my_account from public, anon;
grant execute on function public.create_order, public.validate_code, public.open_dispute, public.delete_my_account to authenticated;
revoke execute on function public.handle_new_user from public, anon, authenticated;

-- Photos des annonces : lecture publique, envoi dans son propre dossier.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true);
create policy "j'envoie mes photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "je supprime mes photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
