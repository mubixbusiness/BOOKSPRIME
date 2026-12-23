-- ============================================================
-- BOOKSPRIME — Supabase SQL (дар SQL Editor як маротиба иҷро кунед)
-- ============================================================

-- 1) Ҷадвали администраторҳо (танҳо соҳиби сайт)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admin reads own row" on public.admins;
create policy "admin reads own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- 2) Ҷадвали китобҳо
create table if not exists public.books (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) >= 2),
  author      text,
  category    text,
  price       numeric(10,2) not null check (price > 0),
  old_price   numeric(10,2),
  description text not null,
  image_url   text not null,
  is_active   boolean not null default true,
  is_popular  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists books_updated_at on public.books;
create trigger books_updated_at before update on public.books
  for each row execute function public.set_updated_at();

alter table public.books enable row level security;

drop policy if exists "public reads active books" on public.books;
create policy "public reads active books" on public.books
  for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "admin inserts books" on public.books;
create policy "admin inserts books" on public.books
  for insert to authenticated with check (public.is_admin());

drop policy if exists "admin updates books" on public.books;
create policy "admin updates books" on public.books
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin deletes books" on public.books;
create policy "admin deletes books" on public.books
  for delete to authenticated using (public.is_admin());

-- 3) Хазинаи расмҳо
insert into storage.buckets (id, name, public)
values ('book-images', 'book-images', true)
on conflict (id) do nothing;

drop policy if exists "public reads book images" on storage.objects;
create policy "public reads book images" on storage.objects
  for select to anon, authenticated using (bucket_id = 'book-images');

drop policy if exists "admin uploads book images" on storage.objects;
create policy "admin uploads book images" on storage.objects
  for insert to authenticated with check (bucket_id = 'book-images' and public.is_admin());

drop policy if exists "admin updates book images" on storage.objects;
create policy "admin updates book images" on storage.objects
  for update to authenticated using (bucket_id = 'book-images' and public.is_admin());

drop policy if exists "admin deletes book images" on storage.objects;
create policy "admin deletes book images" on storage.objects
  for delete to authenticated using (bucket_id = 'book-images' and public.is_admin());

-- 4) Соҳиби сайтро администратор кунед:
--    Аввал дар Authentication > Users корбар созед (email + парол),
--    баъд ин сатрро бо email-и худ иҷро кунед:
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'EMAIL-И-ШУМО@example.com';
