-- ============================================================
-- SOUK B2B - Complete Database Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================
create type user_role as enum ('seller', 'supplier', 'admin');
create type supplier_plan as enum ('free', 'basic', 'pro');
create type stock_status as enum ('in_stock', 'low_stock', 'out_of_stock');
create type inquiry_status as enum ('pending', 'replied', 'closed');
create type subscription_status as enum ('active', 'expired', 'cancelled');
create type payment_method as enum ('cib', 'baridimob', 'dahabia', 'cash');

-- ============================================================
-- USERS (extends Supabase auth.users)
-- ============================================================
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text unique not null,
  phone text,
  full_name text,
  avatar_url text,
  role user_role not null default 'seller',
  wilaya text, -- one of 48 Algerian wilayas
  is_verified boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'seller')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ============================================================
-- CATEGORIES
-- ============================================================
create table public.categories (
  id uuid default uuid_generate_v4() primary key,
  name_ar text not null,
  name_fr text not null,
  slug text unique not null,
  parent_id uuid references public.categories(id),
  icon text, -- emoji
  sort_order int default 0
);

-- Seed initial categories
insert into public.categories (name_ar, name_fr, slug, icon, sort_order) values
  ('ملابس وأزياء', 'Vêtements & Mode', 'vetements', '👗', 1),
  ('مستحضرات التجميل', 'Cosmétiques & Beauté', 'cosmetiques', '💄', 2),
  ('إلكترونيات', 'Électronique', 'electronique', '📱', 3),
  ('المنزل والمطبخ', 'Maison & Cuisine', 'maison', '🏠', 4),
  ('مواد غذائية', 'Alimentation', 'alimentation', '🥫', 5),
  ('ألعاب الأطفال', 'Jouets & Enfants', 'jouets', '🧸', 6),
  ('الرياضة', 'Sport & Fitness', 'sport', '⚽', 7),
  ('مستلزمات المكتب', 'Fournitures Bureau', 'bureau', '📦', 8);

-- ============================================================
-- SUPPLIERS
-- ============================================================
create table public.suppliers (
  id uuid references public.profiles(id) on delete cascade primary key,
  business_name text not null,
  rc_number text, -- Registre du Commerce
  rc_document_url text, -- uploaded RC scan
  description text,
  logo_url text,
  cover_url text,
  wilaya text not null,
  address text,
  whatsapp text,
  facebook_url text,
  min_order_dzd int default 0,
  delivery_wilayas text[] default '{}', -- empty = nationwide
  is_active boolean default false, -- set to true after admin approval
  verified_badge boolean default false, -- manually granted by admin
  plan supplier_plan default 'free',
  avg_rating numeric(3,2) default 0,
  total_reviews int default 0,
  total_products int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- PRODUCTS
-- ============================================================
create table public.products (
  id uuid default uuid_generate_v4() primary key,
  supplier_id uuid references public.suppliers(id) on delete cascade not null,
  category_id uuid references public.categories(id),
  name text not null,
  description text,
  images text[] default '{}',
  unit_price_dzd int not null, -- wholesale price per unit
  moq int default 1, -- minimum order quantity
  moq_unit text default 'pièce', -- pièce | boîte | carton | kg
  stock_status stock_status default 'in_stock',
  is_active boolean default true,
  view_count int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- INQUIRIES (seller → supplier)
-- ============================================================
create table public.inquiries (
  id uuid default uuid_generate_v4() primary key,
  seller_id uuid references public.profiles(id) on delete cascade not null,
  supplier_id uuid references public.suppliers(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete set null,
  message text not null,
  quantity int,
  status inquiry_status default 'pending',
  supplier_reply text,
  replied_at timestamptz,
  created_at timestamptz default now()
);

-- ============================================================
-- REVIEWS
-- ============================================================
create table public.reviews (
  id uuid default uuid_generate_v4() primary key,
  seller_id uuid references public.profiles(id) on delete cascade not null,
  supplier_id uuid references public.suppliers(id) on delete cascade not null,
  rating int not null check (rating between 1 and 5),
  comment text,
  is_verified_buyer boolean default false,
  created_at timestamptz default now(),
  -- One review per seller per supplier
  unique(seller_id, supplier_id)
);

-- Auto-update supplier avg_rating
create or replace function update_supplier_rating()
returns trigger as $$
begin
  update public.suppliers
  set 
    avg_rating = (select avg(rating) from public.reviews where supplier_id = new.supplier_id),
    total_reviews = (select count(*) from public.reviews where supplier_id = new.supplier_id)
  where id = new.supplier_id;
  return new;
end;
$$ language plpgsql;

create trigger on_review_change
  after insert or update or delete on public.reviews
  for each row execute procedure update_supplier_rating();

-- ============================================================
-- SUBSCRIPTIONS
-- ============================================================
create table public.subscriptions (
  id uuid default uuid_generate_v4() primary key,
  supplier_id uuid references public.suppliers(id) on delete cascade not null,
  plan supplier_plan not null,
  price_dzd int not null,
  payment_method payment_method,
  payment_reference text, -- CIB transaction ref or manual note
  starts_at timestamptz default now(),
  ends_at timestamptz not null,
  status subscription_status default 'active',
  created_by uuid references public.profiles(id), -- admin who activated
  created_at timestamptz default now()
);

-- Auto-update supplier plan when subscription changes
create or replace function sync_supplier_plan()
returns trigger as $$
begin
  if new.status = 'active' then
    update public.suppliers set plan = new.plan, is_active = true where id = new.supplier_id;
  elsif new.status in ('expired', 'cancelled') then
    -- Check if there's another active subscription
    if not exists (
      select 1 from public.subscriptions 
      where supplier_id = new.supplier_id and status = 'active' and id != new.id
    ) then
      update public.suppliers set plan = 'free' where id = new.supplier_id;
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger on_subscription_change
  after insert or update on public.subscriptions
  for each row execute procedure sync_supplier_plan();

-- ============================================================
-- SAVED SUPPLIERS (seller bookmarks)
-- ============================================================
create table public.saved_suppliers (
  seller_id uuid references public.profiles(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete cascade,
  saved_at timestamptz default now(),
  primary key (seller_id, supplier_id)
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.inquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.subscriptions enable row level security;
alter table public.saved_suppliers enable row level security;

-- Profiles: users can read all, update only their own
create policy "profiles_read_all" on public.profiles for select using (true);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Suppliers: anyone can read active ones, owner can update their own
create policy "suppliers_read_active" on public.suppliers for select using (is_active = true);
create policy "suppliers_update_own" on public.suppliers for update using (auth.uid() = id);
create policy "suppliers_insert_own" on public.suppliers for insert with check (auth.uid() = id);

-- Products: anyone can read active products of active suppliers
create policy "products_read_active" on public.products 
  for select using (
    is_active = true and 
    exists (select 1 from public.suppliers where id = supplier_id and is_active = true)
  );
create policy "products_manage_own" on public.products 
  for all using (auth.uid() = supplier_id);

-- Inquiries: sellers see their own, suppliers see ones directed at them
create policy "inquiries_seller_own" on public.inquiries 
  for select using (auth.uid() = seller_id);
create policy "inquiries_supplier_receive" on public.inquiries 
  for select using (auth.uid() = supplier_id);
create policy "inquiries_seller_insert" on public.inquiries 
  for insert with check (auth.uid() = seller_id);
create policy "inquiries_supplier_reply" on public.inquiries 
  for update using (auth.uid() = supplier_id);

-- Reviews: anyone can read, only sellers can insert their own
create policy "reviews_read_all" on public.reviews for select using (true);
create policy "reviews_insert_own" on public.reviews 
  for insert with check (auth.uid() = seller_id);

-- ============================================================
-- USEFUL VIEWS
-- ============================================================

-- Suppliers with full profile info for listing pages
create or replace view public.suppliers_with_profile as
  select 
    s.*,
    p.full_name as owner_name,
    p.phone as owner_phone,
    (select count(*) from public.products where supplier_id = s.id and is_active = true) as product_count
  from public.suppliers s
  join public.profiles p on p.id = s.id
  where s.is_active = true;

-- ============================================================
-- INDEXES (performance)
-- ============================================================
create index idx_products_supplier on public.products(supplier_id);
create index idx_products_category on public.products(category_id);
create index idx_products_stock on public.products(stock_status);
create index idx_suppliers_wilaya on public.suppliers(wilaya);
create index idx_suppliers_plan on public.suppliers(plan);
create index idx_inquiries_seller on public.inquiries(seller_id);
create index idx_inquiries_supplier on public.inquiries(supplier_id);
create index idx_reviews_supplier on public.reviews(supplier_id);
