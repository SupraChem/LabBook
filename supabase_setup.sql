-- ===== Cuaderno científico · configuración de Supabase =====
-- Pega TODO este script en Supabase → SQL Editor → New query → Run.
-- Es seguro ejecutarlo más de una vez.

-- 1) Tabla única donde se guardan páginas, referencias, carpetas, plantillas y metadatos de archivos
create table if not exists public.items (
  user_id   uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  kind      text   not null,
  id        text   not null,
  updated   bigint not null,
  deleted   boolean not null default false,
  data      jsonb,
  synced_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index if not exists items_user_synced_idx on public.items (user_id, synced_at);

-- 2) Marca de tiempo del servidor (sincroniza sin depender del reloj de cada dispositivo)
create or replace function public.set_synced_at() returns trigger
language plpgsql as $$
begin
  new.synced_at := now();
  return new;
end $$;
drop trigger if exists items_set_synced_at on public.items;
create trigger items_set_synced_at before insert or update on public.items
  for each row execute function public.set_synced_at();

-- 3) Seguridad: cada usuario solo ve y modifica sus propios datos
alter table public.items enable row level security;
drop policy if exists "items_select_own" on public.items;
drop policy if exists "items_insert_own" on public.items;
drop policy if exists "items_update_own" on public.items;
drop policy if exists "items_delete_own" on public.items;
create policy "items_select_own" on public.items for select to authenticated using (auth.uid() = user_id);
create policy "items_insert_own" on public.items for insert to authenticated with check (auth.uid() = user_id);
create policy "items_update_own" on public.items for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "items_delete_own" on public.items for delete to authenticated using (auth.uid() = user_id);

-- 4) Subida: solo reemplaza un registro si el nuevo es más reciente (gana la edición más nueva)
create or replace function public.push_items(rows jsonb) returns integer
language plpgsql security invoker as $$
declare n integer;
begin
  insert into public.items (user_id, kind, id, updated, deleted, data)
  select auth.uid(), e.v->>'kind', e.v->>'id', (e.v->>'updated')::bigint,
         coalesce((e.v->>'deleted')::boolean, false), e.v->'data'
  from jsonb_array_elements(rows) as e(v)
  on conflict (user_id, kind, id) do update
    set updated = excluded.updated, deleted = excluded.deleted, data = excluded.data
    where public.items.updated <= excluded.updated;
  get diagnostics n = row_count;
  return n;
end $$;

-- 5) Permisos para las cuentas con sesión iniciada (Supabase ya no los concede solo en tablas nuevas)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant execute on function public.push_items(jsonb) to authenticated;
notify pgrst, 'reload schema';

-- 6) Almacenamiento privado para fotos, PDF y otros archivos (una carpeta por usuario)
insert into storage.buckets (id, name, public) values ('files', 'files', false)
on conflict (id) do nothing;
drop policy if exists "files_select_own" on storage.objects;
drop policy if exists "files_insert_own" on storage.objects;
drop policy if exists "files_update_own" on storage.objects;
drop policy if exists "files_delete_own" on storage.objects;
create policy "files_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "files_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "files_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "files_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
