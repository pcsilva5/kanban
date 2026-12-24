-- =====================================================================
-- Kanban — esquema do banco (Supabase / PostgreSQL)
-- Cole este arquivo inteiro em: Supabase › SQL Editor › New query › Run
-- Pode ser executado de novo sem problemas (é idempotente).
-- =====================================================================

-- 1) Tabelas ----------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  name       text not null,
  handle     text not null unique,                 -- usado nas menções @handle
  role       text not null default 'member' check (role in ('admin','member','guest')),
  color      text not null default '#2563eb',
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.docs (
  kind       text not null check (kind in ('ws','board','card')),
  id         text not null,
  board_id   text,                                 -- preenchido por gatilho
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (kind, id)
);
create index if not exists docs_board_idx on public.docs (board_id);
create index if not exists docs_kind_idx  on public.docs (kind);

alter table public.profiles enable row level security;
alter table public.docs     enable row level security;

-- 2) Funções de permissão (executam com privilégios do dono para evitar recursão de RLS)
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create or replace function public.board_role(bid text) returns text
language sql stable security definer set search_path = public as $$
  select jsonb_path_query_first(
           d.data, '$.members[*] ? (@.id == $u)',
           jsonb_build_object('u', auth.uid()::text)
         ) ->> 'role'
  from public.docs d where d.kind = 'board' and d.id = bid
$$;

create or replace function public.can_view_board(bid text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare pr text; vis text; br text;
begin
  pr := public.my_role();
  if pr is null then return false; end if;
  if pr = 'admin' then return true; end if;
  select data->>'visibility' into vis from public.docs where kind = 'board' and id = bid;
  if not found then return false; end if;
  br := public.board_role(bid);
  if br = 'none' then return false; end if;           -- bloqueado
  if br is not null then return true; end if;         -- tem papel explícito
  if vis = 'public' then return true; end if;
  if vis = 'workspace' then return pr <> 'guest'; end if;
  return false;                                       -- privado
end $$;

create or replace function public.can_edit_board(bid text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare pr text; vis text; br text;
begin
  pr := public.my_role();
  if pr is null then return false; end if;
  if pr = 'admin' then return true; end if;
  select data->>'visibility' into vis from public.docs where kind = 'board' and id = bid;
  if not found then return false; end if;
  br := public.board_role(bid);
  if br = 'none' then return false; end if;
  if br is not null then return br <> 'observer'; end if;
  return vis in ('workspace','public') and pr = 'member';
end $$;

create or replace function public.can_admin_board(bid text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare pr text; own text;
begin
  pr := public.my_role();
  if pr is null then return false; end if;
  if pr = 'admin' then return true; end if;
  select data->>'owner' into own from public.docs where kind = 'board' and id = bid;
  if not found then return false; end if;
  return coalesce(own = auth.uid()::text, false) or coalesce(public.board_role(bid) = 'admin', false);
end $$;

-- Um cartão pertence a um quadro e pode ser "espelhado" em outros (campo mirrors)
create or replace function public.can_view_card(d jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_view_board(d->>'boardId')
      or exists (select 1 from jsonb_array_elements(coalesce(d->'mirrors','[]'::jsonb)) m
                 where public.can_view_board(m->>'boardId'))
$$;

create or replace function public.can_edit_card(d jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_edit_board(d->>'boardId')
      or exists (select 1 from jsonb_array_elements(coalesce(d->'mirrors','[]'::jsonb)) m
                 where public.can_edit_board(m->>'boardId'))
$$;

-- 3) Políticas de acesso (RLS) ------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.my_role() is not null);
-- Perfis só são criados/alterados/removidos pela Edge Function (chave de serviço) e pelo gatilho.

drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs for select to authenticated using (
  public.my_role() is not null and (
    kind = 'ws'
    or (kind = 'board' and public.can_view_board(id))
    or (kind = 'card'  and public.can_view_card(data))
  ));

drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated with check (
  public.my_role() is not null and (
    (kind = 'ws'    and public.my_role() = 'admin')
    or (kind = 'board' and public.my_role() <> 'guest'
        and (data->>'owner' = auth.uid()::text or public.my_role() = 'admin'))
    or (kind = 'card'  and public.can_edit_card(data))
  ));

drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated
  using (
    (kind = 'ws'    and public.my_role() in ('admin','member'))
    or (kind = 'board' and public.can_edit_board(id))
    or (kind = 'card'  and public.can_edit_card(data))
  )
  with check (
    (kind = 'ws'    and public.my_role() in ('admin','member'))
    or (kind = 'board' and public.can_edit_board(id))
    or (kind = 'card'  and public.can_edit_card(data))
  );

drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated using (
  (kind = 'ws'    and public.my_role() = 'admin')
  or (kind = 'board' and public.can_admin_board(id))
  or (kind = 'card'  and public.can_edit_card(data))
);

-- 4) Gatilho: preenche board_id, carimba autoria e protege acesso/visibilidade do quadro
create or replace function public.docs_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.kind = 'card'  then new.board_id := new.data->>'boardId'; end if;
  if new.kind = 'board' then new.board_id := new.id; end if;
  if tg_op = 'UPDATE' and new.kind = 'board' and auth.uid() is not null then
    if (new.data->'members'    is distinct from old.data->'members'
     or new.data->>'visibility' is distinct from old.data->>'visibility'
     or new.data->>'owner'      is distinct from old.data->>'owner')
       and not coalesce(public.can_admin_board(old.id), false) then
      raise exception 'Somente administradores do quadro podem alterar membros, acesso e visibilidade.'
        using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

drop trigger if exists docs_guard_trg on public.docs;
create trigger docs_guard_trg before insert or update on public.docs
  for each row execute function public.docs_guard();

-- 5) Gatilho: cria o perfil quando um usuário é criado no Supabase Auth.
--    O PRIMEIRO usuário vira administrador. Os demais usam o papel definido em
--    app_metadata (só a chave de serviço consegue gravar app_metadata).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  n int; r text; nm text; base text; h text; i int := 1;
  cols text[] := array['#2563eb','#c026d3','#ea580c','#059669','#7c3aed','#dc2626','#0891b2','#ca8a04','#db2777','#475569'];
begin
  select count(*) into n from public.profiles;
  r := case when n = 0 then 'admin' else coalesce(new.raw_app_meta_data->>'role','member') end;
  if r not in ('admin','member','guest') then r := 'member'; end if;
  nm := coalesce(nullif(new.raw_app_meta_data->>'name',''), split_part(new.email,'@',1));
  base := coalesce(nullif(new.raw_app_meta_data->>'handle',''),
                   regexp_replace(lower(split_part(new.email,'@',1)), '[^a-z0-9]', '', 'g'));
  if base is null or base = '' then base := 'user'; end if;
  h := base;
  while exists (select 1 from public.profiles where handle = h) loop
    i := i + 1; h := base || i;
  end loop;
  insert into public.profiles (id, email, name, handle, role, color)
  values (new.id, new.email, nm, h, r, cols[(n % 10) + 1]);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6) Permissões de tabela e tempo real ----------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select on public.profiles to authenticated;
grant execute on all functions in schema public to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.docs;     exception when others then null; end;
  begin alter publication supabase_realtime add table public.profiles; exception when others then null; end;
end $$;
